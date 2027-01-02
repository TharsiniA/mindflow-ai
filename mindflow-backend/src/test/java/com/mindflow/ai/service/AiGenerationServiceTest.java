package com.mindflow.ai.service;

import com.mindflow.ai.config.AiProperties;
import com.mindflow.ai.exception.AiGenerationException;
import com.mindflow.ai.provider.AiProvider;
import com.mindflow.ai.schema.AiSchemas;
import org.junit.jupiter.api.Test;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class AiGenerationServiceTest {
    private AiProvider provider(String name) {
        AiProvider provider = mock(AiProvider.class);
        when(provider.getName()).thenReturn(name);
        return provider;
    }

    private AiProperties config(String key, boolean fallback) {
        return new AiProperties("auto", fallback, 30,
                new AiProperties.ProviderConfig(key, "https://example.com", "flash"),
                new AiProperties.ProviderConfig("test-key", "https://example.com", "groq"));
    }

    @Test
    void autoUsesFlashAndFallsBackToGroq() {
        AiProvider flash = provider("gemini"), groq = provider("groq");
        when(flash.generateJson("prompt", AiSchemas.MIND_MAP)).thenThrow(new AiGenerationException("Unavailable"));
        when(groq.generateJson("prompt", AiSchemas.MIND_MAP)).thenReturn("graph");
        assertEquals("graph", new AiGenerationService(List.of(groq, flash), config("test-key", true))
                .generateJson("prompt", AiSchemas.MIND_MAP));
        var inOrder = inOrder(flash, groq);
        inOrder.verify(flash).generateJson("prompt", AiSchemas.MIND_MAP);
        inOrder.verify(groq).generateJson("prompt", AiSchemas.MIND_MAP);
    }

    @Test
    void noGeminiKeyUsesGroq() {
        AiProvider flash = provider("gemini"), groq = provider("groq");
        when(groq.generateJson("prompt", AiSchemas.MIND_MAP)).thenReturn("graph");
        assertEquals("graph", new AiGenerationService(List.of(flash, groq), config("", true))
                .generateJson("prompt", AiSchemas.MIND_MAP));
        verify(flash, never()).generateJson(anyString(), any());
    }

    @Test
    void proIsOnlyUsedForExpansionWhenExplicitlyRegistered() {
        AiProvider flash = provider("gemini"), groq = provider("groq"), pro = provider("gemini-pro");
        when(flash.generateJson("prompt", AiSchemas.MIND_MAP)).thenReturn("map");
        when(pro.generateJson("prompt", AiSchemas.CONCEPT_EXPANSION)).thenReturn("concept");
        var service = new AiGenerationService(List.of(pro, flash, groq), config("test-key", true));
        assertEquals("map", service.generateJson("prompt", AiSchemas.MIND_MAP));
        assertEquals("concept", service.generateJson("prompt", AiSchemas.CONCEPT_EXPANSION));
        verify(pro, never()).generateJson("prompt", AiSchemas.MIND_MAP);
    }

    @Test
    void disablingFallbackPropagatesFailure() {
        AiProvider flash = provider("gemini"), groq = provider("groq");
        when(flash.generateJson("prompt", AiSchemas.MIND_MAP)).thenThrow(new AiGenerationException("Unavailable"));
        assertThrows(AiGenerationException.class, () -> new AiGenerationService(List.of(flash, groq), config("test-key", false))
                .generateJson("prompt", AiSchemas.MIND_MAP));
        verify(groq, never()).generateJson(anyString(), any());
    }
}
