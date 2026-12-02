package com.mindflow.mindmap.repository;

import com.mindflow.mindmap.entity.MindMap;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface MindMapRepository
        extends JpaRepository<MindMap, Long> {

    List<MindMap> findAllByUserIdOrderByUpdatedAtDesc(Long userId);

    Optional<MindMap> findByIdAndUserId(Long id, Long userId);

    long countByUserId(Long userId);
}