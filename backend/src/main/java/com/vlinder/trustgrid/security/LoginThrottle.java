package com.vlinder.trustgrid.security;

import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class LoginThrottle {
    private static final int LIMIT = 5;
    private static final long WINDOW_SECONDS = 900;
    private final ConcurrentHashMap<String, Window> windows = new ConcurrentHashMap<>();

    public boolean blocked(String key) {
        Window window = windows.get(key);
        if (window == null) return false;
        if (window.started().plusSeconds(WINDOW_SECONDS).isBefore(Instant.now())) { windows.remove(key, window); return false; }
        return window.count() >= LIMIT;
    }
    public void failed(String key) {
        windows.compute(key, (ignored, old) -> old == null || old.started().plusSeconds(WINDOW_SECONDS).isBefore(Instant.now())
                ? new Window(Instant.now(), 1) : new Window(old.started(), old.count() + 1));
    }
    public void succeeded(String key) { windows.remove(key); }
    private record Window(Instant started, int count) {}
}
