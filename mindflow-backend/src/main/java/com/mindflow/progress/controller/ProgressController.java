package com.mindflow.progress.controller;

import com.mindflow.progress.dto.ProgressOverviewResponse;
import com.mindflow.progress.dto.QuizPerformanceResponse;
import com.mindflow.progress.dto.RecentActivityResponse;
import com.mindflow.progress.service.ProgressService;

import com.mindflow.user.User;
import com.mindflow.user.UserRepository;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/progress")
public class ProgressController {

    private final ProgressService progressService;
    private final UserRepository userRepository;

    public ProgressController(
            ProgressService progressService,
            UserRepository userRepository
    ) {
        this.progressService = progressService;
        this.userRepository = userRepository;
    }

    // 1. Get dashboard overview
    @GetMapping("/overview")
    public ProgressOverviewResponse getOverview(
            @AuthenticationPrincipal UserDetails userDetails
    ) {

        User user = getCurrentUser(userDetails);

        return progressService.getOverview(user);
    }

    // 2. Get quiz performance history
    @GetMapping("/quiz-performance")
    public List<QuizPerformanceResponse> getQuizPerformance(
            @AuthenticationPrincipal UserDetails userDetails
    ) {

        User user = getCurrentUser(userDetails);

        return progressService.getQuizPerformance(user);
    }

    // 3. Get recent learning activities
    @GetMapping("/activity")
    public List<RecentActivityResponse> getRecentActivity(
            @AuthenticationPrincipal UserDetails userDetails
    ) {

        User user = getCurrentUser(userDetails);

        return progressService.getRecentActivity(user);
    }

    // Get the currently authenticated user
    private User getCurrentUser(UserDetails userDetails) {

        if (userDetails == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Authentication required"
            );
        }

        return userRepository
                .findByEmail(userDetails.getUsername())
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "User not found"
                        )
                );
    }
}