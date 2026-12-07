package com.mindflow.quiz.controller;

import org.springframework.web.server.ResponseStatusException;
import com.mindflow.user.User;
import com.mindflow.user.UserRepository;
import com.mindflow.quiz.dto.GenerateQuizRequest;
import com.mindflow.quiz.dto.QuizResponse;
import com.mindflow.quiz.dto.SubmitQuizRequest;
import com.mindflow.quiz.dto.QuizResultResponse;
import com.mindflow.quiz.service.QuizService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/quizzes")
public class QuizController {

    private final QuizService quizService;
    private final UserRepository userRepository;

    public QuizController(
            QuizService quizService,
            UserRepository userRepository) {

        this.quizService = quizService;
        this.userRepository = userRepository;
    }

    // Generate a new quiz
    @PostMapping("/generate")
    @ResponseStatus(HttpStatus.CREATED)
    public QuizResponse generateQuiz(
            @Valid @RequestBody GenerateQuizRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {

        User user = getCurrentUser(userDetails);

        return quizService.generateQuiz(request, user);
    }

    // Get all quizzes belonging to the logged-in user
    @GetMapping
    public List<QuizResponse> getQuizzes(
            @AuthenticationPrincipal UserDetails userDetails) {

        User user = getCurrentUser(userDetails);

        return quizService.getQuizzes(user);
    }

    // Get one quiz by ID
    @GetMapping("/{quizId}")
    public QuizResponse getQuizById(
            @PathVariable Long quizId,
            @AuthenticationPrincipal UserDetails userDetails) {

        User user = getCurrentUser(userDetails);

        return quizService.getQuizById(quizId, user);
    }

    // Submit quiz answers and get the result
    @PostMapping("/{quizId}/submit")
    public QuizResultResponse submitQuiz(
            @PathVariable Long quizId,
            @Valid @RequestBody SubmitQuizRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {

        User user = getCurrentUser(userDetails);

        return quizService.submitQuiz(quizId, request, user);
    }
    // Get all attempts for a specific quiz
    @GetMapping("/{quizId}/attempts")
    public List<QuizResultResponse> getQuizAttempts(
            @PathVariable Long quizId,
            @AuthenticationPrincipal UserDetails userDetails) {

        User user = getCurrentUser(userDetails);

        return quizService.getQuizAttempts(quizId, user);
    }

    // Get the result of a specific attempt
    @GetMapping("/attempts/{attemptId}")
    public QuizResultResponse getAttemptResult(
            @PathVariable Long attemptId,
            @AuthenticationPrincipal UserDetails userDetails) {

        User user = getCurrentUser(userDetails);

        return quizService.getAttemptResult(attemptId, user);
    }
    // Get the currently authenticated user
    private User getCurrentUser(UserDetails userDetails) {

        return userRepository.findByEmail(userDetails.getUsername())
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "User not found"));
    }
}