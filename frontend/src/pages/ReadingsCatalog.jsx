import { useEffect, useMemo, useState } from 'react';
import { apiFetch, formatApiError } from '../api.js';

const CONF_STATUS_RU = {
  DRAFT: 'Черновик',
  ACCEPTING_SUBMISSIONS: 'Приём работ',
  FINAL_REVIEW: 'Финальные проверки',
  SUBMISSIONS_CLOSED: 'Список сформирован',
  IN_PROGRESS: 'Чтения идут',
  COMPLETED: 'Завершено',
};

const CONF_STATUS_HINT = {
  DRAFT: 'Подготовка чтений, приём ещё не открыт.',
  ACCEPTING_SUBMISSIONS: 'Открыт приём работ от авторов.',
  FINAL_REVIEW: 'Финальные проверки перед публикацией списка.',
  SUBMISSIONS_CLOSED: 'Приём закрыт, список работ сформирован.',
  IN_PROGRESS: 'Чтения проходят в запланированные даты.',
  COMPLETED: 'Чтения завершены, итоги зафиксированы.',
};

const STATUS_ORDER = [
  'DRAFT',
  'ACCEPTING_SUBMISSIONS',
  'FINAL_REVIEW',
  'SUBMISSIONS_CLOSED',
  'IN_PROGRESS',
  'COMPLETED',
];

const RU_DATETIME = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

/** Максимум символов в описании чтения на карточке; полный текст — в подсказке при наведении */
const READING_DESC_MAX_CHARS = 220;

/** Чтений на одной странице списка */
const READINGS_PAGE_SIZE = 5;

function truncateReadingDescription(text, max = READING_DESC_MAX_CHARS) {
  if (!text) return '';
  const t = text.trim();
  if (t.length <= max) return t;
  let cut = t.slice(0, max);
  const lastSpace = cut.lastIndexOf(' ');
  if (lastSpace > max * 0.55) cut = cut.slice(0, lastSpace);
  return `${cut.trimEnd()}…`;
}

/** Номера страниц и «…» между разрывами */
function buildPaginationItems(totalPages, safePage) {
  const last = totalPages - 1;
  const delta = 2;
  const windowRange = [];
  for (let i = Math.max(0, safePage - delta); i <= Math.min(last, safePage + delta); i++) {
    windowRange.push(i);
  }
  const idxSet = new Set(windowRange);
  idxSet.add(0);
  idxSet.add(last);
  const sorted = [...idxSet].sort((a, b) => a - b);
  const out = [];
  for (let i = 0; i < sorted.length; i++) {
    const idx = sorted[i];
    if (i > 0 && idx - sorted[i - 1] > 1) {
      out.push({ type: 'ellipsis', key: `gap-${idx}-${i}` });
    }
    out.push({ type: 'page', index: idx });
  }
  return out;
}

function dateValue(c) {
  const v = c.readingStartDate || c.submissionStartDate || '';
  const t = v ? new Date(v).getTime() : 0;
  return Number.isFinite(t) ? t : 0;
}

function normalizeDirection(d) {
  return {
    id: d.id,
    code: d.code || '',
    name: d.name || `Направление #${d.id}`,
    description: d.description || '',
  };
}

function formatDateTime(iso) {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return RU_DATETIME.format(date);
}

function statusRank(status) {
  const idx = STATUS_ORDER.indexOf(status);
  return idx === -1 ? 999 : idx;
}

/** Строгие «часы»: циферблат + метки на 12/3/6/9 и стрелки (как у статусных иконок по толщине линии). */
function ChevronLeft() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M14 7l-5 5 5 5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ChevronRight() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M10 7l5 5-5 5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ClockGlyph() {
  const svg = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true };
  return (
    <svg {...svg}>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.75" />
      <path d="M12 3v2M21 12h-2M12 21v-2M3 12h2" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" />
      <path d="M12 12 9.5 8.5" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" />
      <path d="M12 12l5 3" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" />
      <circle cx="12" cy="12" r="1.2" fill="currentColor" />
    </svg>
  );
}

