package com.mindflow.ai.dto;

import java.util.List;

public record GeneratedMindMap(

        String title,
        String description,
        List<GeneratedNode> nodes,
        List<GeneratedEdge> edges

) {
}