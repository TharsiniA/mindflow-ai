
package com.mindflow.quiz.dto;

import com.mindflow.quiz.entity.Quiz;
import java.time.LocalDateTime;
import java.util.List;

public class QuizResponse {

    private Long id;
    private String title;
    private String description;
    private Quiz.SourceType sourceType;
    private Quiz.Difficulty difficulty;
    private Integer totalQuestions;
    private LocalDateTime createdAt;
    private List<QuizQuestionResponse> questions;

    public QuizResponse() {
    }

    public QuizResponse(
            Long id,
            String title,
            String description,
            Quiz.SourceType sourceType,
            Quiz.Difficulty difficulty,
            Integer totalQuestions,
            LocalDateTime createdAt,
            List<QuizQuestionResponse> questions
    ) {
        this.id = id;
        this.title = title;
        this.description = description;
        this.sourceType = sourceType;
        this.difficulty = difficulty;
        this.totalQuestions = totalQuestions;
        this.createdAt = createdAt;
        this.questions = questions;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public Quiz.SourceType getSourceType() {
        return sourceType;
    }

    public void setSourceType(Quiz.SourceType sourceType) {
        this.sourceType = sourceType;
    }

    public Quiz.Difficulty getDifficulty() {
        return difficulty;
    }

    public void setDifficulty(Quiz.Difficulty difficulty) {
        this.difficulty = difficulty;
    }

    public Integer getTotalQuestions() {
        return totalQuestions;
    }

    public void setTotalQuestions(Integer totalQuestions) {
        this.totalQuestions = totalQuestions;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public List<QuizQuestionResponse> getQuestions() {
        return questions;
    }

    public void setQuestions(List<QuizQuestionResponse> questions) {
        this.questions = questions;
    }
}
