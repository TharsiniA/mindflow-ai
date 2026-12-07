
package com.mindflow.quiz.repository;

import com.mindflow.quiz.entity.QuizAttemptAnswer;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface QuizAttemptAnswerRepository
        extends JpaRepository<QuizAttemptAnswer, Long> {

    List<QuizAttemptAnswer> findAllByAttemptId(Long attemptId);
}
