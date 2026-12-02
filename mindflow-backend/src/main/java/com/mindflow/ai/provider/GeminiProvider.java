package com.mindflow.ai.provider;

import com.mindflow.ai.config.AiProperties;
import com.mindflow.ai.exception.AiGenerationException;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import tools.jackson.databind.JsonNode;

import java.util.List;
import java.util.Map;

@Component
public class GeminiProvider implements AiProvider {

    private final RestClient restClient;
    private final AiProperties properties;

    public GeminiProvider(
            RestClient aiRestClient,
            AiProperties properties) {

        this.restClient = aiRestClient;
        this.properties = properties;
    }

    @Override
    public String getName() {
        return "gemini";
    }

    @Override
    public String generateJson(String prompt) {

        AiProperties.ProviderConfig config =
                properties.gemini();

        if (config.apiKey() == null ||
                config.apiKey().isBlank()) {

            throw new AiGenerationException(
                    "Gemini API key is not configured");
        }

        Map<String, Object> requestBody = Map.of(
                "contents", List.of(
                        Map.of(
                                "parts", List.of(
                                        Map.of("text", prompt)
                                )
                        )
                ),
                "generationConfig", Map.of(
                        "responseMimeType", "application/json"
                )
        );

        try {

            JsonNode response = restClient.post()
                    .uri(config.baseUrl()
                                    + "/models/{model}:generateContent",
                            config.model())
                    .header("x-goog-api-key", config.apiKey())
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(requestBody)
                    .retrieve()
                    .body(JsonNode.class);

            if (response == null) {
                throw new AiGenerationException(
                        "Empty response from Gemini");
            }

            JsonNode candidate = response
                    .path("candidates")
                    .path(0);

            if (!"STOP".equals(
                    candidate.path("finishReason").asText(""))) {

                throw new AiGenerationException(
                        "Gemini generation did not complete");
            }

            JsonNode parts = candidate
                    .path("content")
                    .path("parts");

            StringBuilder content = new StringBuilder();

            for (JsonNode part : parts) {

                if (!part.path("thought").asBoolean(false)) {
                    content.append(
                            part.path("text").asText(""));
                }
            }

            if (content.toString().isBlank()) {
                throw new AiGenerationException(
                        "Gemini returned empty content");
            }

            return content.toString();

        } catch (RestClientException exception) {

            throw new AiGenerationException(
                    "Gemini API request failed");
        }
    }
}