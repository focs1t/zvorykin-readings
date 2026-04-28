import { useEffect, useLayoutEffect } from 'react';
import { Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import { useAuthModal } from './context/AuthModalContext.jsx';
import Home from './pages/Home.jsx';
import ReadingsCatalog from './pages/ReadingsCatalog.jsx';
import Sections from './pages/Sections.jsx';
import ProgramCommittee from './pages/ProgramCommittee.jsx';
import OrganizingCommittee from './pages/OrganizingCommittee.jsx';
import SoftwareRequirements from './pages/SoftwareRequirements.jsx';
import PublicWorks from './pages/PublicWorks.jsx';
import WorkPublicDetail from './pages/WorkPublicDetail.jsx';
import Author from './pages/Author.jsx';
import AuthorWorkDetail from './pages/AuthorWorkDetail.jsx';
import AuthorSectionDetail from './pages/AuthorSectionDetail.jsx';
import Reviewer from './pages/Reviewer.jsx';
import Admin from './pages/Admin.jsx';

function Protected({ children, roles }) {
  const { isAuthenticated, user } = useAuth();
  const { openLogin } = useAuthModal();

  useEffect(() => {
    if (!isAuthenticated) openLogin();
  }, [isAuthenticated, openLogin]);

  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }
  if (roles && !roles.includes(user?.role)) {
    return <Navigate to="/" replace />;
  }
  return children;
}

function OpenAuthModalThenHome({ mode }) {
  const navigate = useNavigate();
  const { openLogin, openRegister } = useAuthModal();

  useLayoutEffect(() => {
    if (mode === 'register') openRegister();
    else openLogin();
    navigate('/', { replace: true });
  }, [mode, openLogin, openRegister, navigate]);

  return null;
}

function Layout({ children }) {
  const { isAuthenticated, user, logout } = useAuth();
  const { openLogin, openRegister } = useAuthModal();

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="site-header-inner">
          <Link className="site-header-logo" to="/">
            Зворыкинские чтения
          </Link>
          <nav className="site-nav" aria-label="Основная навигация">
            <Link to="/readings">Чтения</Link>
            <Link to="/sections">Секции</Link>
            <Link to="/program-committee">Программный комитет</Link>
            <Link to="/organizing-committee">Оргкомитет</Link>
            <Link to="/software">ПО для просмотра</Link>
            <Link to="/public">Одобренные работы</Link>
            {!isAuthenticated && (
              <>
                <button type="button" className="nav-link-btn" onClick={openLogin}>
                  Вход
                </button>
                <button type="button" className="nav-link-btn" onClick={openRegister}>
                  Регистрация
                </button>
              </>
            )}
            {isAuthenticated && user?.role === 'AUTHOR' && <Link to="/author">Автор</Link>}
            {isAuthenticated && (user?.role === 'REVIEWER' || user?.role === 'ADMIN') && (
              <Link to="/review">Рецензент</Link>
            )}
            {isAuthenticated && user?.role === 'ADMIN' && <Link to="/admin">Админ</Link>}
            {isAuthenticated && (
              <>
                <span className="badge badge-on-gradient">{user?.role}</span>
                <button type="button" className="btn btn-on-gradient" onClick={logout}>
                  Выйти
                </button>
              </>
            )}
          </nav>
        </div>
      </header>
      <main className="site-main">{children}</main>
      <footer className="site-footer" role="contentinfo">
        <div className="site-footer-inner">
          <p className="site-footer-line">
            <strong>Зворыкинские чтения</strong>
            <span className="site-footer-sep"> · </span>
            <span>Научные студенческие чтения · подача работ и рецензирование в одном месте</span>
          </p>
          <p className="site-footer-tech">
            Интерфейс через API на <code className="site-footer-code">localhost:8080</code>, прокси{' '}
            <code className="site-footer-code">/api</code> при{' '}
            <code className="site-footer-code">npm run dev</code>
          </p>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/readings" element={<ReadingsCatalog />} />
        <Route path="/sections" element={<Sections />} />
        <Route path="/program-committee" element={<ProgramCommittee />} />
        <Route path="/organizing-committee" element={<OrganizingCommittee />} />
        <Route path="/software" element={<SoftwareRequirements />} />
        <Route path="/login" element={<OpenAuthModalThenHome mode="login" />} />
        <Route path="/register" element={<OpenAuthModalThenHome mode="register" />} />
        <Route path="/public" element={<PublicWorks />} />
        <Route path="/works/:workId" element={<WorkPublicDetail />} />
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
          path="/author/sections/:directionId"
          element={
            <Protected roles={['AUTHOR']}>
              <AuthorSectionDetail />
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
