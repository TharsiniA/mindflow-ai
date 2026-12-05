package com.mindflow.notes.dto;

import java.time.LocalDateTime;

public record StudyNoteSummaryResponse(
        Long id,
        String topic,
        String title,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        Long mindMapId,
        Long nodeId
) {}