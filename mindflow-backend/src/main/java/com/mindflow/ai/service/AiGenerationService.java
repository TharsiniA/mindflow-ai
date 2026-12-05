package com.mindflow.ai.service;

import com.mindflow.ai.config.AiProperties;
import com.mindflow.ai.exception.AiGenerationException;
import com.mindflow.ai.provider.AiProvider;
import com.mindflow.ai.schema.AiResponseSchema;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class AiGenerationService {

    private static final Logger logger =
            LoggerFactory.getLogger(AiGenerationService.class);

    private final List<AiProvider> providers;
    private final AiProperties properties;

    public AiGenerationService(
            List<AiProvider> providers,
            AiProperties properties) {

        this.providers = providers;
        this.properties = properties;
    }

    // Existing JSON mode
    public String generateJson(String prompt) {

        return executeGeneration(prompt, null);
    }

    // Structured Outputs mode
    public String generateJson(
            String prompt,
            AiResponseSchema responseSchema) {

        if (responseSchema == null) {
            throw new IllegalArgumentException(
                    "Response schema is required"
            );
        }

        return executeGeneration(
                prompt,
                responseSchema
        );
    }

    // Shared provider selection and fallback logic
    private String executeGeneration(
            String prompt,
            AiResponseSchema responseSchema) {

        AiProvider primaryProvider = providers.stream()
                .filter(provider ->
                        provider.getName().equalsIgnoreCase(
                                properties.provider()))
                .findFirst()
                .orElseThrow(() ->
                        new AiGenerationException(
                                "Configured AI provider not found"));

        try {

            logger.info(
                    "Using AI provider: {}",
                    primaryProvider.getName()
            );

            return generateWithProvider(
                    primaryProvider,
                    prompt,
                    responseSchema
            );

        } catch (AiGenerationException exception) {

            logger.warn(
                    "Primary AI provider failed: {}",
                    primaryProvider.getName()
            );

            if (!properties.fallbackEnabled()) {
                throw exception;
            }

            for (AiProvider fallbackProvider : providers) {

                if (fallbackProvider.getName().equalsIgnoreCase(
                        primaryProvider.getName())) {
                    continue;
                }

                try {

                    logger.info(
                            "Using fallback AI provider: {}",
                            fallbackProvider.getName()
                    );

                    return generateWithProvider(
                            fallbackProvider,
                            prompt,
                            responseSchema
                    );

                } catch (AiGenerationException fallbackException) {

                    logger.warn(
                            "Fallback AI provider failed: {}",
                            fallbackProvider.getName()
                    );
                }
            }

            throw new AiGenerationException(
                    "All AI providers failed"
            );
        }
    }

    // Select generation mode
    private String generateWithProvider(
            AiProvider provider,
            String prompt,
            AiResponseSchema responseSchema) {

        if (responseSchema == null) {

            return provider.generateJson(prompt);
        }

        return provider.generateJson(
                prompt,
                responseSchema
        );
    }
}