import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Home() {
  const { user, isAuthenticated, logout } = useAuth();

  return (
    <div className="card">
      <h2>Зворыкинские чтения — тестовый интерфейс</h2>
      <p>
        Фронтенд ходит в API Spring Boot. Запустите бэкенд на{' '}
        <code className="mono">localhost:8080</code> и этот UI через{' '}
        <code className="mono">npm run dev</code> (прокси на <code className="mono">/api</code>).
      </p>
      {isAuthenticated ? (
        <p>
          Вы вошли как <strong>{user?.email}</strong>{' '}
          <span className="badge">{user?.role}</span>
          <button type="button" className="btn" style={{ marginLeft: 12 }} onClick={logout}>
            Выйти
          </button>
        </p>
      ) : (
        <p>
          <Link to="/login">Вход</Link> · <Link to="/register">Регистрация автора</Link>
        </p>
      )}
      <ul>
        <li>
          <Link to="/public">Одобренные работы (без входа)</Link>
        </li>
        {isAuthenticated && user?.role === 'AUTHOR' && (
          <li>
            <Link to="/author">Кабинет автора</Link>
          </li>
        )}
        {isAuthenticated && (user?.role === 'REVIEWER' || user?.role === 'ADMIN') && (
          <li>
            <Link to="/review">Кабинет рецензента</Link>
          </li>
        )}
        {isAuthenticated && user?.role === 'ADMIN' && (
          <li>
            <Link to="/admin">Администрирование</Link>
          </li>
        )}
      </ul>
    </div>
  );
}
