package com.mindflow.ai.schema;

import java.util.Map;

public record AiResponseSchema(
        String name,
        Map<String, Object> schema
) {}