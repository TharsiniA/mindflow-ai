package com.mindflow.ai.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record GenerateMindMapRequest(

        @NotBlank(message = "Topic is required")
        @Size(max = 500, message = "Topic is too long")
        String topic

) {
}