package com.mindflow.ai.service;

import com.mindflow.ai.exception.AiGenerationException;
import com.mindflow.ai.schema.AiSchemas;
import com.mindflow.mindmap.dto.MindMapResponse;
import com.mindflow.mindmap.dto.NodeResponse;
import com.mindflow.mindmap.service.MindMapService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.ObjectMapper;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class ConceptExpansionServiceTest {
    private final MindMapService maps = mock(MindMapService.class);
    private final AiGenerationService ai = mock(AiGenerationService.class);
    private final ConceptExpansionService service = new ConceptExpansionService(maps, ai, new ObjectMapper());

    @BeforeEach
    void fixture() {
        when(maps.getMindMap("owner@example.com", 1L)).thenReturn(new MindMapResponse(
                1L, "Data structures", "", null, null, 4L,
                List.of(new NodeResponse(10L, "Binary trees", 0, 0),
                        new NodeResponse(11L, "Search tree", 0, 0)), List.of()));
    }

    @Test
    void validatesAndDeduplicatesSuggestionsWithoutWritingGraph() {
        when(ai.generateJson(anyString(), eq(AiSchemas.CONCEPT_EXPANSION))).thenReturn("""
                {"explanation":"Trees organize data hierarchically.","example":"A directory tree.",
                 "children":[{"label":" Search   tree ","relationship":"includes"},
                 {"label":"AVL rotations","relationship":"uses"},
                 {"label":"AVL rotations","relationship":"uses"}]}
                """);
        var result = service.expand("owner@example.com", 1L, 10L, 4L);
        assertEquals(1, result.children().size());
        assertEquals("AVL rotations", result.children().getFirst().label());
        verify(maps).getMindMap("owner@example.com", 1L);
        verifyNoMoreInteractions(maps);
    }

    @Test
    void deniesOwnershipBeforeCallingAi() {
        when(maps.getMindMap("other@example.com", 1L))
                .thenThrow(new ResponseStatusException(HttpStatus.NOT_FOUND));
        assertEquals(HttpStatus.NOT_FOUND, assertThrows(ResponseStatusException.class,
                () -> service.expand("other@example.com", 1L, 10L, 4L)).getStatusCode());
        verifyNoInteractions(ai);
    }

    @Test
    void rejectsStaleVersionAndForeignNodeBeforeCallingAi() {
        assertEquals(HttpStatus.CONFLICT, assertThrows(ResponseStatusException.class,
                () -> service.expand("owner@example.com", 1L, 10L, 3L)).getStatusCode());
        assertEquals(HttpStatus.NOT_FOUND, assertThrows(ResponseStatusException.class,
                () -> service.expand("owner@example.com", 1L, 999L, 4L)).getStatusCode());
        verifyNoInteractions(ai);
    }

    @Test
    void rejectsInvalidGeneratedContent() {
        when(ai.generateJson(anyString(), eq(AiSchemas.CONCEPT_EXPANSION))).thenReturn("""
                {"explanation":"","example":"Example","children":[]}
                """);
        assertThrows(AiGenerationException.class,
                () -> service.expand("owner@example.com", 1L, 10L, 4L));
    }
}
