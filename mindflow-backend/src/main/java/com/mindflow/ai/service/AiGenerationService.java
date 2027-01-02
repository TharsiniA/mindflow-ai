package com.mindflow.ai.service;

import com.mindflow.ai.config.AiProperties;
import com.mindflow.ai.exception.AiGenerationException;
import com.mindflow.ai.provider.AiProvider;
import com.mindflow.ai.schema.AiResponseSchema;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;

@Service
public class AiGenerationService {
    private static final Logger logger = LoggerFactory.getLogger(AiGenerationService.class);
    private final List<AiProvider> providers;
    private final AiProperties properties;

    public AiGenerationService(List<AiProvider> providers, AiProperties properties) {
        this.providers = providers;
        this.properties = properties;
    }

    public String generateJson(String prompt) {
        return execute(prompt, null);
    }

    public String generateJson(String prompt, AiResponseSchema schema) {
        if (schema == null) throw new IllegalArgumentException("Response schema is required");
        return execute(prompt, schema);
    }

    private boolean hasKey(AiProperties.ProviderConfig config) {
        return config != null && config.apiKey() != null && !config.apiKey().isBlank();
    }

    private String execute(String prompt, AiResponseSchema schema) {
        String configured = properties.provider().toLowerCase(Locale.ROOT);
        String primary = configured.equals("auto")
                ? (hasKey(properties.gemini()) ? "gemini" : "groq") : configured;
        // Advanced concept requests may use Pro only when the optional bean is enabled.
        if (configured.equals("auto") && schema != null && schema.name().equals("concept_expansion")
                && hasKey(properties.gemini())
                && providers.stream().anyMatch(p -> p.getName().equals("gemini-pro"))) {
            primary = "gemini-pro";
        }
        LinkedHashSet<String> order = new LinkedHashSet<>();
        order.add(primary);
        if (properties.fallbackEnabled()) {
            if (hasKey(properties.gemini())) order.add("gemini");
            if (hasKey(properties.groq())) order.add("groq");
        }
        AiGenerationException last = null;
        for (String name : order) {
            AiProvider provider = providers.stream().filter(p -> p.getName().equalsIgnoreCase(name))
                    .findFirst().orElse(null);
            if (provider == null) {
                if (name.equals(primary)) throw new AiGenerationException("Configured AI provider not found");
                continue;
            }
            try {
                logger.info("Using AI provider: {}", name);
                return schema == null ? provider.generateJson(prompt) : provider.generateJson(prompt, schema);
            } catch (AiGenerationException e) {
                last = e;
                logger.warn("AI provider failed: {}", name);
            }
        }
        throw last == null ? new AiGenerationException("No AI provider available") : last;
    }
}
