package com.mindflow.ai.schema;

import java.util.List;
import java.util.Map;

public final class AiSchemas {

    private AiSchemas() {
    }

    public static final AiResponseSchema STUDY_NOTE =
            new AiResponseSchema(
                    "study_note",
                    Map.of(
                            "type", "object",
                            "properties", Map.of(
                                    "title", stringType(),
                                    "content", stringType()
                            ),
                            "required", List.of(
                                    "title",
                                    "content"
                            ),
                            "additionalProperties", false
                    )
            );

    public static final AiResponseSchema MIND_MAP =
            new AiResponseSchema(
                    "mind_map",
                    Map.of(
                            "type", "object",
                            "properties", Map.of(

                                    "title", stringType(),

                                    "description", stringType(),

                                    "nodes", Map.of(
                                            "type", "array",
                                            "items", Map.of(
                                                    "type", "object",
                                                    "properties", Map.of(
                                                            "id", stringType(),
                                                            "label", stringType()
                                                    ),
                                                    "required", List.of(
                                                            "id",
                                                            "label"
                                                    ),
                                                    "additionalProperties",
                                                    false
                                            )
                                    ),

                                    "edges", Map.of(
                                            "type", "array",
                                            "items", Map.of(
                                                    "type", "object",
                                                    "properties", Map.of(
                                                            "source", stringType(),
                                                            "target", stringType(),
                                                            "label", stringType()
                                                    ),
                                                    "required", List.of(
                                                            "source",
                                                            "target",
                                                            "label"
                                                    ),
                                                    "additionalProperties",
                                                    false
                                            )
                                    )
                            ),

                            "required", List.of(
                                    "title",
                                    "description",
                                    "nodes",
                                    "edges"
                            ),

                            "additionalProperties", false
                    )
            );

    private static Map<String, Object> stringType() {
        return Map.of("type", "string");
    }
}