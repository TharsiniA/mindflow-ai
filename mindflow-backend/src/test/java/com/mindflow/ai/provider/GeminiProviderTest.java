package com.mindflow.ai.provider;

import com.mindflow.ai.config.AiProperties;
import com.mindflow.ai.exception.AiGenerationException;
import com.mindflow.ai.schema.AiSchemas;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.Test;
import org.springframework.web.client.RestClient;
import tools.jackson.databind.ObjectMapper;

import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.*;

class GeminiProviderTest {
    private final ObjectMapper mapper = new ObjectMapper();

    @Test
    void sendsSchemaAndIgnoresThoughtParts() throws Exception {
        AtomicReference<String> sent = new AtomicReference<>();
        AtomicReference<String> key = new AtomicReference<>();
        var server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/models/flash:generateContent", exchange -> {
            sent.set(new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
            key.set(exchange.getRequestHeaders().getFirst("x-goog-api-key"));
            byte[] response = mapper.writeValueAsBytes(Map.of("candidates", List.of(Map.of(
                    "finishReason", "STOP", "content", Map.of("parts", List.of(
                            Map.of("thought", true, "text", "internal"), Map.of("text", "{\"title\":\"Test\"}")))))));
            exchange.getResponseHeaders().set("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, response.length);
            try (var out = exchange.getResponseBody()) { out.write(response); }
        });
        server.start();
        try {
            var provider = provider(server);
            assertEquals("Test", mapper.readTree(provider.generateJson("prompt", AiSchemas.MIND_MAP)).path("title").asText());
            assertEquals("test-only", key.get());
            var cfg = mapper.readTree(sent.get()).path("generationConfig");
            assertEquals("application/json", cfg.path("responseMimeType").asText());
            assertTrue(cfg.path("responseJsonSchema").path("properties").has("nodes"));
        } finally { server.stop(0); }
    }

    @Test
    void markdownNotesAreSerializedLocally() throws Exception {
        var server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/models/flash:generateContent", exchange -> {
            byte[] response = mapper.writeValueAsBytes(Map.of("candidates", List.of(Map.of(
                    "finishReason", "STOP", "content", Map.of("parts", List.of(Map.of("text", "# TCP\n\nReliable transfer.")))))));
            exchange.getResponseHeaders().set("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, response.length);
            try (var out = exchange.getResponseBody()) { out.write(response); }
        });
        server.start();
        try {
            var note = mapper.readTree(provider(server).generateJson("prompt", AiSchemas.STUDY_NOTE));
            assertEquals("TCP", note.path("title").asText());
            assertEquals("Reliable transfer.", note.path("content").asText());
        } finally { server.stop(0); }
    }

    @Test
    void missingKeyFailsBeforeRequest() {
        var provider = new GeminiProvider(RestClient.create(),
                new AiProperties.ProviderConfig("", "http://127.0.0.1:9", "flash"), mapper, "gemini");
        assertThrows(AiGenerationException.class, () -> provider.generateJson("prompt", AiSchemas.MIND_MAP));
    }

    private GeminiProvider provider(HttpServer server) {
        return new GeminiProvider(RestClient.create(), new AiProperties.ProviderConfig("test-only",
                "http://127.0.0.1:" + server.getAddress().getPort(), "flash"), mapper, "gemini");
    }
}
