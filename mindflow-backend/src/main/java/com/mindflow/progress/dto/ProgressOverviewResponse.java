package com.mindflow.progress.dto;

public record ProgressOverviewResponse(

        long totalMindMaps,
        long totalStudyNotes,
        long totalQuizzes,
        long completedQuizzes,
        long totalQuizAttempts,
        long totalQuestionsAnswered,
        long totalCorrectAnswers,
        double averageScore,
        double bestScore,
        double accuracy

) {
}