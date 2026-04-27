import { useEffect, useState } from 'react';
import { formatApiError } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useAuthModal } from '../context/AuthModalContext.jsx';

function LoginForm({ onSwitchRegister }) {
  const { login } = useAuth();
  const { close } = useAuthModal();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setErr('');
    setLoading(true);
    try {
      await login(email, password);
      close();
    } catch (ex) {
      setErr(formatApiError(ex.body || ex));
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="auth-form" onSubmit={onSubmit}>
      <div className="auth-field">
        <label htmlFor="modal-login-email">Email</label>
        <input
          id="modal-login-email"
          type="email"
          className="auth-input"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="username"
          placeholder="you@example.com"
          required
        />
      </div>
      <div className="auth-field">
        <label htmlFor="modal-login-password">Пароль</label>
        <input
          id="modal-login-password"
          type="password"
          className="auth-input"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          placeholder="••••••••"
          required
        />
      </div>
      {err && <div className="auth-error">{err}</div>}
      <button type="submit" className="auth-submit" disabled={loading}>
        {loading ? 'Входим…' : 'Войти'}
      </button>
      <p className="auth-modal-switch-inline">
        Нет аккаунта?{' '}
        <button type="button" className="auth-switch-link-btn" onClick={onSwitchRegister}>
          Регистрация автора
        </button>
      </p>
    </form>
  );
}

function RegisterForm({ onSwitchLogin }) {
  const { register } = useAuth();
  const { close } = useAuthModal();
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
      close();
    } catch (ex) {
      setErr(formatApiError(ex.body || ex));
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="auth-form" onSubmit={onSubmit}>
      <div className="auth-form-row">
        <div className="auth-field">
          <label htmlFor="modal-reg-last">Фамилия</label>
          <input
            id="modal-reg-last"
            className="auth-input"
            value={form.lastName}
            onChange={(e) => setField('lastName', e.target.value)}
            required
            autoComplete="family-name"
          />
        </div>
        <div className="auth-field">
          <label htmlFor="modal-reg-first">Имя</label>
          <input
            id="modal-reg-first"
            className="auth-input"
            value={form.firstName}
            onChange={(e) => setField('firstName', e.target.value)}
            required
            autoComplete="given-name"
          />
        </div>
      </div>
      <div className="auth-field">
        <label htmlFor="modal-reg-middle">Отчество</label>
        <input
          id="modal-reg-middle"
          className="auth-input"
          value={form.middleName}
          onChange={(e) => setField('middleName', e.target.value)}
          autoComplete="additional-name"
        />
      </div>
      <div className="auth-field">
        <label htmlFor="modal-reg-email">Email</label>
        <input
          id="modal-reg-email"
          type="email"
          className="auth-input"
          value={form.email}
          onChange={(e) => setField('email', e.target.value)}
          required
          autoComplete="email"
          placeholder="you@example.com"
        />
      </div>
      <div className="auth-field">
        <label htmlFor="modal-reg-password">Пароль</label>
        <input
          id="modal-reg-password"
          type="password"
          className="auth-input"
          value={form.password}
          onChange={(e) => setField('password', e.target.value)}
          required
          minLength={8}
          autoComplete="new-password"
          placeholder="Не менее 8 символов"
        />
      </div>
      <div className="auth-field">
        <label htmlFor="modal-reg-org">Организация</label>
        <input
          id="modal-reg-org"
          className="auth-input"
          value={form.organization}
          onChange={(e) => setField('organization', e.target.value)}
          autoComplete="organization"
          placeholder="Необязательно"
        />
      </div>
      {err && <div className="auth-error">{err}</div>}
      <button type="submit" className="auth-submit" disabled={loading}>
        {loading ? 'Отправка…' : 'Зарегистрироваться'}
      </button>
      <p className="auth-modal-switch-inline">
        Уже есть аккаунт?{' '}
        <button type="button" className="auth-switch-link-btn" onClick={onSwitchLogin}>
          Вход
        </button>
      </p>
    </form>
  );
}

export default function AuthModal() {
  const { mode, close, openLogin, openRegister } = useAuthModal();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (isAuthenticated) close();
  }, [isAuthenticated, close]);

  useEffect(() => {
    if (!mode) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, close]);

  useEffect(() => {
    if (mode) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mode]);

  if (!mode) return null;

  const isLogin = mode === 'login';

  return (
    <div
      className="auth-modal-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div
        className={`auth-modal-sheet ${isLogin ? '' : 'auth-modal-sheet-wide'}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <button type="button" className="auth-modal-close" onClick={close} aria-label="Закрыть">
          <svg className="auth-modal-close-icon" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="none"
              stroke="currentColor"
              strokeWidth="2.25"
              strokeLinecap="round"
              d="M6 6L18 18M18 6L6 18"
            />
          </svg>
        </button>

        <div className="auth-modal-gradient">
          <p className="auth-eyebrow">Зворыкинские чтения</p>
          <div className="auth-modal-header-panes">
            <div
              className={`auth-modal-header-pane auth-modal-header-pane--login ${isLogin ? 'active' : ''}`}
              aria-hidden={!isLogin}
            >
              <h2 id={isLogin ? 'auth-modal-title' : undefined} className="auth-modal-title">
                Вход
              </h2>
              <p className="auth-modal-subtitle">
                Войдите под учётной записью автора, рецензента или администратора.
              </p>
            </div>
            <div
              className={`auth-modal-header-pane auth-modal-header-pane--register ${!isLogin ? 'active' : ''}`}
              aria-hidden={isLogin}
            >
              <h2 id={!isLogin ? 'auth-modal-title' : undefined} className="auth-modal-title">
                Регистрация автора
              </h2>
              <p className="auth-modal-subtitle">
                Создайте аккаунт, чтобы подавать работы на чтения.
              </p>
            </div>
          </div>
          <div className="auth-modal-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={isLogin}
              className={`auth-modal-tab ${isLogin ? 'active' : ''}`}
              onClick={openLogin}
            >
              Вход
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={!isLogin}
              className={`auth-modal-tab ${!isLogin ? 'active' : ''}`}
              onClick={openRegister}
            >
              Регистрация
            </button>
          </div>
        </div>

        <div className="auth-modal-body">
          <div className="auth-modal-panes">
            <div
              className={`auth-modal-pane auth-modal-pane--login ${isLogin ? 'active' : ''}`}
              aria-hidden={!isLogin}
            >
              <fieldset className="auth-modal-fieldset" disabled={!isLogin}>
                <LoginForm onSwitchRegister={openRegister} />
              </fieldset>
            </div>
            <div
              className={`auth-modal-pane auth-modal-pane--register ${!isLogin ? 'active' : ''}`}
              aria-hidden={isLogin}
            >
              <fieldset className="auth-modal-fieldset" disabled={isLogin}>
                <RegisterForm onSwitchLogin={openLogin} />
              </fieldset>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
