package com.mindflow.mindmap.controller;

import com.mindflow.mindmap.dto.*;
import com.mindflow.mindmap.service.MindMapService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/mindmaps")
public class MindMapController {

    private final MindMapService mindMapService;

    public MindMapController(MindMapService mindMapService) {
        this.mindMapService = mindMapService;
    }

    // Create mind map
    @PostMapping
    public ResponseEntity<MindMapResponse> createMindMap(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody CreateMindMapRequest request) {

        MindMapResponse response = mindMapService.createMindMap(
                userDetails.getUsername(),
                request
        );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    // Get all mind maps
    @GetMapping
    public ResponseEntity<List<MindMapSummaryResponse>>
            getAllMindMaps(
            @AuthenticationPrincipal UserDetails userDetails) {

        return ResponseEntity.ok(
                mindMapService.getAllMindMaps(
                        userDetails.getUsername()
                )
        );
    }

    // Get mind map by ID
    @GetMapping("/{id}")
    public ResponseEntity<MindMapResponse> getMindMap(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long id) {

        return ResponseEntity.ok(
                mindMapService.getMindMap(
                        userDetails.getUsername(), id
                )
        );
    }

    // Update mind map
    @PutMapping("/{id}")
    public ResponseEntity<MindMapResponse> updateMindMap(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long id,
            @Valid @RequestBody UpdateMindMapRequest request) {

        return ResponseEntity.ok(
                mindMapService.updateMindMap(
                        userDetails.getUsername(),
                        id,
                        request
                )
        );
    }

    // Save nodes and edges
    @PutMapping("/{id}/graph")
    public ResponseEntity<MindMapResponse> saveGraph(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long id,
            @Valid @RequestBody SaveGraphRequest request) {

        return ResponseEntity.ok(
                mindMapService.saveGraph(
                        userDetails.getUsername(),
                        id,
                        request
                )
        );
    }

    // Delete mind map
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteMindMap(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long id) {

        mindMapService.deleteMindMap(
                userDetails.getUsername(), id
        );

        return ResponseEntity.noContent().build();
    }
}