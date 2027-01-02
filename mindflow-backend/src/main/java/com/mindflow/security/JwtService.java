package com.mindflow.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.util.Date;

@Service
public class JwtService {

    private final SecretKey signingKey;
    private final long jwtExpiration;

    public JwtService(
            @Value("${app.jwt.secret}") String jwtSecret,
            @Value("${app.jwt.expiration}") long jwtExpiration) {

        byte[] keyBytes = Decoders.BASE64.decode(jwtSecret);

        this.signingKey = Keys.hmacShaKeyFor(keyBytes);
        this.jwtExpiration = jwtExpiration;
    }

    // Generate JWT token
    public String generateToken(UserDetails userDetails) {

        Date now = new Date();

        return Jwts.builder()
                .subject(userDetails.getUsername())
                .claim("passwordVersion", passwordVersion(userDetails))
                .issuedAt(now)
                .expiration(
                    new Date(now.getTime() + jwtExpiration)
                )
                .signWith(signingKey, Jwts.SIG.HS256)
                .compact();
    }

    // Extract email from token
    public String extractUsername(String token) {
        return extractAllClaims(token).getSubject();
    }

    // Extract expiration date
    public Date extractExpiration(String token) {
        return extractAllClaims(token).getExpiration();
    }

    // Check whether token has expired
    public boolean isTokenExpired(String token) {
        return extractExpiration(token).before(new Date());
    }

    // Validate token
    public boolean isTokenValid(
            String token,
            UserDetails userDetails) {

        try {
            String username = extractUsername(token);

            Object version = extractAllClaims(token).get("passwordVersion");
            if (version != null && !(version instanceof Number)) return false;
            // Existing tokens (issued before password-version support) are version 0.
            long issuedVersion = version == null ? 0 : ((Number) version).longValue();
            return username.equals(userDetails.getUsername())
                    && issuedVersion == passwordVersion(userDetails)
                    && !isTokenExpired(token);

        } catch (JwtException | IllegalArgumentException ex) {
            return false;
        }
    }

    private long passwordVersion(UserDetails details) {
        return details instanceof MindFlowUserDetails mindFlow
                ? mindFlow.getPasswordVersion()
                : 0L;
    }

    // Verify signature and extract claims
    private Claims extractAllClaims(String token) {

        return Jwts.parser()
                .verifyWith(signingKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }
}