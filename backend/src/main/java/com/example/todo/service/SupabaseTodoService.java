package com.example.todo.service;

import com.example.todo.model.Todo;
import com.example.todo.model.TodoRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
public class SupabaseTodoService {

    private static final ParameterizedTypeReference<List<Todo>> TODO_LIST_TYPE =
            new ParameterizedTypeReference<>() {};

    private final RestClient restClient;
    private final String supabaseUrl;

    public SupabaseTodoService(
            @Value("${supabase.url}") String supabaseUrl,
            @Value("${supabase.key}") String supabaseKey
    ) {
        String normalizedUrl = supabaseUrl.endsWith("/")
                ? supabaseUrl.substring(0, supabaseUrl.length() - 1)
                : supabaseUrl;

        this.supabaseUrl = normalizedUrl;
        this.restClient = RestClient.builder()
                .baseUrl(normalizedUrl + "/rest/v1")
                .defaultHeader("apikey", supabaseKey)
                .defaultHeader("Authorization", "Bearer " + supabaseKey)
                .build();
    }

    public String getSupabaseUrl() {
        return supabaseUrl;
    }

    public Map<String, Object> checkConnection() {
        long startNanos = System.nanoTime();
        Map<String, Object> result = new LinkedHashMap<>();

        try {
            restClient.get()
                    .uri("/todos?select=id&limit=1")
                    .retrieve()
                    .toBodilessEntity();

            long latencyMs = (System.nanoTime() - startNanos) / 1_000_000L;
            result.put("connected", true);
            result.put("status", "UP");
            result.put("latencyMs", latencyMs);
            result.put("message", "Connected to Supabase todos table");
        } catch (RestClientResponseException ex) {
            long latencyMs = (System.nanoTime() - startNanos) / 1_000_000L;
            result.put("connected", false);
            result.put("status", "DOWN");
            result.put("httpStatus", ex.getStatusCode().value());
            result.put("latencyMs", latencyMs);
            String body = ex.getResponseBodyAsString();
            if (ex.getStatusCode().value() == 404 || (body != null && body.contains("PGRST205"))) {
                result.put("message", "Supabase reached, but public.todos table is missing. Run supabase/schema.sql in Supabase SQL Editor.");
            } else {
                result.put("message", "Supabase returned HTTP " + ex.getStatusCode().value());
            }
            result.put("details", body);
        } catch (RestClientException ex) {
            long latencyMs = (System.nanoTime() - startNanos) / 1_000_000L;
            result.put("connected", false);
            result.put("status", "DOWN");
            result.put("latencyMs", latencyMs);
            result.put("message", "Unable to reach Supabase: " + ex.getMessage());
        }

        return result;
    }

    public List<Todo> findAll() {
        List<Todo> todos = restClient.get()
                .uri("/todos?select=*&order=created_at.desc")
                .retrieve()
                .body(TODO_LIST_TYPE);
        return todos != null ? todos : List.of();
    }

    public Todo create(String title) {
        Map<String, Object> payload = Map.of(
                "title", title,
                "completed", false
        );

        List<Todo> created = restClient.post()
                .uri("/todos")
                .contentType(MediaType.APPLICATION_JSON)
                .header("Prefer", "return=representation")
                .body(payload)
                .retrieve()
                .body(TODO_LIST_TYPE);

        if (created == null || created.isEmpty()) {
            throw new IllegalStateException("Supabase did not return the created todo.");
        }
        return created.get(0);
    }

    public Optional<Todo> update(Long id, TodoRequest request) {
        Map<String, Object> payload = new LinkedHashMap<>();
        if (request.title() != null) {
            payload.put("title", request.title().trim());
        }
        if (request.completed() != null) {
            payload.put("completed", request.completed());
        }

        List<Todo> updated = restClient.patch()
                .uri("/todos?id=eq.{id}", id)
                .contentType(MediaType.APPLICATION_JSON)
                .header("Prefer", "return=representation")
                .body(payload)
                .retrieve()
                .body(TODO_LIST_TYPE);

        if (updated == null || updated.isEmpty()) {
            return Optional.empty();
        }
        return Optional.of(updated.get(0));
    }

    public boolean delete(Long id) {
        List<Todo> deleted = restClient.delete()
                .uri("/todos?id=eq.{id}", id)
                .header("Prefer", "return=representation")
                .retrieve()
                .body(TODO_LIST_TYPE);
        return deleted != null && !deleted.isEmpty();
    }

    public int deleteCompleted() {
        List<Todo> deleted = restClient.delete()
                .uri("/todos?completed=eq.true")
                .header("Prefer", "return=representation")
                .retrieve()
                .body(TODO_LIST_TYPE);
        return deleted != null ? deleted.size() : 0;
    }
}
