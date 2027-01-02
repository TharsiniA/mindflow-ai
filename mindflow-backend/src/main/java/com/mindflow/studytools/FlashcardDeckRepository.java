package com.mindflow.studytools;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface FlashcardDeckRepository extends JpaRepository<FlashcardDeck, Long> {
    List<FlashcardDeck> findTop100ByUserIdOrderByCreatedAtDesc(Long userId);
    Optional<FlashcardDeck> findByIdAndUserId(Long id, Long userId);
    long countByUserId(Long userId);
}
