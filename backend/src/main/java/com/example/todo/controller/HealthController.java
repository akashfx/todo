package com.example.todo.controller;

import com.example.todo.service.SupabaseTodoService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.lang.management.ManagementFactory;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
public class HealthController {

    private final SupabaseTodoService todoService;

    public HealthController(SupabaseTodoService todoService) {
        this.todoService = todoService;
    }

    @GetMapping({"/api/health", "/health"})
    public Map<String, Object> health() {
        Map<String, Object> database = todoService.checkConnection();
        boolean dbConnected = Boolean.TRUE.equals(database.get("connected"));

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("status", dbConnected ? "UP" : "DEGRADED");
        response.put("service", "todo-springboot-api");
        response.put("timestamp", Instant.now().toString());
        response.put("uptimeSeconds", ManagementFactory.getRuntimeMXBean().getUptime() / 1000L);
        response.put("javaVersion", System.getProperty("java.version"));
        response.put("supabaseUrl", todoService.getSupabaseUrl());
        response.put("database", database);
        return response;
    }
}
