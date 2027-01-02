package com.mindflow.ai.controller;

import com.mindflow.ai.dto.GenerateMindMapRequest;
import com.mindflow.ai.dto.ConceptExpansion;
import com.mindflow.ai.dto.ExpandConceptRequest;
import com.mindflow.ai.service.ConceptExpansionService;
import com.mindflow.ai.service.AiMindMapService;
import com.mindflow.mindmap.dto.MindMapResponse;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/ai")
public class AiController {

    private final AiMindMapService aiMindMapService;

    private final ConceptExpansionService expansionService;

    public AiController(AiMindMapService aiMindMapService, ConceptExpansionService expansionService) {
        this.aiMindMapService = aiMindMapService;
        this.expansionService = expansionService;
    }

    @PostMapping("/mindmaps/generate")
    public ResponseEntity<MindMapResponse> generateMindMap(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody GenerateMindMapRequest request) {

        MindMapResponse response =
                aiMindMapService.generateMindMap(
                        userDetails.getUsername(),
                        request
                );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }
    @PostMapping("/mindmaps/{mapId}/nodes/{nodeId}/expand")
    public ConceptExpansion expandConcept(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long mapId, @PathVariable Long nodeId,
            @Valid @RequestBody ExpandConceptRequest request) {
        return expansionService.expand(userDetails.getUsername(), mapId, nodeId, request.expectedVersion());
    }
}