import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import Home from './pages/Home.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import PublicWorks from './pages/PublicWorks.jsx';
import Author from './pages/Author.jsx';
import AuthorWorkDetail from './pages/AuthorWorkDetail.jsx';
import AuthorReadingDetail from './pages/AuthorReadingDetail.jsx';
import Reviewer from './pages/Reviewer.jsx';
import Admin from './pages/Admin.jsx';

function Protected({ children, roles }) {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  if (roles && !roles.includes(user?.role)) {
    return <Navigate to="/" replace />;
  }
  return children;
}

function Layout({ children }) {
  const { isAuthenticated, user, logout } = useAuth();

  return (
    <div className="app-shell">
      <nav className="top-nav">
        <Link to="/">Главная</Link>
        <Link to="/public">Одобренные работы</Link>
        {!isAuthenticated && (
          <>
            <Link to="/login">Вход</Link>
            <Link to="/register">Регистрация</Link>
          </>
        )}
        {isAuthenticated && user?.role === 'AUTHOR' && <Link to="/author">Автор</Link>}
        {isAuthenticated && (user?.role === 'REVIEWER' || user?.role === 'ADMIN') && (
          <Link to="/review">Рецензент</Link>
        )}
        {isAuthenticated && user?.role === 'ADMIN' && <Link to="/admin">Админ</Link>}
        {isAuthenticated && (
          <>
            <span className="badge">{user?.role}</span>
            <button type="button" className="btn" onClick={logout}>
              Выйти
            </button>
          </>
        )}
      </nav>
      {children}
    </div>
  );
}

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/public" element={<PublicWorks />} />
        <Route
          path="/author"
          element={
            <Protected roles={['AUTHOR']}>
              <Author />
            </Protected>
          }
        />
        <Route
          path="/author/works/:workId"
          element={
            <Protected roles={['AUTHOR']}>
              <AuthorWorkDetail />
            </Protected>
          }
        />
        <Route
          path="/author/readings/:conferenceId"
          element={
            <Protected roles={['AUTHOR']}>
              <AuthorReadingDetail />
            </Protected>
          }
        />
        <Route
          path="/review"
          element={
            <Protected roles={['REVIEWER', 'ADMIN']}>
              <Reviewer />
            </Protected>
          }
        />
        <Route
          path="/admin"
          element={
            <Protected roles={['ADMIN']}>
              <Admin />
            </Protected>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}
