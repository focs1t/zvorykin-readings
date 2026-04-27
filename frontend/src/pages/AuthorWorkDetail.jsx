import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiFetch, downloadWorkFile, formatApiError } from '../api.js';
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

function formatUserName(u) {
  if (!u) return '';
  const n = [u.lastName, u.firstName, u.middleName].filter(Boolean).join(' ').trim();
  return n || u.email || '';
}

const WORK_STATUS_RU = {
  DRAFT: 'Черновик',
  SUBMITTED: 'Отправлено на проверку',
  UNDER_REVIEW: 'На проверке',
  REVISION_REQUIRED: 'Требуются исправления',
  APPROVED: 'Одобрено',
  REJECTED: 'Отклонено',
};

export default function AuthorWorkDetail() {
  const { workId } = useParams();
  const navigate = useNavigate();
  const [work, setWork] = useState(null);
  const [err, setErr] = useState('');
  const pdfViewerRef = useRef(null);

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

  return (
    <div>
      <div className="card">
        <p>
          <Link to="/author">← Кабинет автора</Link>
          {work.conferenceId && (
            <>
              {' · '}
              <Link to={`/author/readings/${work.conferenceId}`}>Страница чтений</Link>
            </>
          )}
        </p>
        <h2>{work.title}</h2>
        <p>
          <span className="badge">{WORK_STATUS_RU[work.status] || work.status}</span>
          {work.version != null && (
            <span className="badge" style={{ marginLeft: 8 }}>
              Версия {work.version}
            </span>
          )}
        </p>
        {work.direction && (
          <p className="mono">
            Направление: {work.direction.name}
            {work.reviewer && ` · Рецензент: ${formatUserName(work.reviewer)}`}
          </p>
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

      {!needsAttention && work.reviewerComment && (
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Комментарий рецензента</h3>
          <pre className="comment-block">{work.reviewerComment}</pre>
        </div>
      )}

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Аннотация</h3>
        <p>{work.annotation?.trim() ? work.annotation : '—'}</p>
      </div>

      {work.originalFilename && isPdfFilename(work.originalFilename) && (
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Текст работы (PDF)</h3>
          <p className="hint" style={{ marginTop: 0 }}>
            Просмотр без скачивания. Ниже в тезисах фрагменты со страницы — нажмите на текст тезиса, чтобы
            перейти к месту в документе.
          </p>
          <WorkPdfViewer
            ref={pdfViewerRef}
            workId={work.id}
            allowThesisFromSelection={false}
            onLoadError={(msg) => setErr(msg)}
          />
          <p className="hint" style={{ marginTop: 10, marginBottom: 0 }}>
            <button
              type="button"
              className="btn"
              style={{ fontSize: '0.85rem' }}
              onClick={() => downloadWorkFile(work.id, work.originalFilename)}
            >
              Скачать PDF
            </button>
          </p>
        </div>
      )}

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Тезисы</h3>
        {theses.length === 0 && <p>Тезисов пока нет (их добавляет рецензент или администратор).</p>}
        {theses.length > 0 && (
          <>
            {isPdfFilename(work.originalFilename) && (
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
                  {isPdfFilename(work.originalFilename) && t.sourcePage != null ? (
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

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Файл</h3>
        <p className="mono">{work.originalFilename || 'Файл не загружен'}</p>
        <div className="row">
          {work.originalFilename && !isPdfFilename(work.originalFilename) && (
            <button
              type="button"
              className="btn"
              onClick={() => downloadWorkFile(work.id, work.originalFilename)}
            >
              Скачать
            </button>
          )}
          <button type="button" className="btn" onClick={() => navigate('/author')}>
            К списку работ
          </button>
        </div>
      </div>

      <div className="card mono" style={{ fontSize: '0.85rem', color: '#6b7280' }}>
        Создано: {work.createdAt ? String(work.createdAt).replace('T', ' ').slice(0, 19) : '—'}
        {work.submittedAt &&
          ` · Отправлено: ${String(work.submittedAt).replace('T', ' ').slice(0, 19)}`}
        {work.reviewedAt &&
          ` · Проверено: ${String(work.reviewedAt).replace('T', ' ').slice(0, 19)}`}
      </div>
    </div>
  );
}
