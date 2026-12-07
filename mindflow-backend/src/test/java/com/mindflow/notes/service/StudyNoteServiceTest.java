package com.mindflow.notes.service;

import com.mindflow.ai.exception.AiGenerationException;
import com.mindflow.ai.schema.AiSchemas;
import com.mindflow.ai.service.AiGenerationService;

import com.mindflow.notes.dto.*;
import com.mindflow.notes.entity.StudyNote;
import com.mindflow.notes.repository.StudyNoteRepository;

import com.mindflow.user.User;
import com.mindflow.user.UserRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import tools.jackson.databind.ObjectMapper;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class StudyNoteServiceTest {

    private StudyNoteRepository studyNoteRepository;
    private UserRepository userRepository;
    private AiGenerationService aiGenerationService;
    private StudyNotePromptBuilder promptBuilder;
    private NodeStudyNotePersistenceService nodePersistenceService;

    private StudyNoteService studyNoteService;
    private User user;

    private static final Long USER_ID = 1L;
    private static final Long NOTE_ID = 10L;

    private static final String EMAIL =
            "test@mindflow.com";

    private static final String TOPIC =
            "Java Programming";

    private static final String PROMPT =
            "Generate Java study notes";

    private static final String VALID_JSON = """
            {
                "title": "Java Basics",
                "content": "Java is an object-oriented programming language."
            }
            """;

    @BeforeEach
    void setUp() {

        studyNoteRepository =
                mock(StudyNoteRepository.class);

        userRepository =
                mock(UserRepository.class);

        aiGenerationService =
                mock(AiGenerationService.class);

        promptBuilder =
                mock(StudyNotePromptBuilder.class);

        nodePersistenceService =
                mock(NodeStudyNotePersistenceService.class);

        ObjectMapper objectMapper = new ObjectMapper();

        studyNoteService = new StudyNoteService(
                studyNoteRepository,
                userRepository,
                aiGenerationService,
                promptBuilder,
                objectMapper,
                nodePersistenceService
        );

        user = mock(User.class);

        when(user.getId()).thenReturn(USER_ID);

        when(userRepository.findByEmail(EMAIL))
                .thenReturn(Optional.of(user));
    }

    // Helper: configure AI response
    private void configureAiResponse(String json) {

        when(promptBuilder.buildPrompt(TOPIC))
                .thenReturn(PROMPT);

        when(aiGenerationService.generateJson(
                PROMPT,
                AiSchemas.STUDY_NOTE
        )).thenReturn(json);
    }

    // Helper: create an existing study note
    private StudyNote createStudyNote() {

        StudyNote note = new StudyNote();

        note.setUser(user);
        note.setTopic(TOPIC);
        note.setTitle("Java Basics");
        note.setContent("Original study content");

        return note;
    }

    // Helper: configure owned note
    private void configureOwnedNote(StudyNote note) {

        when(studyNoteRepository.findByIdAndUserId(
                NOTE_ID,
                USER_ID
        )).thenReturn(Optional.of(note));
    }

    // Helper: return saved entity
    private void configureSave() {

        when(studyNoteRepository.saveAndFlush(
                any(StudyNote.class)
        )).thenAnswer(invocation ->
                invocation.getArgument(0)
        );
    }

    // Test 1: Generate valid standalone study note
    @Test
    void shouldGenerateValidStudyNote() {

        configureAiResponse(VALID_JSON);
        configureSave();

        StudyNoteResponse result =
                studyNoteService.generateStudyNote(
                        EMAIL,
                        new GenerateStudyNoteRequest(TOPIC)
                );

        assertNotNull(result);
        assertEquals(TOPIC, result.topic());
        assertEquals("Java Basics", result.title());

        assertEquals(
                "Java is an object-oriented programming language.",
                result.content()
        );

        assertNull(result.nodeId());
        assertNull(result.mindMapId());

        verify(studyNoteRepository)
                .saveAndFlush(argThat(note ->
                        note.getUser() == user
                                && TOPIC.equals(note.getTopic())
                                && "Java Basics".equals(note.getTitle())
                ));

        verify(aiGenerationService)
                .generateJson(
                        PROMPT,
                        AiSchemas.STUDY_NOTE
                );
    }

    // Test 2: Invalid AI JSON
    @Test
    void shouldRejectInvalidAiJson() {

        configureAiResponse("{ invalid json");

        AiGenerationException exception = assertThrows(
                AiGenerationException.class,
                () -> studyNoteService.generateStudyNote(
                        EMAIL,
                        new GenerateStudyNoteRequest(TOPIC)
                )
        );

        assertEquals(
                "AI returned invalid study note JSON",
                exception.getMessage()
        );

        verify(studyNoteRepository, never())
                .saveAndFlush(any(StudyNote.class));
    }

    // Test 3: Invalid generated title
    @Test
    void shouldRejectInvalidGeneratedTitle() {

        configureAiResponse("""
                {
                    "title": " ",
                    "content": "Valid study content"
                }
                """);

        AiGenerationException exception = assertThrows(
                AiGenerationException.class,
                () -> studyNoteService.generateStudyNote(
                        EMAIL,
                        new GenerateStudyNoteRequest(TOPIC)
                )
        );

        assertEquals(
                "Invalid study note title",
                exception.getMessage()
        );

        verify(studyNoteRepository, never())
                .saveAndFlush(any(StudyNote.class));
    }

    // Test 4: Invalid generated content
    @Test
    void shouldRejectInvalidGeneratedContent() {

        configureAiResponse("""
                {
                    "title": "Java Basics",
                    "content": " "
                }
                """);

        AiGenerationException exception = assertThrows(
                AiGenerationException.class,
                () -> studyNoteService.generateStudyNote(
                        EMAIL,
                        new GenerateStudyNoteRequest(TOPIC)
                )
        );

        assertEquals(
                "Invalid study note content",
                exception.getMessage()
        );

        verify(studyNoteRepository, never())
                .saveAndFlush(any(StudyNote.class));
    }

    // Test 5: Get only current user's notes
    @Test
    void shouldReturnCurrentUsersNotes() {

        StudyNote note = createStudyNote();

        when(studyNoteRepository
                .findAllByUserIdOrderByUpdatedAtDesc(USER_ID))
                .thenReturn(List.of(note));

        List<StudyNoteSummaryResponse> result =
                studyNoteService.getAllStudyNotes(EMAIL);

        assertEquals(1, result.size());
        assertEquals(TOPIC, result.get(0).topic());
        assertEquals("Java Basics", result.get(0).title());

        verify(studyNoteRepository)
                .findAllByUserIdOrderByUpdatedAtDesc(USER_ID);

        verifyNoMoreInteractions(studyNoteRepository);
    }

    // Test 6: Get an owned study note
    @Test
    void shouldReturnOwnedStudyNote() {

        StudyNote note = createStudyNote();

        configureOwnedNote(note);

        StudyNoteResponse result =
                studyNoteService.getStudyNote(
                        EMAIL,
                        NOTE_ID
                );

        assertEquals(TOPIC, result.topic());
        assertEquals("Java Basics", result.title());

        assertEquals(
                "Original study content",
                result.content()
        );

        verify(studyNoteRepository)
                .findByIdAndUserId(NOTE_ID, USER_ID);
    }

    // Test 7: Update an owned study note
    @Test
    void shouldUpdateOwnedStudyNote() {

        StudyNote note = createStudyNote();

        configureOwnedNote(note);
        configureSave();

        UpdateStudyNoteRequest request =
                new UpdateStudyNoteRequest(
                        "Updated Java Notes",
                        "Updated study content"
                );

        StudyNoteResponse result =
                studyNoteService.updateStudyNote(
                        EMAIL,
                        NOTE_ID,
                        request
                );

        assertEquals(
                "Updated Java Notes",
                result.title()
        );

        assertEquals(
                "Updated study content",
                result.content()
        );

        assertEquals(TOPIC, result.topic());

        verify(studyNoteRepository)
                .saveAndFlush(note);
    }

    // Test 8: Delete an owned study note
    @Test
    void shouldDeleteOwnedStudyNote() {

        StudyNote note = createStudyNote();

        configureOwnedNote(note);

        studyNoteService.deleteStudyNote(
                EMAIL,
                NOTE_ID
        );

        verify(studyNoteRepository)
                .findByIdAndUserId(NOTE_ID, USER_ID);

        verify(studyNoteRepository)
                .delete(note);
    }

    // Test 9: Reject unauthorized note access
    @Test
    void shouldRejectUnauthorizedNoteAccess() {

        when(studyNoteRepository.findByIdAndUserId(
                NOTE_ID,
                USER_ID
        )).thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> studyNoteService.getStudyNote(
                        EMAIL,
                        NOTE_ID
                )
        );

        assertEquals(
                HttpStatus.NOT_FOUND,
                exception.getStatusCode()
        );

        assertEquals(
                "Study note not found",
                exception.getReason()
        );
    }

    // Test 10: Reject unauthorized note update
    @Test
    void shouldRejectUnauthorizedNoteUpdate() {

        when(studyNoteRepository.findByIdAndUserId(
                NOTE_ID,
                USER_ID
        )).thenReturn(Optional.empty());

        UpdateStudyNoteRequest request =
                new UpdateStudyNoteRequest(
                        "Unauthorized update",
                        "Unauthorized content"
                );

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> studyNoteService.updateStudyNote(
                        EMAIL,
                        NOTE_ID,
                        request
                )
        );

        assertEquals(
                HttpStatus.NOT_FOUND,
                exception.getStatusCode()
        );

        verify(studyNoteRepository, never())
                .saveAndFlush(any(StudyNote.class));
    }

    // Test 11: Reject unauthorized note deletion
    @Test
    void shouldRejectUnauthorizedNoteDeletion() {

        when(studyNoteRepository.findByIdAndUserId(
                NOTE_ID,
                USER_ID
        )).thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> studyNoteService.deleteStudyNote(
                        EMAIL,
                        NOTE_ID
                )
        );

        assertEquals(
                HttpStatus.NOT_FOUND,
                exception.getStatusCode()
        );

        verify(studyNoteRepository, never())
                .delete(any(StudyNote.class));
    }

    // Test 12: Generate node-specific study note
    @Test
    void shouldGenerateNodeSpecificStudyNote() {

        Long mindMapId = 6L;
        Long nodeId = 62L;

        NodeStudyContext context =
                new NodeStudyContext(
                        USER_ID,
                        mindMapId,
                        nodeId,
                        "Computer Networks",
                        "Networking concepts",
                        "Routing Algorithms"
                );

        String nodePrompt =
                "Generate contextual routing notes";

        String nodeJson = """
                {
                    "title": "Routing Algorithms",
                    "content": "Routing algorithms determine network paths."
                }
                """;

        GeneratedStudyNote generatedNote =
                new GeneratedStudyNote(
                        "Routing Algorithms",
                        "Routing algorithms determine network paths."
                );

        StudyNoteResponse savedResponse =
                new StudyNoteResponse(
                        NOTE_ID,
                        "Routing Algorithms",
                        generatedNote.title(),
                        generatedNote.content(),
                        null,
                        null,
                        mindMapId,
                        nodeId
                );

        when(nodePersistenceService.loadContext(
                EMAIL,
                mindMapId,
                nodeId
        )).thenReturn(context);

        when(promptBuilder.buildNodePrompt(
                context.mindMapTitle(),
                context.mindMapDescription(),
                context.nodeLabel()
        )).thenReturn(nodePrompt);

        when(aiGenerationService.generateJson(
                nodePrompt,
                AiSchemas.STUDY_NOTE
        )).thenReturn(nodeJson);

        when(nodePersistenceService.saveGeneratedNote(
                EMAIL,
                context,
                generatedNote
        )).thenReturn(savedResponse);

        StudyNoteResponse result =
                studyNoteService.generateNodeStudyNote(
                        EMAIL,
                        new GenerateNodeStudyNoteRequest(
                                mindMapId,
                                nodeId
                        )
                );

        assertEquals(NOTE_ID, result.id());
        assertEquals(mindMapId, result.mindMapId());
        assertEquals(nodeId, result.nodeId());

        assertEquals(
                "Routing Algorithms",
                result.title()
        );

        verify(nodePersistenceService)
                .loadContext(
                        EMAIL,
                        mindMapId,
                        nodeId
                );

        verify(nodePersistenceService)
                .saveGeneratedNote(
                        EMAIL,
                        context,
                        generatedNote
                );

        verify(studyNoteRepository, never())
                .saveAndFlush(any(StudyNote.class));
    }
}