package com.mindflow.ai.service;

import com.mindflow.ai.config.AiProperties;
import com.mindflow.ai.exception.AiGenerationException;
import com.mindflow.ai.provider.AiProvider;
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

    public String generateJson(String prompt) {

        AiProvider primaryProvider = providers.stream()
                .filter(provider ->
                        provider.getName().equalsIgnoreCase(
                                properties.provider()))
                .findFirst()
                .orElseThrow(() ->
                        new AiGenerationException(
                                "Configured AI provider not found"));

        try {

            logger.info("Using AI provider: {}",
                    primaryProvider.getName());

            return primaryProvider.generateJson(prompt);

        } catch (AiGenerationException exception) {

            logger.warn("Primary AI provider failed: {}",
                    primaryProvider.getName());

            if (!properties.fallbackEnabled()) {
                throw exception;
            }

            for (AiProvider fallbackProvider : providers) {

                if (fallbackProvider.getName().equalsIgnoreCase(
                        primaryProvider.getName())) {
                    continue;
                }

                try {

                    logger.info("Using fallback AI provider: {}",
                            fallbackProvider.getName());

                    return fallbackProvider.generateJson(prompt);

                } catch (AiGenerationException fallbackException) {

                    logger.warn("Fallback AI provider failed: {}",
                            fallbackProvider.getName());
                }
            }

            throw new AiGenerationException(
                    "All AI providers failed");
        }
    }
}