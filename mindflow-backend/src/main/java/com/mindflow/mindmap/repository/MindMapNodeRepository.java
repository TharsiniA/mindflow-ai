package com.mindflow.mindmap.repository;

import com.mindflow.mindmap.entity.MindMapNode;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface MindMapNodeRepository
        extends JpaRepository<MindMapNode, Long> {

    List<MindMapNode> findAllByMindMapId(Long mindMapId);

    Optional<MindMapNode> findByIdAndMindMapId(
            Long id, Long mindMapId);

    void deleteAllByMindMapId(Long mindMapId);
}