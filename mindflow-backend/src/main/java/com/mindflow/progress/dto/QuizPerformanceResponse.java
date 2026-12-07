package com.mindflow.progress.dto;

import java.time.LocalDateTime;

public record QuizPerformanceResponse(

        Long attemptId,
        Long quizId,
        String quizTitle,
        String difficulty,
        int score,
        int totalQuestions,
        double percentage,
        LocalDateTime submittedAt

) {
}