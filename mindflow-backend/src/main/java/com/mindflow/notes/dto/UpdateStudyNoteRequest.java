package com.mindflow.notes.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UpdateStudyNoteRequest(

        @NotBlank(message = "Title is required")
        @Size(max = 200, message = "Title is too long")
        String title,

        @NotBlank(message = "Content is required")
        @Size(max = 50000, message = "Content is too long")
        String content

) {}