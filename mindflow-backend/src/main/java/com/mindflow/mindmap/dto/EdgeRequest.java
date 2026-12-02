package com.mindflow.mindmap.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record EdgeRequest(

        @NotBlank(message = "Source node is required")
        @Size(max = 100)
        String source,

        @NotBlank(message = "Target node is required")
        @Size(max = 100)
        String target,

        @Size(max = 200)
        String label

) {
}