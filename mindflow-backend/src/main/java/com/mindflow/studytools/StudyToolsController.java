package com.mindflow.studytools;

import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/study-tools")
public class StudyToolsController {
    private final StudyToolsService study;

    public StudyToolsController(StudyToolsService study) { this.study = study; }

    public record DeckRequest(@NotBlank @Size(max = 500) String topic,
                              @Min(5) @Max(12) int count) {}
    public record AskRequest(@NotBlank @Size(max = 500) String question,
                             @AssertTrue boolean shareNoteContext) {}

    @GetMapping("/flashcards")
    public List<StudyToolsService.DeckResponse> list(Principal principal) {
        return study.listDecks(principal.getName());
    }

    @PostMapping("/flashcards")
    public ResponseEntity<StudyToolsService.DeckResponse> generate(Principal principal,
            @Valid @RequestBody DeckRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(study.generateDeck(principal.getName(), request.topic(), request.count()));
    }

    @DeleteMapping("/flashcards/{id}")
    public ResponseEntity<Void> delete(Principal principal, @PathVariable Long id) {
        study.deleteDeck(principal.getName(), id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/ask")
    public StudyToolsService.AnswerResponse ask(Principal principal, @Valid @RequestBody AskRequest request) {
        return study.ask(principal.getName(), request.question());
    }
}
