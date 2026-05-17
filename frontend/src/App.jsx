import { useEffect, useLayoutEffect } from 'react';
import { Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import { useAuthModal } from './context/AuthModalContext.jsx';
import Home from './pages/Home.jsx';
import ReadingsCatalog from './pages/ReadingsCatalog.jsx';
import ProgramCommittee from './pages/ProgramCommittee.jsx';
import OrganizingCommittee from './pages/OrganizingCommittee.jsx';
import SoftwareRequirements from './pages/SoftwareRequirements.jsx';
import MaterialsFormatting from './pages/MaterialsFormatting.jsx';
import WorkPublicDetail from './pages/WorkPublicDetail.jsx';
import AdminWorkDetail from './pages/AdminWorkDetail.jsx';
import Author from './pages/Author.jsx';
import AuthorWorkDetail from './pages/AuthorWorkDetail.jsx';
import Reviewer from './pages/Reviewer.jsx';
import ReviewerWorkDetail from './pages/ReviewerWorkDetail.jsx';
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
            <div className="site-nav-dropdown">
              <button type="button" className="site-nav-dropdown-trigger" aria-haspopup="menu">
                Материалы конференции
              </button>
              <div className="site-nav-dropdown-menu" role="menu" aria-label="Материалы конференции">
                <Link role="menuitem" to="/materials-formatting">
                  Оформление материалов
                </Link>
                <Link role="menuitem" to="/program-committee">
                  Программный комитет
                </Link>
                <Link role="menuitem" to="/organizing-committee">
                  Организационный комитет
                </Link>
                <Link role="menuitem" to="/software">
                  Требования к ПО
                </Link>
              </div>
            </div>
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
            {isAuthenticated && user?.role === 'REVIEWER' && <Link to="/review">Рецензент</Link>}
            {isAuthenticated && user?.role === 'ADMIN' && <Link to="/admin">Админ</Link>}
            {isAuthenticated && (
              <>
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
          <div className="site-footer-grid">
            <p className="site-footer-line">
              <strong>Зворыкинские чтения</strong>
              <span className="site-footer-sep"> · </span>
              <span>подача работ и рецензирование</span>
            </p>
            <nav className="site-footer-nav" aria-label="Навигация в подвале">
              <Link to="/readings">Чтения</Link>
              <span className="site-footer-nav-sep" aria-hidden>
                ·
              </span>
              <Link to="/materials-formatting">Оформление материалов</Link>
              <span className="site-footer-nav-sep" aria-hidden>
                ·
              </span>
              <Link to="/program-committee">Программный комитет</Link>
              <span className="site-footer-nav-sep" aria-hidden>
                ·
              </span>
              <Link to="/organizing-committee">Организационный комитет</Link>
              <span className="site-footer-nav-sep" aria-hidden>
                ·
              </span>
              <Link to="/software">Требования к ПО</Link>
            </nav>
          </div>
          <p className="site-footer-meta site-footer-meta-bottom">
            © {new Date().getFullYear()} · Материалы конференции и кабинет участника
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
        <Route path="/program-committee" element={<ProgramCommittee />} />
        <Route path="/organizing-committee" element={<OrganizingCommittee />} />
        <Route path="/software" element={<SoftwareRequirements />} />
        <Route path="/materials-formatting" element={<MaterialsFormatting />} />
        <Route path="/login" element={<OpenAuthModalThenHome mode="login" />} />
        <Route path="/register" element={<OpenAuthModalThenHome mode="register" />} />
        <Route path="/works/:workId" element={<WorkPublicDetail />} />
        <Route
          path="/admin/works/:workId"
          element={
            <Protected roles={['ADMIN']}>
              <AdminWorkDetail />
            </Protected>
          }
        />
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
          path="/review"
          element={
            <Protected roles={['REVIEWER', 'ADMIN']}>
              <Reviewer />
            </Protected>
          }
        />
        <Route
          path="/review/works/:workId"
          element={
            <Protected roles={['REVIEWER', 'ADMIN']}>
              <ReviewerWorkDetail />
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
