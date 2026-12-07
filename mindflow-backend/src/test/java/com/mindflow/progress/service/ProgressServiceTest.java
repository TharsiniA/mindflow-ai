package com.mindflow.progress.service;

import com.mindflow.mindmap.entity.MindMap;
import com.mindflow.mindmap.repository.MindMapRepository;
import com.mindflow.notes.entity.StudyNote;
import com.mindflow.notes.repository.StudyNoteRepository;
import com.mindflow.quiz.entity.Quiz;
import com.mindflow.quiz.entity.QuizAttempt;
import com.mindflow.quiz.repository.QuizRepository;
import com.mindflow.quiz.repository.QuizAttemptRepository;
import com.mindflow.progress.dto.ProgressOverviewResponse;
import com.mindflow.progress.dto.QuizPerformanceResponse;
import com.mindflow.progress.dto.RecentActivityResponse;
import com.mindflow.user.User;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class ProgressServiceTest {

    private MindMapRepository mindMapRepository;
    private StudyNoteRepository studyNoteRepository;
    private QuizRepository quizRepository;
    private QuizAttemptRepository quizAttemptRepository;

    private ProgressService progressService;
    private User user;

    private static final Long USER_ID = 1L;

    private static final LocalDateTime BASE_TIME =
            LocalDateTime.of(2026, 12, 1, 10, 0);

    @BeforeEach
    void setUp() {

        mindMapRepository = mock(MindMapRepository.class);
        studyNoteRepository = mock(StudyNoteRepository.class);
        quizRepository = mock(QuizRepository.class);
        quizAttemptRepository = mock(QuizAttemptRepository.class);

        progressService = new ProgressService(
                mindMapRepository,
                studyNoteRepository,
                quizRepository,
                quizAttemptRepository
        );

        user = mock(User.class);

        when(user.getId()).thenReturn(USER_ID);
    }

    // Helper: create mock quiz
    private Quiz createQuiz(Long id, String title) {

        Quiz quiz = mock(Quiz.class);

        when(quiz.getId()).thenReturn(id);
        when(quiz.getTitle()).thenReturn(title);
        when(quiz.getCreatedAt()).thenReturn(BASE_TIME);

        return quiz;
    }

    // Helper: create mock quiz attempt
    private QuizAttempt createAttempt(
            Long id,
            Quiz quiz,
            int score,
            int totalQuestions,
            LocalDateTime submittedAt
    ) {

        QuizAttempt attempt = mock(QuizAttempt.class);

        when(attempt.getId()).thenReturn(id);
        when(attempt.getQuiz()).thenReturn(quiz);
        when(attempt.getScore()).thenReturn(score);
        when(attempt.getTotalQuestions())
                .thenReturn(totalQuestions);
        when(attempt.getSubmittedAt())
                .thenReturn(submittedAt);

        return attempt;
    }

    // Helper: configure attempts
    private void setAttempts(QuizAttempt... attempts) {

        when(quizAttemptRepository
                .findAllByUserIdOrderBySubmittedAtDesc(USER_ID))
                .thenReturn(List.of(attempts));
    }

    // Test 1: New user has zero statistics
    @Test
    void shouldReturnZeroStatisticsForNewUser() {

        ProgressOverviewResponse result =
                progressService.getOverview(user);

        assertEquals(0L, result.totalMindMaps());
        assertEquals(0L, result.totalStudyNotes());
        assertEquals(0L, result.totalQuizzes());
        assertEquals(0L, result.completedQuizzes());
        assertEquals(0L, result.totalQuizAttempts());
        assertEquals(0L, result.totalQuestionsAnswered());
        assertEquals(0L, result.totalCorrectAnswers());

        assertEquals(0.0, result.averageScore(), 0.001);
        assertEquals(0.0, result.bestScore(), 0.001);
        assertEquals(0.0, result.accuracy(), 0.001);
    }

    // Test 2: Resource counts
    @Test
    void shouldReturnCorrectResourceCounts() {

        when(mindMapRepository.countByUserId(USER_ID))
                .thenReturn(5L);

        when(studyNoteRepository.countByUserId(USER_ID))
                .thenReturn(3L);

        Quiz quiz1 = createQuiz(1L, "Java");
        Quiz quiz2 = createQuiz(2L, "Networks");

        when(quizRepository
                .findAllByUserIdOrderByCreatedAtDesc(USER_ID))
                .thenReturn(List.of(quiz1, quiz2));

        ProgressOverviewResponse result =
                progressService.getOverview(user);

        assertEquals(5L, result.totalMindMaps());
        assertEquals(3L, result.totalStudyNotes());
        assertEquals(2L, result.totalQuizzes());
    }

    // Test 3: Count distinct completed quizzes
    @Test
    void shouldCountDistinctCompletedQuizzes() {

        Quiz quiz1 = createQuiz(1L, "Java");
        Quiz quiz2 = createQuiz(2L, "Networks");

        setAttempts(
                createAttempt(1L, quiz1, 5, 5, BASE_TIME),
                createAttempt(2L, quiz1, 3, 5,
                        BASE_TIME.plusHours(1)),
                createAttempt(3L, quiz2, 4, 5,
                        BASE_TIME.plusHours(2))
        );

        ProgressOverviewResponse result =
                progressService.getOverview(user);

        assertEquals(2L, result.completedQuizzes());
    }

    // Test 4: Retakes counted separately
    @Test
    void shouldCountRetakeAttemptsSeparately() {

        Quiz quiz = createQuiz(1L, "Java");

        setAttempts(
                createAttempt(1L, quiz, 3, 5, BASE_TIME),
                createAttempt(2L, quiz, 4, 5,
                        BASE_TIME.plusHours(1)),
                createAttempt(3L, quiz, 5, 5,
                        BASE_TIME.plusHours(2))
        );

        ProgressOverviewResponse result =
                progressService.getOverview(user);

        assertEquals(1L, result.completedQuizzes());
        assertEquals(3L, result.totalQuizAttempts());
        assertEquals(15L, result.totalQuestionsAnswered());
        assertEquals(12L, result.totalCorrectAnswers());
    }

    // Test 5: Average score calculation
    @Test
    void shouldCalculateAverageScoreCorrectly() {

        Quiz quiz = createQuiz(1L, "Java");

        setAttempts(
                createAttempt(1L, quiz, 3, 5, BASE_TIME),
                createAttempt(2L, quiz, 5, 5,
                        BASE_TIME.plusHours(1)),
                createAttempt(3L, quiz, 4, 5,
                        BASE_TIME.plusHours(2))
        );

        ProgressOverviewResponse result =
                progressService.getOverview(user);

        assertEquals(80.0, result.averageScore(), 0.001);
    }

    // Test 6: Best score calculation
    @Test
    void shouldCalculateBestScoreCorrectly() {

        Quiz quiz = createQuiz(1L, "Java");

        setAttempts(
                createAttempt(1L, quiz, 2, 5, BASE_TIME),
                createAttempt(2L, quiz, 4, 5,
                        BASE_TIME.plusHours(1)),
                createAttempt(3L, quiz, 3, 5,
                        BASE_TIME.plusHours(2))
        );

        ProgressOverviewResponse result =
                progressService.getOverview(user);

        assertEquals(80.0, result.bestScore(), 0.001);
    }

    // Test 7: Weighted accuracy with different quiz sizes
    @Test
    void shouldCalculateWeightedAccuracyCorrectly() {

        Quiz quiz1 = createQuiz(1L, "Java");
        Quiz quiz2 = createQuiz(2L, "Networks");

        setAttempts(
                createAttempt(1L, quiz1, 5, 5, BASE_TIME),
                createAttempt(2L, quiz2, 5, 10,
                        BASE_TIME.plusHours(1))
        );

        ProgressOverviewResponse result =
                progressService.getOverview(user);

        assertEquals(15L, result.totalQuestionsAnswered());
        assertEquals(10L, result.totalCorrectAnswers());

        assertEquals(75.0, result.averageScore(), 0.001);
        assertEquals(100.0, result.bestScore(), 0.001);
        assertEquals(66.67, result.accuracy(), 0.001);
    }

    // Test 8: Exclude incomplete attempts
    @Test
    void shouldExcludeIncompleteAttempts() {

        Quiz quiz = createQuiz(1L, "Java");

        setAttempts(
                createAttempt(1L, quiz, 5, 5, BASE_TIME),
                createAttempt(2L, quiz, 0, 5, null)
        );

        ProgressOverviewResponse result =
                progressService.getOverview(user);

        assertEquals(1L, result.totalQuizAttempts());
        assertEquals(5L, result.totalQuestionsAnswered());
        assertEquals(5L, result.totalCorrectAnswers());
        assertEquals(100.0, result.averageScore(), 0.001);
    }

    // Test 9: Performance chronological order
    @Test
    void shouldReturnPerformanceInChronologicalOrder() {

        Quiz quiz = createQuiz(1L, "Java");

        when(quiz.getDifficulty())
                .thenReturn(Quiz.Difficulty.EASY);

        QuizAttempt first = createAttempt(
                1L, quiz, 3, 5, BASE_TIME
        );

        QuizAttempt second = createAttempt(
                2L, quiz, 4, 5, BASE_TIME.plusHours(1)
        );

        QuizAttempt third = createAttempt(
                3L, quiz, 5, 5, BASE_TIME.plusHours(2)
        );

        setAttempts(third, first, second);

        List<QuizPerformanceResponse> result =
                progressService.getQuizPerformance(user);

        assertEquals(3, result.size());

        assertEquals(1L, result.get(0).attemptId());
        assertEquals(2L, result.get(1).attemptId());
        assertEquals(3L, result.get(2).attemptId());

        assertEquals(60.0, result.get(0).percentage(), 0.001);
        assertEquals(80.0, result.get(1).percentage(), 0.001);
        assertEquals(100.0, result.get(2).percentage(), 0.001);

        assertEquals("Java", result.get(0).quizTitle());
        assertEquals("EASY", result.get(0).difficulty());
    }

    // Test 10: Recent activity sorting and types
    @Test
    void shouldReturnActivitiesInLatestFirstOrder() {

        MindMap mindMap = mock(MindMap.class);

        when(mindMap.getId()).thenReturn(1L);
        when(mindMap.getTitle()).thenReturn("Java Mind Map");
        when(mindMap.getCreatedAt()).thenReturn(BASE_TIME);

        StudyNote note = mock(StudyNote.class);

        when(note.getId()).thenReturn(2L);
        when(note.getTitle()).thenReturn("Java Notes");
        when(note.getCreatedAt())
                .thenReturn(BASE_TIME.plusHours(1));

        Quiz quiz = createQuiz(3L, "Java Quiz");

        when(quiz.getCreatedAt())
                .thenReturn(BASE_TIME.plusHours(2));

        QuizAttempt attempt = createAttempt(
                4L, quiz, 5, 5, BASE_TIME.plusHours(3)
        );

        when(mindMapRepository
                .findAllByUserIdOrderByUpdatedAtDesc(USER_ID))
                .thenReturn(List.of(mindMap));

        when(studyNoteRepository
                .findAllByUserIdOrderByUpdatedAtDesc(USER_ID))
                .thenReturn(List.of(note));

        when(quizRepository
                .findAllByUserIdOrderByCreatedAtDesc(USER_ID))
                .thenReturn(List.of(quiz));

        setAttempts(attempt);

        List<RecentActivityResponse> result =
                progressService.getRecentActivity(user);

        assertEquals(4, result.size());

        assertEquals("QUIZ_COMPLETED",
                result.get(0).activityType());

        assertEquals("QUIZ_GENERATED",
                result.get(1).activityType());

        assertEquals("STUDY_NOTE_CREATED",
                result.get(2).activityType());

        assertEquals("MIND_MAP_CREATED",
                result.get(3).activityType());

        assertEquals("Scored 5/5",
                result.get(0).description());
    }

    // Test 11: Maximum 10 recent activities
    @Test
    void shouldLimitRecentActivitiesToTen() {

        List<Quiz> quizzes = new ArrayList<>();

        for (long i = 1; i <= 15; i++) {

            Quiz quiz = createQuiz(i, "Quiz " + i);

            when(quiz.getCreatedAt())
                    .thenReturn(BASE_TIME.plusHours(i));

            quizzes.add(quiz);
        }

        when(quizRepository
                .findAllByUserIdOrderByCreatedAtDesc(USER_ID))
                .thenReturn(quizzes);

        List<RecentActivityResponse> result =
                progressService.getRecentActivity(user);

        assertEquals(10, result.size());

        assertEquals(15L, result.get(0).referenceId());
        assertEquals(6L, result.get(9).referenceId());
    }

    // Test 12: Repository queries scoped to current user
    @Test
    void shouldQueryOnlyCurrentUserData() {

        User secondUser = mock(User.class);

        when(secondUser.getId()).thenReturn(2L);

        progressService.getOverview(secondUser);
        progressService.getQuizPerformance(secondUser);
        progressService.getRecentActivity(secondUser);

        verify(mindMapRepository).countByUserId(2L);

        verify(studyNoteRepository).countByUserId(2L);

        verify(quizRepository, times(2))
                .findAllByUserIdOrderByCreatedAtDesc(2L);

        verify(quizAttemptRepository, times(3))
                .findAllByUserIdOrderBySubmittedAtDesc(2L);

        verify(mindMapRepository)
                .findAllByUserIdOrderByUpdatedAtDesc(2L);

        verify(studyNoteRepository)
                .findAllByUserIdOrderByUpdatedAtDesc(2L);

        verifyNoMoreInteractions(
                mindMapRepository,
                studyNoteRepository,
                quizRepository,
                quizAttemptRepository
        );
    }
}