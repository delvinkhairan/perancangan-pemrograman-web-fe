import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, ApiError, clearToken, getToken } from '../lib/api';
import type { CreateTaskInput, Priority, Task } from '../types/task';

export function TasksPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<Priority>('medium');
  const [aiText, setAiText] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadTasks = async () => {
    try {
      const data = await api.get<Task[]>('/tasks');
      setTasks(data);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        clearToken();
        navigate('/login');
        return;
      }
      setError(err instanceof Error ? err.message : 'Gagal memuat task');
    }
  };

  useEffect(() => {
    if (!getToken()) {
      navigate('/login');
      return;
    }
    void loadTasks();
  }, []);

  const handleParseAi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (aiText.trim().length < 3) return;
    setAiLoading(true);
    setError(null);
    try {
      const draft = await api.post<CreateTaskInput>('/ai/parse-task', {
        text: aiText,
      });
      setTitle(draft.title ?? '');
      setDescription(draft.description ?? '');
      setPriority(draft.priority ?? 'medium');
      setAiText('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Gagal memproses AI');
    } finally {
      setAiLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setError(null);
    try {
      await api.post<Task>('/tasks', {
        title,
        description: description || undefined,
        priority,
      });
      setTitle('');
      setDescription('');
      setPriority('medium');
      await loadTasks();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Gagal menambah task');
    }
  };

  const handleToggle = async (task: Task) => {
    await api.patch<Task>(`/tasks/${task.id}`, { done: !task.done });
    await loadTasks();
  };

  const handleDelete = async (id: string) => {
    await api.delete(`/tasks/${id}`);
    await loadTasks();
  };

  const handleLogout = () => {
    clearToken();
    navigate('/login');
  };

  return (
    <main className="container">
      <header className="header">
        <h1>Task Manager</h1>
        <button onClick={handleLogout} className="secondary">
          Keluar
        </button>
      </header>

      {error && <p className="error">{error}</p>}

      <section className="card">
        <h2>Buat Task dari Bahasa Natural (AI)</h2>
        <form onSubmit={handleParseAi} className="stack">
          <textarea
            rows={2}
            placeholder="Contoh: besok saya harus belajar Prisma, deadline Jumat, prioritas tinggi"
            value={aiText}
            onChange={(e) => setAiText(e.target.value)}
          />
          <button type="submit" disabled={aiLoading}>
            {aiLoading ? 'Memproses...' : 'Buat dengan AI'}
          </button>
        </form>
      </section>

      <section className="card">
        <h2>Tambah Task</h2>
        <form onSubmit={handleCreate} className="stack">
          <input
            required
            placeholder="Judul task"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <input
            placeholder="Deskripsi (opsional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value as Priority)}
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
          <button type="submit">Tambah Task</button>
        </form>
      </section>

      <section className="card">
        <h2>Daftar Task ({tasks.length})</h2>
        {tasks.length === 0 ? (
          <p className="muted">Belum ada task.</p>
        ) : (
          <ul className="task-list">
            {tasks.map((task) => (
              <li key={task.id} className={task.done ? 'done' : ''}>
                <div>
                  <strong>{task.title}</strong>{' '}
                  <span className={`badge ${task.priority}`}>
                    {task.priority}
                  </span>
                  {task.description && <p>{task.description}</p>}
                </div>
                <div className="actions">
                  <button
                    onClick={() => handleToggle(task)}
                    className="secondary"
                  >
                    {task.done ? 'Batal' : 'Selesai'}
                  </button>
                  <button
                    onClick={() => handleDelete(task.id)}
                    className="danger"
                  >
                    Hapus
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
