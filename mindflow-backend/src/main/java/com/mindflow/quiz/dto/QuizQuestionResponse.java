
package com.mindflow.quiz.dto;

import java.util.List;

public class QuizQuestionResponse {

    private Long id;
    private String questionText;
    private Integer questionOrder;
    private List<QuizOptionResponse> options;

    public QuizQuestionResponse() {
    }

    public QuizQuestionResponse(
            Long id,
            String questionText,
            Integer questionOrder,
            List<QuizOptionResponse> options
    ) {
        this.id = id;
        this.questionText = questionText;
        this.questionOrder = questionOrder;
        this.options = options;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getQuestionText() {
        return questionText;
    }

    public void setQuestionText(String questionText) {
        this.questionText = questionText;
    }

    public Integer getQuestionOrder() {
        return questionOrder;
    }

    public void setQuestionOrder(Integer questionOrder) {
        this.questionOrder = questionOrder;
    }

    public List<QuizOptionResponse> getOptions() {
        return options;
    }

    public void setOptions(List<QuizOptionResponse> options) {
        this.options = options;
    }
}
