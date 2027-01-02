package com.mindflow.ai.dto;

import java.util.List;

public record ConceptExpansion(String explanation, String example, List<Child> children) {
    public record Child(String label, String relationship) {}
}
