package com.mindflow.mindmap.dto;

import java.time.LocalDateTime;
import java.util.List;

public record MindMapResponse(

        Long id,
        String title,
        String description,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        List<NodeResponse> nodes,
        List<EdgeResponse> edges

) {
}