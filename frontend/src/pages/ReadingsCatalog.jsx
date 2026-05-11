import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch, buildApiUrl, fetchApprovedBundleBlob, formatApiError } from '../api.js';
import ReadingSubmissionForm from '../components/ReadingSubmissionForm.jsx';
import WorkStatusLegend from '../components/WorkStatusLegend.jsx';
import { CONFERENCE_SECTIONS, normalizeSectionTitle } from '../data/conferenceSections.js';
import { useAuth } from '../context/AuthContext.jsx';

const WORKS_PAGE_SIZE = 15;

/**
 * Год работы в каталоге — как на сервере (LocalDateTime.getYear()), без сдвига из‑за часового пояса
 * браузера при разборе ISO без таймзоны.
 */
function workYear(w) {
  const iso = w.reviewedAt || w.submittedAt || w.createdAt;
  if (iso == null) return null;
  if (Array.isArray(iso) && iso.length >= 1) {
    const y = Number(iso[0]);
    return Number.isInteger(y) ? y : null;
  }
  if (typeof iso === 'string') {
    const m = iso.match(/^(\d{4})-\d{2}-\d{2}/);
    if (m) return parseInt(m[1], 10);
  }
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d.getFullYear();
}

/** Сопоставление с записью directions по внутреннему коду или по названию. */
function resolveDirection(directions, catalogSection) {
  if (!catalogSection) return null;
  const code = catalogSection.code ? String(catalogSection.code).toUpperCase() : '';
  if (code) {
    const byCode = directions.find(
      (d) => d.code && String(d.code).toUpperCase() === code
    );
    if (byCode) return byCode;
  }
  const t = normalizeSectionTitle(catalogSection.title);
  return directions.find((d) => normalizeSectionTitle(d?.name) === t) ?? null;
}

function formatAuthorsCell(w) {
  if (w.authorsLine?.trim()) return w.authorsLine.trim();
  const a = w.author;
  if (!a) return '—';
  const fi = a.firstName ? `${a.firstName[0]}.` : '';
  const mi = a.middleName ? `${a.middleName[0]}.` : '';
  return [a.lastName, `${fi}${mi}`.trim()].filter(Boolean).join(' ');
}

function canOpenAsOwnWork(w, user, isAuthenticated) {
  return Boolean(
    isAuthenticated &&
      user?.role === 'AUTHOR' &&
      w?.author?.id != null &&
      user?.id != null &&
      String(w.author.id) === String(user.id)
  );
}

function ArrowRight() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M9 6l6 6-6 6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function formatScheduleInstant(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('ru-RU', { dateStyle: 'long', timeStyle: 'short' });
}

