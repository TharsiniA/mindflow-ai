
package com.mindflow.ai.schema;

import java.util.List;
import java.util.Map;

public final class AiSchemas {

    private AiSchemas() {
    }

    // Study Note JSON Schema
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

    // Mind Map JSON Schema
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
                                                    "additionalProperties", false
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
                                                    "additionalProperties", false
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

    // Quiz JSON Schema
    public static final AiResponseSchema QUIZ =
            new AiResponseSchema(
                    "quiz",
                    Map.of(
                            "type", "object",
                            "properties", Map.of(

                                    "title", stringType(),

                                    "description", stringType(),

                                    "questions", Map.of(
                                            "type", "array",
                                            "items", Map.of(
                                                    "type", "object",
                                                    "properties", Map.of(

                                                            "questionText", stringType(),

                                                            "options", Map.of(
                                                                    "type", "array",
                                                                    "items", Map.of(
                                                                            "type", "object",
                                                                            "properties", Map.of(
                                                                                    "optionLabel", stringType(),
                                                                                    "optionText", stringType(),
                                                                                    "correct", Map.of(
                                                                                            "type", "boolean"
                                                                                    )
                                                                            ),
                                                                            "required", List.of(
                                                                                    "optionLabel",
                                                                                    "optionText",
                                                                                    "correct"
                                                                            ),
                                                                            "additionalProperties", false
                                                                    )
                                                            )
                                                    ),

                                                    "required", List.of(
                                                            "questionText",
                                                            "options"
                                                    ),

                                                    "additionalProperties", false
                                            )
                                    )
                            ),

                            "required", List.of(
                                    "title",
                                    "description",
                                    "questions"
                            ),

                            "additionalProperties", false
                    )
            );

    public static final AiResponseSchema CONCEPT_EXPANSION = new AiResponseSchema(
            "concept_expansion",
            Map.of("type", "object",
                    "properties", Map.of(
                            "explanation", stringType(),
                            "example", stringType(),
                            "children", Map.of("type", "array", "items", Map.of(
                                    "type", "object",
                                    "properties", Map.of("label", stringType(), "relationship", stringType()),
                                    "required", List.of("label", "relationship"),
                                    "additionalProperties", false))),
                    "required", List.of("explanation", "example", "children"),
                    "additionalProperties", false));

    // Common String Type
    private static Map<String, Object> stringType() {
        return Map.of("type", "string");
    }
}
