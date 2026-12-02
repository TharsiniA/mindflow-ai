package com.mindflow.mindmap.dto;

public record NodeResponse(

        Long id,
        String label,
        double positionX,
        double positionY

) {
}