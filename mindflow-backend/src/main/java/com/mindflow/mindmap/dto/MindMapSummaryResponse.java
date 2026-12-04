package com.mindflow.mindmap.dto;

import java.time.LocalDateTime;

public record MindMapSummaryResponse(

        Long id,
        String title,
        String description,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        Long version

) {
}