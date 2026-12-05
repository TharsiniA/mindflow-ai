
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
                Map.of("type", "json_object")
        );
    }

    // Strict Structured Outputs
    @Override
    public String generateJson(
            String prompt,
            AiResponseSchema responseSchema) {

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
                responseFormat
        );
    }

    // Shared generation logic
    private String executeGeneration(
            String prompt,
            Map<String, Object> responseFormat) {

        AiProperties.ProviderConfig config =
                properties.groq();

        if (config.apiKey() == null ||
                config.apiKey().isBlank()) {

            throw new AiGenerationException(
                    "Groq API key is not configured"
            );
        }

        for (int attempt = 1;
             attempt <= MAX_ATTEMPTS;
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
                    "response_format", responseFormat
            );

            try {

                logger.info(
                        "Groq generation attempt {}/{}",
                        attempt,
                        MAX_ATTEMPTS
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

                if (!isValidJsonObject(content)) {

                    logger.warn(
                            "Groq returned invalid JSON"
                    );

                    if (attempt < MAX_ATTEMPTS) {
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

                String errorMessage =
                        extractSafeErrorMessage(responseBody);

                String failedGeneration =
                        extractFailedGeneration(responseBody);

                logger.warn(
                        "Groq API error: status={}, code={}, "
                        + "message={}, failedGeneration={}, attempt={}/{}",
                        statusCode,
                        errorCode,
                        errorMessage,
                        failedGeneration,
                        attempt,
                        MAX_ATTEMPTS
                );

                if (statusCode == 400 &&
                        "json_validate_failed".equals(errorCode) &&
                        attempt < MAX_ATTEMPTS) {

                    logger.warn(
                            "Retrying Groq generation due to invalid JSON"
                    );

                    continue;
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

    // Extract a safe, limited provider error message
    private String extractSafeErrorMessage(String responseBody) {

        try {

            String message = objectMapper
                    .readTree(responseBody)
                    .path("error")
                    .path("message")
                    .asText("No detailed message");

            message = message
                    .replaceAll("[\\r\\n\\t]+", " ")
                    .trim();

            if (message.length() > 500) {
                message = message.substring(0, 500);
            }

            return message;

        } catch (Exception exception) {

            return "Unable to parse provider error message";
        }
    }

    // Extract failed generation details for debugging
    private String extractFailedGeneration(String responseBody) {

        try {

            JsonNode failedGeneration = objectMapper
                    .readTree(responseBody)
                    .path("error")
                    .path("failed_generation");

            if (failedGeneration.isMissingNode()
                    || failedGeneration.isNull()) {

                return "Not provided by Groq";
            }

            String value = failedGeneration.asText("");

            value = value
                    .replaceAll("[\\r\\n\\t]+", " ")
                    .trim();

            if (value.length() > 300) {
                value = value.substring(0, 300);
            }

            return value.isBlank()
                    ? "Not provided by Groq"
                    : value;

        } catch (Exception exception) {

            return "Unable to parse failed generation";
        }
    }
}
