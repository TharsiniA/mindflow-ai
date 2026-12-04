package com.mindflow.mindmap.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import java.util.List;

public record SaveGraphRequest(

        @NotNull(message = "Nodes are required")
        @Size(max = 200)
        List<@NotNull @Valid NodeRequest> nodes,

        @NotNull(message = "Edges are required")
        @Size(max = 500)
        List<@NotNull @Valid EdgeRequest> edges,

        @NotNull(message = "Expected version is required")
        @PositiveOrZero(message = "Version must not be negative")
        Long expectedVersion

) {

    // Constructor for internally generated AI graphs
    public SaveGraphRequest(
            List<NodeRequest> nodes,
            List<EdgeRequest> edges) {

        this(nodes, edges, null);
    }
}