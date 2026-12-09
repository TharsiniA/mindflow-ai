
package com.mindflow.ai.provider;

import com.mindflow.ai.config.AiProperties;
import com.mindflow.ai.exception.AiGenerationException;
import com.mindflow.ai.schema.AiResponseSchema;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.DeserializationFeature;

import java.util.List;
import java.util.Map;

@Component
public class GroqProvider implements AiProvider {

    private static final Logger logger =
            LoggerFactory.getLogger(GroqProvider.class);

    private static final int MAX_ATTEMPTS = 2;

    private final RestClient restClient;
    private final AiProperties properties;
    private final ObjectMapper objectMapper;

    public GroqProvider(
            RestClient aiRestClient,
            AiProperties properties,
            ObjectMapper objectMapper) {

        this.restClient = aiRestClient;
        this.properties = properties;
        this.objectMapper = objectMapper;
    }

    @Override
    public String getName() {
        return "groq";
    }

    // Existing JSON mode
    @Override
    public String generateJson(String prompt) {

        return executeGeneration(
                prompt,
                Map.of("type", "json_object"),
                false
        );
    }

    // Strict Structured Outputs
    @Override
    public String generateJson(
            String prompt,
            AiResponseSchema responseSchema) {

        if ("study_note".equals(responseSchema.name())) {
            return generateMarkdownNote(prompt);
        }

        Map<String, Object> responseFormat = Map.of(
                "type", "json_schema",
                "json_schema", Map.of(
                        "name", responseSchema.name(),
                        "strict", true,
                        "schema", responseSchema.schema()
                )
        );

        logger.info(
                "Using Groq structured output schema: {}",
                responseSchema.name()
        );

        return executeGeneration(
                prompt,
                responseFormat,
                false
        );
    }

