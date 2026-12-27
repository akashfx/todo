import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  API_BASE_URL,
  checkHealth,
  clearCompletedTodos,
  createTodo,
  deleteTodo,
  getTodos,
  updateTodo,
} from './api'
import './App.css'

const FILTERS = ['all', 'active', 'completed']

function App() {
  const [todos, setTodos] = useState([])
  const [filter, setFilter] = useState('all')
  const [newTitle, setNewTitle] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [busyId, setBusyId] = useState(null)
  const [error, setError] = useState('')
  const [health, setHealth] = useState({ state: 'checking', label: 'Checking API...' })

  const [editingId, setEditingId] = useState(null)
  const [editingTitle, setEditingTitle] = useState('')

  const loadHealth = useCallback(async () => {
    try {
      const data = await checkHealth()
      if (data?.status === 'UP' && data?.database?.connected) {
        setHealth({ state: 'up', label: 'API Online' })
      } else {
        setHealth({
          state: 'degraded',
          label: 'DB Setup Needed',
        })
      }
    } catch {
      setHealth({ state: 'down', label: 'API Offline' })
    }
  }, [])

  const loadTodos = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await getTodos()
      setTodos(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err.message || 'Failed to load todos from the backend.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true

    checkHealth()
      .then((data) => {
        if (!active) return
        if (data?.status === 'UP' && data?.database?.connected) {
          setHealth({ state: 'up', label: 'API Online' })
        } else {
          setHealth({ state: 'degraded', label: 'DB Setup Needed' })
        }
      })
      .catch(() => {
        if (active) setHealth({ state: 'down', label: 'API Offline' })
      })

    getTodos()
      .then((data) => {
        if (!active) return
        setTodos(Array.isArray(data) ? data : [])
        setError('')
      })
      .catch((err) => {
        if (active) {
          setError(err.message || 'Failed to load todos from the backend.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const handleAdd = async (event) => {
    event.preventDefault()
    const title = newTitle.trim()
    if (!title) return

    setSubmitting(true)
    setError('')
    try {
      const created = await createTodo(title)
      setTodos((prev) => [created, ...prev])
      setNewTitle('')
    } catch (err) {
      setError(err.message || 'Could not create todo.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleToggle = async (todo) => {
    setBusyId(todo.id)
    setError('')
    try {
      const updated = await updateTodo(todo.id, { completed: !todo.completed })
      setTodos((prev) => prev.map((item) => (item.id === todo.id ? updated : item)))
    } catch (err) {
      setError(err.message || 'Could not update todo.')
    } finally {
      setBusyId(null)
    }
  }

  const startEditing = (todo) => {
    setEditingId(todo.id)
    setEditingTitle(todo.title)
  }

  const cancelEditing = () => {
    setEditingId(null)
    setEditingTitle('')
  }

  const saveEdit = async (todo) => {
    const trimmed = editingTitle.trim()
    if (!trimmed) {
      setError('Todo title cannot be empty.')
      return
    }
    if (trimmed === todo.title) {
      cancelEditing()
      return
    }

    setBusyId(todo.id)
    setError('')
    try {
      const updated = await updateTodo(todo.id, { title: trimmed })
      setTodos((prev) => prev.map((item) => (item.id === todo.id ? updated : item)))
      cancelEditing()
    } catch (err) {
      setError(err.message || 'Could not rename todo.')
    } finally {
      setBusyId(null)
    }
  }

  const handleDelete = async (id) => {
    setBusyId(id)
    setError('')
    try {
      await deleteTodo(id)
      setTodos((prev) => prev.filter((item) => item.id !== id))
    } catch (err) {
      setError(err.message || 'Could not delete todo.')
    } finally {
      setBusyId(null)
    }
  }

  const handleClearCompleted = async () => {
    setError('')
    try {
      await clearCompletedTodos()
      setTodos((prev) => prev.filter((item) => !item.completed))
    } catch (err) {
      setError(err.message || 'Could not clear completed todos.')
    }
  }

  const activeCount = useMemo(
    () => todos.filter((todo) => !todo.completed).length,
    [todos],
  )
  const completedCount = todos.length - activeCount

  const visibleTodos = useMemo(() => {
    if (filter === 'active') return todos.filter((todo) => !todo.completed)
    if (filter === 'completed') return todos.filter((todo) => todo.completed)
    return todos
  }, [todos, filter])

  return (
    <main className="app">
      <header className="header">
        <div>
          <h1>Todo List</h1>
          <p className="subtitle">React + Spring Boot + Supabase</p>
        </div>
        <a
          className={`status-pill ${health.state}`}
          href={`${API_BASE_URL}/`}
          target="_blank"
          rel="noreferrer"
          title="Open Spring Boot API Health page"
        >
          <span className="status-dot" />
          {health.label}
        </a>
      </header>

      <section className="card">
        <form className="add-form" onSubmit={handleAdd}>
          <input
            className="add-input"
            type="text"
            placeholder="What needs to be done?"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            disabled={submitting}
            aria-label="New todo title"
          />
          <button
            className="btn btn-primary"
            type="submit"
            disabled={submitting || !newTitle.trim()}
          >
            {submitting ? 'Adding...' : 'Add Todo'}
          </button>
        </form>

        {error && (
          <div className="alert" role="alert">
            <span>{error}</span>
            <button
              className="btn btn-ghost"
              type="button"
              onClick={() => {
                loadHealth()
                loadTodos()
              }}
            >
              Retry
            </button>
          </div>
        )}

        <div className="toolbar">
          <div className="filters" role="tablist" aria-label="Filter todos">
            {FILTERS.map((name) => (
              <button
                key={name}
                type="button"
                role="tab"
                aria-selected={filter === name}
                className={`filter-btn ${filter === name ? 'active' : ''}`}
                onClick={() => setFilter(name)}
              >
                {name[0].toUpperCase() + name.slice(1)}
              </button>
            ))}
          </div>

          <div className="toolbar-right">
            <span>
              {activeCount} {activeCount === 1 ? 'item' : 'items'} left
            </span>
            {completedCount > 0 && (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={handleClearCompleted}
              >
                Clear completed
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="empty-state">Loading todos...</div>
        ) : visibleTodos.length === 0 ? (
          <div className="empty-state">
            {filter === 'all'
              ? 'No todos yet. Add your first task above!'
              : `No ${filter} todos.`}
          </div>
        ) : (
          <ul className="todo-list">
            {visibleTodos.map((todo) => {
              const isEditing = editingId === todo.id
              const isBusy = busyId === todo.id

              return (
                <li key={todo.id} className="todo-item">
                  <button
                    type="button"
                    className={`checkbox ${todo.completed ? 'checked' : ''}`}
                    onClick={() => handleToggle(todo)}
                    disabled={isBusy}
                    aria-label={
                      todo.completed ? `Mark "${todo.title}" active` : `Complete "${todo.title}"`
                    }
                  >
                    {todo.completed ? '✓' : ''}
                  </button>

                  {isEditing ? (
                    <input
                      className="edit-input"
                      type="text"
                      value={editingTitle}
                      onChange={(e) => setEditingTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') saveEdit(todo)
                        if (e.key === 'Escape') cancelEditing()
                      }}
                      autoFocus
                    />
                  ) : (
                    <span
                      className={`todo-title ${todo.completed ? 'completed' : ''}`}
                      onDoubleClick={() => startEditing(todo)}
                    >
                      {todo.title}
                    </span>
                  )}

                  <div className="item-actions">
                    {isEditing ? (
                      <>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          onClick={() => saveEdit(todo)}
                          disabled={isBusy}
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          onClick={cancelEditing}
                          disabled={isBusy}
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          onClick={() => startEditing(todo)}
                          disabled={isBusy}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-danger-ghost"
                          onClick={() => handleDelete(todo.id)}
                          disabled={isBusy}
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <footer className="footer">
        Backend:{' '}
        <a href={`${API_BASE_URL}/`} target="_blank" rel="noreferrer">
          {API_BASE_URL}
        </a>
      </footer>
    </main>
  )
}

export default App
