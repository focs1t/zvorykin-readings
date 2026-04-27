import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { formatApiError } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function Login() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('admin@zvorykin.ru');
  const [password, setPassword] = useState('Admin@12345');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  async function onSubmit(e) {
    e.preventDefault();
    setErr('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (ex) {
      setErr(formatApiError(ex.body || ex));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card">
      <h2>Вход</h2>
      <form onSubmit={onSubmit}>
        <div className="field">
          <label>Email</label>
          <input value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" />
        </div>
        <div className="field">
          <label>Пароль</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
        </div>
        {err && <div className="err">{err}</div>}
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? '…' : 'Войти'}
        </button>
      </form>
      <p style={{ marginTop: 16 }}>
        Нет аккаунта? <Link to="/register">Регистрация автора</Link>
      </p>
    </div>
  );
}
