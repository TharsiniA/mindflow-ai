package com.mindflow.notes.dto;

public record NodeStudyContext(
        Long userId,
        Long mindMapId,
        Long nodeId,
        String mindMapTitle,
        String mindMapDescription,
        String nodeLabel
) {}