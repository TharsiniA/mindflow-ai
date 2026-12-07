package com.mindflow.quiz.service;

import com.mindflow.ai.exception.AiGenerationException;
import com.mindflow.quiz.dto.GeneratedQuiz;
import com.mindflow.quiz.dto.GeneratedQuiz.GeneratedQuestion;
import com.mindflow.quiz.dto.GeneratedQuiz.GeneratedOption;

import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class QuizGenerationValidatorTest {

    private final QuizGenerationValidator validator =
            new QuizGenerationValidator();

    // Helper: Create an option
    private GeneratedOption createOption(
            String label,
            String text,
            boolean correct
    ) {
        GeneratedOption option = new GeneratedOption();

        option.setOptionLabel(label);
        option.setOptionText(text);
        option.setCorrect(correct);

        return option;
    }

    // Helper: Create a valid question
    private GeneratedQuestion createQuestion(String text) {

        GeneratedQuestion question = new GeneratedQuestion();

        question.setQuestionText(text);

        question.setOptions(new ArrayList<>(List.of(
                createOption("A", "Option One", true),
                createOption("B", "Option Two", false),
                createOption("C", "Option Three", false),
                createOption("D", "Option Four", false)
        )));

        return question;
    }

    // Helper: Create a valid quiz
    private GeneratedQuiz createValidQuiz() {

        GeneratedQuiz quiz = new GeneratedQuiz();

        quiz.setTitle("Java Basics Quiz");
        quiz.setDescription("Test your Java knowledge");

        List<GeneratedQuestion> questions = new ArrayList<>();

        for (int i = 1; i <= 5; i++) {
            questions.add(
                    createQuestion("Java Question " + i)
            );
        }

        quiz.setQuestions(questions);

        return quiz;
    }

    // Test 1: Valid quiz
    @Test
    void shouldAcceptValidQuiz() {

        GeneratedQuiz quiz = createValidQuiz();

        assertDoesNotThrow(
                () -> validator.validate(quiz, 5)
        );
    }

    // Test 2: Incorrect question count
    @Test
    void shouldRejectIncorrectQuestionCount() {

        GeneratedQuiz quiz = createValidQuiz();

        quiz.getQuestions().remove(0);

        AiGenerationException exception = assertThrows(
                AiGenerationException.class,
                () -> validator.validate(quiz, 5)
        );

        assertEquals(
                "Generated question count does not match request",
                exception.getMessage()
        );
    }

    // Test 3: Less than four options
    @Test
    void shouldRejectLessThanFourOptions() {

        GeneratedQuiz quiz = createValidQuiz();

        quiz.getQuestions()
                .get(0)
                .getOptions()
                .remove(0);

        AiGenerationException exception = assertThrows(
                AiGenerationException.class,
                () -> validator.validate(quiz, 5)
        );

        assertEquals(
                "Every question must have exactly four options",
                exception.getMessage()
        );
    }

    // Test 4: Multiple correct answers
    @Test
    void shouldRejectMultipleCorrectAnswers() {

        GeneratedQuiz quiz = createValidQuiz();

        quiz.getQuestions()
                .get(0)
                .getOptions()
                .get(1)
                .setCorrect(true);

        AiGenerationException exception = assertThrows(
                AiGenerationException.class,
                () -> validator.validate(quiz, 5)
        );

        assertEquals(
                "Every question must have exactly one correct answer",
                exception.getMessage()
        );
    }

    // Test 5: No correct answer
    @Test
    void shouldRejectNoCorrectAnswer() {

        GeneratedQuiz quiz = createValidQuiz();

        quiz.getQuestions()
                .get(0)
                .getOptions()
                .get(0)
                .setCorrect(false);

        AiGenerationException exception = assertThrows(
                AiGenerationException.class,
                () -> validator.validate(quiz, 5)
        );

        assertEquals(
                "Every question must have exactly one correct answer",
                exception.getMessage()
        );
    }

    // Test 6: Duplicate questions
    @Test
    void shouldRejectDuplicateQuestions() {

        GeneratedQuiz quiz = createValidQuiz();

        quiz.getQuestions()
                .get(1)
                .setQuestionText("Java Question 1");

        AiGenerationException exception = assertThrows(
                AiGenerationException.class,
                () -> validator.validate(quiz, 5)
        );

        assertEquals(
                "Duplicate questions were generated",
                exception.getMessage()
        );
    }

    // Test 7: Duplicate options
    @Test
    void shouldRejectDuplicateOptions() {

        GeneratedQuiz quiz = createValidQuiz();

        quiz.getQuestions()
                .get(0)
                .getOptions()
                .get(1)
                .setOptionText("Option One");

        AiGenerationException exception = assertThrows(
                AiGenerationException.class,
                () -> validator.validate(quiz, 5)
        );

        assertEquals(
                "Duplicate options were generated",
                exception.getMessage()
        );
    }

    // Test 8: Duplicate option labels
    @Test
    void shouldRejectDuplicateOptionLabels() {

        GeneratedQuiz quiz = createValidQuiz();

        quiz.getQuestions()
                .get(0)
                .getOptions()
                .get(1)
                .setOptionLabel("A");

        AiGenerationException exception = assertThrows(
                AiGenerationException.class,
                () -> validator.validate(quiz, 5)
        );

        assertEquals(
                "Options must have unique labels A, B, C and D",
                exception.getMessage()
        );
    }

    // Test 9: Null quiz
    @Test
    void shouldRejectNullQuiz() {

        AiGenerationException exception = assertThrows(
                AiGenerationException.class,
                () -> validator.validate(null, 5)
        );

        assertEquals(
                "AI returned an empty quiz",
                exception.getMessage()
        );
    }
}