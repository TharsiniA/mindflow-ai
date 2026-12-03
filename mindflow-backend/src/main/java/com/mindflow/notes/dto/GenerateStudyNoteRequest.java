package com.mindflow.notes.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record GenerateStudyNoteRequest(

        @NotBlank(message = "Topic is required")
        @Size(max = 500, message = "Topic is too long")
        String topic

) {}