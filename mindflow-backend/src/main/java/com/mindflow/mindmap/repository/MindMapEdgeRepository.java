package com.mindflow.mindmap.repository;

import com.mindflow.mindmap.entity.MindMapEdge;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface MindMapEdgeRepository
        extends JpaRepository<MindMapEdge, Long> {

    List<MindMapEdge> findAllByMindMapId(Long mindMapId);

    Optional<MindMapEdge> findByIdAndMindMapId(
            Long id, Long mindMapId);

    void deleteAllByMindMapId(Long mindMapId);
}