function formatScheduleInstantShort(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${dd}.${mm}.${yyyy} ${hh}:${mi}`;
}

function getSubmissionClosedLead(phase, schedule) {
  switch (phase) {
    case 'SCHEDULE_NOT_SET':
      return 'Приём новых работ недоступен: администратор ещё не настроил даты конференции.';
    case 'PRE_SUBMISSION':
      return `Приём материалов откроется ${formatScheduleInstant(schedule?.submissionOpen)}. Пока можно посмотреть каталог работ прошлых лет — выберите другой год в фильтре выше.`;
    case 'BETWEEN_SUBMISSION_AND_READING':
      return 'Приём работ завершён; новые заявки не принимаются. Можно только доработать уже отправленную работу со статусом «Требуются исправления» в личном кабинете автора.';
    case 'READING_ONGOING':
      return 'Идут конференционные чтения; приём новых материалов закрыт. Доступна только доработка ранее отправленных работ со статусом «Требуются исправления».';
    case 'READINGS_FINISHED':
      return 'Цикл конференции завершён; приём новых материалов закрыт. При необходимости можно обновлять только ранее отправленные работы со статусом «Требуются исправления».';
    default:
      return 'Подача работ по расписанию сейчас недоступна.';
  }
}

/** Текст баннера над контентом в зависимости от фазы */
function getPhaseBannerText(phase, schedule) {
  switch (phase) {
    case 'SCHEDULE_NOT_SET':
      return 'Расписание приёма материалов не задано. Пока доступен только просмотр каталога одобренных работ.';
    case 'PRE_SUBMISSION':
      return 'Приём материалов текущего года ещё не открыт. Ознакомьтесь с работами прошлых лет — выберите нужный год.';
    case 'SUBMISSION_OPEN':
      return `Открыт приём работ на конференцию (${schedule?.editionYear ?? ''} год).`;
    case 'BETWEEN_SUBMISSION_AND_READING':
      return 'Приём работ завершён; публикуются одобренные материалы. При необходимости выберите год или «Все годы».';
    case 'READING_ONGOING':
      return 'Идут чтения — в каталоге ниже представлены все одобренные работы по секции.';
    case 'READINGS_FINISHED':
      return 'Чтения завершены — ниже показаны все одобренные материалы каталога для выбранной секции.';
    default:
      return '';
  }
}

function ClockIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M12 22a10 10 0 110-20 10 10 0 010 20z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M12 6v6l4 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function EnterFullscreenIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ExitFullscreenIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 8h3a2 2 0 0 1 2-2V3"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function ReadingsCatalog() {
  const currentYear = new Date().getFullYear();
  const { user, isAuthenticated } = useAuth();
  const [directions, setDirections] = useState([]);
  const [approvedWorks, setApprovedWorks] = useState([]);
  const [myWorks, setMyWorks] = useState([]);
  const [schedule, setSchedule] = useState(null);
  /** Внутренний ключ секции (совпадает с БД); в UI не показываем. */
  const [activeSectionCode, setActiveSectionCode] = useState(
    () => CONFERENCE_SECTIONS[0]?.code ?? ''
  );
  const [activeYear, setActiveYear] = useState(currentYear);
  const [worksQuery, setWorksQuery] = useState('');
  const [worksSort, setWorksSort] = useState('date_desc');
  const [worksPage, setWorksPage] = useState(0);
  const [showBundle, setShowBundle] = useState(false);
  const [bundleBlobUrl, setBundleBlobUrl] = useState(null);
  const [bundleLoading, setBundleLoading] = useState(false);
  const [bundleErr, setBundleErr] = useState('');
  const bundleUrlRef = useRef(null);
  const bundleViewerRef = useRef(null);
  const [bundleFullscreen, setBundleFullscreen] = useState(false);
  const [err, setErr] = useState('');

  async function reloadData() {
    const [dirs, appr] = await Promise.all([
      apiFetch('/api/directions'),
      apiFetch('/api/works/approved'),
    ]);
    setDirections(dirs || []);
    setApprovedWorks(appr || []);
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await reloadData();
      } catch (ex) {
        if (!cancelled) setErr(formatApiError(ex.body || ex));
      }
      if (isAuthenticated && user?.role === 'AUTHOR') {
        try {
          const mine = await apiFetch('/api/works/my');
          if (!cancelled) setMyWorks(mine || []);
        } catch {
          if (!cancelled) setMyWorks([]);
        }
      } else if (!cancelled) {
        setMyWorks([]);
      }
      try {
        const sch = await apiFetch('/api/readings/schedule');
        if (!cancelled) setSchedule(sch);
      } catch {
        if (!cancelled) {
          setSchedule({
            phase: 'SCHEDULE_NOT_SET',
            scheduleConfigured: false,
            submissionAllowed: false,
          });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, user?.role]);

  const phase = schedule?.phase ?? null;
  const scheduleConfigured = Boolean(schedule?.scheduleConfigured);
  const submissionAllowedByPhase = Boolean(schedule?.submissionAllowed);
  const selectedYearIsCurrentEdition =
    Number.isInteger(activeYear) && activeYear === schedule?.editionYear;
  const canCreateNewSubmission = scheduleConfigured && submissionAllowedByPhase && selectedYearIsCurrentEdition;
  const showSubmissionBlock = selectedYearIsCurrentEdition;
  const showPhaseBanner = selectedYearIsCurrentEdition;

  /** После закрытия приёма и во время/после чтений по умолчанию показываем все годы */
  const worksAfterYear = useMemo(
    () => approvedWorks.filter((w) => workYear(w) === activeYear),
    [approvedWorks, activeYear]
  );

  const yearOptions = useMemo(() => {
    const ys = new Set();
    for (const w of approvedWorks) {
      const y = workYear(w);
      if (y != null) ys.add(y);
    }
    ys.add(currentYear);
    if (schedule?.editionYear) ys.add(schedule.editionYear);
    return [...ys].sort((a, b) => b - a);
  }, [approvedWorks, currentYear, schedule]);

  useEffect(() => {
    if (!yearOptions.length) return;
    if (!yearOptions.includes(activeYear)) {
      setActiveYear(yearOptions[0]);
    }
  }, [yearOptions, activeYear]);

  const countsBySectionCode = useMemo(() => {
    const map = new Map();
    for (const s of CONFERENCE_SECTIONS) {
      const dir = resolveDirection(directions, s);
      if (!dir) {
        map.set(s.code, 0);
        continue;
      }
      const n = worksAfterYear.filter((w) => String(w.direction?.id) === String(dir.id)).length;
      map.set(s.code, n);
    }
    return map;
  }, [directions, worksAfterYear]);


  const activeCatalogSection = useMemo(
    () => CONFERENCE_SECTIONS.find((s) => s.code === activeSectionCode) ?? null,
    [activeSectionCode]
  );

  const dir = useMemo(
    () => (activeCatalogSection ? resolveDirection(directions, activeCatalogSection) : null),
    [directions, activeCatalogSection]
  );

  useEffect(() => {
    if (!showBundle || !activeYear || !dir?.id) {
      if (bundleUrlRef.current) {
        URL.revokeObjectURL(bundleUrlRef.current);
        bundleUrlRef.current = null;
      }
      setBundleBlobUrl(null);
      setBundleErr('');
      setBundleLoading(false);
      return undefined;
    }

    let cancelled = false;
    if (bundleUrlRef.current) {
      URL.revokeObjectURL(bundleUrlRef.current);
      bundleUrlRef.current = null;
    }
    setBundleBlobUrl(null);
    setBundleErr('');
    setBundleLoading(true);

    (async () => {
      try {
        const blob = await fetchApprovedBundleBlob(activeYear, dir.id);
        if (cancelled) return;
        const url = URL.createObjectURL(blob);
        bundleUrlRef.current = url;
        setBundleBlobUrl(url);
      } catch (e) {
        if (!cancelled) setBundleErr(e?.message || String(e));
      } finally {
        if (!cancelled) setBundleLoading(false);
      }
    })();

    return () => {
      cancelled = true;
      if (bundleUrlRef.current) {
        URL.revokeObjectURL(bundleUrlRef.current);
        bundleUrlRef.current = null;
      }
    };
  }, [showBundle, activeYear, dir?.id]);

  useEffect(() => {
    const syncFs = () => {
      const fsEl = document.fullscreenElement ?? document.webkitFullscreenElement ?? null;
      const wrap = bundleViewerRef.current;
      setBundleFullscreen(Boolean(wrap && fsEl === wrap));
    };
    document.addEventListener('fullscreenchange', syncFs);
    document.addEventListener('webkitfullscreenchange', syncFs);
    return () => {
      document.removeEventListener('fullscreenchange', syncFs);
      document.removeEventListener('webkitfullscreenchange', syncFs);
    };
  }, []);

  function toggleBundleFullscreen() {
    const el = bundleViewerRef.current;
    if (!el) return;
    const fsEl = document.fullscreenElement ?? document.webkitFullscreenElement ?? null;
    try {
      if (fsEl === el) {
        if (document.exitFullscreen) void document.exitFullscreen();
        else if (document.webkitExitFullscreen) void document.webkitExitFullscreen();
      } else if (el.requestFullscreen) {
        void el.requestFullscreen();
      } else if (el.webkitRequestFullscreen) {
        el.webkitRequestFullscreen();
      }
    } catch {
      /* старые браузеры / политика встраивания */
    }
  }

  const worksHere = useMemo(() => {
    if (!dir) return [];
    return worksAfterYear.filter((w) => String(w.direction?.id) === String(dir.id));
  }, [worksAfterYear, dir]);

  const filteredSortedWorks = useMemo(() => {
    const q = worksQuery.trim().toLowerCase();
    const filtered = !q
      ? [...worksHere]
      : worksHere.filter((w) => {
          const text = [w.title, formatAuthorsCell(w), w.university, w.city]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          return text.includes(q);
        });

    const workTime = (w) => {
      const iso = w.reviewedAt || w.submittedAt || w.createdAt;
      const d = iso ? new Date(iso) : null;
      return d && !Number.isNaN(d.getTime()) ? d.getTime() : 0;
    };

    filtered.sort((a, b) => {
      if (worksSort === 'date_asc') return workTime(a) - workTime(b);
      if (worksSort === 'title_asc') return String(a.title || '').localeCompare(String(b.title || ''), 'ru');
      if (worksSort === 'title_desc') return String(b.title || '').localeCompare(String(a.title || ''), 'ru');
      return workTime(b) - workTime(a);
    });

    return filtered;
  }, [worksHere, worksQuery, worksSort]);

  const myExistingWorkInSection = useMemo(() => {
    if (!dir || !isAuthenticated || user?.role !== 'AUTHOR') return null;
    return myWorks.find((w) => String(w.direction?.id) === String(dir.id)) ?? null;
  }, [myWorks, dir, isAuthenticated, user?.role]);

  const hideWorksCompletely = phase === 'SUBMISSION_OPEN' && selectedYearIsCurrentEdition;

  useEffect(() => {
    setWorksPage(0);
  }, [activeSectionCode, activeYear, worksQuery, worksSort, hideWorksCompletely]);

  const totalPages = Math.max(1, Math.ceil(filteredSortedWorks.length / WORKS_PAGE_SIZE));
  const safePage = Math.min(worksPage, totalPages - 1);
  const pagedWorks = useMemo(() => {
    const start = safePage * WORKS_PAGE_SIZE;
    return filteredSortedWorks.slice(start, start + WORKS_PAGE_SIZE);
  }, [filteredSortedWorks, safePage]);

  const showStatusLegend = canCreateNewSubmission && phase === 'SUBMISSION_OPEN';

  const worksTitle = `Работы за ${activeYear} год (${filteredSortedWorks.length})`;

  return (
    <section className="readings-page">
      <div className="author-back-row">
        <Link className="author-back-link" to="/">
          ← Главная
        </Link>
      </div>
      <div className="card">
        <h2>Секции и работы</h2>
        <p className="hint">
          Слева выберите секцию. Справа учитывается календарь конференции: при открытом приёме можно подать материал;
          в другие периоды доступен каталог одобренных работ.
        </p>
        <div className="readings-toolbar" style={{ marginBottom: 0 }}>
          <div className="readings-toolbar-item">
            <label htmlFor="readings-year">Год каталога</label>
            <select
              id="readings-year"
              value={String(activeYear)}
              onChange={(e) => {
                const v = e.target.value;
                setActiveYear(Number(v));
              }}
            >
              {yearOptions.map((y) => (
                <option key={y} value={String(y)}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>
        {err && <div className="err">{err}</div>}
      </div>

      {!err && (
        <div className="readings-layout">
          <aside className="readings-sidebar card">
            <h3 className="readings-sidebar-title">Секции</h3>
            {CONFERENCE_SECTIONS.map((s) => (
              <button
                key={s.code}
                type="button"
                className={`readings-nav-item ${activeSectionCode === s.code ? 'active' : ''}`}
                onClick={() => setActiveSectionCode(s.code)}
                title={s.title}
              >
                <span className="readings-nav-label">{s.title}</span>
                <span className="badge">{countsBySectionCode.get(s.code) ?? 0}</span>
              </button>
            ))}
          </aside>

          <div className="readings-content card readings-main-detail">
            {activeCatalogSection ? (
              <>
                <h3 className="readings-content-title">{activeCatalogSection.title}</h3>

                {schedule && phase && showPhaseBanner && (
                  <div className={`readings-phase-banner readings-phase-${phase}`}>
                    <p className="readings-phase-banner-main">{getPhaseBannerText(phase, schedule)}</p>
                    {schedule.scheduleConfigured && (
                      <div className="readings-phase-sub">
                        <span className="hint" style={{ margin: 0 }}>
                          Заполните форму ниже; статус можно отследить в кабинете автора.
                        </span>
                        <div className="readings-calendar-wrap">
                          <button type="button" className="readings-calendar-btn" aria-label="Даты конференции">
                            <ClockIcon />
                          </button>
                          <div className="readings-calendar-popover" role="tooltip">
                            <div className="readings-cal-section">
                              <span className="readings-cal-section-title">Приём материалов</span>
                              <div className="readings-cal-row">
                                <span className="readings-cal-k">с</span>
                                  <span className="readings-cal-v">
                                    {formatScheduleInstantShort(schedule.submissionOpen)}
                                  </span>
                              </div>
                              <div className="readings-cal-row">
                                <span className="readings-cal-k">по</span>
                                  <span className="readings-cal-v">
                                    {formatScheduleInstantShort(schedule.submissionClose)}
                                  </span>
                              </div>
                            </div>
                            <div className="readings-cal-section" style={{ marginTop: 8 }}>
                              <span className="readings-cal-section-title">Чтения</span>
                              <div className="readings-cal-row">
                                <span className="readings-cal-k">с</span>
                                  <span className="readings-cal-v">
                                    {formatScheduleInstantShort(schedule.readingStart)}
                                  </span>
                              </div>
                              <div className="readings-cal-row">
                                <span className="readings-cal-k">по</span>
                                  <span className="readings-cal-v">
                                    {formatScheduleInstantShort(schedule.readingEnd)}
                                  </span>
                              </div>
                            </div>
                            {schedule.editionYear != null && (
                              <div className="readings-cal-section" style={{ marginTop: 8 }}>
                                <span className="readings-cal-section-title">Выпуск</span>
                                <div className="readings-cal-row">
                                  <span className="readings-cal-k">год</span>
                                  <span className="readings-cal-v">{schedule.editionYear}</span>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {!dir && (
                  <p className="hint">
                    В базе нет записи для секции «{activeCatalogSection.title}». Обратитесь к администратору или
                    проверьте миграции базы данных.
                  </p>
                )}

                {dir && (
                  <div className="readings-detail-stack">
                    {showSubmissionBlock && (
                      <section className="readings-submit-block" aria-labelledby="readings-submit-heading">
                        <h4 id="readings-submit-heading" className="readings-detail-heading">
                          Подача работы
                        </h4>
                        {showStatusLegend && <WorkStatusLegend />}
                        <ReadingSubmissionForm
                          direction={dir}
                          onSubmitted={() => reloadData()}
                          submissionAllowed={canCreateNewSubmission}
                          closedMessage={getSubmissionClosedLead(phase, schedule)}
                          existingWork={myExistingWorkInSection}
                        />
                      </section>
                    )}

                    {!hideWorksCompletely && (
                      <section className="readings-detail-panel" aria-labelledby="readings-approved-heading">
                        <h4 id="readings-approved-heading" className="readings-detail-heading">
                          {worksTitle}
                        </h4>
                        <>
                          {activeYear && dir?.id && (
                            <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                              <span className="hint" style={{ margin: 0 }}>
                                Сборник PDF по секции за {activeYear} год
                              </span>
                              <div className="row" style={{ margin: 0 }}>
                                <button type="button" className="btn" onClick={() => setShowBundle((v) => !v)}>
                                  {showBundle ? 'Скрыть' : 'Показать'}
                                </button>
                                <a
                                  className="btn btn-primary"
                                  href={buildApiUrl(
                                    `/api/works/approved/bundle?year=${encodeURIComponent(String(activeYear))}&directionId=${encodeURIComponent(String(dir.id))}`
                                  )}
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  Скачать PDF
                                </a>
                              </div>
                            </div>
                          )}
                          {showBundle && activeYear && dir?.id && (
                            <div className="card" style={{ marginTop: 12 }}>
                              {bundleLoading && (
                                <>
                                  <h4 style={{ marginTop: 0 }}>Просмотр сборника</h4>
                                  <p className="hint">Загрузка PDF…</p>
                                </>
                              )}
                              {bundleErr && (
                                <>
                                  <h4 style={{ marginTop: 0 }}>Просмотр сборника</h4>
                                  <p className="hint" role="alert">
                                    {bundleErr}
                                  </p>
                                </>
                              )}
                              {bundleBlobUrl && !bundleLoading && (
                                <div className="readings-bundle-shell" ref={bundleViewerRef}>
                                  <div className="readings-bundle-top">
                                    <h4 style={{ marginTop: 0, marginBottom: 0 }}>Просмотр сборника</h4>
                                    <button
                                      type="button"
                                      className="readings-bundle-fs-btn"
                                      onClick={toggleBundleFullscreen}
                                      aria-pressed={bundleFullscreen}
                                      title={
                                        bundleFullscreen
                                          ? 'Выйти из полного экрана (Esc)'
                                          : 'Полный экран'
                                      }
                                      aria-label={
                                        bundleFullscreen
                                          ? 'Выйти из полноэкранного просмотра PDF'
                                          : 'Просмотр PDF на весь экран'
                                      }
                                    >
                                      {bundleFullscreen ? <ExitFullscreenIcon /> : <EnterFullscreenIcon />}
                                    </button>
                                  </div>
                                  <div className="readings-bundle-frame-wrap">
                                    <iframe
                                      className="readings-bundle-frame"
                                      title="Сборник одобренных работ"
                                      src={bundleBlobUrl}
                                      allow="fullscreen"
                                    />
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                          <div className="readings-toolbar">
                            <div className="readings-toolbar-item" style={{ minWidth: 220 }}>
                              <label htmlFor="works-query">Фильтр</label>
                              <input
                                id="works-query"
                                className="readings-filter-input"
                                value={worksQuery}
                                onChange={(e) => setWorksQuery(e.target.value)}
                                placeholder="Название, автор, вуз, город"
                              />
                            </div>
                            <div className="readings-toolbar-item">
                              <label htmlFor="works-sort">Сортировка</label>
                              <select
                                id="works-sort"
                                value={worksSort}
                                onChange={(e) => setWorksSort(e.target.value)}
                              >
                                <option value="date_desc">Сначала новые</option>
                                <option value="date_asc">Сначала старые</option>
                                <option value="title_asc">По названию (А-Я)</option>
                                <option value="title_desc">По названию (Я-А)</option>
                              </select>
                            </div>
                          </div>
                          {!filteredSortedWorks.length ? (
                            <p className="hint">
                              {phase === 'PRE_SUBMISSION'
                                ? 'За этот год одобренных работ нет. Выберите другой год в фильтре.'
                                : 'По выбранным условиям работ нет.'}
                            </p>
                          ) : (
                            <>
                              <div className="readings-approved-wrap">
                                <ol className="readings-work-list" role="list">
                                  {pagedWorks.map((w, idx) => {
                                    const href = canOpenAsOwnWork(w, user, isAuthenticated)
                                      ? `/author/works/${w.id}`
                                      : `/works/${w.id}`;
                                    const n = safePage * WORKS_PAGE_SIZE + idx + 1;
                                    return (
                                      <li key={w.id} className="readings-work-item">
                                        <div className="readings-work-main">
                                          <div className="readings-work-title">
                                            <span className="readings-work-num">{n}.</span> {w.title}
                                          </div>
                                          <div className="readings-work-meta">
                                            <span>{formatAuthorsCell(w)}</span>
                                            <span className="readings-work-sep">·</span>
                                            <span>{w.university?.trim() || '—'}</span>
                                            <span className="readings-work-sep">·</span>
                                            <span>{w.city?.trim() || '—'}</span>
                                          </div>
                                        </div>
                                        <Link className="readings-work-arrow" to={href} aria-label="Открыть работу">
                                          <ArrowRight />
                                        </Link>
                                      </li>
                                    );
                                  })}
                                </ol>
                              </div>
                              {totalPages > 1 && (
                                <nav className="readings-pagination" aria-label="Страницы работ">
                                  <span className="readings-pagination-meta">
                                    Страница {safePage + 1} из {totalPages}
                                  </span>
                                  <div className="readings-pagination-controls">
                                    <button
                                      type="button"
                                      className="readings-page-arrow"
                                      onClick={() => setWorksPage((p) => Math.max(0, p - 1))}
                                      disabled={safePage === 0}
                                      aria-label="Предыдущая страница"
                                    >
                                      ←
                                    </button>
                                    <ul className="readings-page-list" role="list">
                                      {Array.from({ length: totalPages }, (_, i) => i).map((idx) => (
                                        <li key={idx}>
                                          <button
                                            type="button"
                                            className={`readings-page-num ${safePage === idx ? 'active' : ''}`}
                                            onClick={() => setWorksPage(idx)}
                                            aria-current={safePage === idx ? 'page' : undefined}
                                          >
                                            {idx + 1}
                                          </button>
                                        </li>
                                      ))}
                                    </ul>
                                    <button
                                      type="button"
                                      className="readings-page-arrow"
                                      onClick={() => setWorksPage((p) => Math.min(totalPages - 1, p + 1))}
                                      disabled={safePage >= totalPages - 1}
                                      aria-label="Следующая страница"
                                    >
                                      →
                                    </button>
                                  </div>
                                </nav>
                              )}
                            </>
                          )}
                        </>
                      </section>
                    )}
                  </div>
                )}
              </>
            ) : (
              <p>Нет настроенных секций.</p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
