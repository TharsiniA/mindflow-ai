package com.mindflow.ai.provider;

import com.mindflow.ai.config.AiProperties;
import com.mindflow.ai.exception.AiGenerationException;
import com.mindflow.ai.schema.AiResponseSchema;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Component
public class GeminiProvider implements AiProvider {

    private static final Logger logger = LoggerFactory.getLogger(GeminiProvider.class);
    private final RestClient restClient;
    private final AiProperties.ProviderConfig config;
    private final ObjectMapper mapper;
    private final String name;

    @Autowired
    public GeminiProvider(RestClient aiRestClient, AiProperties properties, ObjectMapper mapper) {
        this(aiRestClient, properties.gemini(), mapper, "gemini");
    }

    public GeminiProvider(RestClient restClient, AiProperties.ProviderConfig config,
                          ObjectMapper mapper, String name) {
        this.restClient = restClient;
        this.config = config;
        this.mapper = mapper;
        this.name = name;
    }

    @Override
    public String getName() { return name; }

    @Override
    public String generateJson(String prompt) {
        return generate(prompt, null);
    }

    @Override
    public String generateJson(String prompt, AiResponseSchema schema) {
        return generate(prompt, schema);
    }

    private String generate(String prompt, AiResponseSchema schema) {
        if (config == null || config.apiKey() == null || config.apiKey().isBlank()) {
            throw new AiGenerationException("Gemini API key is not configured");
        }
        boolean note = schema != null && "study_note".equals(schema.name());
        Map<String, Object> generationConfig = new HashMap<>();
        generationConfig.put("maxOutputTokens", 8192);
        if (!note) {
            generationConfig.put("responseMimeType", "application/json");
            if (schema != null) generationConfig.put("responseJsonSchema", schema.schema());
        }
        Map<String, Object> body = Map.of(
                "contents", List.of(Map.of("parts", List.of(Map.of("text", prompt)))),
                "generationConfig", generationConfig
        );
        try {
            logger.info("Gemini generation: provider={}, model={}", name, config.model());
            JsonNode response = restClient.post()
                    .uri(config.baseUrl() + "/models/{model}:generateContent", config.model())
                    .header("x-goog-api-key", config.apiKey())
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body).retrieve().body(JsonNode.class);
            if (response == null) throw new AiGenerationException("Empty Gemini response");
            JsonNode candidate = response.path("candidates").path(0);
            if (!"STOP".equals(candidate.path("finishReason").asText(""))) {
                throw new AiGenerationException("Gemini generation did not complete");
            }
            StringBuilder content = new StringBuilder();
            for (JsonNode part : candidate.path("content").path("parts")) {
                if (!part.path("thought").asBoolean(false)) content.append(part.path("text").asText(""));
            }
            String result = content.toString().strip();
            if (result.isBlank() || result.length() > 100000) {
                throw new AiGenerationException("Invalid Gemini response length");
            }
            if (note) {
                int newline = result.indexOf('\n');
                if (!result.startsWith("# ") || newline < 0 || result.length() > 50000) {
                    throw new AiGenerationException("Invalid study note Markdown");
                }
                String title = result.substring(2, newline).strip();
                String markdown = result.substring(newline + 1).strip();
                if (title.isBlank() || title.length() > 200 || markdown.isBlank()) {
                    throw new AiGenerationException("Invalid study note title or content");
                }
                return mapper.writeValueAsString(Map.of("title", title, "content", markdown));
            }
            if (!mapper.reader().with(DeserializationFeature.FAIL_ON_TRAILING_TOKENS)
                    .readTree(result).isObject()) {
                throw new AiGenerationException("Gemini response is not a JSON object");
            }
            return result;
        } catch (RestClientResponseException e) {
            int status = e.getStatusCode().value();
            logger.warn("Gemini API failed: provider={}, status={}", name, status);
            throw new AiGenerationException("Gemini API request failed (HTTP " + status + ")");
        } catch (RestClientException e) {
            logger.warn("Gemini communication failed: {}", e.getClass().getSimpleName());
            throw new AiGenerationException("Gemini communication failed");
        } catch (tools.jackson.core.JacksonException e) {
            throw new AiGenerationException("Gemini returned invalid JSON");
        }
    }
}
