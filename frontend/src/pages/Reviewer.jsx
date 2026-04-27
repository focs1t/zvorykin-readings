import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch, downloadWorkFile, formatApiError } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import WorkPdfViewer from '../components/WorkPdfViewer.jsx';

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

export default function Reviewer() {
  const { user } = useAuth();
  const [works, setWorks] = useState([]);
  const [err, setErr] = useState('');
  const [expanded, setExpanded] = useState(null);
  const [theses, setTheses] = useState({});
  const [newThesis, setNewThesis] = useState({});
  const [decision, setDecision] = useState({});
  const pdfViewerRef = useRef(null);

  const isAdmin = user?.role === 'ADMIN';

  function canDecide(w) {
    if (isAdmin) {
      return w.status === 'SUBMITTED' || w.status === 'UNDER_REVIEW';
    }
    return w.status === 'UNDER_REVIEW' && w.reviewer?.id === user?.id;
  }

  function canEditTheses(w) {
    return canDecide(w);
  }

  function showTakeButton(w) {
    return w.status === 'SUBMITTED';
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

  async function loadTheses(workId) {
    const list = await apiFetch(`/api/theses/work/${workId}`);
    setTheses((t) => ({ ...t, [workId]: list || [] }));
  }

  async function toggleExpand(workId) {
    if (expanded === workId) {
      setExpanded(null);
      return;
    }
    setExpanded(workId);
    await loadTheses(workId);
  }

  async function take(workId) {
    setErr('');
    try {
      await apiFetch(`/api/review/works/${workId}/take`, { method: 'PATCH' });
      await refresh();
    } catch (ex) {
      setErr(formatApiError(ex.body || ex));
    }
  }

  async function decide(workId) {
    const d = decision[workId];
    if (!d?.status) return;
    setErr('');
    try {
      await apiFetch(`/api/review/works/${workId}/decision`, {
        method: 'PATCH',
        body: JSON.stringify({
          decision: d.status,
          comment: d.comment || undefined,
        }),
      });
      await refresh();
    } catch (ex) {
      setErr(formatApiError(ex.body || ex));
    }
  }

  async function addThesis(workId) {
    const text = newThesis[workId];
    if (!text?.trim()) return;
    setErr('');
    try {
      await apiFetch('/api/theses', {
        method: 'POST',
        body: JSON.stringify({ workId, content: text.trim() }),
      });
      setNewThesis((n) => ({ ...n, [workId]: '' }));
      await loadTheses(workId);
    } catch (ex) {
      setErr(formatApiError(ex.body || ex));
    }
  }

  async function addThesisFromSelection(workId, payload) {
    const p = typeof payload === 'string' ? { content: payload } : payload;
    const content = p?.content?.trim();
    if (!content) return;
    setErr('');
    try {
      await apiFetch('/api/theses', {
        method: 'POST',
        body: JSON.stringify({
          workId,
          content,
          reviewerNote: p.reviewerNote || undefined,
          sourcePage: p.sourcePage ?? undefined,
          sourceRect: p.sourceRect || undefined,
        }),
      });
      await loadTheses(workId);
    } catch (ex) {
      setErr(formatApiError(ex.body || ex));
    }
  }

  return (
    <div>
      <div className="card">
        <h2>Кабинет рецензента</h2>
        <Link to="/">← Главная</Link>
        <button type="button" className="btn" style={{ marginLeft: 12 }} onClick={() => refresh().catch(() => {})}>
          Обновить
        </button>
        {err && <div className="err">{err}</div>}
      </div>

      <div className="card">
        <h3>Работы по вашему направлению</h3>
        {works.length === 0 && <p>Нет работ (проверьте назначение рецензента на направление).</p>}
        {works.map((w) => (
          <div key={w.id} style={{ marginTop: 16, paddingTop: 12, borderTop: '1px solid #eee' }}>
            <p>
              <strong>#{w.id}</strong> {w.title} <span className="badge">{w.status}</span>
            </p>
            <p className="mono">
              Автор: {w.author?.lastName} {w.author?.firstName} · Файл: {w.originalFilename || '—'}
              {w.status === 'UNDER_REVIEW' && w.reviewer && (
                <>
                  {' '}
                  · На проверке: {w.reviewer.lastName} {w.reviewer.firstName}
                </>
              )}
            </p>
            <div className="row">
              {showTakeButton(w) && (
                <button type="button" className="btn" onClick={() => take(w.id)}>
                  Взять на проверку
                </button>
              )}
              {w.originalFilename && !isPdfFilename(w.originalFilename) && (
                <button
                  type="button"
                  className="btn"
                  onClick={() => downloadWorkFile(w.id, w.originalFilename)}
                >
                  Скачать
                </button>
              )}
              {w.originalFilename && (
                <button type="button" className="btn btn-primary" onClick={() => toggleExpand(w.id)}>
                  {expanded === w.id ? 'Скрыть просмотр' : 'Просмотр и тезисы'}
                </button>
              )}
            </div>

            {canDecide(w) && (
              <div className="row" style={{ marginTop: 10 }}>
                <select
                  value={decision[w.id]?.status || ''}
                  onChange={(e) =>
                    setDecision((d) => ({
                      ...d,
                      [w.id]: { ...d[w.id], status: e.target.value },
                    }))
                  }
                >
                  <option value="">— решение —</option>
                  <option value="APPROVED">Одобрить</option>
                  <option value="REVISION_REQUIRED">Требуются исправления</option>
                  <option value="REJECTED">Отклонить</option>
                </select>
                <input
                  placeholder="Комментарий (для исправлений/отклонения)"
                  style={{ flex: 1, minWidth: 200 }}
                  value={decision[w.id]?.comment || ''}
                  onChange={(e) =>
                    setDecision((d) => ({
                      ...d,
                      [w.id]: { ...d[w.id], comment: e.target.value },
                    }))
                  }
                />
                <button type="button" className="btn btn-primary" onClick={() => decide(w.id)}>
                  Применить
                </button>
              </div>
            )}

            {!isAdmin && w.status === 'SUBMITTED' && (
              <p className="hint" style={{ marginTop: 8, marginBottom: 0 }}>
                Возьмите работу на проверку — после этого станет доступно решение и правка тезисов.
              </p>
            )}

            {expanded === w.id && w.originalFilename && (
              <div style={{ marginTop: 12 }}>
                {isPdfFilename(w.originalFilename) ? (
                  <>
                    <WorkPdfViewer
                      ref={pdfViewerRef}
                      workId={w.id}
                      allowThesisFromSelection={canEditTheses(w)}
                      onAddThesis={(data) => addThesisFromSelection(w.id, data)}
                      onLoadError={(msg) => setErr(msg)}
                    />
                    <p className="hint" style={{ marginTop: 10, marginBottom: 0 }}>
                      <button
                        type="button"
                        className="btn"
                        style={{ fontSize: '0.85rem' }}
                        onClick={() => downloadWorkFile(w.id, w.originalFilename)}
                      >
                        Скачать PDF
                      </button>
                    </p>
                  </>
                ) : (
                  <div style={{ marginBottom: 12 }}>
                    <p className="hint">
                      Встроенный просмотр с выделением поддерживается для PDF.
                    </p>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => downloadWorkFile(w.id, w.originalFilename)}
                    >
                      Скачать файл
                    </button>
                  </div>
                )}

                <h4 style={{ marginTop: 20 }}>Тезисы</h4>
                <p className="hint" style={{ marginTop: 0 }}>
                  Фрагмент с привязкой к PDF — ссылка: клик прокручивает к месту в документе выше.
                </p>
                <ul className="thesis-review-list">
                  {(theses[w.id] || [])
                    .slice()
                    .sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0))
                    .map((t) => (
                      <li key={t.id}>
                        <div className="thesis-row-review">
                          {isPdfFilename(w.originalFilename) && t.sourcePage != null ? (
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
                {canEditTheses(w) ? (
                  <div className="row">
                    <input
                      style={{ flex: 1, minWidth: 200 }}
                      placeholder="Новый тезис"
                      value={newThesis[w.id] || ''}
                      onChange={(e) => setNewThesis((n) => ({ ...n, [w.id]: e.target.value }))}
                    />
                    <button type="button" className="btn" onClick={() => addThesis(w.id)}>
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
          </div>
        ))}
      </div>
    </div>
  );
}
