import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiFetch, downloadWorkFile, formatApiError } from '../api.js';
import WorkPdfViewer from '../components/WorkPdfViewer.jsx';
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

function formatUserName(u) {
  if (!u) return '';
  const n = [u.lastName, u.firstName, u.middleName].filter(Boolean).join(' ').trim();
  return n || u.email || '';
}

function formatAuthorShort(u) {
  if (!u) return '';
  const fi = u.firstName ? `${u.firstName[0]}.` : '';
  const mi = u.middleName ? `${u.middleName[0]}.` : '';
  return [u.lastName, `${fi}${mi}`.trim()].filter(Boolean).join(' ').trim();
}

function formatAuthorsList(work) {
  const primary = formatAuthorShort(work?.author);
  const extra = String(work?.authorsLine || '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

  const list = [];
  if (primary) list.push(primary);
  for (const v of extra) {
    if (!primary) {
      list.push(v);
      continue;
    }
    if (String(v).toLowerCase() === String(primary).toLowerCase()) continue;
    list.push(v);
  }
  return list;
}

function statusClass(status) {
  if (status === 'APPROVED') return 'approved';
  if (status === 'REJECTED') return 'rejected';
  if (status === 'REVISION_REQUIRED') return 'revision';
  if (status === 'UNDER_REVIEW') return 'review';
  if (status === 'SUBMITTED') return 'submitted';
  return 'default';
}

export default function AuthorWorkDetail() {
  const { workId } = useParams();
  const navigate = useNavigate();
  const [work, setWork] = useState(null);
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);
  const [fileErr, setFileErr] = useState('');
  const [showPdf, setShowPdf] = useState(false);
  const pdfViewerRef = useRef(null);

  async function refresh() {
    const w = await apiFetch(`/api/works/${workId}`);
    setWork(w);
  }

  useEffect(() => {
    let c = false;
    (async () => {
      try {
        const w = await apiFetch(`/api/works/${workId}`);
        if (!c) setWork(w);
      } catch (ex) {
        if (!c) setErr(formatApiError(ex.body || ex));
      }
    })();
    return () => {
      c = true;
    };
  }, [workId]);

  const title = useMemo(() => work?.title || `Работа #${workId}`, [work, workId]);

  async function uploadRevisionFile(file) {
    if (!file || !work?.id) return;
    setErr('');
    setOk('');
    setFileErr('');
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      await apiFetch(`/api/works/${work.id}/file`, { method: 'POST', body: fd });
      setOk('Файл загружен');
      await refresh();
    } catch (ex) {
      setErr(formatApiError(ex.body || ex));
    } finally {
      setBusy(false);
    }
  }

  async function resubmitAfterFix() {
    if (!work?.id) return;
    setErr('');
    setOk('');
    setFileErr('');
    setBusy(true);
    try {
      await apiFetch(`/api/works/${work.id}/submit`, { method: 'POST' });
      setOk('Отправлено на проверку');
      await refresh();
    } catch (ex) {
      setErr(formatApiError(ex.body || ex));
    } finally {
      setBusy(false);
    }
  }

  if (err) {
    return (
      <div className="card">
        <p className="err">{err}</p>
        <Link to="/author">← Кабинет автора</Link>
      </div>
    );
  }

  if (!work) {
    return (
      <div className="card">
        <p>Загрузка…</p>
      </div>
    );
  }

  const theses = [...(work.theses || [])].sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0));
  const needsAttention = work.status === 'REVISION_REQUIRED' || work.status === 'REJECTED';
  const canFixNow = work.status === 'REVISION_REQUIRED';
  const canDownload = Boolean(work.originalFilename);
  const isPdf = isPdfFilename(work.originalFilename);

  return (
    <div>
      <div className="author-back-row">
        <Link className="author-back-link" to="/author">
          ← К списку работ
        </Link>
      </div>
      <div className="card">
        <h2>{title}</h2>
        {err && <div className="err">{err}</div>}
        {ok && <div className="ok">{ok}</div>}
        {work && (
          <>
            <p className="hint" style={{ marginTop: 12 }}>
              <strong>Статус:</strong>{' '}
              <span className={`work-status-pill work-status-pill--${statusClass(work.status)}`}>
                {WORK_STATUS_RU[work.status] || work.status}
              </span>
              {work.reviewer ? (
                <>
                  <span className="hint"> · Рецензент:</span>{' '}
                  <span className="work-status-pill work-status-pill--neutral">
                    {formatUserName(work.reviewer)}
                  </span>
                </>
              ) : null}
              {work.version != null ? <span className="hint"> · Версия {work.version}</span> : ''}
            </p>
            <p className="hint">
              <strong>Секция:</strong> {work.direction?.name || '—'}
            </p>
            <p className="hint">
              <strong>Авторы:</strong>{' '}
              {(() => {
                const authors = formatAuthorsList(work);
                if (!authors.length) return '—';
                return authors.map((a, i) => (
                  <span key={`${a}-${i}`}>
                    {i > 0 ? <span>, </span> : null}
                    <span className="work-status-pill work-status-pill--neutral">{a}</span>
                  </span>
                ));
              })()}
            </p>
            <p className="hint">
              <strong>Файл:</strong> {work.originalFilename || 'не загружен'}
            </p>
            <div className="row" style={{ marginTop: 10 }}>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!canDownload || busy}
                onClick={() =>
                  downloadWorkFile(work.id, work.originalFilename).catch((e) =>
                    setFileErr(e?.message || 'Не удалось скачать файл')
                  )
                }
              >
                Скачать PDF
              </button>
              {isPdf && (
                <button type="button" className="btn" disabled={busy} onClick={() => setShowPdf((v) => !v)}>
                  {showPdf ? 'Скрыть просмотр' : 'Показать PDF'}
                </button>
              )}
              {!canDownload && (
                <span className="hint" style={{ margin: 0 }}>
                  Файл не загружен
                </span>
              )}
            </div>
            {fileErr && <div className="err">{fileErr}</div>}
          </>
        )}
      </div>

      {needsAttention && (
        <div className="card" style={{ borderColor: '#f59e0b', background: '#fffbeb' }}>
          <h3 style={{ marginTop: 0 }}>Решение рецензента</h3>
          {work.reviewerComment ? (
            <pre className="comment-block">{work.reviewerComment}</pre>
          ) : (
            <p>Комментарий не указан. При необходимости свяжитесь с рецензентом через организаторов.</p>
          )}
        </div>
      )}

      {canFixNow && (
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Исправить и отправить повторно</h3>
          <p className="hint" style={{ marginTop: 0 }}>
            Загрузите обновлённый PDF и отправьте работу на повторную проверку.
          </p>
          <div className="row">
            <label className="btn" style={{ margin: 0, opacity: busy ? 0.7 : 1 }}>
              Загрузить новый PDF
              <input
                type="file"
                hidden
                accept="application/pdf"
                disabled={busy}
                onChange={(e) => uploadRevisionFile(e.target.files?.[0])}
              />
            </label>
            <button type="button" className="btn btn-primary" disabled={busy} onClick={resubmitAfterFix}>
              Отправить
            </button>
          </div>
        </div>
      )}

      {isPdf && showPdf && (
        <div className="card">
          <h3>Просмотр</h3>
          <WorkPdfViewer
            ref={pdfViewerRef}
            workId={work.id}
            allowThesisFromSelection={false}
            onLoadError={(m) => setFileErr(m)}
          />
        </div>
      )}

      <div className="card">
        <h3>Аннотация</h3>
        <p>{work.annotation?.trim() ? work.annotation : '—'}</p>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Тезисы</h3>
        {theses.length === 0 && <p>Тезисов пока нет (их добавляет рецензент или администратор).</p>}
        {theses.length > 0 && (
          <>
            {isPdf && (
              <p className="hint" style={{ marginTop: 0 }}>
                Ссылка на фрагмент в вашем файле — клик по выделенному тексту тезиса.
              </p>
            )}
            <ol className="thesis-list">
              {theses.map((t) => (
                <li key={t.id}>
                  <div className="mono" style={{ fontSize: '0.85rem', color: '#6b7280' }}>
                    #{t.orderIndex ?? '—'}
                    {t.sourcePage != null && ` · стр. ${t.sourcePage}`}
                    {t.createdAt && ` · ${String(t.createdAt).slice(0, 16).replace('T', ' ')}`}
                  </div>
                  {isPdf && t.sourcePage != null ? (
                    <button
                      type="button"
                      className="thesis-fragment-link"
                      style={{ marginTop: 6, display: 'block' }}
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
                    <div
                      className={t.sourcePage != null ? 'thesis-author-fragment' : ''}
                      style={{ marginTop: 6, whiteSpace: 'pre-wrap' }}
                    >
                      {t.content}
                    </div>
                  )}
                  {t.reviewerNote && (
                    <p className="thesis-reviewer-note">
                      <strong>Замечание рецензента:</strong> {t.reviewerNote}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          </>
        )}
      </div>

      <div className="card mono" style={{ fontSize: '0.85rem', color: '#6b7280' }}>
        Создано: {work.createdAt ? String(work.createdAt).replace('T', ' ').slice(0, 19) : '—'}
        {work.submittedAt &&
          ` · Отправлено: ${String(work.submittedAt).replace('T', ' ').slice(0, 19)}`}
        {work.reviewedAt &&
          ` · Проверено: ${String(work.reviewedAt).replace('T', ' ').slice(0, 19)}`}
        <div style={{ marginTop: 10 }}>
          <button type="button" className="btn" onClick={() => navigate('/author')}>
            Назад
          </button>
        </div>
      </div>
    </div>
  );
}
