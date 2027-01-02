package com.mindflow.integration;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.mindflow.ai.service.AiGenerationService;
import com.mindflow.ai.schema.AiResponseSchema;
import com.mindflow.auth.recovery.PasswordRecoveryService;
import com.mindflow.user.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.testcontainers.postgresql.PostgreSQLContainer;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class BackendIntegrationTest {

    private static final PostgreSQLContainer DB =
            new PostgreSQLContainer("postgres:17-alpine");

    static {
        DB.start();
    }

    @DynamicPropertySource
    static void properties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", DB::getJdbcUrl);
        registry.add("spring.datasource.username", DB::getUsername);
        registry.add("spring.datasource.password", DB::getPassword);
        registry.add("spring.jpa.hibernate.ddl-auto", () -> "create-drop");
        registry.add("app.jwt.secret", () -> "dGVzdC1vbmx5LWtleS0zMi1ieXRlcy1sb25nISEhISE=");
        registry.add("app.ai.groq.api-key", () -> "test-only");
        registry.add("app.ai.gemini.api-key", () -> "test-only");
        registry.add("app.ai.fallback-enabled", () -> false);
    }

    @LocalServerPort
    int port;

    @MockitoBean
    AiGenerationService ai;

    @Autowired
    PasswordRecoveryService recovery;

    @Autowired
    UserRepository users;

    private final ObjectMapper json = new ObjectMapper();
    private final HttpClient client = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10)).build();

    private JsonNode call(String method, String path, String token,
                          Object body, int expected) throws Exception {
        HttpRequest.Builder request = HttpRequest.newBuilder(
                URI.create("http://localhost:" + port + "/api" + path))
                .timeout(Duration.ofSeconds(30));
        if (token != null) {
            request.header("Authorization", "Bearer " + token);
        }
        if (body != null) {
            request.header("Content-Type", "application/json");
        }
        request.method(method, body == null ? HttpRequest.BodyPublishers.noBody()
                : HttpRequest.BodyPublishers.ofString(json.writeValueAsString(body)));
        var response = client.send(request.build(), HttpResponse.BodyHandlers.ofString());
        assertEquals(expected, response.statusCode(), method + " " + path);
        return response.body().isBlank() ? json.nullNode() : json.readTree(response.body());
    }

    private String account() throws Exception {
        String email = UUID.randomUUID() + "@example.com";
        String password = "IntegrationTest123!";
        call("POST", "/auth/register", null,
                Map.of("fullName", "Integration QA", "email", email, "password", password), 201);
        String token = call("POST", "/auth/login", null,
                Map.of("email", email, "password", password), 200).path("token").asText();
        assertFalse(token.isBlank());
        assertEquals(email, call("GET", "/auth/me", token, null, 200).path("email").asText());
        return token;
    }

    @Test
    void publicHealthAndProtectedEndpoints() throws Exception {
        call("GET", "/health", null, null, 200);
        for (String path : new String[]{"/auth/me", "/mindmaps", "/notes", "/quizzes", "/progress/overview"}) {
            call("GET", path, null, null, 401);
            call("GET", path, "invalid-token", null, 401);
        }
    }

    @Test
    void registrationValidationAndLogin() throws Exception {
        call("POST", "/auth/register", null,
                Map.of("fullName", "", "email", "invalid", "password", "short"), 400);
        account();
    }

    @Test
    void mindMapPersistenceAndOwnership() throws Exception {
        String owner = account();
        String other = account();
        call("POST", "/mindmaps", owner, Map.of("title", ""), 400);
        long id = call("POST", "/mindmaps", owner,
                Map.of("title", "Integration graph", "description", "Test only"), 201).path("id").asLong();
        assertTrue(id > 0);
        String path = "/mindmaps/" + id;
        assertEquals("Integration graph", call("GET", path, owner, null, 200).path("title").asText());
        call("GET", path, other, null, 404);
        call("DELETE", path, other, null, 404);
        call("DELETE", path, owner, null, 204);
        call("GET", path, owner, null, 404);
    }

    @Test
    void newAccountProgressAndLists() throws Exception {
        String token = account();
        for (String path : new String[]{"/mindmaps", "/notes", "/quizzes", "/progress/activity", "/progress/quiz-performance"}) {
            JsonNode result = call("GET", path, token, null, 200);
            assertTrue(result.isArray(), path);
            assertEquals(0, result.size(), path);
        }
        JsonNode overview = call("GET", "/progress/overview", token, null, 200);
        for (String field : new String[]{"totalMindMaps", "totalStudyNotes", "totalQuizzes", "totalQuizAttempts"}) {
            assertEquals(0, overview.path(field).asInt(-1), field);
        }
    }

    @Test
    void mockedNoteGenerationAndOwnership() throws Exception {
        String owner = account();
        String other = account();
        when(ai.generateJson(anyString(), any(AiResponseSchema.class)))
                .thenReturn("{\"title\":\"Integration note\",\"content\":\"A study note about Java programming and object oriented design.\"}");
        JsonNode note = call("POST", "/notes/generate", owner, Map.of("topic", "Java"), 201);
        long id = note.path("id").asLong();
        assertTrue(id > 0);
        String path = "/notes/" + id;
        call("GET", path, owner, null, 200);
        call("GET", path, other, null, 404);
        call("DELETE", path, owner, null, 204);
        call("GET", path, owner, null, 404);
    }

    @Test
    void quizRequestValidation() throws Exception {
        String token = account();
        call("POST", "/quizzes/generate", token,
                Map.of("topic", "Java", "difficulty", "EASY", "numberOfQuestions", 3), 400);
    }

    @Test
    void registrationEdgeCasesAndNormalizedLogin() throws Exception {
        String mixedEmail = "QA.Edge." + UUID.randomUUID() + "@Example.COM";
        String normalizedEmail = mixedEmail.toLowerCase();
        String password = "IntegrationTest123!";

        call("POST", "/auth/register", null,
                Map.of("fullName", "Edge Case", "email", mixedEmail, "password", password), 201);
        call("POST", "/auth/register", null,
                Map.of("fullName", "Duplicate", "email", normalizedEmail, "password", password), 409);
        call("POST", "/auth/register", null,
                Map.of("fullName", "Too Long", "email", "long." + UUID.randomUUID() + "@example.com", "password", "€".repeat(25)), 400);

        String token = call("POST", "/auth/login", null,
                Map.of("email", normalizedEmail.toUpperCase(), "password", password), 200)
                .path("token").asText();
        assertFalse(token.isBlank());
    }

    @Test
    void aiMindMapGenerationLayoutPersistenceAndCrossUserIsolation() throws Exception {
        String owner = account();
        String other = account();

        String aiMapJson = """
                {
                  "title": "Binary Trees",
                  "description": "Hierarchical tree data structures",
                  "nodes": [
                    {"id": "n1", "label": "Binary Trees"},
                    {"id": "n2", "label": "Traversals"},
                    {"id": "n3", "label": "Variants"},
                    {"id": "n4", "label": "Operations"},
                    {"id": "n5", "label": "Inorder"},
                    {"id": "n6", "label": "Preorder"},
                    {"id": "n7", "label": "BST"},
                    {"id": "n8", "label": "AVL Tree"}
                  ],
                  "edges": [
                    {"source": "n1", "target": "n2", "label": "includes"},
                    {"source": "n1", "target": "n3", "label": "includes"},
                    {"source": "n1", "target": "n4", "label": "supports"},
                    {"source": "n2", "target": "n5", "label": "type"},
                    {"source": "n2", "target": "n6", "label": "type"},
                    {"source": "n3", "target": "n7", "label": "type"},
                    {"source": "n3", "target": "n8", "label": "type"}
                  ]
                }
                """;
        when(ai.generateJson(anyString(), eq(com.mindflow.ai.schema.AiSchemas.MIND_MAP)))
                .thenReturn(aiMapJson);

        JsonNode created = call("POST", "/ai/mindmaps/generate", owner, Map.of("topic", "Binary Trees"), 201);
        long mapId = created.path("id").asLong();
        assertEquals(8, created.path("nodes").size());
        assertEquals(7, created.path("edges").size());

        // Root placed at (0, 0) and branches distributed across both left and right sides
        JsonNode root = created.path("nodes").get(0);
        assertEquals(0.0, root.path("positionX").asDouble());
        assertEquals(0.0, root.path("positionY").asDouble());

        long firstNodeId = root.path("id").asLong();
        long version = created.path("version").asLong();

        // Concept preview is ownership-protected, version-aware and read-only.
        String expandPath = "/ai/mindmaps/" + mapId + "/nodes/" + firstNodeId + "/expand";
        when(ai.generateJson(anyString(), eq(com.mindflow.ai.schema.AiSchemas.CONCEPT_EXPANSION)))
                .thenReturn("""
                        {"explanation":"Binary trees have at most two children per node.",
                         "example":"A binary search tree stores ordered keys.",
                         "children":[{"label":"Tree height","relationship":"measures"}]}
                        """);
        call("POST", expandPath, null, Map.of("expectedVersion", version), 401);
        call("POST", expandPath, other, Map.of("expectedVersion", version), 404);
        call("POST", expandPath, owner, Map.of("expectedVersion", version + 1), 409);
        JsonNode expanded = call("POST", expandPath, owner, Map.of("expectedVersion", version), 200);
        assertEquals("Tree height", expanded.path("children").get(0).path("label").asText());
        JsonNode afterPreview = call("GET", "/mindmaps/" + mapId, owner, null, 200);
        assertEquals(version, afterPreview.path("version").asLong());
        assertEquals(8, afterPreview.path("nodes").size());

        // Cross-user isolation on mind map and graph update
        call("GET", "/mindmaps/" + mapId, other, null, 404);
        call("PUT", "/mindmaps/" + mapId + "/graph", other, Map.of(
                "expectedVersion", version,
                "nodes", java.util.List.of(Map.of("clientId", "c1", "id", firstNodeId, "label", "Hacked", "positionX", 0, "positionY", 0)),
                "edges", java.util.List.of()
        ), 404);

        // Stale version conflict
        call("PUT", "/mindmaps/" + mapId + "/graph", owner, Map.of(
                "expectedVersion", version + 99,
                "nodes", java.util.List.of(Map.of("clientId", "c1", "id", firstNodeId, "label", "Binary Trees", "positionX", 10, "positionY", 20)),
                "edges", java.util.List.of()
        ), 409);

        // Valid graph save increments version and preserves node ID
        JsonNode updated = call("PUT", "/mindmaps/" + mapId + "/graph", owner, Map.of(
                "expectedVersion", version,
                "nodes", java.util.List.of(Map.of("clientId", "c1", "id", firstNodeId, "label", "Binary Trees Updated", "positionX", 15, "positionY", 25)),
                "edges", java.util.List.of()
        ), 200);
        assertEquals(version + 1, updated.path("version").asLong());
        assertEquals("Binary Trees Updated", updated.path("nodes").get(0).path("label").asText());
    }

    @Test
    void quizGenerationScoringAndCrossUserIsolation() throws Exception {
        String owner = account();
        String other = account();

        String aiQuizJson = """
                {
                  "title": "Binary Search Quiz",
                  "description": "Practice binary search concepts",
                  "questions": [
                    {
                      "questionText": "What precondition is required for standard binary search on an array?",
                      "options": [
                        {"optionLabel": "A", "optionText": "The array is sorted", "correct": true},
                        {"optionLabel": "B", "optionText": "The array has even length", "correct": false},
                        {"optionLabel": "C", "optionText": "All values are positive", "correct": false},
                        {"optionLabel": "D", "optionText": "The array is a linked list", "correct": false}
                      ]
                    },
                    {
                      "questionText": "What is the worst-case time complexity of binary search on n elements?",
                      "options": [
                        {"optionLabel": "A", "optionText": "O(n)", "correct": false},
                        {"optionLabel": "B", "optionText": "O(log n)", "correct": true},
                        {"optionLabel": "C", "optionText": "O(n log n)", "correct": false},
                        {"optionLabel": "D", "optionText": "O(1)", "correct": false}
                      ]
                    },
                    {
                      "questionText": "How many elements remain after each comparison in binary search?",
                      "options": [
                        {"optionLabel": "A", "optionText": "About half", "correct": true},
                        {"optionLabel": "B", "optionText": "Only one fewer", "correct": false},
                        {"optionLabel": "C", "optionText": "About three quarters", "correct": false},
                        {"optionLabel": "D", "optionText": "Zero", "correct": false}
                      ]
                    },
                    {
                      "questionText": "Why is mid computed as low + (high - low) / 2 in fixed-width integers?",
                      "options": [
                        {"optionLabel": "A", "optionText": "To avoid integer overflow", "correct": true},
                        {"optionLabel": "B", "optionText": "To sort the array", "correct": false},
                        {"optionLabel": "C", "optionText": "To use floating-point division", "correct": false},
                        {"optionLabel": "D", "optionText": "To double the array size", "correct": false}
                      ]
                    },
                    {
                      "questionText": "In Java Arrays.binarySearch, what does a negative return value indicate?",
                      "options": [
                        {"optionLabel": "A", "optionText": "The key was not found", "correct": true},
                        {"optionLabel": "B", "optionText": "The array is empty only", "correct": false},
                        {"optionLabel": "C", "optionText": "The key is at index 0", "correct": false},
                        {"optionLabel": "D", "optionText": "The array contains negatives", "correct": false}
                      ]
                    }
                  ]
                }
                """;
        when(ai.generateJson(anyString(), eq(com.mindflow.ai.schema.AiSchemas.QUIZ)))
                .thenReturn(aiQuizJson);

        JsonNode quiz = call("POST", "/quizzes/generate", owner,
                Map.of("topic", "Binary Search", "difficulty", "MEDIUM", "numberOfQuestions", 5), 201);
        long quizId = quiz.path("id").asLong();
        assertEquals(5, quiz.path("totalQuestions").asInt());

        // Cross-user isolation
        call("GET", "/quizzes/" + quizId, other, null, 404);

        // Correct answers must move even when the model favors option A.
        // The first four questions use every answer position exactly once.
        JsonNode reloaded = call("GET", "/quizzes/" + quizId, owner, null, 200);
        assertEquals(quiz.path("questions"), reloaded.path("questions"));
        java.util.List<String> correctTexts = java.util.List.of(
                "The array is sorted", "O(log n)", "About half",
                "To avoid integer overflow", "The key was not found");
        java.util.Set<String> firstFourCorrectLabels = new java.util.HashSet<>();
        java.util.List<Map<String, Object>> answers = new java.util.ArrayList<>();
        for (int i = 0; i < 5; i++) {
            JsonNode q = quiz.path("questions").get(i);
            JsonNode options = q.path("options");
            assertEquals(4, options.size());
            JsonNode correct = null;
            JsonNode incorrect = null;
            for (int j = 0; j < 4; j++) {
                JsonNode option = options.get(j);
                assertEquals(String.valueOf((char) ('A' + j)), option.path("optionLabel").asText());
                assertFalse(option.has("correct"), "Answer key leaked before submission");
                if (correctTexts.get(i).equals(option.path("optionText").asText())) {
                    correct = option;
                } else {
                    incorrect = option;
                }
            }
            assertNotNull(correct);
            assertNotNull(incorrect);
            if (i < 4) firstFourCorrectLabels.add(correct.path("optionLabel").asText());
            // Choose the genuine correct answer by text, not by positional assumption.
            JsonNode selected = i == 1 ? incorrect : correct;
            answers.add(Map.of("questionId", q.path("id").asLong(),
                    "selectedOptionId", selected.path("id").asLong()));
        }
        assertEquals(java.util.Set.of("A", "B", "C", "D"), firstFourCorrectLabels);

        JsonNode result = call("POST", "/quizzes/" + quizId + "/submit", owner, Map.of("answers", answers), 200);
        assertEquals(4, result.path("score").asInt());
        assertEquals(5, result.path("totalQuestions").asInt());
        assertEquals(80.0, result.path("percentage").asDouble(), 0.01);

        long attemptId = result.path("attemptId").asLong();
        call("GET", "/quizzes/" + quizId + "/attempts", other, null, 404);
        call("GET", "/quizzes/attempts/" + attemptId, other, null, 404);
        call("GET", "/quizzes/attempts/" + attemptId, owner, null, 200);
    }

    @Test
    void passwordResetUsesSingleUseHashAndRevokesSessions() throws Exception {
        String old = account();
        String email = call("GET", "/auth/me", old, null, 200).path("email").asText();
        assertFalse(call("GET", "/auth/password-recovery/status", null, null, 200).path("enabled").asBoolean());
        call("POST", "/auth/forgot-password", null, Map.of("email", email), 503);
        var issued = recovery.issue(email).orElseThrow();
        assertFalse(users.findByEmail(email).orElseThrow().getPasswordResetHash().equals(issued.token()));
        assertTrue(recovery.issue(email).isEmpty(), "Per-account issuance cooldown");
        String replacement = "NewSecurePassword123!";
        call("POST", "/auth/reset-password", null,
                Map.of("token", issued.token(), "password", replacement), 204);
        call("GET", "/auth/me", old, null, 401);
        call("POST", "/auth/login", null, Map.of("email", email, "password", "IntegrationTest123!"), 401);
        String fresh = call("POST", "/auth/login", null,
                Map.of("email", email, "password", replacement), 200).path("token").asText();
        call("GET", "/auth/me", fresh, null, 200);
        call("POST", "/auth/reset-password", null,
                Map.of("token", issued.token(), "password", replacement), 400);
        assertNull(users.findByEmail(email).orElseThrow().getPasswordResetHash());
    }

    @Test
    void expiredResetAndAuthenticatedPasswordChange() throws Exception {
        String token = account();
        String email = call("GET", "/auth/me", token, null, 200).path("email").asText();
        var issued = recovery.issue(email).orElseThrow();
        var user = users.findByEmail(email).orElseThrow();
        user.setPasswordReset(user.getPasswordResetHash(),
                LocalDateTime.now(ZoneOffset.UTC).minusMinutes(1),
                LocalDateTime.now(ZoneOffset.UTC).minusMinutes(3));
        users.saveAndFlush(user);
        call("POST", "/auth/reset-password", null, Map.of("token", issued.token(), "password", "ReplacementPassword1"), 400);
        call("POST", "/auth/change-password", null, Map.of("currentPassword", "IntegrationTest123!", "newPassword", "ReplacementPassword1"), 401);
        call("POST", "/auth/change-password", token, Map.of("currentPassword", "wrong-password", "newPassword", "ReplacementPassword1"), 400);
        call("POST", "/auth/change-password", token, Map.of("currentPassword", "IntegrationTest123!", "newPassword", "ReplacementPassword1"), 204);
        call("GET", "/auth/me", token, null, 401);
        call("POST", "/auth/login", null, Map.of("email", email, "password", "ReplacementPassword1"), 200);
    }

    @Test
    void flashcardsPersistAndAreOwnedByAccount() throws Exception {
        String owner = account();
        String other = account();
        when(ai.generateJson(anyString(), any(AiResponseSchema.class))).thenReturn("""
                {"title":"SQL review","cards":[
                {"front":"What is SQL?","back":"A query language."},
                {"front":"What is a table?","back":"A relation."},
                {"front":"What is a key?","back":"An identifier."},
                {"front":"What is a row?","back":"A tuple."},
                {"front":"What is a column?","back":"An attribute."}]}
                """);
        call("POST", "/study-tools/flashcards", null, Map.of("topic","SQL","count",5), 401);
        call("POST", "/study-tools/flashcards", owner, Map.of("topic","SQL","count",3), 400);
        JsonNode deck = call("POST", "/study-tools/flashcards", owner, Map.of("topic","SQL","count",5), 201);
        assertEquals(5, deck.path("cards").size());
        long id = deck.path("id").asLong();
        assertEquals(id, call("GET", "/study-tools/flashcards", owner, null, 200).get(0).path("id").asLong());
        assertEquals(0, call("GET", "/study-tools/flashcards", other, null, 200).size());
        call("DELETE", "/study-tools/flashcards/" + id, other, null, 404);
        call("DELETE", "/study-tools/flashcards/" + id, owner, null, 204);
        assertEquals(0, call("GET", "/study-tools/flashcards", owner, null, 200).size());
    }

    @Test
    void groundedAssistantUsesOnlyOwnedNotesAndValidatesCitationIds() throws Exception {
        String owner = account();
        String other = account();
        when(ai.generateJson(anyString(), any(AiResponseSchema.class)))
                .thenReturn("{\"title\":\"Normalization\",\"content\":\"Normalization reduces redundancy in a relational database.\"}");
        long id = call("POST", "/notes/generate", owner, Map.of("topic","Normalization"), 201).path("id").asLong();
        var question = Map.of("question","Explain normalization redundancy", "shareNoteContext",true);
        call("POST", "/study-tools/ask", owner, Map.of("question","Normalization", "shareNoteContext",false), 400);
        when(ai.generateJson(anyString(), any(AiResponseSchema.class)))
                .thenReturn("{\"answer\":\"Normalization reduces redundancy.\",\"sourceIds\":[\"S1\"]}");
        JsonNode grounded = call("POST", "/study-tools/ask", owner, question, 200);
        assertEquals(id, grounded.path("sources").get(0).path("noteId").asLong());
        assertEquals(0, call("POST", "/study-tools/ask", other, question, 200).path("sources").size());
        when(ai.generateJson(anyString(), any(AiResponseSchema.class)))
                .thenReturn("{\"answer\":\"Invalid citation\",\"sourceIds\":[\"S99\"]}");
        call("POST", "/study-tools/ask", owner, question, 502);
    }
}

