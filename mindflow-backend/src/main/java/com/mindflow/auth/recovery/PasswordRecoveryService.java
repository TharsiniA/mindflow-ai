package com.mindflow.auth.recovery;

import com.mindflow.user.User;
import com.mindflow.user.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Locale;
import java.util.Optional;

@Service
public class PasswordRecoveryService {
    private final UserRepository users;
    private final PasswordEncoder passwords;
    private final SecureRandom random = new SecureRandom();

    public PasswordRecoveryService(UserRepository users, PasswordEncoder passwords) {
        this.users = users;
        this.passwords = passwords;
    }

    // Only the email worker receives the raw token. The DB stores a hash, never the token.
    public record Delivery(String email, String token) {}

    @Transactional
    public Optional<Delivery> issue(String email) {
        var user = users.findByEmailForUpdate(email.trim().toLowerCase(Locale.ROOT)).orElse(null);
        if (user == null) return Optional.empty();
        var now = LocalDateTime.now(ZoneOffset.UTC);
        if (user.getPasswordResetRequestedAt() != null
                && user.getPasswordResetRequestedAt().plusMinutes(2).isAfter(now)) {
            return Optional.empty();
        }
        byte[] entropy = new byte[32];
        random.nextBytes(entropy);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(entropy);
        user.setPasswordReset(hash(token), now.plusMinutes(20), now);
        users.saveAndFlush(user);
        return Optional.of(new Delivery(user.getEmail(), token));
    }

    @Transactional
    public void reset(String token, String newPassword) {
        validatePassword(newPassword);
        if (token == null || !token.matches("[A-Za-z0-9_-]{43}")) throw invalidToken();
        var user = users.findByResetHashForUpdate(hash(token)).orElseThrow(PasswordRecoveryService::invalidToken);
        // The lock and verification prevent races between two reset submissions.
        if (!hash(token).equals(user.getPasswordResetHash()) || user.getPasswordResetExpiresAt() == null
                || !user.getPasswordResetExpiresAt().isAfter(LocalDateTime.now(ZoneOffset.UTC))) {
            throw invalidToken();
        }
        replacePassword(user, newPassword);
    }

    @Transactional
    public void change(String email, String currentPassword, String newPassword) {
        validatePassword(newPassword);
        validatePasswordLength(currentPassword);
        var user = users.findByEmailForUpdate(email).orElseThrow(
                () -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required"));
        if (!passwords.matches(currentPassword, user.getPassword())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Current password is incorrect");
        }
        replacePassword(user, newPassword);
    }

    private void replacePassword(User user, String newPassword) {
        user.setPassword(passwords.encode(newPassword));
        user.invalidatePasswordSessions();
        user.clearPasswordReset();
        users.saveAndFlush(user);
    }

    private static void validatePassword(String value) {
        validatePasswordLength(value);
        if (value.length() < 8 || value.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Use at least 8 characters");
        }
    }

    private static void validatePasswordLength(String value) {
        if (value == null || value.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Password must not exceed 72 bytes");
        }
    }

    static String hash(String token) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(token.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 unavailable");
        }
    }

    private static ResponseStatusException invalidToken() {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, "Reset link is invalid or expired. Request a new link.");
    }
}
