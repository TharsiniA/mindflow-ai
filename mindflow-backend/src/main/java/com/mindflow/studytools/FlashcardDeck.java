package com.mindflow.studytools;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "flashcard_decks")
public class FlashcardDeck {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(nullable = false, length = 500)
    private String topic;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(name = "cards_json", nullable = false, columnDefinition = "TEXT")
    private String cardsJson;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    protected FlashcardDeck() {}

    FlashcardDeck(Long userId, String topic, String title, String cardsJson) {
        this.userId = userId;
        this.topic = topic;
        this.title = title;
        this.cardsJson = cardsJson;
        this.createdAt = LocalDateTime.now();
    }

    Long getId() { return id; }
    String getTopic() { return topic; }
    String getTitle() { return title; }
    String getCardsJson() { return cardsJson; }
    LocalDateTime getCreatedAt() { return createdAt; }
}
