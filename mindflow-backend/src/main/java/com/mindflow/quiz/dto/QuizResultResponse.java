
package com.mindflow.quiz.dto;

import java.time.LocalDateTime;
import java.util.List;

public class QuizResultResponse {

    private Long attemptId;
    private Long quizId;
    private Integer score;
    private Integer totalQuestions;
    private Double percentage;
    private LocalDateTime submittedAt;
    private List<AnswerResult> answers;

    public QuizResultResponse() {
    }

    public Long getAttemptId() {
        return attemptId;
    }

    public void setAttemptId(Long attemptId) {
        this.attemptId = attemptId;
    }

    public Long getQuizId() {
        return quizId;
    }

    public void setQuizId(Long quizId) {
        this.quizId = quizId;
    }

    public Integer getScore() {
        return score;
    }

    public void setScore(Integer score) {
        this.score = score;
    }

    public Integer getTotalQuestions() {
        return totalQuestions;
    }

    public void setTotalQuestions(Integer totalQuestions) {
        this.totalQuestions = totalQuestions;
    }

    public Double getPercentage() {
        return percentage;
    }

    public void setPercentage(Double percentage) {
        this.percentage = percentage;
    }

    public LocalDateTime getSubmittedAt() {
        return submittedAt;
    }

    public void setSubmittedAt(LocalDateTime submittedAt) {
        this.submittedAt = submittedAt;
    }

    public List<AnswerResult> getAnswers() {
        return answers;
    }

    public void setAnswers(List<AnswerResult> answers) {
        this.answers = answers;
    }

    public static class AnswerResult {

        private Long questionId;
        private String questionText;
        private Long selectedOptionId;
        private String selectedOptionText;
        private Long correctOptionId;
        private String correctOptionText;
        private boolean correct;

        public AnswerResult() {
        }

        public Long getQuestionId() {
            return questionId;
        }

        public void setQuestionId(Long questionId) {
            this.questionId = questionId;
        }

        public String getQuestionText() {
            return questionText;
        }

        public void setQuestionText(String questionText) {
            this.questionText = questionText;
        }

        public Long getSelectedOptionId() {
            return selectedOptionId;
        }

        public void setSelectedOptionId(Long selectedOptionId) {
            this.selectedOptionId = selectedOptionId;
        }

        public String getSelectedOptionText() {
            return selectedOptionText;
        }

        public void setSelectedOptionText(String selectedOptionText) {
            this.selectedOptionText = selectedOptionText;
        }

        public Long getCorrectOptionId() {
            return correctOptionId;
        }

        public void setCorrectOptionId(Long correctOptionId) {
            this.correctOptionId = correctOptionId;
        }

        public String getCorrectOptionText() {
            return correctOptionText;
        }

        public void setCorrectOptionText(String correctOptionText) {
            this.correctOptionText = correctOptionText;
        }

        public boolean isCorrect() {
            return correct;
        }

        public void setCorrect(boolean correct) {
            this.correct = correct;
        }
    }
}
