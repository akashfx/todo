package com.example.todo.controller;

import com.example.todo.model.Todo;
import com.example.todo.model.TodoRequest;
import com.example.todo.service.SupabaseTodoService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/todos")
public class TodoController {

    private final SupabaseTodoService todoService;

    public TodoController(SupabaseTodoService todoService) {
        this.todoService = todoService;
    }

    @GetMapping
    public List<Todo> listTodos() {
        return todoService.findAll();
    }

    @PostMapping
    public ResponseEntity<?> createTodo(@RequestBody TodoRequest request) {
        if (request == null || request.title() == null || request.title().isBlank()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Todo title is required."));
        }
        Todo created = todoService.create(request.title().trim());
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PatchMapping("/{id}")
    public ResponseEntity<?> patchTodo(@PathVariable Long id, @RequestBody TodoRequest request) {
        return updateInternal(id, request);
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> putTodo(@PathVariable Long id, @RequestBody TodoRequest request) {
        return updateInternal(id, request);
    }

    private ResponseEntity<?> updateInternal(Long id, TodoRequest request) {
        if (request == null || (request.title() == null && request.completed() == null)) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Provide at least title or completed to update."));
        }
        if (request.title() != null && request.title().isBlank()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Todo title cannot be blank."));
        }
        return todoService.update(id, request)
                .<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(Map.of("error", "Todo not found.")));
    }

    @DeleteMapping("/completed")
    public Map<String, Object> clearCompleted() {
        int deletedCount = todoService.deleteCompleted();
        return Map.of("deleted", deletedCount);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteTodo(@PathVariable Long id) {
        boolean deleted = todoService.delete(id);
        if (!deleted) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("error", "Todo not found."));
        }
        return ResponseEntity.noContent().build();
    }
}
