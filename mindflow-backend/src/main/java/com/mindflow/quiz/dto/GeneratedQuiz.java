
package com.mindflow.quiz.dto;

import java.util.List;

public class GeneratedQuiz {

    private String title;
    private String description;
    private List<GeneratedQuestion> questions;

    public GeneratedQuiz() {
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

    public List<GeneratedQuestion> getQuestions() {
        return questions;
    }

    public void setQuestions(List<GeneratedQuestion> questions) {
        this.questions = questions;
    }

    public static class GeneratedQuestion {

        private String questionText;
        private List<GeneratedOption> options;

        public GeneratedQuestion() {
        }

        public String getQuestionText() {
            return questionText;
        }

        public void setQuestionText(String questionText) {
            this.questionText = questionText;
        }

        public List<GeneratedOption> getOptions() {
            return options;
        }

        public void setOptions(List<GeneratedOption> options) {
            this.options = options;
        }
    }

    public static class GeneratedOption {

        private String optionLabel;
        private String optionText;
        private boolean correct;

        public GeneratedOption() {
        }

        public String getOptionLabel() {
            return optionLabel;
        }

        public void setOptionLabel(String optionLabel) {
            this.optionLabel = optionLabel;
        }

        public String getOptionText() {
            return optionText;
        }

        public void setOptionText(String optionText) {
            this.optionText = optionText;
        }

        public boolean isCorrect() {
            return correct;
        }

        public void setCorrect(boolean correct) {
            this.correct = correct;
        }
    }
}
