package com.mindflow.config;

import java.time.Clock;
import java.util.HashMap;
import java.util.Map;

/** Bounded, per-account fixed-window limiter for a single application instance. */
final class AiRequestLimiter {
    private final Clock clock;
    private final int limit;
    private final int capacity;
    private final Map<String, Integer> counts = new HashMap<>();
    private long window = Long.MIN_VALUE;

    AiRequestLimiter(Clock clock, int limit, int capacity) {
        if (limit < 1 || capacity < 1) {
            throw new IllegalArgumentException("Limits must be positive");
        }
        this.clock = clock;
        this.limit = limit;
        this.capacity = capacity;
    }

    synchronized long retryAfter(String account) {
        long now = clock.instant().getEpochSecond();
        long currentWindow = Math.floorDiv(now, 60);
        if (currentWindow != window) {
            counts.clear();
            window = currentWindow;
        }
        int count = counts.getOrDefault(account, 0);
        if (count >= limit || (!counts.containsKey(account) && counts.size() >= capacity)) {
            return 60 - Math.floorMod(now, 60);
        }
        counts.put(account, count + 1);
        return 0;
    }
}
