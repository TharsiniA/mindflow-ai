
package com.mindflow.quiz.repository;

import com.mindflow.quiz.entity.QuizAttempt;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface QuizAttemptRepository
        extends JpaRepository<QuizAttempt, Long> {

        List<QuizAttempt> findAllByQuizIdAndUserIdAndSubmittedAtIsNotNullOrderBySubmittedAtDesc(
                Long quizId,
                Long userId);

    Optional<QuizAttempt> findByIdAndUserId(
            Long attemptId,
            Long userId
    );

    List<QuizAttempt> findAllByUserIdOrderBySubmittedAtDesc(
            Long userId
    );
}
