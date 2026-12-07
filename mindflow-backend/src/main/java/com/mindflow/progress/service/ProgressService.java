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

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class ProgressService {

    private final MindMapRepository mindMapRepository;
    private final StudyNoteRepository studyNoteRepository;
    private final QuizRepository quizRepository;
    private final QuizAttemptRepository quizAttemptRepository;

    public ProgressService(
            MindMapRepository mindMapRepository,
            StudyNoteRepository studyNoteRepository,
            QuizRepository quizRepository,
            QuizAttemptRepository quizAttemptRepository
    ) {
        this.mindMapRepository = mindMapRepository;
        this.studyNoteRepository = studyNoteRepository;
        this.quizRepository = quizRepository;
        this.quizAttemptRepository = quizAttemptRepository;
    }

    // 1. Dashboard overview
    public ProgressOverviewResponse getOverview(User user) {

        Long userId = user.getId();

        long totalMindMaps =
                mindMapRepository.countByUserId(userId);

        long totalStudyNotes =
                studyNoteRepository.countByUserId(userId);

        long totalQuizzes =
                quizRepository
                        .findAllByUserIdOrderByCreatedAtDesc(userId)
                        .size();

        List<QuizAttempt> attempts =
                getCompletedAttempts(userId);

        long totalQuizAttempts = attempts.size();

        long completedQuizzes = attempts.stream()
                .map(attempt -> attempt.getQuiz().getId())
                .distinct()
                .count();

        long totalQuestionsAnswered = attempts.stream()
                .mapToLong(QuizAttempt::getTotalQuestions)
                .sum();

        long totalCorrectAnswers = attempts.stream()
                .mapToLong(QuizAttempt::getScore)
                .sum();

        double averageScore = attempts.stream()
                .mapToDouble(this::calculatePercentage)
                .average()
                .orElse(0.0);

        double bestScore = attempts.stream()
                .mapToDouble(this::calculatePercentage)
                .max()
                .orElse(0.0);

        double accuracy = totalQuestionsAnswered == 0
                ? 0.0
                : (totalCorrectAnswers * 100.0)
                    / totalQuestionsAnswered;

        return new ProgressOverviewResponse(
                totalMindMaps,
                totalStudyNotes,
                totalQuizzes,
                completedQuizzes,
                totalQuizAttempts,
                totalQuestionsAnswered,
                totalCorrectAnswers,
                round(averageScore),
                round(bestScore),
                round(accuracy)
        );
    }

    // 2. Quiz performance history
    public List<QuizPerformanceResponse> getQuizPerformance(
            User user
    ) {

        return getCompletedAttempts(user.getId())
                .stream()
                .sorted(
                        Comparator.comparing(
                                QuizAttempt::getSubmittedAt
                        ).thenComparing(QuizAttempt::getId)
                )
                .map(attempt -> {

                    Quiz quiz = attempt.getQuiz();

                    return new QuizPerformanceResponse(
                            attempt.getId(),
                            quiz.getId(),
                            quiz.getTitle(),
                            quiz.getDifficulty().name(),
                            attempt.getScore(),
                            attempt.getTotalQuestions(),
                            round(calculatePercentage(attempt)),
                            attempt.getSubmittedAt()
                    );
                })
                .toList();
    }

    // 3. Recent learning activities
    public List<RecentActivityResponse> getRecentActivity(
            User user
    ) {

        Long userId = user.getId();

        List<RecentActivityResponse> activities =
                new ArrayList<>();

        // Mind map creation activities
        List<MindMap> mindMaps =
                mindMapRepository
                        .findAllByUserIdOrderByUpdatedAtDesc(userId);

        for (MindMap mindMap : mindMaps) {

            activities.add(new RecentActivityResponse(
                    mindMap.getId(),
                    "MIND_MAP_CREATED",
                    mindMap.getTitle(),
                    "Created a mind map",
                    mindMap.getCreatedAt()
            ));
        }

        // Study note creation activities
        List<StudyNote> studyNotes =
                studyNoteRepository
                        .findAllByUserIdOrderByUpdatedAtDesc(userId);

        for (StudyNote note : studyNotes) {

            activities.add(new RecentActivityResponse(
                    note.getId(),
                    "STUDY_NOTE_CREATED",
                    note.getTitle(),
                    "Created a study note",
                    note.getCreatedAt()
            ));
        }

        // Quiz generation activities
        List<Quiz> quizzes =
                quizRepository
                        .findAllByUserIdOrderByCreatedAtDesc(userId);

        for (Quiz quiz : quizzes) {

            activities.add(new RecentActivityResponse(
                    quiz.getId(),
                    "QUIZ_GENERATED",
                    quiz.getTitle(),
                    "Generated a quiz",
                    quiz.getCreatedAt()
            ));
        }

        // Quiz completion activities
        List<QuizAttempt> attempts =
                getCompletedAttempts(userId);

        for (QuizAttempt attempt : attempts) {

            activities.add(new RecentActivityResponse(
                    attempt.getId(),
                    "QUIZ_COMPLETED",
                    attempt.getQuiz().getTitle(),
                    "Scored " + attempt.getScore()
                            + "/" + attempt.getTotalQuestions(),
                    attempt.getSubmittedAt()
            ));
        }

        // Return latest 10 activities
        return activities.stream()
                .filter(activity ->
                        activity.activityTime() != null)
                .sorted(
                        Comparator.comparing(
                                RecentActivityResponse::activityTime
                        ).reversed()
                )
                .limit(10)
                .toList();
    }

    // Retrieve only completed attempts of the current user
    private List<QuizAttempt> getCompletedAttempts(
            Long userId
    ) {

        return quizAttemptRepository
                .findAllByUserIdOrderBySubmittedAtDesc(userId)
                .stream()
                .filter(attempt ->
                        attempt.getSubmittedAt() != null)
                .toList();
    }

    // Calculate individual quiz percentage
    private double calculatePercentage(QuizAttempt attempt) {

        if (attempt.getTotalQuestions() <= 0) {
            return 0.0;
        }

        return (attempt.getScore() * 100.0)
                / attempt.getTotalQuestions();
    }

    // Round percentage to two decimal places
    private double round(double value) {

        return Math.round(value * 100.0) / 100.0;
    }
}