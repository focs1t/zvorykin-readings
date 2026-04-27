import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { formatApiError } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function Register() {
  const { register, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    middleName: '',
    email: '',
    password: '',
    organization: '',
  });
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  function setField(k, v) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function onSubmit(e) {
    e.preventDefault();
    setErr('');
    setLoading(true);
    try {
      await register({
        firstName: form.firstName,
        lastName: form.lastName,
        middleName: form.middleName || undefined,
        email: form.email,
        password: form.password,
        organization: form.organization || undefined,
      });
      navigate('/author');
    } catch (ex) {
      setErr(formatApiError(ex.body || ex));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card">
      <h2>Регистрация автора</h2>
      <form onSubmit={onSubmit}>
        <div className="field">
          <label>Имя</label>
          <input value={form.firstName} onChange={(e) => setField('firstName', e.target.value)} required />
        </div>
        <div className="field">
          <label>Фамилия</label>
          <input value={form.lastName} onChange={(e) => setField('lastName', e.target.value)} required />
        </div>
        <div className="field">
          <label>Отчество</label>
          <input value={form.middleName} onChange={(e) => setField('middleName', e.target.value)} />
        </div>
        <div className="field">
          <label>Email</label>
          <input type="email" value={form.email} onChange={(e) => setField('email', e.target.value)} required />
        </div>
        <div className="field">
          <label>Пароль (мин. 8 символов)</label>
          <input
            type="password"
            value={form.password}
            onChange={(e) => setField('password', e.target.value)}
            required
            minLength={8}
          />
        </div>
        <div className="field">
          <label>Организация</label>
          <input value={form.organization} onChange={(e) => setField('organization', e.target.value)} />
        </div>
        {err && <div className="err">{err}</div>}
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? '…' : 'Зарегистрироваться'}
        </button>
      </form>
      <p style={{ marginTop: 16 }}>
        Уже есть аккаунт? <Link to="/login">Вход</Link>
      </p>
    </div>
  );
}