function StatusGlyph({ status }) {
  const common = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true };
  switch (status) {
    case 'DRAFT':
      return (
        <svg {...common}>
          <path
            d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path d="M14 2v6h6" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
          <path d="M8 13h8M8 17h5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
        </svg>
      );
    case 'ACCEPTING_SUBMISSIONS':
      return (
        <svg {...common}>
          <path d="M12 3v10" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
          <path d="m8 10 4 4 4-4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="4" y="17" width="16" height="4" rx="1" stroke="currentColor" strokeWidth="1.75" />
        </svg>
      );
    case 'FINAL_REVIEW':
      return (
        <svg {...common}>
          <circle cx="11" cy="11" r="6" stroke="currentColor" strokeWidth="1.75" />
          <path d="m20 20-4-4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
        </svg>
      );
    case 'SUBMISSIONS_CLOSED':
      return (
        <svg {...common}>
          <path d="M8 6h13M8 12h13M8 18h13" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
          <circle cx="5" cy="6" r="1.25" fill="currentColor" />
          <circle cx="5" cy="12" r="1.25" fill="currentColor" />
          <circle cx="5" cy="18" r="1.25" fill="currentColor" />
        </svg>
      );
    case 'IN_PROGRESS':
      return (
        <svg {...common}>
          <path
            d="M12 14a3 3 0 0 0 3-3V7a3 3 0 0 0-6 0v4a3 3 0 0 0 3 3z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path d="M19 10v1a7 7 0 0 1-14 0v-1" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
          <path d="M12 18v3" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
        </svg>
      );
    case 'COMPLETED':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.75" />
          <path d="m8 12 3 3 5-6" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.75" />
          <path d="M12 8v5M12 16h.01" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
        </svg>
      );
  }
}

