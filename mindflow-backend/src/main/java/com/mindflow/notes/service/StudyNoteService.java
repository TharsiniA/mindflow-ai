package com.mindflow.notes.service;

import com.mindflow.ai.exception.AiGenerationException;
import com.mindflow.ai.service.AiGenerationService;
import com.mindflow.notes.dto.*;
import com.mindflow.notes.entity.StudyNote;
import com.mindflow.notes.repository.StudyNoteRepository;
import com.mindflow.user.User;
import com.mindflow.user.UserRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import tools.jackson.databind.ObjectMapper;
import tools.jackson.core.JacksonException;

import java.util.List;

@Service
public class StudyNoteService {

    private final StudyNoteRepository studyNoteRepository;
    private final UserRepository userRepository;
    private final AiGenerationService aiGenerationService;
    private final StudyNotePromptBuilder promptBuilder;
    private final ObjectMapper objectMapper;

    public StudyNoteService(
            StudyNoteRepository studyNoteRepository,
            UserRepository userRepository,
            AiGenerationService aiGenerationService,
            StudyNotePromptBuilder promptBuilder,
            ObjectMapper objectMapper
    ) {
        this.studyNoteRepository = studyNoteRepository;
        this.userRepository = userRepository;
        this.aiGenerationService = aiGenerationService;
        this.promptBuilder = promptBuilder;
        this.objectMapper = objectMapper;
    }

    // Generate and save AI study notes
    public StudyNoteResponse generateStudyNote(
            String email,
            GenerateStudyNoteRequest request
    ) {

        User user = getUser(email);

        String topic = request.topic().trim();

        String prompt = promptBuilder.buildPrompt(topic);

        String json = aiGenerationService.generateJson(prompt);

        GeneratedStudyNote generatedNote;

        try {
            generatedNote = objectMapper.readValue(
                    json,
                    GeneratedStudyNote.class
            );
        } catch (JacksonException exception) {
            throw new AiGenerationException(
                    "AI returned invalid study note JSON"
            );
        }

        validateGeneratedNote(generatedNote);

        StudyNote studyNote = new StudyNote();

        studyNote.setUser(user);
        studyNote.setTopic(topic);
        studyNote.setTitle(generatedNote.title().trim());
        studyNote.setContent(generatedNote.content());

        StudyNote savedNote =
                studyNoteRepository.saveAndFlush(studyNote);

        return mapToResponse(savedNote);
    }

    // Get all study notes belonging to the current user
    @Transactional(readOnly = true)
    public List<StudyNoteSummaryResponse> getAllStudyNotes(
            String email
    ) {

        User user = getUser(email);

        return studyNoteRepository
                .findAllByUserIdOrderByUpdatedAtDesc(user.getId())
                .stream()
                .map(this::mapToSummaryResponse)
                .toList();
    }

    // Get a single study note
    @Transactional(readOnly = true)
    public StudyNoteResponse getStudyNote(
            String email,
            Long id
    ) {

        StudyNote studyNote = getOwnedStudyNote(email, id);

        return mapToResponse(studyNote);
    }

    // Update a study note
    @Transactional
    public StudyNoteResponse updateStudyNote(
            String email,
            Long id,
            UpdateStudyNoteRequest request
    ) {

        StudyNote studyNote = getOwnedStudyNote(email, id);

        studyNote.setTitle(request.title().trim());
        studyNote.setContent(request.content());

        StudyNote updatedNote =
                studyNoteRepository.saveAndFlush(studyNote);

        return mapToResponse(updatedNote);
    }

    // Delete a study note
    @Transactional
    public void deleteStudyNote(
            String email,
            Long id
    ) {

        StudyNote studyNote = getOwnedStudyNote(email, id);

        studyNoteRepository.delete(studyNote);
    }

    // Find the authenticated user
    private User getUser(String email) {

        return userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.UNAUTHORIZED,
                                "User not found"
                        )
                );
    }

    // Ownership validation
    private StudyNote getOwnedStudyNote(
            String email,
            Long id
    ) {

        User user = getUser(email);

        return studyNoteRepository
                .findByIdAndUserId(id, user.getId())
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Study note not found"
                        )
                );
    }

    // Validate AI-generated content
    private void validateGeneratedNote(
            GeneratedStudyNote note
    ) {

        if (note == null) {
            throw new AiGenerationException(
                    "AI returned an empty study note"
            );
        }

        if (note.title() == null
                || note.title().isBlank()
                || note.title().length() > 200) {

            throw new AiGenerationException(
                    "Invalid study note title"
            );
        }

        if (note.content() == null
                || note.content().isBlank()
                || note.content().length() > 50000) {

            throw new AiGenerationException(
                    "Invalid study note content"
            );
        }
    }

    // Convert entity to full response DTO
    private StudyNoteResponse mapToResponse(
            StudyNote studyNote
    ) {

        return new StudyNoteResponse(
                studyNote.getId(),
                studyNote.getTopic(),
                studyNote.getTitle(),
                studyNote.getContent(),
                studyNote.getCreatedAt(),
                studyNote.getUpdatedAt()
        );
    }

    // Convert entity to summary DTO
    private StudyNoteSummaryResponse mapToSummaryResponse(
            StudyNote studyNote
    ) {

        return new StudyNoteSummaryResponse(
                studyNote.getId(),
                studyNote.getTopic(),
                studyNote.getTitle(),
                studyNote.getCreatedAt(),
                studyNote.getUpdatedAt()
        );
    }
}