package com.mindflow.notes.service;

import com.mindflow.mindmap.entity.MindMap;
import com.mindflow.mindmap.entity.MindMapNode;
import com.mindflow.mindmap.repository.MindMapRepository;
import com.mindflow.mindmap.repository.MindMapNodeRepository;

import com.mindflow.notes.dto.*;
import com.mindflow.notes.entity.StudyNote;
import com.mindflow.notes.repository.StudyNoteRepository;

import com.mindflow.user.User;
import com.mindflow.user.UserRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;

import java.util.Objects;

@Service
public class NodeStudyNotePersistenceService {

    private final UserRepository userRepository;
    private final MindMapRepository mindMapRepository;
    private final MindMapNodeRepository nodeRepository;
    private final StudyNoteRepository studyNoteRepository;
    private final EntityManager entityManager;

    public NodeStudyNotePersistenceService(
            UserRepository userRepository,
            MindMapRepository mindMapRepository,
            MindMapNodeRepository nodeRepository,
            StudyNoteRepository studyNoteRepository,
            EntityManager entityManager
    ) {
        this.userRepository = userRepository;
        this.mindMapRepository = mindMapRepository;
        this.nodeRepository = nodeRepository;
        this.studyNoteRepository = studyNoteRepository;
        this.entityManager = entityManager;
    }

    @Transactional(readOnly = true)
    public NodeStudyContext loadContext(
            String email,
            Long mindMapId,
            Long nodeId
    ) {

        User user = getUser(email);

        MindMap mindMap =
                getOwnedMindMap(mindMapId, user.getId());

        MindMapNode node =
                getNode(nodeId, mindMapId);

        return new NodeStudyContext(
                user.getId(),
                mindMap.getId(),
                node.getId(),
                mindMap.getTitle(),
                mindMap.getDescription(),
                node.getLabel()
        );
    }

    @Transactional
    public StudyNoteResponse saveGeneratedNote(
            String email,
            NodeStudyContext context,
            GeneratedStudyNote generatedNote
    ) {

        User user = getUser(email);

        if (!Objects.equals(
                user.getId(), context.userId())) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Mind map not found"
            );
        }

        MindMap mindMap = getOwnedMindMap(
                context.mindMapId(),
                user.getId()
        );

        // Lock parent map while validating and saving.
        entityManager.refresh(
                mindMap,
                LockModeType.PESSIMISTIC_WRITE
        );

        MindMapNode node = getNode(
                context.nodeId(),
                mindMap.getId()
        );

        // Check whether the AI context has changed.
        if (!Objects.equals(
                    mindMap.getTitle(),
                    context.mindMapTitle())
                || !Objects.equals(
                    mindMap.getDescription(),
                    context.mindMapDescription())
                || !Objects.equals(
                    node.getLabel(),
                    context.nodeLabel())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Mind map context has changed. "
                    + "Please generate the notes again."
            );
        }

        StudyNote note = new StudyNote();

        note.setUser(user);
        note.setNode(node);
        note.setTopic(context.nodeLabel());
        note.setTitle(generatedNote.title().trim());
        note.setContent(generatedNote.content());

        StudyNote savedNote =
                studyNoteRepository.saveAndFlush(note);

        return new StudyNoteResponse(
                savedNote.getId(),
                savedNote.getTopic(),
                savedNote.getTitle(),
                savedNote.getContent(),
                savedNote.getCreatedAt(),
                savedNote.getUpdatedAt(),
                mindMap.getId(),
                node.getId()
        );
    }

    private User getUser(String email) {

        return userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.UNAUTHORIZED,
                                "User not found"
                        )
                );
    }

    private MindMap getOwnedMindMap(
            Long mindMapId,
            Long userId
    ) {

        return mindMapRepository
                .findByIdAndUserId(mindMapId, userId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Mind map not found"
                        )
                );
    }

    private MindMapNode getNode(
            Long nodeId,
            Long mindMapId
    ) {

        return nodeRepository
                .findByIdAndMindMapId(nodeId, mindMapId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Mind map node not found"
                        )
                );
    }
}