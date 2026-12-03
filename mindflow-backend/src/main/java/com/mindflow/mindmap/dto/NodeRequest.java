package com.mindflow.mindmap.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record NodeRequest(

        @NotBlank(message = "Node ID is required")
        @Size(max = 100)
        String clientId,

        @NotBlank(message = "Node label is required")
        @Size(max = 500)
        String label,

        @NotNull(message = "Position X is required")
        Double positionX,

        @NotNull(message = "Position Y is required")
        Double positionY,

        @Positive(message = "Database node ID must be positive")
        Long id

) {

    // Constructor for newly generated nodes
    public NodeRequest(
            String clientId,
            String label,
            Double positionX,
            Double positionY) {

        this(clientId, label, positionX, positionY, null);
    }
}
