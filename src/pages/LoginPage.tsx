import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, ApiError, setToken } from '../lib/api';
import type { AuthResponse } from '../types/task';

export function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.post<AuthResponse>('/auth/login', {
        email,
        password,
      });
      setToken(res.access_token);
      navigate('/tasks');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Gagal login');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-card">
      <h1>Masuk — Task Manager</h1>
      <form onSubmit={handleSubmit} className="stack">
        <label>
          Email
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@email.com"
          />
        </label>
        <label>
          Kata Sandi
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimal 8 karakter"
          />
        </label>
        {error && <p className="error">{error}</p>}
        <button type="submit" disabled={loading}>
          {loading ? 'Memproses...' : 'Login'}
        </button>
      </form>
      <p className="muted">
        Belum punya akun? <Link to="/register">Daftar di sini</Link>
      </p>
    </main>
  );
}
