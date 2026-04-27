import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiFetch, formatApiError } from '../api.js';

const WORK_STATUS_RU = {
  DRAFT: 'Черновик',
  SUBMITTED: 'На проверке (отправлено)',
  UNDER_REVIEW: 'На проверке',
  REVISION_REQUIRED: 'Нужны исправления',
  APPROVED: 'Одобрено',
  REJECTED: 'Отклонено',
};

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
          Секция «{direction.name}» ({direction.code}). Ваши работы в этой секции перечислены ниже; новую работу
          можно создать из кабинета автора, если для секции ещё нет вашей работы.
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
        {works.map((w) => (
          <div key={w.id} style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid #eee' }}>
            <p style={{ margin: '0 0 8px' }}>
              <strong>{w.title}</strong> <span className="badge">{WORK_STATUS_RU[w.status] || w.status}</span>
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
