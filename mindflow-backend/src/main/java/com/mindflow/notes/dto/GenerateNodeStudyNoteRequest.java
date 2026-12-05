package com.mindflow.notes.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record GenerateNodeStudyNoteRequest(

        @NotNull(message = "Mind map ID is required")
        @Positive(message = "Mind map ID must be positive")
        Long mindMapId,

        @NotNull(message = "Node ID is required")
        @Positive(message = "Node ID must be positive")
        Long nodeId

) {
}