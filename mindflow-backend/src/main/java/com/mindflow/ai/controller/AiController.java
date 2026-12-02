package com.mindflow.ai.controller;

import com.mindflow.ai.dto.GenerateMindMapRequest;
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

    public AiController(AiMindMapService aiMindMapService) {
        this.aiMindMapService = aiMindMapService;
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
}