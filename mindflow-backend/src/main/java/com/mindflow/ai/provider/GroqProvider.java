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
public class GroqProvider implements AiProvider {

    private final RestClient restClient;
    private final AiProperties properties;

    public GroqProvider(
            RestClient aiRestClient,
            AiProperties properties) {

        this.restClient = aiRestClient;
        this.properties = properties;
    }

    @Override
    public String getName() {
        return "groq";
    }

    @Override
    public String generateJson(String prompt) {

        AiProperties.ProviderConfig config =
                properties.groq();

        if (config.apiKey() == null ||
                config.apiKey().isBlank()) {

            throw new AiGenerationException(
                    "Groq API key is not configured");
        }

        Map<String, Object> requestBody = Map.of(
                "model", config.model(),
                "messages", List.of(
                        Map.of(
                                "role", "system",
                                "content",
                                "Return only a valid JSON object."
                        ),
                        Map.of(
                                "role", "user",
                                "content", prompt
                        )
                ),
                "response_format", Map.of(
                        "type", "json_object"
                )
        );

        try {

            JsonNode response = restClient.post()
                    .uri(config.baseUrl() + "/chat/completions")
                    .headers(headers ->
                            headers.setBearerAuth(config.apiKey()))
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(requestBody)
                    .retrieve()
                    .body(JsonNode.class);

            if (response == null) {
                throw new AiGenerationException(
                        "Empty response from Groq");
            }

            JsonNode choice = response
                    .path("choices")
                    .path(0);

            String finishReason = choice
                    .path("finish_reason")
                    .asText("");

            if (!"stop".equals(finishReason)) {
                throw new AiGenerationException(
                        "Groq generation did not complete");
            }

            String content = choice
                    .path("message")
                    .path("content")
                    .asText("");

            if (content.isBlank()) {
                throw new AiGenerationException(
                        "Groq returned empty content");
            }

            return content;

        } catch (RestClientException exception) {

            throw new AiGenerationException(
                    "Groq API request failed");
        }
    }
}