    // Study notes use plain Markdown, not model-generated JSON.
    private String generateMarkdownNote(String prompt) {
        AiProperties.ProviderConfig config = properties.groq();
        if (config.apiKey() == null || config.apiKey().isBlank()) {
            throw new AiGenerationException("Groq API key is not configured");
        }

        Map<String, Object> requestBody = Map.of(
                "model", config.model(),
                "temperature", 0,
                "messages", List.of(
                        Map.of("role", "system", "content",
                                "Return only educational Markdown. Start with a short # title on its own line. Use real line breaks. Do not return JSON or wrap the whole note in a code fence."),
                        Map.of("role", "user", "content", prompt)
                )
        );

        for (int attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
            try {
                logger.info("Using Groq plain Markdown study note generation (attempt {}/{})", attempt, MAX_ATTEMPTS);
                JsonNode response = restClient.post()
                        .uri(config.baseUrl() + "/chat/completions")
                        .headers(headers -> headers.setBearerAuth(config.apiKey()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(requestBody)
                        .retrieve()
                        .body(JsonNode.class);
                if (response == null) {
                    throw new AiGenerationException("Empty response from Groq");
                }
                JsonNode choice = response.path("choices").path(0);
                if (!"stop".equals(choice.path("finish_reason").asText(""))) {
                    throw new AiGenerationException("Groq generation did not complete");
                }
                String markdown = choice.path("message").path("content").asText("").strip();
                if (markdown.isBlank() || markdown.length() > 50000
                        || markdown.startsWith("{") || markdown.startsWith("```")) {
                    if (attempt < MAX_ATTEMPTS) {
                        logger.warn("Groq returned invalid Markdown on attempt {}, retrying", attempt);
                        continue;
                    }
                    throw new AiGenerationException("Invalid study note Markdown");
                }
                int newline = markdown.indexOf('\n');
                String title = "Study Notes";
                String content = markdown;
                if (newline > 0 && markdown.startsWith("# ")) {
                    title = markdown.substring(2, newline).strip();
                    content = markdown.substring(newline + 1).strip();
                }
                if (title.isBlank() || title.length() > 200 || content.isBlank()) {
                    if (attempt < MAX_ATTEMPTS) {
                        logger.warn("Groq returned invalid Markdown structure on attempt {}, retrying", attempt);
                        continue;
                    }
                    throw new AiGenerationException("Invalid study note title or content");
                }
                // Serialize locally to preserve the existing service contract.
                return objectMapper.writeValueAsString(Map.of("title", title, "content", content));
            } catch (RestClientResponseException exception) {
                int status = exception.getStatusCode().value();
                String code = extractErrorCode(exception.getResponseBodyAsString());
                logger.warn("Groq Markdown error: status={}, code={}, attempt={}/{}", status, code, attempt, MAX_ATTEMPTS);
                if (status >= 500 && status < 600 && attempt < MAX_ATTEMPTS) {
                    continue;
                }
                if (status == 429) {
                    throw new AiGenerationException("Groq provider rate limit reached");
                }
                throw new AiGenerationException("Groq API request failed (HTTP " + status + ", code: " + code + ")");
            } catch (RestClientException exception) {
                logger.error("Groq Markdown communication error: {}", exception.getClass().getSimpleName());
                if (attempt < MAX_ATTEMPTS) {
                    continue;
                }
                throw new AiGenerationException("Groq API communication failed");
            }
        }
        throw new AiGenerationException("Groq Markdown generation failed after retry");
    }

    // Shared generation logic
    private String executeGeneration(
            String prompt,
            Map<String, Object> responseFormat,
            boolean studyNote) {

        AiProperties.ProviderConfig config =
                properties.groq();

        if (config.apiKey() == null ||
                config.apiKey().isBlank()) {

            throw new AiGenerationException(
                    "Groq API key is not configured"
            );
        }

        // Only study notes use a bounded JSON-mode recovery attempt.
        int maxAttempts = studyNote ? 3 : MAX_ATTEMPTS;

        for (int attempt = 1;
             attempt <= maxAttempts;
             attempt++) {

            String currentPrompt = prompt;

            if (attempt > 1) {

                currentPrompt += """

                        IMPORTANT JSON REQUIREMENTS:
                        Return exactly one valid JSON object.
                        Follow the requested JSON structure.
                        Escape special characters correctly.
                        Escape line breaks inside JSON strings.
                        Do not include extra brackets.
                        Do not include trailing commas.
                        Do not include Markdown code fences
                        around the JSON object.
                        Check JSON syntax before responding.
                        """;
            }

            boolean recovery = studyNote && attempt == 3;
            if (recovery) {
                currentPrompt += "\nReturn exactly two string fields: title and content. "
                        + "Do not include any other fields.";
                logger.info("Using study note JSON-mode recovery");
            }

            Map<String, Object> requestBody = Map.of(
                    "model", config.model(),
                    "temperature", 0,
                    "messages", List.of(
                            Map.of(
                                    "role", "system",
                                    "content",
                                    "Return only a valid JSON object. "
                                    + "Follow the requested schema."
                            ),
                            Map.of(
                                    "role", "user",
                                    "content", currentPrompt
                            )
                    ),
                    "response_format", recovery
                            ? Map.of("type", "json_object")
                            : responseFormat
            );

            try {

                logger.info(
                        "Groq generation attempt {}/{}",
                        attempt,
                        maxAttempts
                );

                JsonNode response = restClient.post()
                        .uri(config.baseUrl()
                                + "/chat/completions")
                        .headers(headers ->
                                headers.setBearerAuth(
                                        config.apiKey()
                                )
                        )
                        .contentType(
                                MediaType.APPLICATION_JSON
                        )
                        .body(requestBody)
                        .retrieve()
                        .body(JsonNode.class);

                if (response == null) {

                    throw new AiGenerationException(
                            "Empty response from Groq"
                    );
                }

                JsonNode choice = response
                        .path("choices")
                        .path(0);

                String finishReason = choice
                        .path("finish_reason")
                        .asText("");

                if (!"stop".equals(finishReason)) {

                    throw new AiGenerationException(
                            "Groq generation did not complete"
                    );
                }

                String content = choice
                        .path("message")
                        .path("content")
                        .asText("");

                if (content.isBlank()) {

                    throw new AiGenerationException(
                            "Groq returned empty content"
                    );
                }

                if (!isValidJsonObject(content) ||
                        (studyNote && !isValidStudyNote(content))) {

                    logger.warn(
                            "Groq returned invalid JSON"
                    );

                    if (attempt < maxAttempts) {
                        continue;
                    }

                    throw new AiGenerationException(
                            "Groq returned invalid JSON after retry"
                    );
                }

                logger.info(
                        "Groq generation successful on attempt {}",
                        attempt
                );

                return content;

            } catch (RestClientResponseException exception) {

                int statusCode =
                        exception.getStatusCode().value();

                String responseBody =
                        exception.getResponseBodyAsString();

                String errorCode =
                        extractErrorCode(responseBody);


                logger.warn(
                "Groq API error: status={}, code={}, attempt={}/{}",
                statusCode,
                errorCode,
                attempt,
                maxAttempts
        );

                if (((statusCode == 400 &&
                        "json_validate_failed".equals(errorCode)) ||
                        (statusCode >= 500 && statusCode < 600)) &&
                        attempt < maxAttempts) {

                    logger.warn(
                            "Retrying Groq generation after status={} code={}",
                            statusCode,
                            errorCode
                    );

                    continue;
                }

                if (statusCode == 429) {
                    throw new AiGenerationException(
                            "Groq provider rate limit reached"
                    );
                }

                throw new AiGenerationException(
                        "Groq API request failed (HTTP "
                                + statusCode
                                + ", code: "
                                + errorCode
                                + ")"
                );

            } catch (RestClientException exception) {

                logger.error(
                        "Groq communication error: {}",
                        exception.getClass().getSimpleName()
                );

                throw new AiGenerationException(
                        "Groq API communication failed"
                );
            }
        }

        throw new AiGenerationException(
                "Groq generation failed after retry"
        );
    }

    // Validate JSON syntax
    private boolean isValidJsonObject(String content) {

        try {

            JsonNode json = objectMapper.reader()
                    .with(
                            DeserializationFeature
                                    .FAIL_ON_TRAILING_TOKENS
                    )
                    .readTree(content);

            return json != null && json.isObject();

        } catch (Exception exception) {

            return false;
        }
    }

    // Enforce the study note schema even when Groq uses JSON mode.
    private boolean isValidStudyNote(String content) {
        try {
            JsonNode note = objectMapper.readTree(content);
            JsonNode title = note.path("title");
            JsonNode body = note.path("content");
            return note.isObject() && note.size() == 2
                    && title.isTextual() && body.isTextual()
                    && !title.asText().isBlank()
                    && title.asText().length() <= 200
                    && !body.asText().isBlank()
                    && body.asText().length() <= 50000;
        } catch (Exception exception) {
            return false;
        }
    }

    // Extract safe provider error code
    private String extractErrorCode(String responseBody) {

        try {

            String code = objectMapper
                    .readTree(responseBody)
                    .path("error")
                    .path("code")
                    .asText("unknown");

            if (code.matches("[a-zA-Z0-9_-]{1,80}")) {
                return code;
            }

            return "unknown";

        } catch (Exception exception) {

            return "unknown";
        }
    }
}
