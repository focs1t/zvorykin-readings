import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch, formatApiError } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { WORK_STATUS_RU } from '../data/workStatusLabels.js';

function ArrowRight() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function WorkStatusIcon({ status }) {
  const title = WORK_STATUS_RU[status] || status;
  let icon = null;
  const statusClass =
    status === 'APPROVED'
      ? 'approved'
      : status === 'REJECTED'
        ? 'rejected'
        : status === 'REVISION_REQUIRED'
          ? 'revision'
          : status === 'UNDER_REVIEW'
            ? 'review'
            : status === 'SUBMITTED'
              ? 'submitted'
              : 'default';

  if (status === 'APPROVED') {
    icon = (
      <path
        d="M20 6L9 17l-5-5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    );
  } else if (status === 'REJECTED') {
    icon = (
      <>
        <path d="M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </>
    );
  } else if (status === 'REVISION_REQUIRED') {
    icon = (
      <>
        <path
          d="M12 20h9"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4L16.5 3.5z"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>
    );
  } else if (status === 'UNDER_REVIEW') {
    icon = (
      <>
        <path
          d="M12 2a10 10 0 1010 10"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M12 6v6l4 2"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>
    );
  } else if (status === 'SUBMITTED') {
    icon = (
      <>
        <path
          d="M22 2L11 13"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M22 2l-7 20-4-9-9-4 20-7z"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>
    );
  } else {
    icon = (
      <>
        <path
          d="M12 22a10 10 0 110-20 10 10 0 010 20z"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M12 16v-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M12 8h.01" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      </>
    );
  }

  return (
    <div className={`author-work-status author-work-status--${statusClass}`} aria-label={title}>
      <div className="author-work-status-icon" role="img" aria-hidden>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          {icon}
        </svg>
      </div>
      <div className="author-work-status-pop" aria-hidden>
        {title}
      </div>
    </div>
  );
}

function formatAuthorShort(u) {
  if (!u) return '';
  const fi = u.firstName ? `${u.firstName[0]}.` : '';
  const mi = u.middleName ? `${u.middleName[0]}.` : '';
  return [u.lastName, `${fi}${mi}`.trim()].filter(Boolean).join(' ').trim();
}

function normalizeNameToInitials(s) {
  return String(s || '')
    .replace(/\s+/g, ' ')
    .replace(/[^\p{L}\s.]/gu, '')
    .trim()
    .toLowerCase();
}

function parseLastAndInitials(s) {
  const n = normalizeNameToInitials(s);
  if (!n) return null;
  const parts = n.split(' ').filter(Boolean);
  if (!parts.length) return null;
  const last = parts[0] || '';
  const rest = parts.slice(1).join('');
  const letters = rest.replace(/[^a-zа-яё]/giu, '');
  const first = letters[0] || '';
  const middle = letters[1] || '';
  if (!last || !first) return null;
  return { last, first, middle, lettersLen: letters.length };
}

function samePersonByInitials(a, b) {
  const pa = parseLastAndInitials(a);
  const pb = parseLastAndInitials(b);
  if (!pa || !pb) return false;
  if (pa.last !== pb.last) return false;
  if (pa.first !== pb.first) return false;
  // если отчества нет в одной из форм — считаем совпадением
  if (!pa.middle || !pb.middle) return true;
  return pa.middle === pb.middle;
}

function formatAuthorsLine(w) {
  const primary = formatAuthorShort(w?.author);
  const extra = String(w?.authorsLine || '')
    .split(/[\n,;·]+/g)
    .map((s) => s.trim())
    .filter(Boolean);
  const list = [];
  if (primary) list.push(primary);
  for (const v of extra) {
    if (!v) continue;
    if (primary && samePersonByInitials(primary, v)) continue;
    const existingIdx = list.findIndex((x) => samePersonByInitials(x, v));
    if (existingIdx >= 0) {
      const ex = list[existingIdx];
      const pEx = parseLastAndInitials(ex);
      const pV = parseLastAndInitials(v);
      if ((pV?.lettersLen || 0) > (pEx?.lettersLen || 0)) list[existingIdx] = v;
      continue;
    }
    list.push(v);
  }
  return list.length ? list.join(', ') : '—';
}

export default function Reviewer() {
  const { user } = useAuth();
  const [works, setWorks] = useState([]);
  const [err, setErr] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const isAdmin = user?.role === 'ADMIN';

  function showTakeButton(w) {
    if (w.status !== 'SUBMITTED') return false;
    if (isAdmin) return true;
    if (!w.reviewer?.id) return true;
    return w.reviewer?.id === user?.id;
  }

  async function refresh() {
    const w = await apiFetch('/api/review/works');
    setWorks(w || []);
  }

  useEffect(() => {
    let c = false;
    (async () => {
      try {
        const w = await apiFetch('/api/review/works');
        if (!c) setWorks(w || []);
      } catch (ex) {
        if (!c) setErr(formatApiError(ex.body || ex));
      }
    })();
    return () => {
      c = true;
    };
  }, []);

  async function take(workId) {
    setErr('');
    try {
      await apiFetch(`/api/review/works/${workId}/take`, { method: 'PATCH' });
      await refresh();
    } catch (ex) {
      setErr(formatApiError(ex.body || ex));
    }
  }


  const statusOptions = useMemo(() => {
    const set = new Set();
    for (const w of works || []) set.add(String(w.status || ''));
    return Array.from(set).filter(Boolean).sort((a, b) => String(a).localeCompare(String(b), 'ru'));
  }, [works]);

  const filteredWorks = useMemo(() => {
    const list = [...(works || [])];
    if (!statusFilter) return list;
    return list.filter((w) => String(w.status || '') === String(statusFilter));
  }, [works, statusFilter]);

  return (
    <div>
      <div className="author-back-row">
        <Link className="author-back-link" to="/">
          ← Главная
        </Link>
      </div>

      <div className="card">
        <h2>Кабинет рецензента</h2>
        {err && <div className="err">{err}</div>}
      </div>

      <div className="card">
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0 }}>Работы</h3>
        </div>

        <div className="readings-toolbar" style={{ marginTop: 10 }}>
          <div className="readings-toolbar-item" style={{ minWidth: 240 }}>
            <label htmlFor="rev-status">Статус</label>
            <select id="rev-status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">Все</option>
              {statusOptions.map((s) => (
                <option key={s} value={s}>
                  {WORK_STATUS_RU[s] || s}
                </option>
              ))}
            </select>
          </div>
        </div>

        {!filteredWorks.length && <p className="hint">Работ по выбранным условиям нет.</p>}

        {filteredWorks.length > 0 && (
          <ol className="readings-work-list" role="list" style={{ marginTop: 12 }}>
            {filteredWorks.map((w, idx) => {
              const lockedByOther =
                !isAdmin && w.status === 'SUBMITTED' && w.reviewer?.id && w.reviewer?.id !== user?.id;
              const n = idx + 1;

              return (
                <li key={w.id} className="readings-work-item" id={`review-work-${w.id}`}>
                  <div className="readings-work-main">
                    <div className="readings-work-title">
                      <span className="readings-work-num">{n}.</span> {w.title}
                    </div>
                    <div className="readings-work-meta">
                      <span>#{w.id}</span>
                      <span className="readings-work-sep">·</span>
                      <span>{w.direction?.name || '—'}</span>
                      <span className="readings-work-sep">·</span>
                      <span>{w.originalFilename || 'файл не загружен'}</span>
                    </div>
                    <p className="hint" style={{ marginTop: 6, marginBottom: 0 }}>
                      <strong>Авторы:</strong> {formatAuthorsLine(w)}
                    </p>
                    {lockedByOther && (
                      <p className="hint" style={{ marginTop: 6, marginBottom: 0 }}>
                        Эту работу уже взял другой рецензент — перепроверку делает он же.
                      </p>
                    )}
                  </div>

                  <div className="author-work-right">
                    <WorkStatusIcon status={w.status} />
                    <div className="row" style={{ margin: 0 }}>
                      {showTakeButton(w) && (
                        <button
                          type="button"
                          className="btn"
                          onClick={() => take(w.id)}
                          disabled={!isAdmin && w.reviewer?.id && w.reviewer?.id !== user?.id}
                        >
                          {w.reviewer?.id === user?.id ? 'Продолжить проверку' : 'Взять на проверку'}
                        </button>
                      )}
                      <Link className="readings-work-arrow" to={`/review/works/${w.id}`} aria-label="Открыть работу">
                        <ArrowRight />
                      </Link>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </div>
  );
}
