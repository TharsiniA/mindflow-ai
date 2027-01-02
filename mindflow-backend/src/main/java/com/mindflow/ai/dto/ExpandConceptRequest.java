package com.mindflow.ai.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

public record ExpandConceptRequest(@NotNull @PositiveOrZero Long expectedVersion) {}
