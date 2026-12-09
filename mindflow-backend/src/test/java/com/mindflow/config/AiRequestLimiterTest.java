package com.mindflow.config;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class AiRequestLimiterTest {
    private static final class MutableClock extends Clock {
        private Instant now = Instant.ofEpochSecond(120);
        @Override public ZoneId getZone() { return ZoneOffset.UTC; }
        @Override public Clock withZone(ZoneId zone) { return Clock.fixed(now, zone); }
        @Override public Instant instant() { return now; }
    }

    @Test
    void limitsRequestsAndIsolatesAccounts() {
        var limiter = new AiRequestLimiter(new MutableClock(), 2, 10);
        assertEquals(0, limiter.retryAfter("alice"));
        assertEquals(0, limiter.retryAfter("alice"));
        assertEquals(60, limiter.retryAfter("alice"));
        assertEquals(0, limiter.retryAfter("bob"));
    }

    @Test
    void resetsAtWindowBoundary() {
        var clock = new MutableClock();
        var limiter = new AiRequestLimiter(clock, 1, 10);
        assertEquals(0, limiter.retryAfter("alice"));
        clock.now = Instant.ofEpochSecond(179);
        assertEquals(1, limiter.retryAfter("alice"));
        clock.now = Instant.ofEpochSecond(180);
        assertEquals(0, limiter.retryAfter("alice"));
    }

    @Test
    void boundsTrackedAccounts() {
        var limiter = new AiRequestLimiter(new MutableClock(), 2, 1);
        assertEquals(0, limiter.retryAfter("alice"));
        assertEquals(60, limiter.retryAfter("bob"));
        assertEquals(0, limiter.retryAfter("alice"));
    }

    @Test
    void rejectsInvalidConfiguration() {
        assertThrows(IllegalArgumentException.class,
                () -> new AiRequestLimiter(new MutableClock(), 0, 1));
    }
}
