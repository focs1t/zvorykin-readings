import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiFetch, formatApiError } from '../api.js';

const CONF_STATUS_RU = {
  DRAFT: 'Черновик',
  ACCEPTING_SUBMISSIONS: 'Приём работ',
  FINAL_REVIEW: 'Финальные проверки',
  SUBMISSIONS_CLOSED: 'Список работ сформирован',
  IN_PROGRESS: 'Чтения идут',
  COMPLETED: 'Завершено',
};

const WORK_STATUS_RU = {
  DRAFT: 'Черновик',
  SUBMITTED: 'На проверке (отправлено)',
  UNDER_REVIEW: 'На проверке',
  REVISION_REQUIRED: 'Нужны исправления',
  APPROVED: 'Одобрено',
  REJECTED: 'Отклонено',
};

function submissionExplanation(c) {
  if (c.submissionOpen) {
    return 'Сейчас можно создать новую работу и подать материалы в рамках этих чтений.';
  }
  if (c.status === 'DRAFT') {
    return (
      <>
        Чтения ещё в подготовке. Приём откроется не раньше{' '}
        <strong>{c.submissionStartDate?.slice(0, 10)}</strong> (после перевода в режим приёма
        планировщиком или администратором).
      </>
    );
  }
  if (c.status === 'ACCEPTING_SUBMISSIONS') {
    const now = Date.now();
    const start = c.submissionStartDate ? new Date(c.submissionStartDate).getTime() : 0;
    const end = c.submissionEndDate ? new Date(c.submissionEndDate).getTime() : 0;
    if (now < start) {
      return 'Статус «приём», но по календарю начало приёма ещё не наступило.';
    }
    if (now > end) {
      return 'Срок приёма работ по этим чтениям уже истёк.';
    }
  }
  if (
    c.status === 'FINAL_REVIEW' ||
    c.status === 'SUBMISSIONS_CLOSED' ||
    c.status === 'IN_PROGRESS' ||
    c.status === 'COMPLETED'
  ) {
    return 'Приём работ по этим чтениям закрыт. Новые работы к ним не принимаются.';
  }
  return 'Подача работ сейчас недоступна.';
}

export default function AuthorReadingDetail() {
  const { conferenceId } = useParams();
  const [conference, setConference] = useState(null);
  const [works, setWorks] = useState([]);
  const [err, setErr] = useState('');

  useEffect(() => {
    let c = false;
    (async () => {
      try {
        const [conf, my] = await Promise.all([
          apiFetch(`/api/conferences/${conferenceId}`),
          apiFetch('/api/works/my'),
        ]);
        if (!c) {
          setConference(conf);
          setWorks((my || []).filter((w) => String(w.conferenceId) === String(conferenceId)));
        }
      } catch (ex) {
        if (!c) setErr(formatApiError(ex.body || ex));
      }
    })();
    return () => {
      c = true;
    };
  }, [conferenceId]);

  const hint = useMemo(() => (conference ? submissionExplanation(conference) : null), [conference]);

  if (err) {
    return (
      <div className="card">
        <p className="err">{err}</p>
        <Link to="/author">← Кабинет автора</Link>
      </div>
    );
  }

  if (!conference) {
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
        <h2>{conference.title}</h2>
        <p className="mono">
          {conference.direction?.name} · <span className="badge">{CONF_STATUS_RU[conference.status]}</span>
        </p>
        {conference.description?.trim() && (
          <div style={{ marginTop: 12, whiteSpace: 'pre-wrap' }}>{conference.description}</div>
        )}
      </div>

      <div className="card" style={{ background: '#f8fafc' }}>
        <h3 style={{ marginTop: 0 }}>Подача работ</h3>
        <p className="mono">
          Приём: {conference.submissionStartDate?.slice(0, 10)} —{' '}
          {conference.submissionEndDate?.slice(0, 10)}
        </p>
        <p className="mono">
          Чтения: {conference.readingStartDate?.slice(0, 10)} —{' '}
          {conference.readingEndDate?.slice(0, 10)}
        </p>
        <p style={{ marginBottom: 0 }}>{hint}</p>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Мои работы в этих чтениях</h3>
        {works.length === 0 && <p>У вас пока нет работ, привязанных к этим чтениям.</p>}
        {works.map((w) => (
          <div
            key={w.id}
            style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid #eee' }}
          >
            <p style={{ margin: '0 0 8px' }}>
              <strong>{w.title}</strong>{' '}
              <span className="badge">{WORK_STATUS_RU[w.status] || w.status}</span>
            </p>
            {(w.status === 'REVISION_REQUIRED' || w.status === 'REJECTED') && w.reviewerComment && (
              <pre className="comment-block" style={{ margin: '8px 0' }}>
                {w.reviewerComment}
              </pre>
            )}
            <Link to={`/author/works/${w.id}`}>Подробнее о работе →</Link>
          </div>
        ))}
      </div>
    </div>
  );
}
