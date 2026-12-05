package com.mindflow.ai.service;

import com.mindflow.ai.schema.AiSchemas;

import com.mindflow.ai.dto.GenerateMindMapRequest;
import com.mindflow.ai.dto.GeneratedMindMap;
import com.mindflow.ai.exception.AiGenerationException;

import com.mindflow.mindmap.dto.CreateMindMapRequest;
import com.mindflow.mindmap.dto.SaveGraphRequest;
import com.mindflow.mindmap.dto.NodeRequest;
import com.mindflow.mindmap.dto.EdgeRequest;
import com.mindflow.mindmap.dto.MindMapResponse;
import com.mindflow.mindmap.service.MindMapService;

import org.springframework.stereotype.Service;

import tools.jackson.databind.ObjectMapper;
import tools.jackson.core.JacksonException;

import java.util.List;

@Service
public class AiMindMapService {

    private final AiGenerationService aiGenerationService;
    private final AiPromptBuilder promptBuilder;
    private final AiMindMapValidator validator;
    private final AiGraphLayoutService layoutService;
    private final MindMapService mindMapService;
    private final ObjectMapper objectMapper;

    public AiMindMapService(
            AiGenerationService aiGenerationService,
            AiPromptBuilder promptBuilder,
            AiMindMapValidator validator,
            AiGraphLayoutService layoutService,
            MindMapService mindMapService,
            ObjectMapper objectMapper) {

        this.aiGenerationService = aiGenerationService;
        this.promptBuilder = promptBuilder;
        this.validator = validator;
        this.layoutService = layoutService;
        this.mindMapService = mindMapService;
        this.objectMapper = objectMapper;
    }

    public MindMapResponse generateMindMap(
            String email,
            GenerateMindMapRequest request) {

        // 1. Build AI prompt
        String prompt = promptBuilder.buildMindMapPrompt(
                request.topic().trim()
        );

        // 2. Generate JSON
        String json = aiGenerationService.generateJson(prompt,AiSchemas.MIND_MAP);

        // 3. Parse JSON
        GeneratedMindMap generatedMindMap;

        try {
            generatedMindMap = objectMapper.readValue(
                    json,
                    GeneratedMindMap.class
            );
        } catch (JacksonException exception) {
            throw new AiGenerationException(
                    "AI returned invalid JSON"
            );
        }

        // 4. Validate generated graph
        validator.validate(generatedMindMap);

        // 5. Calculate node positions
        List<NodeRequest> nodes =
                layoutService.calculatePositions(
                        generatedMindMap
                );

        // 6. Convert edges
        List<EdgeRequest> edges =
                generatedMindMap.edges()
                        .stream()
                        .map(edge -> new EdgeRequest(
                                edge.source(),
                                edge.target(),
                                edge.label()
                        ))
                        .toList();

        // 7. Prepare database requests
        CreateMindMapRequest createRequest =
                new CreateMindMapRequest(
                        generatedMindMap.title(),
                        generatedMindMap.description()
                );

        SaveGraphRequest graphRequest =
                new SaveGraphRequest(nodes, edges);

        // 8. Save mind map
        return mindMapService.createMindMapWithGraph(
                email,
                createRequest,
                graphRequest
        );
    }
}