package com.hisab.controller;

import com.hisab.dto.HealthDto;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Health check endpoint for service readiness.
 */
@RestController
@RequestMapping("/api")
public class HealthController {

    @GetMapping("/health")
    public HealthDto health() {
        return new HealthDto("UP", "hisab-backend", "1.0.0");
    }
}
