package com.example.todo.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public record TodoRequest(
        String title,
        Boolean completed
) {
}
