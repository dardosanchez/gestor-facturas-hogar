package com.hogar.facturas.controller;

import com.hogar.facturas.dto.LoginRequest;
import com.hogar.facturas.dto.LoginResponse;
import com.hogar.facturas.security.JwtService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final JwtService jwtService;
    private final String adminUser;
    private final String adminPassword;

    public AuthController(
            JwtService jwtService,
            @Value("${app.security.admin-user}") String adminUser,
            @Value("${app.security.admin-password}") String adminPassword
    ) {
        this.jwtService = jwtService;
        this.adminUser = adminUser;
        this.adminPassword = adminPassword;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest request) {
        boolean userMatch = safeEquals(adminUser, request.username());
        boolean passMatch = safeEquals(adminPassword, request.password());

        if (!userMatch || !passMatch) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "Usuario o contraseña incorrectos."));
        }

        String token = jwtService.generateToken(adminUser);
        return ResponseEntity.ok(new LoginResponse(token, adminUser));
    }

    private boolean safeEquals(String expected, String actual) {
        if (expected == null || actual == null) {
            return false;
        }
        return MessageDigest.isEqual(
                expected.getBytes(StandardCharsets.UTF_8),
                actual.getBytes(StandardCharsets.UTF_8)
        );
    }
}
