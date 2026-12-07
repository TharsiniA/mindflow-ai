
package com.mindflow.quiz.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import java.util.List;

public class SubmitQuizRequest {

    @NotEmpty(message = "Answers cannot be empty")
    @Valid
    private List<AnswerRequest> answers;

    public SubmitQuizRequest() {
    }

    public List<AnswerRequest> getAnswers() {
        return answers;
    }

    public void setAnswers(List<AnswerRequest> answers) {
        this.answers = answers;
    }

    public static class AnswerRequest {

        @NotNull(message = "Question ID is required")
        @Positive(message = "Question ID must be positive")
        private Long questionId;

        @NotNull(message = "Selected option ID is required")
        @Positive(message = "Selected option ID must be positive")
        private Long selectedOptionId;

        public AnswerRequest() {
        }

        public Long getQuestionId() {
            return questionId;
        }

        public void setQuestionId(Long questionId) {
            this.questionId = questionId;
        }

        public Long getSelectedOptionId() {
            return selectedOptionId;
        }

        public void setSelectedOptionId(Long selectedOptionId) {
            this.selectedOptionId = selectedOptionId;
        }
    }
}
