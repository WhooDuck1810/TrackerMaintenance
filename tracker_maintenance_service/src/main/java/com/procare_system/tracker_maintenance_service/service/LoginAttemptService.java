package com.procare_system.tracker_maintenance_service.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Slf4j
@Service
public class LoginAttemptService {

    public static final int MAX_USERNAME_ATTEMPTS = 5;
    public static final int MAX_IP_ATTEMPTS = 20;
    public static final long LOCK_TIME_DURATION_MS = 15 * 60 * 1000L; // 15 minutes

    private final Map<String, AttemptInfo> usernameAttempts = new ConcurrentHashMap<>();
    private final Map<String, AttemptInfo> ipAttempts = new ConcurrentHashMap<>();

    private static class AttemptInfo {
        int attempts;
        long lastAttemptTime;

        AttemptInfo(int attempts, long lastAttemptTime) {
            this.attempts = attempts;
            this.lastAttemptTime = lastAttemptTime;
        }
    }

    public boolean isBlocked(String username, String clientIp) {
        long currentTime = System.currentTimeMillis();

        if (username != null && isKeyBlocked(username, usernameAttempts, MAX_USERNAME_ATTEMPTS, currentTime)) {
            log.warn("Login attempt blocked for username: {}", username);
            return true;
        }

        if (clientIp != null && !clientIp.isBlank() && isKeyBlocked(clientIp, ipAttempts, MAX_IP_ATTEMPTS, currentTime)) {
            log.warn("Login attempt blocked for IP: {}", clientIp);
            return true;
        }

        return false;
    }

    public void loginFailed(String username, String clientIp) {
        long currentTime = System.currentTimeMillis();

        if (username != null && !username.isBlank()) {
            recordFailure(username, usernameAttempts, currentTime);
        }

        if (clientIp != null && !clientIp.isBlank()) {
            recordFailure(clientIp, ipAttempts, currentTime);
        }
    }

    public void loginSucceeded(String username, String clientIp) {
        if (username != null && !username.isBlank()) {
            usernameAttempts.remove(username.toLowerCase());
        }
        if (clientIp != null && !clientIp.isBlank()) {
            ipAttempts.remove(clientIp);
        }
    }

    private boolean isKeyBlocked(String key, Map<String, AttemptInfo> attemptsMap, int maxAttempts, long currentTime) {
        String normalizedKey = key.toLowerCase();
        AttemptInfo info = attemptsMap.get(normalizedKey);
        if (info == null) {
            return false;
        }

        if (currentTime - info.lastAttemptTime > LOCK_TIME_DURATION_MS) {
            // Lock window expired, reset attempts
            attemptsMap.remove(normalizedKey);
            return false;
        }

        return info.attempts >= maxAttempts;
    }

    private void recordFailure(String key, Map<String, AttemptInfo> attemptsMap, long currentTime) {
        String normalizedKey = key.toLowerCase();
        attemptsMap.compute(normalizedKey, (k, info) -> {
            if (info == null || (currentTime - info.lastAttemptTime > LOCK_TIME_DURATION_MS)) {
                return new AttemptInfo(1, currentTime);
            }
            info.attempts++;
            info.lastAttemptTime = currentTime;
            return info;
        });
    }

    // Helper for testing or administrative reset
    public void resetAll() {
        usernameAttempts.clear();
        ipAttempts.clear();
    }
}
