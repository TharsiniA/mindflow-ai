package com.mindflow.notes.repository;

import com.mindflow.notes.entity.StudyNote;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface StudyNoteRepository
        extends JpaRepository<StudyNote, Long> {

    List<StudyNote> findAllByUserIdOrderByUpdatedAtDesc(
            Long userId
    );

    List<StudyNote> findTop50ByUserIdOrderByUpdatedAtDesc(Long userId);

    Optional<StudyNote> findByIdAndUserId(
            Long id,
            Long userId
    );

    List<StudyNote> findAllByUserIdAndNodeIdOrderByUpdatedAtDesc(
            Long userId,
            Long nodeId
    );

    long countByUserId(Long userId);
}