package com.mindflow.ai.provider;

import com.mindflow.ai.schema.AiResponseSchema;
import com.mindflow.ai.exception.AiGenerationException;

public interface AiProvider {

    String getName();

    // Existing JSON generation
    String generateJson(String prompt);

    // Schema-based structured generation
    default String generateJson(
            String prompt,
            AiResponseSchema responseSchema
    ) {
        throw new AiGenerationException(
                getName() + " does not support structured outputs"
        );
    }
}