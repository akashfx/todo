package com.example.todo.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

@JsonIgnoreProperties(ignoreUnknown = true)
public record Todo(
        Long id,
        String title,
        Boolean completed,
        @JsonProperty("created_at") String createdAt
) {
}
