import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiFetch, formatApiError } from '../api.js';
import { WORK_STATUS_RU } from '../data/workStatusLabels.js';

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

function WorkStatusIcon({ status }) {
  const title = WORK_STATUS_RU[status] || status;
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

  return (
    <div className={`author-work-status author-work-status--${statusClass}`} aria-label={title}>
      <div className="author-work-status-icon" role="img" aria-hidden>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <path
            d="M12 22a10 10 0 110-20 10 10 0 010 20z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M12 16v-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M12 8h.01" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        </svg>
      </div>
      <div className="author-work-status-pop" aria-hidden>
        {title}
      </div>
    </div>
  );
}

export default function AuthorSectionDetail() {
  const { directionId } = useParams();
  const [direction, setDirection] = useState(null);
  const [works, setWorks] = useState([]);
  const [err, setErr] = useState('');

  useEffect(() => {
    let c = false;
    (async () => {
      try {
        const [dir, my] = await Promise.all([
          apiFetch(`/api/directions/${directionId}`),
          apiFetch('/api/works/my'),
        ]);
        if (!c) {
          setDirection(dir);
          setWorks((my || []).filter((w) => String(w.direction?.id) === String(directionId)));
        }
      } catch (ex) {
        if (!c) setErr(formatApiError(ex.body || ex));
      }
    })();
    return () => {
      c = true;
    };
  }, [directionId]);

  const hint = useMemo(
    () =>
      direction ? (
        <p className="hint" style={{ marginBottom: 0 }}>
          Секция «{direction.name}». Ваши работы в этой секции перечислены ниже.
        </p>
      ) : null,
    [direction]
  );

  if (err) {
    return (
      <div className="card">
        <p className="err">{err}</p>
        <Link to="/author">← Кабинет автора</Link>
      </div>
    );
  }

  if (!direction) {
    return (
      <div className="card">
        <p>Загрузка…</p>
      </div>
    );
  }

  return (
    <div>
      <div className="card">
        <p>
          <Link to="/author">← Кабинет автора</Link>
        </p>
        <h2>Секция: {direction.name}</h2>
        <p className="mono">
          Код: {direction.code}
          {direction.description?.trim() ? (
            <>
              <br />
              {direction.description.trim()}
            </>
          ) : null}
        </p>
      </div>

      <div className="card" style={{ background: '#f8fafc' }}>
        <h3 style={{ marginTop: 0 }}>Подсказка</h3>
        {hint}
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Мои работы в этой секции</h3>
        {works.length === 0 && <p>У вас пока нет работ в этой секции.</p>}
        {works.length > 0 && (
          <ol className="readings-work-list" role="list" style={{ marginTop: 12 }}>
            {works.map((w, idx) => (
              <li key={w.id} className="readings-work-item">
                <div className="readings-work-main">
                  <div className="readings-work-title">
                    <span className="readings-work-num">{idx + 1}.</span> {w.title}
                  </div>
                  <div className="readings-work-meta">
                    <span>{w.originalFilename || 'файл не загружен'}</span>
                  </div>
                  {(w.status === 'REVISION_REQUIRED' || w.status === 'REJECTED') && w.reviewerComment && (
                    <pre className="comment-block" style={{ marginTop: 8 }}>
                      {w.reviewerComment}
                    </pre>
                  )}
                </div>
                <div className="author-work-right">
                  <WorkStatusIcon status={w.status} />
                  <Link className="readings-work-arrow" to={`/author/works/${w.id}`} aria-label="Открыть работу">
                    <ArrowRight />
                  </Link>
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
