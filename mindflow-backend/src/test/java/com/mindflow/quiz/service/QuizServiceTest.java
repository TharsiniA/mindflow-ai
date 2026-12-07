package com.mindflow.quiz.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.mindflow.ai.service.AiGenerationService;
import com.mindflow.mindmap.repository.MindMapRepository;
import com.mindflow.quiz.dto.SubmitQuizRequest;
import com.mindflow.quiz.dto.QuizResultResponse;
import com.mindflow.quiz.entity.Quiz;
import com.mindflow.quiz.entity.QuizQuestion;
import com.mindflow.quiz.entity.QuizOption;
import com.mindflow.quiz.entity.QuizAttempt;
import com.mindflow.quiz.entity.QuizAttemptAnswer;
import com.mindflow.quiz.repository.QuizRepository;
import com.mindflow.quiz.repository.QuizQuestionRepository;
import com.mindflow.quiz.repository.QuizOptionRepository;
import com.mindflow.quiz.repository.QuizAttemptRepository;
import com.mindflow.quiz.repository.QuizAttemptAnswerRepository;
import com.mindflow.user.User;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import org.mockito.ArgumentCaptor;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class QuizServiceTest {

    private QuizService quizService;

    private QuizRepository quizRepository;
    private QuizQuestionRepository quizQuestionRepository;
    private QuizOptionRepository quizOptionRepository;
    private QuizAttemptRepository quizAttemptRepository;
    private QuizAttemptAnswerRepository quizAttemptAnswerRepository;

    private User user;
    private Quiz quiz;

    private List<QuizQuestion> questions;
    private List<QuizOption> options;

    private static final Long USER_ID = 1L;
    private static final Long QUIZ_ID = 4L;

    @BeforeEach
    void setUp() {

        quizRepository = mock(QuizRepository.class);

        quizQuestionRepository =
                mock(QuizQuestionRepository.class);

        quizOptionRepository =
                mock(QuizOptionRepository.class);

        quizAttemptRepository =
                mock(QuizAttemptRepository.class);

        quizAttemptAnswerRepository =
                mock(QuizAttemptAnswerRepository.class);

        quizService = new QuizService(
                quizQuestionRepository,
                mock(AiGenerationService.class),
                mock(QuizPromptBuilder.class),
                mock(QuizGenerationValidator.class),
                mock(MindMapRepository.class),
                quizRepository,
                new ObjectMapper(),
                quizAttemptRepository,
                quizAttemptAnswerRepository,
                quizOptionRepository
        );

        user = mock(User.class);
        when(user.getId()).thenReturn(USER_ID);

        quiz = mock(Quiz.class);
        when(quiz.getId()).thenReturn(QUIZ_ID);

        questions = new ArrayList<>();
        options = new ArrayList<>();

        // Create five mock questions
        for (long i = 1; i <= 5; i++) {

            QuizQuestion question =
                    mock(QuizQuestion.class);

            when(question.getId()).thenReturn(i);

            when(question.getQuestionText())
                    .thenReturn("Question " + i);

            questions.add(question);

            // Four options for each question
            for (int j = 1; j <= 4; j++) {

                QuizOption option =
                        mock(QuizOption.class);

                long optionId = i * 10 + j;

                when(option.getId())
                        .thenReturn(optionId);

                when(option.getQuestion())
                        .thenReturn(question);

                when(option.getOptionText())
                        .thenReturn("Option " + j);

                // First option is correct
                when(option.isCorrect())
                        .thenReturn(j == 1);

                options.add(option);
            }
        }
    }

    // Helper: Prepare an accessible quiz
    private void prepareQuiz() {

        when(quizRepository.findByIdAndUserId(
                QUIZ_ID, USER_ID
        )).thenReturn(Optional.of(quiz));

        when(quizQuestionRepository
                .findAllByQuizIdOrderByQuestionOrderAsc(
                        QUIZ_ID
                )).thenReturn(questions);

        when(quizOptionRepository
                .findAllByQuestion_IdIn(anyList()))
                .thenReturn(options);

        for (QuizOption option : options) {

            when(quizOptionRepository
                    .findByIdAndQuestionId(
                            option.getId(),
                            option.getQuestion().getId()
                    )).thenReturn(Optional.of(option));
        }

        when(quizAttemptRepository.save(
                any(QuizAttempt.class)
        )).thenAnswer(invocation ->
                invocation.getArgument(0)
        );
    }

    // Helper: Create one submitted answer
    private SubmitQuizRequest.AnswerRequest answer(
            Long questionId,
            Long optionId
    ) {

        SubmitQuizRequest.AnswerRequest answer =
                mock(SubmitQuizRequest.AnswerRequest.class);

        when(answer.getQuestionId())
                .thenReturn(questionId);

        when(answer.getSelectedOptionId())
                .thenReturn(optionId);

        return answer;
    }

    // Helper: Create submission request
    private SubmitQuizRequest request(
            List<SubmitQuizRequest.AnswerRequest> answers
    ) {

        SubmitQuizRequest request =
                mock(SubmitQuizRequest.class);

        when(request.getAnswers())
                .thenReturn(answers);

        return request;
    }

    // Helper: Ensure invalid submissions are not saved
    private void verifyNoAttemptSaved() {

        verify(quizAttemptRepository, never())
                .save(any(QuizAttempt.class));

        verify(quizAttemptAnswerRepository, never())
                .save(any(QuizAttemptAnswer.class));
    }

    // Test 1: All answers correct
    @Test
    void shouldCalculateFullScore() {

        prepareQuiz();

        SubmitQuizRequest request = request(List.of(
                answer(1L, 11L),
                answer(2L, 21L),
                answer(3L, 31L),
                answer(4L, 41L),
                answer(5L, 51L)
        ));

        QuizResultResponse result =
                quizService.submitQuiz(
                        QUIZ_ID, request, user
                );

        assertEquals(5, result.getScore());
        assertEquals(5, result.getTotalQuestions());
        assertEquals(100.0, result.getPercentage(), 0.001);

        verify(quizAttemptRepository, times(1))
                .save(any(QuizAttempt.class));

        verify(quizAttemptAnswerRepository, times(5))
                .save(any(QuizAttemptAnswer.class));
    }

    // Test 2: Three correct answers
    @Test
    void shouldCalculatePartialScore() {

        prepareQuiz();

        SubmitQuizRequest request = request(List.of(
                answer(1L, 11L),
                answer(2L, 21L),
                answer(3L, 31L),
                answer(4L, 42L),
                answer(5L, 52L)
        ));

        QuizResultResponse result =
                quizService.submitQuiz(
                        QUIZ_ID, request, user
                );

        assertEquals(3, result.getScore());
        assertEquals(5, result.getTotalQuestions());
        assertEquals(60.0, result.getPercentage(), 0.001);
    }

    // Test 3: All answers incorrect
    @Test
    void shouldCalculateZeroScore() {

        prepareQuiz();

        SubmitQuizRequest request = request(List.of(
                answer(1L, 12L),
                answer(2L, 22L),
                answer(3L, 32L),
                answer(4L, 42L),
                answer(5L, 52L)
        ));

        QuizResultResponse result =
                quizService.submitQuiz(
                        QUIZ_ID, request, user
                );

        assertEquals(0, result.getScore());
        assertEquals(0.0, result.getPercentage(), 0.001);
    }

    // Test 4: Incomplete answers
    @Test
    void shouldRejectIncompleteAnswers() {

        prepareQuiz();

        SubmitQuizRequest request = request(List.of(
                answer(1L, 11L),
                answer(2L, 21L)
        ));

        ResponseStatusException exception =
                assertThrows(
                        ResponseStatusException.class,
                        () -> quizService.submitQuiz(
                                QUIZ_ID, request, user
                        )
                );

        assertEquals(
                HttpStatus.BAD_REQUEST,
                exception.getStatusCode()
        );

        assertEquals(
                "Please answer every question exactly once",
                exception.getReason()
        );

        verifyNoAttemptSaved();
    }

    // Test 5: Duplicate question answers
    @Test
    void shouldRejectDuplicateAnswers() {

        prepareQuiz();

        SubmitQuizRequest request = request(List.of(
                answer(1L, 11L),
                answer(1L, 12L),
                answer(3L, 31L),
                answer(4L, 41L),
                answer(5L, 51L)
        ));

        ResponseStatusException exception =
                assertThrows(
                        ResponseStatusException.class,
                        () -> quizService.submitQuiz(
                                QUIZ_ID, request, user
                        )
                );

        assertEquals(
                HttpStatus.BAD_REQUEST,
                exception.getStatusCode()
        );

        assertEquals(
                "Duplicate question answer",
                exception.getReason()
        );

        verifyNoAttemptSaved();
    }

    // Test 6: Invalid option ID
    @Test
    void shouldRejectInvalidOption() {

        prepareQuiz();

        when(quizOptionRepository.findByIdAndQuestionId(
                999L, 1L
        )).thenReturn(Optional.empty());

        SubmitQuizRequest request = request(List.of(
                answer(1L, 999L),
                answer(2L, 21L),
                answer(3L, 31L),
                answer(4L, 41L),
                answer(5L, 51L)
        ));

        ResponseStatusException exception =
                assertThrows(
                        ResponseStatusException.class,
                        () -> quizService.submitQuiz(
                                QUIZ_ID, request, user
                        )
                );

        assertEquals(
                HttpStatus.BAD_REQUEST,
                exception.getStatusCode()
        );

        assertEquals(
                "Invalid option",
                exception.getReason()
        );

        verifyNoAttemptSaved();
    }

    // Test 7: Option belongs to another question
    @Test
    void shouldRejectOptionFromAnotherQuestion() {

        prepareQuiz();

        when(quizOptionRepository.findByIdAndQuestionId(
                21L, 1L
        )).thenReturn(Optional.empty());

        SubmitQuizRequest request = request(List.of(
                answer(1L, 21L),
                answer(2L, 21L),
                answer(3L, 31L),
                answer(4L, 41L),
                answer(5L, 51L)
        ));

        ResponseStatusException exception =
                assertThrows(
                        ResponseStatusException.class,
                        () -> quizService.submitQuiz(
                                QUIZ_ID, request, user
                        )
                );

        assertEquals(
                HttpStatus.BAD_REQUEST,
                exception.getStatusCode()
        );

        assertEquals(
                "Invalid option",
                exception.getReason()
        );

        verifyNoAttemptSaved();
    }

    // Test 8: Invalid question ID
    @Test
    void shouldRejectInvalidQuestion() {

        prepareQuiz();

        SubmitQuizRequest request = request(List.of(
                answer(999L, 11L),
                answer(2L, 21L),
                answer(3L, 31L),
                answer(4L, 41L),
                answer(5L, 51L)
        ));

        ResponseStatusException exception =
                assertThrows(
                        ResponseStatusException.class,
                        () -> quizService.submitQuiz(
                                QUIZ_ID, request, user
                        )
                );

        assertEquals(
                HttpStatus.BAD_REQUEST,
                exception.getStatusCode()
        );

        assertEquals(
                "Invalid question submitted",
                exception.getReason()
        );

        verifyNoAttemptSaved();
    }

    // Test 9: Unauthorized quiz access
    @Test
    void shouldRejectUnauthorizedSubmission() {

        when(quizRepository.findByIdAndUserId(
                QUIZ_ID, USER_ID
        )).thenReturn(Optional.empty());

        SubmitQuizRequest request = request(List.of(
                answer(1L, 11L)
        ));

        ResponseStatusException exception =
                assertThrows(
                        ResponseStatusException.class,
                        () -> quizService.submitQuiz(
                                QUIZ_ID, request, user
                        )
                );

        assertEquals(
                HttpStatus.NOT_FOUND,
                exception.getStatusCode()
        );

        assertEquals(
                "Quiz not found",
                exception.getReason()
        );

        verifyNoAttemptSaved();
    }

    // Test 10: Verify saved attempt data
    @Test
    void shouldSaveCompletedAttemptCorrectly() {

        prepareQuiz();

        SubmitQuizRequest request = request(List.of(
                answer(1L, 11L),
                answer(2L, 21L),
                answer(3L, 31L),
                answer(4L, 42L),
                answer(5L, 52L)
        ));

        quizService.submitQuiz(
                QUIZ_ID, request, user
        );

        ArgumentCaptor<QuizAttempt> captor =
                ArgumentCaptor.forClass(
                        QuizAttempt.class
                );

        verify(quizAttemptRepository)
                .save(captor.capture());

        QuizAttempt savedAttempt = captor.getValue();

        assertEquals(3, savedAttempt.getScore());
        assertEquals(5, savedAttempt.getTotalQuestions());

        assertNotNull(savedAttempt.getSubmittedAt());

        assertSame(user, savedAttempt.getUser());
        assertSame(quiz, savedAttempt.getQuiz());

        verify(quizAttemptAnswerRepository, times(5))
                .save(any(QuizAttemptAnswer.class));
    }
}