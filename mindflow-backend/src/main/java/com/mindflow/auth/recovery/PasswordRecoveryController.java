package com.mindflow.auth.recovery;

import jakarta.annotation.PreDestroy;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;

@RestController
@RequestMapping("/api/auth")
public class PasswordRecoveryController {
    private final PasswordRecoveryService recovery;
    private final PasswordResetMail mail;
    private final ThreadPoolExecutor queue = new ThreadPoolExecutor(1, 2, 30, TimeUnit.SECONDS,
            new ArrayBlockingQueue<>(40));
    private final Map<String, Integer> ipCounts = new HashMap<>();
    private long minute = -1;
    private int total;
    private static final String ACCEPTED = "If the account exists, a password reset email will be sent.";

    public PasswordRecoveryController(PasswordRecoveryService recovery, PasswordResetMail mail) {
        this.recovery = recovery;
        this.mail = mail;
    }

    public record ForgotRequest(@NotBlank @Email @Size(max = 255) String email) {}
    public record ResetRequest(@NotBlank @Size(max = 100) String token,
                              @NotBlank @Size(min = 8, max = 72) String password) {}
    public record ChangeRequest(@NotBlank @Size(max = 72) String currentPassword,
                               @NotBlank @Size(min = 8, max = 72) String newPassword) {}

    @GetMapping("/password-recovery/status")
    public Map<String, Boolean> status() {
        return Map.of("enabled", mail.enabled());
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<Map<String, String>> forgot(@Valid @RequestBody ForgotRequest body,
            HttpServletRequest request) {
        if (!mail.enabled()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Email recovery is not configured. Please try again later.");
        }
        throttle(request);
        // Same immediate response for known and unknown accounts; lookup/mail runs in a bounded worker.
        try {
            queue.execute(() -> {
                try {
                    recovery.issue(body.email()).ifPresent(mail::send);
                } catch (RuntimeException ex) {
                    LoggerFactory.getLogger(getClass()).warn("Password recovery delivery failed ({})",
                            ex.getClass().getSimpleName());
                }
            });
        } catch (RejectedExecutionException ex) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Please try again shortly.");
        }
        return ResponseEntity.accepted().body(Map.of("message", ACCEPTED));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<Void> reset(@Valid @RequestBody ResetRequest body, HttpServletRequest request) {
        throttle(request);
        recovery.reset(body.token(), body.password());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/change-password")
    public ResponseEntity<Void> change(@AuthenticationPrincipal UserDetails user,
            @Valid @RequestBody ChangeRequest body, HttpServletRequest request) {
        throttle(request);
        recovery.change(user.getUsername(), body.currentPassword(), body.newPassword());
        return ResponseEntity.noContent().build();
    }

    // Limit by server-observed address and global volume; no trust in user-provided forwarding headers.
    private synchronized void throttle(HttpServletRequest request) {
        long current = Instant.now().getEpochSecond() / 60;
        if (current != minute) {
            minute = current;
            total = 0;
            ipCounts.clear();
        }
        String address = request.getRemoteAddr();
        int count = ipCounts.getOrDefault(address, 0);
        if (count >= 10 || total >= 60) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Too many password requests. Try again shortly.");
        }
        ipCounts.put(address, count + 1);
        total++;
    }

    @PreDestroy
    public void close() {
        queue.shutdownNow();
    }
}
