package com.mindflow.notes.controller;

import com.mindflow.notes.dto.*;
import com.mindflow.notes.service.StudyNoteService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/notes")
public class StudyNoteController {

    private final StudyNoteService studyNoteService;

    public StudyNoteController(
            StudyNoteService studyNoteService
    ) {
        this.studyNoteService = studyNoteService;
    }

    // Generate standalone AI study notes
    @PostMapping("/generate")
    public ResponseEntity<StudyNoteResponse> generateStudyNote(

            @AuthenticationPrincipal UserDetails userDetails,

            @Valid @RequestBody GenerateStudyNoteRequest request
    ) {

        StudyNoteResponse response =
                studyNoteService.generateStudyNote(
                        userDetails.getUsername(),
                        request
                );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    // Generate AI study notes from a mind map node
    @PostMapping("/generate/from-node")
    public ResponseEntity<StudyNoteResponse> generateNodeStudyNote(

            @AuthenticationPrincipal UserDetails userDetails,

            @Valid @RequestBody GenerateNodeStudyNoteRequest request
    ) {

        StudyNoteResponse response =
                studyNoteService.generateNodeStudyNote(
                        userDetails.getUsername(),
                        request
                );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    // Get all study notes
    @GetMapping
    public ResponseEntity<List<StudyNoteSummaryResponse>>
    getAllStudyNotes(

            @AuthenticationPrincipal UserDetails userDetails
    ) {

        return ResponseEntity.ok(
                studyNoteService.getAllStudyNotes(
                        userDetails.getUsername()
                )
        );
    }

    // Get study notes linked to a specific node
    @GetMapping("/mindmaps/{mindMapId}/nodes/{nodeId}")
    public ResponseEntity<List<StudyNoteSummaryResponse>>
    getNodeStudyNotes(

            @AuthenticationPrincipal UserDetails userDetails,

            @PathVariable Long mindMapId,

            @PathVariable Long nodeId
    ) {

        return ResponseEntity.ok(
                studyNoteService.getNodeStudyNotes(
                        userDetails.getUsername(),
                        mindMapId,
                        nodeId
                )
        );
    }

    // Get study note by ID
    @GetMapping("/{id}")
    public ResponseEntity<StudyNoteResponse> getStudyNote(

            @AuthenticationPrincipal UserDetails userDetails,

            @PathVariable Long id
    ) {

        return ResponseEntity.ok(
                studyNoteService.getStudyNote(
                        userDetails.getUsername(),
                        id
                )
        );
    }

    // Update study note
    @PutMapping("/{id}")
    public ResponseEntity<StudyNoteResponse> updateStudyNote(

            @AuthenticationPrincipal UserDetails userDetails,

            @PathVariable Long id,

            @Valid @RequestBody UpdateStudyNoteRequest request
    ) {

        return ResponseEntity.ok(
                studyNoteService.updateStudyNote(
                        userDetails.getUsername(),
                        id,
                        request
                )
        );
    }

    // Delete study note
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteStudyNote(

            @AuthenticationPrincipal UserDetails userDetails,

            @PathVariable Long id
    ) {

        studyNoteService.deleteStudyNote(
                userDetails.getUsername(),
                id
        );

        return ResponseEntity.noContent().build();
    }
}