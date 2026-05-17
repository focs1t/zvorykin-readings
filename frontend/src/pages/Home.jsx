import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useAuthModal } from '../context/AuthModalContext.jsx';

function IconBook() {
  return (
    <svg className="home-feature-icon" viewBox="0 0 24 24" aria-hidden>
      <path
        fill="currentColor"
        d="M18 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM6 4h5v8l-2.5-1.5L6 12V4z"
      />
    </svg>
  );
}

function IconReview() {
  return (
    <svg className="home-feature-icon" viewBox="0 0 24 24" aria-hidden>
      <path
        fill="currentColor"
        d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"
      />
    </svg>
  );
}

function IconMic() {
  return (
    <svg className="home-feature-icon" viewBox="0 0 24 24" aria-hidden>
      <path
        fill="currentColor"
        d="M12 14a4 4 0 0 0 4-4V6a4 4 0 1 0-8 0v4a4 4 0 0 0 4 4zm5-4a5 5 0 1 1-10 0V6a5 5 0 1 1 10 0v4zm-1 7.93A7 7 0 0 1 5 15v-3H3v3a9 9 0 0 0 8 8.94V23h2v-2.06A9 9 0 0 0 21 15v-3h-2v3a7 7 0 0 1-6 6.93z"
      />
    </svg>
  );
}

function IconArrow() {
  return (
    <svg className="home-link-arrow" viewBox="0 0 24 24" aria-hidden>
      <path fill="currentColor" d="M13 5l7 7-7 7v-4H4v-6h9V5z" />
    </svg>
  );
}

export default function Home() {
  const { user, isAuthenticated, logout } = useAuth();
  const { openLogin, openRegister } = useAuthModal();

  return (
    <div className="home-page">
      <section className="home-hero">
        <p className="home-eyebrow">Научные студенческие чтения</p>
        <h1 className="home-title">Зворыкинские чтения</h1>
        <p className="home-lead">
          Подача работ, рецензирование и программа чтений по секциям конференции — в одном месте.
        </p>
        {!isAuthenticated ? (
          <div className="home-hero-actions">
            <button type="button" className="home-btn home-btn-primary" onClick={openLogin}>
              Войти
            </button>
            <button type="button" className="home-btn home-btn-secondary" onClick={openRegister}>
              Регистрация автора
            </button>
          </div>
        ) : (
          <div className="home-session">
            <span className="home-session-label">Вы в системе</span>
            <span className="home-session-email">{user?.email}</span>
            <span className="badge">{user?.role}</span>
            <button type="button" className="btn home-btn-logout" onClick={logout}>
              Выйти
            </button>
          </div>
        )}
      </section>

      <div className="home-conf-strip" role="navigation" aria-label="Материалы конференции МИ ВлГУ">
        <span className="home-conf-strip-label">Материалы конференции:</span>
        <div className="home-conf-strip-links">
          <Link to="/materials-formatting">Оформление материалов</Link>
          <span className="home-conf-strip-sep" aria-hidden>
            ·
          </span>
          <Link to="/program-committee">Программный комитет</Link>
          <span className="home-conf-strip-sep" aria-hidden>
            ·
          </span>
          <Link to="/organizing-committee">Организационный комитет</Link>
          <span className="home-conf-strip-sep" aria-hidden>
            ·
          </span>
          <Link to="/software">Требования к ПО</Link>
        </div>
      </div>

      <section className="home-features" aria-labelledby="home-features-heading">
        <h2 id="home-features-heading" className="home-section-title">
          Как это устроено
        </h2>
        <div className="home-feature-grid">
          <article className="home-feature-card">
            <IconBook />
            <h3>Подача работ</h3>
            <p>
              Автор выбирает чтения с открытым приёмом, загружает материалы и отправляет работу рецензенту
              секции.
            </p>
          </article>
          <article className="home-feature-card">
            <IconReview />
            <h3>Рецензирование</h3>
            <p>
              Рецензент просматривает PDF в браузере, может выписать тезисы и замечания к фрагментам текста.
            </p>
          </article>
          <article className="home-feature-card">
            <IconMic />
            <h3>Чтения</h3>
            <p>
              Программа конференции привязана к датам: приём материалов, финальные проверки и дни выступлений.
            </p>
          </article>
        </div>
      </section>

      <section className="home-quick" aria-labelledby="home-quick-heading">
        <h2 id="home-quick-heading" className="home-section-title">
          Быстрый переход
        </h2>
        <div className="home-quick-grid">
          <Link to="/readings" className="home-quick-card">
            <span className="home-quick-title">Чтения</span>
            <span className="home-quick-desc">Секции и работы по годам</span>
            <IconArrow />
          </Link>
          {isAuthenticated && user?.role === 'AUTHOR' && (
            <Link to="/author" className="home-quick-card">
              <span className="home-quick-title">Кабинет автора</span>
              <span className="home-quick-desc">Мои работы и секции</span>
              <IconArrow />
            </Link>
          )}
          {isAuthenticated && user?.role === 'REVIEWER' && (
            <Link to="/review" className="home-quick-card">
              <span className="home-quick-title">Кабинет рецензента</span>
              <span className="home-quick-desc">Проверка работ</span>
              <IconArrow />
            </Link>
          )}
          {isAuthenticated && user?.role === 'ADMIN' && (
            <Link to="/admin" className="home-quick-card">
              <span className="home-quick-title">Администрирование</span>
              <span className="home-quick-desc">Секции и пользователи</span>
              <IconArrow />
            </Link>
          )}
          {!isAuthenticated && (
            <>
              <button type="button" className="home-quick-card home-quick-card-btn" onClick={openLogin}>
                <span className="home-quick-title">Вход</span>
                <span className="home-quick-desc">Для авторов и рецензентов</span>
                <IconArrow />
              </button>
              <button
                type="button"
                className="home-quick-card home-quick-card-btn"
                onClick={openRegister}
              >
                <span className="home-quick-title">Регистрация</span>
                <span className="home-quick-desc">Создать аккаунт автора</span>
                <IconArrow />
              </button>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
