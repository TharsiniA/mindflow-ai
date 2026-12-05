package com.mindflow.notes.dto;

import java.time.LocalDateTime;

public record StudyNoteResponse(
        Long id,
        String topic,
        String title,
        String content,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        Long mindMapId,
        Long nodeId
) {}