export default function ReadingsCatalog() {
  const [directions, setDirections] = useState([]);
  const [conferences, setConferences] = useState([]);
  const [activeDirectionId, setActiveDirectionId] = useState('all');
  const [activeStatus, setActiveStatus] = useState('all');
  const [sortBy, setSortBy] = useState('date');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(0);
  const [err, setErr] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [dirs, confs] = await Promise.all([apiFetch('/api/directions'), apiFetch('/api/conferences')]);
        if (cancelled) return;
        setDirections((dirs || []).map(normalizeDirection));
        setConferences(confs || []);
      } catch (ex) {
        if (!cancelled) setErr(formatApiError(ex.body || ex));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const countsByDirection = useMemo(() => {
    const map = new Map();
    for (const c of conferences) {
      const id = String(c.direction?.id ?? c.directionId ?? '');
      if (!id) continue;
      map.set(id, (map.get(id) || 0) + 1);
    }
    return map;
  }, [conferences]);

  const visibleConferences = useMemo(() => {
    const byDirection =
      activeDirectionId === 'all'
        ? conferences
        : conferences.filter(
            (c) => String(c.direction?.id ?? c.directionId ?? '') === String(activeDirectionId)
          );
    const filtered =
      activeStatus === 'all' ? byDirection : byDirection.filter((c) => String(c.status) === String(activeStatus));

    const factor = sortOrder === 'asc' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      const dateCmp = (dateValue(a) - dateValue(b)) * factor;
      const statusCmp = (statusRank(a.status) - statusRank(b.status)) * factor;

      if (sortBy === 'status') {
        if (statusCmp) return statusCmp;
        if (dateCmp) return dateCmp;
      } else {
        if (dateCmp) return dateCmp;
        if (statusCmp) return statusCmp;
      }
      return (a.title || '').localeCompare(b.title || '', 'ru');
    });
  }, [conferences, activeDirectionId, activeStatus, sortBy, sortOrder]);

  useEffect(() => {
    setPage(0);
  }, [activeDirectionId, activeStatus, sortBy, sortOrder]);

  const totalCount = visibleConferences.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / READINGS_PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);

  useEffect(() => {
    if (safePage !== page) setPage(safePage);
  }, [safePage, page]);

  const pageItems = useMemo(() => {
    const start = safePage * READINGS_PAGE_SIZE;
    return visibleConferences.slice(start, start + READINGS_PAGE_SIZE);
  }, [visibleConferences, safePage]);

  const rangeFrom = totalCount === 0 ? 0 : safePage * READINGS_PAGE_SIZE + 1;
  const rangeTo = Math.min(totalCount, (safePage + 1) * READINGS_PAGE_SIZE);

  const paginationItems = useMemo(() => {
    if (totalPages <= 1) return [];
    return buildPaginationItems(totalPages, safePage);
  }, [totalPages, safePage]);

  const selectedDirection =
    activeDirectionId === 'all'
      ? null
      : directions.find((d) => String(d.id) === String(activeDirectionId)) || null;

  return (
    <section className="readings-page">
      <div className="card">
        <h2>Чтения и направления</h2>
        <p className="hint">
          Слева направления, справа список чтений. Статус и сроки — по иконкам в карточке (наведите для подробностей).
        </p>
        {err && <div className="err">{err}</div>}
      </div>

      {!err && (
        <div className="readings-layout">
          <aside className="readings-sidebar card">
            <h3 className="readings-sidebar-title">Направления</h3>
            <button
              type="button"
              className={`readings-nav-item ${activeDirectionId === 'all' ? 'active' : ''}`}
              onClick={() => setActiveDirectionId('all')}
            >
              <span>Все направления</span>
              <span className="badge">{conferences.length}</span>
            </button>
            {directions.map((d) => (
              <button
                key={d.id}
                type="button"
                className={`readings-nav-item ${String(activeDirectionId) === String(d.id) ? 'active' : ''}`}
                onClick={() => setActiveDirectionId(String(d.id))}
                title={d.description || d.name}
              >
                <span className="readings-nav-label">
                  {d.code && <strong>{d.code}</strong>} {d.name}
                </span>
                <span className="badge">{countsByDirection.get(String(d.id)) || 0}</span>
              </button>
            ))}
          </aside>

          <div className="readings-content card">
            <div className="readings-toolbar">
              <div className="readings-toolbar-item">
                <label htmlFor="readings-status">Статус</label>
                <select id="readings-status" value={activeStatus} onChange={(e) => setActiveStatus(e.target.value)}>
                  <option value="all">Все статусы</option>
                  {STATUS_ORDER.map((status) => (
                    <option key={status} value={status}>
                      {CONF_STATUS_RU[status]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="readings-toolbar-item">
                <label htmlFor="readings-sort-by">Сортировка</label>
                <select id="readings-sort-by" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                  <option value="date">По дате</option>
                  <option value="status">По статусу</option>
                </select>
              </div>
              <div className="readings-toolbar-item">
                <label htmlFor="readings-sort-order">Порядок</label>
                <select
                  id="readings-sort-order"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                >
                  <option value="desc">Сначала новые / поздние</option>
                  <option value="asc">Сначала ранние</option>
                </select>
              </div>
            </div>

            <h3 className="readings-content-title">
              {selectedDirection ? `${selectedDirection.name}` : 'Все чтения'} ({visibleConferences.length})
            </h3>

            {visibleConferences.length === 0 ? (
              <p>Для выбранного направления чтений пока нет.</p>
            ) : (
              <>
              <div className="readings-list">
                {pageItems.map((c) => {
                  const titleRu = CONF_STATUS_RU[c.status] || c.status;
                  const hint = CONF_STATUS_HINT[c.status] || '';
                  const statusSlug =
                    c.status != null && c.status !== ''
                      ? String(c.status).toLowerCase()
                      : 'unknown';
                  const cls = `readings-icon-btn status-${statusSlug}`;
                  const rawDesc = c.description?.trim();
                  const descShown = rawDesc ? truncateReadingDescription(rawDesc) : '';
                  const descTruncated = Boolean(rawDesc && descShown.endsWith('…'));
                  return (
                    <article key={c.id} className="readings-list-item">
                      <div className="readings-item-head">
                        <div className="readings-item-title-block">
                          <h4 className="readings-item-title">{c.title}</h4>
                          {activeDirectionId === 'all' && (
                            <span className="readings-item-faculty">
                              {c.direction?.name || 'Без направления'}
                            </span>
                          )}
                        </div>
                        <div className="readings-status-wrap">
                          <button type="button" className={cls} aria-label={`Статус: ${titleRu}`}>
                            <StatusGlyph status={c.status} />
                          </button>
                          <div className="readings-status-popover" role="tooltip">
                            <strong>{titleRu}</strong>
                            {hint && <span className="readings-status-popover-hint">{hint}</span>}
                          </div>
                        </div>
                      </div>

                      {rawDesc && (
                        <p className="readings-item-desc" title={descTruncated ? rawDesc : undefined}>
                          {descShown}
                        </p>
                      )}

                      <div className="readings-calendar-wrap">
                        <button
                          type="button"
                          className="readings-icon-btn"
                          aria-label="Сроки приёма работ и даты чтений с точным временем"
                        >
                          <ClockGlyph />
                        </button>
                        <div className="readings-calendar-popover" role="tooltip">
                          <div className="readings-cal-section">
                            <span className="readings-cal-section-title">Приём работ</span>
                            <div className="readings-cal-row">
                              <span className="readings-cal-k">Начало</span>
                              <span className="readings-cal-v">{formatDateTime(c.submissionStartDate)}</span>
                            </div>
                            <div className="readings-cal-row">
                              <span className="readings-cal-k">Окончание</span>
                              <span className="readings-cal-v">{formatDateTime(c.submissionEndDate)}</span>
                            </div>
                          </div>
                          <div className="readings-cal-divider" aria-hidden />
                          <div className="readings-cal-section">
                            <span className="readings-cal-section-title">Чтения</span>
                            <div className="readings-cal-row">
                              <span className="readings-cal-k">Начало</span>
                              <span className="readings-cal-v">{formatDateTime(c.readingStartDate)}</span>
                            </div>
                            <div className="readings-cal-row">
                              <span className="readings-cal-k">Окончание</span>
                              <span className="readings-cal-v">{formatDateTime(c.readingEndDate)}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              <nav className="readings-pagination" aria-label="Страницы списка чтений">
                <span className="readings-pagination-meta">
                  Показано {rangeFrom}–{rangeTo} из {totalCount}
                </span>
                {totalPages > 1 && (
                  <div className="readings-pagination-controls">
                    <button
                      type="button"
                      className="readings-page-arrow"
                      aria-label="Предыдущая страница"
                      disabled={safePage <= 0}
                      onClick={() => setPage((p) => Math.max(0, p - 1))}
                    >
                      <ChevronLeft />
                    </button>
                    <ul className="readings-page-list" role="list">
                      {paginationItems.map((item) =>
                        item.type === 'ellipsis' ? (
                          <li key={item.key} className="readings-page-ellipsis" aria-hidden>
                            …
                          </li>
                        ) : (
                          <li key={item.index}>
                            <button
                              type="button"
                              className={`readings-page-num ${safePage === item.index ? 'active' : ''}`}
                              aria-label={`Страница ${item.index + 1}`}
                              aria-current={safePage === item.index ? 'page' : undefined}
                              onClick={() => setPage(item.index)}
                            >
                              {item.index + 1}
                            </button>
                          </li>
                        )
                      )}
                    </ul>
                    <button
                      type="button"
                      className="readings-page-arrow"
                      aria-label="Следующая страница"
                      disabled={safePage >= totalPages - 1}
                      onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                    >
                      <ChevronRight />
                    </button>
                  </div>
                )}
              </nav>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
