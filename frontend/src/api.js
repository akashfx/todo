const RAW_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.trim() || 'http://localhost:8080'

export const API_BASE_URL = RAW_BASE_URL.replace(/\/+$/, '')

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  })

  if (response.status === 204) {
    return null
  }

  const text = await response.text()
  let data = null
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = { message: text }
    }
  }

  if (!response.ok) {
    const message =
      data?.error ||
      data?.details ||
      data?.message ||
      `Request failed with status ${response.status}`
    throw new Error(message)
  }

  return data
}

export function checkHealth() {
  return request('/api/health')
}

export function getTodos() {
  return request('/api/todos')
}

export function createTodo(title) {
  return request('/api/todos', {
    method: 'POST',
    body: JSON.stringify({ title }),
  })
}

export function updateTodo(id, updates) {
  return request(`/api/todos/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  })
}

export function deleteTodo(id) {
  return request(`/api/todos/${id}`, {
    method: 'DELETE',
  })
}

export function clearCompletedTodos() {
  return request('/api/todos/completed', {
    method: 'DELETE',
  })
}
