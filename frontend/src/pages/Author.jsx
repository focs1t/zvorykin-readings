import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch, downloadWorkFile, formatApiError } from '../api.js';
import { displaySectionLabelForWork } from '../data/conferenceSections.js';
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

export default function Author() {
  const [works, setWorks] = useState([]);
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');

  async function refresh() {
    const w = await apiFetch('/api/works/my');
    setWorks(w || []);
  }

  useEffect(() => {
    let c = false;
    (async () => {
      try {
        await refresh();
      } catch (ex) {
        if (!c) setErr(formatApiError(ex.body || ex));
      }
    })();
    return () => {
      c = true;
    };
  }, []);

  async function uploadFile(workId, file) {
    if (!file) return;
    setErr('');
    setOk('');
    const fd = new FormData();
    fd.append('file', file);
    try {
      await apiFetch(`/api/works/${workId}/file`, { method: 'POST', body: fd });
      setOk('Файл загружен');
      await refresh();
    } catch (ex) {
      setErr(formatApiError(ex.body || ex));
    }
  }

  async function submitWork(workId) {
    setErr('');
    setOk('');
    try {
      await apiFetch(`/api/works/${workId}/submit`, { method: 'POST' });
      setOk('Отправлено на проверку');
      await refresh();
    } catch (ex) {
      setErr(formatApiError(ex.body || ex));
    }
  }

  const worksSorted = useMemo(() => {
    return [...works].sort((a, b) => {
      const at = new Date(a.reviewedAt || a.submittedAt || a.createdAt || 0).getTime();
      const bt = new Date(b.reviewedAt || b.submittedAt || b.createdAt || 0).getTime();
      return bt - at;
    });
  }, [works]);

  return (
    <div>
      <div className="card">
        <h2>Кабинет автора</h2>
        <Link to="/">← Главная</Link>
        {err && <div className="err">{err}</div>}
        {ok && <div className="ok">{ok}</div>}
      </div>

      <div className="card">
        <h3>Мои работы</h3>
        <button type="button" className="btn" onClick={() => refresh()}>
          Обновить
        </button>
        {worksSorted.length === 0 && <p>Нет работ.</p>}
        {worksSorted.length > 0 && (
          <ol className="readings-work-list" role="list" style={{ marginTop: 12 }}>
            {worksSorted.map((w, idx) => (
              <li key={w.id} className="readings-work-item">
                <div className="readings-work-main">
                  <div className="readings-work-title">
                    <span className="readings-work-num">{idx + 1}.</span>{' '}
                    {w.title}
                  </div>
                  <div className="readings-work-meta">
                    <span>{displaySectionLabelForWork(w)}</span>
                    <span className="readings-work-sep">·</span>
                    <span>{w.originalFilename || 'файл не загружен'}</span>
                  </div>
                  {(w.status === 'REVISION_REQUIRED' || w.status === 'REJECTED') && w.reviewerComment && (
                    <pre className="comment-block" style={{ marginTop: 8 }}>
                      {w.reviewerComment}
                    </pre>
                  )}
                  <div className="row" style={{ marginTop: 10 }}>
                    {w.status === 'REVISION_REQUIRED' && (
                      <label className="btn" style={{ margin: 0 }}>
                        Загрузить файл
                        <input type="file" hidden onChange={(e) => uploadFile(w.id, e.target.files?.[0])} />
                      </label>
                    )}
                    {w.status === 'REVISION_REQUIRED' && (
                      <button type="button" className="btn btn-primary" onClick={() => submitWork(w.id)}>
                        Отправить
                      </button>
                    )}
                    {w.originalFilename && (
                      <button
                        type="button"
                        className="btn"
                        onClick={() => downloadWorkFile(w.id, w.originalFilename)}
                      >
                        Скачать
                      </button>
                    )}
                  </div>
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
