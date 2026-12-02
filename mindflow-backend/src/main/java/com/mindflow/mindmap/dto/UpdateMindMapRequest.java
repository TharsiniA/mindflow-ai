package com.mindflow.mindmap.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UpdateMindMapRequest(

        @NotBlank(message = "Title is required")
        @Size(max = 200,
              message = "Title must not exceed 200 characters")
        String title,

        @Size(max = 5000,
              message = "Description is too long")
        String description

) {
}