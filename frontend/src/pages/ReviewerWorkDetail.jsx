import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiFetch, downloadWorkFile, formatApiError } from '../api.js';
import WorkPdfViewer from '../components/WorkPdfViewer.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { WORK_STATUS_RU } from '../data/workStatusLabels.js';

function isPdfFilename(name) {
  return Boolean(name && /\.pdf$/i.test(String(name)));
}

function parseSourceRect(str) {
  if (!str) return null;
  try {
    const o = JSON.parse(str);
    if (typeof o.left !== 'number' || typeof o.top !== 'number') return null;
    return o;
  } catch {
    return null;
  }
}

function statusClass(status) {
  if (status === 'APPROVED') return 'approved';
  if (status === 'REJECTED') return 'rejected';
  if (status === 'REVISION_REQUIRED') return 'revision';
  if (status === 'UNDER_REVIEW') return 'review';
  if (status === 'SUBMITTED') return 'submitted';
  return 'default';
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
  if (!pa.middle || !pb.middle) return true;
  return pa.middle === pb.middle;
}

function formatAuthorsLine(work) {
  const primary = formatAuthorShort(work?.author);
  const extra = String(work?.authorsLine || '')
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

export default function ReviewerWorkDetail() {
  const { user } = useAuth();
  const { workId } = useParams();
  const [work, setWork] = useState(null);
  const [err, setErr] = useState('');
  const [fileErr, setFileErr] = useState('');
  const [theses, setTheses] = useState([]);
  const [newThesis, setNewThesis] = useState('');
  const [decision, setDecision] = useState({ status: '', comment: '' });
  const pdfViewerRef = useRef(null);

  const isAdmin = user?.role === 'ADMIN';

  function canDecide(w) {
    if (!w) return false;
    if (isAdmin) return w.status === 'SUBMITTED' || w.status === 'UNDER_REVIEW';
    return (w.status === 'UNDER_REVIEW' || w.status === 'SUBMITTED') && w.reviewer?.id === user?.id;
  }

  function canEditTheses(w) {
    return canDecide(w);
  }

  async function refresh() {
    const w = await apiFetch(`/api/works/${workId}`);
    setWork(w);
  }

  async function loadTheses() {
    const list = await apiFetch(`/api/theses/work/${workId}`);
    setTheses(list || []);
  }

  useEffect(() => {
    let c = false;
    (async () => {
      try {
        await refresh();
        await loadTheses();
      } catch (ex) {
        if (!c) setErr(formatApiError(ex.body || ex));
      }
    })();
    return () => {
      c = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workId]);

  const title = useMemo(() => work?.title || `Работа #${workId}`, [work, workId]);

  async function take() {
    if (!work?.id) return;
    setErr('');
    try {
      await apiFetch(`/api/review/works/${work.id}/take`, { method: 'PATCH' });
      await refresh();
    } catch (ex) {
      setErr(formatApiError(ex.body || ex));
    }
  }

  async function decide() {
    if (!work?.id) return;
    if (!decision?.status) return;
    setErr('');
    try {
      await apiFetch(`/api/review/works/${work.id}/decision`, {
        method: 'PATCH',
        body: JSON.stringify({
          decision: decision.status,
          comment: decision.comment || undefined,
        }),
      });
      await refresh();
    } catch (ex) {
      setErr(formatApiError(ex.body || ex));
    }
  }

  async function addThesis() {
    const text = String(newThesis || '').trim();
    if (!text) return;
    setErr('');
    try {
      await apiFetch('/api/theses', {
        method: 'POST',
        body: JSON.stringify({ workId: Number(workId), content: text }),
      });
      setNewThesis('');
      await loadTheses();
    } catch (ex) {
      setErr(formatApiError(ex.body || ex));
    }
  }

  async function addThesisFromSelection(payload) {
    const p = typeof payload === 'string' ? { content: payload } : payload;
    const content = p?.content?.trim();
    if (!content) return;
    setErr('');
    try {
      await apiFetch('/api/theses', {
        method: 'POST',
        body: JSON.stringify({
          workId: Number(workId),
          content,
          reviewerNote: p.reviewerNote || undefined,
          sourcePage: p.sourcePage ?? undefined,
          sourceRect: p.sourceRect || undefined,
        }),
      });
      await loadTheses();
    } catch (ex) {
      setErr(formatApiError(ex.body || ex));
    }
  }

  if (err && !work) {
    return (
      <div className="card">
        <p className="err">{err}</p>
        <Link to="/review">← Кабинет рецензента</Link>
      </div>
    );
  }

  return (
    <div>
      <div className="author-back-row">
        <Link className="author-back-link" to="/review">
          ← К списку работ
        </Link>
      </div>

      <div className="card">
        <h2>{title}</h2>
        {work && (
          <p className="hint" style={{ marginTop: 12 }}>
            <strong>Статус:</strong>{' '}
            <span className={`work-status-pill work-status-pill--${statusClass(work.status)}`}>
              {WORK_STATUS_RU[work.status] || work.status}
            </span>
          </p>
        )}
        {err && <div className="err">{err}</div>}
        {work && (
          <>
            <p className="hint">
              <strong>Авторы:</strong> {formatAuthorsLine(work)}
            </p>
            <div className="row" style={{ marginTop: 10 }}>
              {work.status === 'SUBMITTED' && (!work.reviewer?.id || work.reviewer?.id === user?.id || isAdmin) && (
                <button type="button" className="btn" onClick={() => take()}>
                  {work.reviewer?.id === user?.id ? 'Продолжить проверку' : 'Взять на проверку'}
                </button>
              )}
              <button
                type="button"
                className="btn btn-primary"
                disabled={!work.originalFilename}
                onClick={() =>
                  downloadWorkFile(work.id, work.originalFilename).catch((e) =>
                    setFileErr(e?.message || 'Не удалось скачать файл'),
                  )
                }
              >
                Скачать
              </button>
            </div>
            {fileErr && <div className="err">{fileErr}</div>}
          </>
        )}
      </div>

      {work?.originalFilename && (
        <div className="card">
          <h3>Просмотр</h3>
          {isPdfFilename(work.originalFilename) ? (
            <WorkPdfViewer
              ref={pdfViewerRef}
              workId={work.id}
              allowThesisFromSelection={canEditTheses(work)}
              onAddThesis={(data) => addThesisFromSelection(data)}
              onLoadError={(msg) => setFileErr(msg)}
            />
          ) : (
            <p className="hint">Встроенный просмотр с выделением поддерживается для PDF.</p>
          )}
        </div>
      )}

      {work && (
        <div className="card">
          <h3>Тезисы</h3>
          <p className="hint" style={{ marginTop: 0 }}>
            Фрагмент с привязкой к PDF — ссылка: клик прокручивает к месту в документе.
          </p>
          <ul className="thesis-review-list">
            {[...theses]
              .sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0))
              .map((t) => (
                <li key={t.id}>
                  <div className="thesis-row-review">
                    {isPdfFilename(work.originalFilename) && t.sourcePage != null ? (
                      <button
                        type="button"
                        className="thesis-fragment-link"
                        onClick={() => {
                          const rect = parseSourceRect(t.sourceRect);
                          pdfViewerRef.current?.focusAnchor({
                            page: t.sourcePage,
                            rect,
                          });
                        }}
                      >
                        {t.content}
                      </button>
                    ) : (
                      <span className="thesis-plain">{t.content}</span>
                    )}
                    {t.reviewerNote && (
                      <p className="thesis-reviewer-note">
                        <strong>Замечание:</strong> {t.reviewerNote}
                      </p>
                    )}
                    <span className="mono thesis-meta">
                      {t.sourcePage != null ? `стр. ${t.sourcePage} · ` : ''}#{t.id}
                    </span>
                  </div>
                </li>
              ))}
          </ul>

          {canEditTheses(work) ? (
            <div className="row">
              <input
                className="auth-input"
                style={{ flex: 1, minWidth: 200 }}
                placeholder="Новый тезис"
                value={newThesis}
                onChange={(e) => setNewThesis(e.target.value)}
              />
              <button type="button" className="btn" onClick={() => addThesis()}>
                Добавить
              </button>
            </div>
          ) : (
            <p className="hint" style={{ marginBottom: 0 }}>
              Добавление тезисов — после того как работа будет у вас на проверке.
            </p>
          )}
        </div>
      )}

      {work && canDecide(work) && (
        <div className="card">
          <h3>Решение</h3>
          <div className="row" style={{ marginTop: 10 }}>
            <select
              className="auth-input"
              value={decision.status || ''}
              onChange={(e) => setDecision((d) => ({ ...d, status: e.target.value }))}
            >
              <option value="">— решение —</option>
              <option value="APPROVED">Одобрить</option>
              <option value="REVISION_REQUIRED">Требуются исправления</option>
              <option value="REJECTED">Отклонить</option>
            </select>
            <input
              className="auth-input"
              placeholder="Комментарий (для исправлений/отклонения)"
              style={{ flex: 1, minWidth: 200 }}
              value={decision.comment || ''}
              onChange={(e) => setDecision((d) => ({ ...d, comment: e.target.value }))}
            />
            <button type="button" className="btn btn-primary" onClick={() => decide()}>
              Применить
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

