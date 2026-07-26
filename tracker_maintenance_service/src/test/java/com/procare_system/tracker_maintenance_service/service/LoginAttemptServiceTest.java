package com.procare_system.tracker_maintenance_service.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class LoginAttemptServiceTest {

    private LoginAttemptService loginAttemptService;

    @BeforeEach
    void setUp() {
        loginAttemptService = new LoginAttemptService();
    }

    @Test
    void testNotBlockedInitially() {
        assertFalse(loginAttemptService.isBlocked("admin", "192.168.1.1"));
    }

    @Test
    void testUsernameLockoutAfterMaxAttempts() {
        String username = "admin";
        String ip = "192.168.1.1";

        for (int i = 0; i < 4; i++) {
            loginAttemptService.loginFailed(username, ip);
            assertFalse(loginAttemptService.isBlocked(username, "10.0.0.1"), "Should not be blocked before max attempts");
        }

        loginAttemptService.loginFailed(username, ip); // 5th attempt
        assertTrue(loginAttemptService.isBlocked(username, "10.0.0.1"), "Username should be blocked after 5 failed attempts");
    }

    @Test
    void testIpLockoutAfterMaxAttempts() {
        String ip = "192.168.1.100";

        for (int i = 0; i < 19; i++) {
            loginAttemptService.loginFailed("user" + i, ip);
            assertFalse(loginAttemptService.isBlocked("newuser", ip), "IP should not be blocked before 20 attempts");
        }

        loginAttemptService.loginFailed("user19", ip); // 20th attempt
        assertTrue(loginAttemptService.isBlocked("newuser", ip), "IP should be blocked after 20 failed attempts across users");
    }

    @Test
    void testSuccessResetsCounter() {
        String username = "admin";
        String ip = "192.168.1.1";

        for (int i = 0; i < 4; i++) {
            loginAttemptService.loginFailed(username, ip);
        }

        loginAttemptService.loginSucceeded(username, ip);
        assertFalse(loginAttemptService.isBlocked(username, ip));

        // Should require 5 more failures to block
        for (int i = 0; i < 4; i++) {
            loginAttemptService.loginFailed(username, ip);
        }
        assertFalse(loginAttemptService.isBlocked(username, ip));

        loginAttemptService.loginFailed(username, ip);
        assertTrue(loginAttemptService.isBlocked(username, ip));
    }
}
