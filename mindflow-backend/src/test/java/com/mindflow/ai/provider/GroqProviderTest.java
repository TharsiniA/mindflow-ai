package com.mindflow.ai.provider;

import com.mindflow.ai.config.AiProperties;
import com.mindflow.ai.exception.AiGenerationException;
import com.mindflow.ai.schema.AiSchemas;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.web.client.RestClient;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.*;

class GroqProviderTest {

    private HttpServer server;
    private ObjectMapper objectMapper;
    private GroqProvider provider;
    private final List<Integer> statuses = new CopyOnWriteArrayList<>();
    private final List<String> bodies = new CopyOnWriteArrayList<>();
    private final AtomicInteger calls = new AtomicInteger(0);

    @BeforeEach
    void setUp() throws IOException {
        objectMapper = new ObjectMapper();
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/chat/completions", exchange -> {
            int idx = Math.min(calls.getAndIncrement(), statuses.size() - 1);
            int status = statuses.get(idx);
            byte[] bytes = bodies.get(idx).getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().set("Content-Type", "application/json");
            exchange.sendResponseHeaders(status, bytes.length);
            try (OutputStream out = exchange.getResponseBody()) {
                out.write(bytes);
            }
        });
        server.start();

        String baseUrl = "http://127.0.0.1:" + server.getAddress().getPort();
        AiProperties properties = new AiProperties(
                "groq",
                false,
                10,
                new AiProperties.ProviderConfig("unused", "http://127.0.0.1:9", "gemini"),
                new AiProperties.ProviderConfig("test-key", baseUrl, "openai/gpt-oss-20b")
        );
        provider = new GroqProvider(RestClient.create(), properties, objectMapper);
    }

    @AfterEach
    void tearDown() {
        server.stop(0);
    }

    private String chatCompletion(String content) {
        return objectMapper.writeValueAsString(Map.of(
                "choices", List.of(Map.of(
                        "finish_reason", "stop",
                        "message", Map.of("content", content)
                ))
        ));
    }

    @Test
    void shouldRetryStructuredJsonAfterJsonValidateFailedAndSucceed() {
        statuses.addAll(List.of(400, 200));
        bodies.addAll(List.of(
                "{\"error\":{\"code\":\"json_validate_failed\"}}",
                chatCompletion("{\"title\":\"Maps\",\"description\":\"Desc\",\"nodes\":[],\"edges\":[]}")
        ));

        String result = provider.generateJson("Generate map", AiSchemas.MIND_MAP);
        assertTrue(result.contains("\"title\":\"Maps\""));
        assertEquals(2, calls.get());
    }

    @Test
    void shouldRetryPlainMarkdownNoteOnServerErrorAndExtractTitle() {
        statuses.addAll(List.of(500, 200));
        bodies.addAll(List.of(
                "{\"error\":{\"code\":\"internal_error\"}}",
                chatCompletion("# Binary Search\n\nDivide and conquer search.\n\n- Halves search space")
        ));

        String json = provider.generateJson("Binary Search", AiSchemas.STUDY_NOTE);
        JsonNode parsed = objectMapper.readTree(json);
        assertEquals("Binary Search", parsed.path("title").asText());
        assertTrue(parsed.path("content").asText().contains("- Halves search space"));
        assertEquals(2, calls.get());
    }

    @Test
    void shouldReportRateLimitSafelyOnHttp429() {
        statuses.add(429);
        bodies.add("{\"error\":{\"code\":\"rate_limit_exceeded\"}}");

        AiGenerationException exception = assertThrows(
                AiGenerationException.class,
                () -> provider.generateJson("Binary Search", AiSchemas.STUDY_NOTE)
        );
        assertTrue(exception.getMessage().toLowerCase().contains("rate limit"));
    }

    @Test
    void shouldRejectCodeFencedStudyNoteMarkdownAfterRetry() {
        statuses.addAll(List.of(200, 200));
        bodies.addAll(List.of(
                chatCompletion("```markdown\n# Wrapped\nText\n```"),
                chatCompletion("```markdown\n# Wrapped\nText\n```")
        ));

        AiGenerationException exception = assertThrows(
                AiGenerationException.class,
                () -> provider.generateJson("Topic", AiSchemas.STUDY_NOTE)
        );
        assertEquals("Invalid study note Markdown", exception.getMessage());
        assertEquals(2, calls.get());
    }
}
