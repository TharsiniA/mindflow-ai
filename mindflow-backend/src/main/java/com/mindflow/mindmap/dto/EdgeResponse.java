package com.mindflow.mindmap.dto;

public record EdgeResponse(

        Long id,
        Long sourceNodeId,
        Long targetNodeId,
        String label

) {
}