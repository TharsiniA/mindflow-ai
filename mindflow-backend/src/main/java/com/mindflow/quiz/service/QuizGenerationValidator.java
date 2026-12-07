
package com.mindflow.quiz.service;

import com.mindflow.ai.exception.AiGenerationException;
import com.mindflow.quiz.dto.GeneratedQuiz;
import org.springframework.stereotype.Component;

import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Component
public class QuizGenerationValidator {

    private static final List<String> EXPECTED_LABELS =
            List.of("A", "B", "C", "D");

    public void validate(
            GeneratedQuiz generatedQuiz,
            int expectedQuestionCount
    ) {

        if (generatedQuiz == null) {
            throw new AiGenerationException(
                    "AI returned an empty quiz"
            );
        }

        if (isBlank(generatedQuiz.getTitle())) {
            throw new AiGenerationException(
                    "Generated quiz title is empty"
            );
        }

        if (isBlank(generatedQuiz.getDescription())) {
            throw new AiGenerationException(
                    "Generated quiz description is empty"
            );
        }

        List<GeneratedQuiz.GeneratedQuestion> questions =
                generatedQuiz.getQuestions();

        if (questions == null ||
                questions.size() != expectedQuestionCount) {

            throw new AiGenerationException(
                    "Generated question count does not match request"
            );
        }

        Set<String> uniqueQuestions = new HashSet<>();

        for (GeneratedQuiz.GeneratedQuestion question : questions) {

            if (question == null ||
                    isBlank(question.getQuestionText())) {

                throw new AiGenerationException(
                        "Generated question text is empty"
                );
            }

            String normalizedQuestion =
                    question.getQuestionText()
                            .trim()
                            .toLowerCase(Locale.ROOT);

            if (!uniqueQuestions.add(normalizedQuestion)) {
                throw new AiGenerationException(
                        "Duplicate questions were generated"
                );
            }

            validateOptions(question.getOptions());
        }
    }

    private void validateOptions(
            List<GeneratedQuiz.GeneratedOption> options
    ) {

        if (options == null || options.size() != 4) {
            throw new AiGenerationException(
                    "Every question must have exactly four options"
            );
        }

        Set<String> labels = new HashSet<>();
        Set<String> uniqueOptionTexts = new HashSet<>();

        int correctCount = 0;

        for (GeneratedQuiz.GeneratedOption option : options) {

            if (option == null ||
                    isBlank(option.getOptionLabel()) ||
                    isBlank(option.getOptionText())) {

                throw new AiGenerationException(
                        "Generated option is empty"
                );
            }

            String label = option.getOptionLabel()
                    .trim()
                    .toUpperCase(Locale.ROOT);

            if (!EXPECTED_LABELS.contains(label) ||
                    !labels.add(label)) {

                throw new AiGenerationException(
                        "Options must have unique labels A, B, C and D"
                );
            }

            String optionText = option.getOptionText()
                    .trim()
                    .toLowerCase(Locale.ROOT);

            if (!uniqueOptionTexts.add(optionText)) {
                throw new AiGenerationException(
                        "Duplicate options were generated"
                );
            }

            if (option.isCorrect()) {
                correctCount++;
            }
        }

        if (!labels.equals(new HashSet<>(EXPECTED_LABELS))) {
            throw new AiGenerationException(
                    "All option labels A, B, C and D are required"
            );
        }

        if (correctCount != 1) {
            throw new AiGenerationException(
                    "Every question must have exactly one correct answer"
            );
        }
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
