package com.mindflow.quiz.repository;

import com.mindflow.quiz.entity.QuizOption;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface QuizOptionRepository
        extends JpaRepository<QuizOption, Long> {

    List<QuizOption> findAllByQuestionId(Long questionId);

    List<QuizOption> findAllByQuestion_IdIn(Collection<Long> questionIds);

    Optional<QuizOption> findByIdAndQuestionId(
            Long optionId,
            Long questionId
    );
}