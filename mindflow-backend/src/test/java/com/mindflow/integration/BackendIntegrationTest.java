package com.mindflow.integration;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.mindflow.ai.service.AiGenerationService;
import com.mindflow.ai.schema.AiResponseSchema;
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
}
