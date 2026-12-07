
package com.mindflow.quiz.dto;

import com.mindflow.quiz.entity.Quiz;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public class GenerateQuizRequest {

    @Size(max = 200, message = "Topic cannot exceed 200 characters")
    private String topic;

    private Long mindMapId;

    private Long nodeId;

    @NotNull(message = "Difficulty is required")
    private Quiz.Difficulty difficulty;

    @NotNull(message = "Number of questions is required")
    @Min(value = 5, message = "Minimum 5 questions required")
    @Max(value = 20, message = "Maximum 20 questions allowed")
    private Integer numberOfQuestions;

    public GenerateQuizRequest() {
    }

    public String getTopic() {
        return topic;
    }

    public void setTopic(String topic) {
        this.topic = topic;
    }

    public Long getMindMapId() {
        return mindMapId;
    }

    public void setMindMapId(Long mindMapId) {
        this.mindMapId = mindMapId;
    }

    public Long getNodeId() {
        return nodeId;
    }

    public void setNodeId(Long nodeId) {
        this.nodeId = nodeId;
    }

    public Quiz.Difficulty getDifficulty() {
        return difficulty;
    }

    public void setDifficulty(Quiz.Difficulty difficulty) {
        this.difficulty = difficulty;
    }

    public Integer getNumberOfQuestions() {
        return numberOfQuestions;
    }

    public void setNumberOfQuestions(Integer numberOfQuestions) {
        this.numberOfQuestions = numberOfQuestions;
    }
}
