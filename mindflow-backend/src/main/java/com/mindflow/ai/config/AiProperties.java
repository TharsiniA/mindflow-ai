package com.mindflow.ai.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.ai")
public record AiProperties(
        String provider,
        boolean fallbackEnabled,
        int timeoutSeconds,
        ProviderConfig gemini,
        ProviderConfig groq
) {
    public record ProviderConfig(
            String apiKey,
            String baseUrl,
            String model
    ) {
    }
}