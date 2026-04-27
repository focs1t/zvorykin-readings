import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch, downloadWorkFile, formatApiError } from '../api.js';
import { displaySectionLabelForWork } from '../data/conferenceSections.js';

export default function Author() {
  const [directions, setDirections] = useState([]);
  const [works, setWorks] = useState([]);
  const [title, setTitle] = useState('');
  const [annotation, setAnnotation] = useState('');
  const [directionId, setDirectionId] = useState('');
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');
  const [loading, setLoading] = useState(false);

  async function refresh() {
    const w = await apiFetch('/api/works/my');
    setWorks(w || []);
  }

  useEffect(() => {
    let c = false;
    (async () => {
      try {
        const list = await apiFetch('/api/directions');
        if (!c) setDirections(list || []);
        await refresh();
      } catch (ex) {
        if (!c) setErr(formatApiError(ex.body || ex));
      }
    })();
    return () => {
      c = true;
    };
  }, []);

  const usedDirectionIds = useMemo(() => {
    const s = new Set();
    works.forEach((w) => {
      if (w.direction?.id != null) s.add(String(w.direction.id));
    });
    return s;
  }, [works]);

  const availableDirections = useMemo(
    () => directions.filter((d) => !usedDirectionIds.has(String(d.id))),
    [directions, usedDirectionIds]
  );

  useEffect(() => {
    if (!availableDirections.length) return;
    const ids = new Set(availableDirections.map((d) => String(d.id)));
    if (!directionId || !ids.has(directionId)) {
      setDirectionId(String(availableDirections[0].id));
    }
  }, [availableDirections, directionId]);

  const directionsSorted = useMemo(() => {
    return [...directions].sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ru'));
  }, [directions]);

  async function createWork(e) {
    e.preventDefault();
    setErr('');
    setOk('');
    setLoading(true);
    try {
      await apiFetch('/api/works', {
        method: 'POST',
        body: JSON.stringify({
          title,
          annotation: annotation || undefined,
          directionId: Number(directionId),
        }),
      });
      setOk('Работа создана');
      setTitle('');
      setAnnotation('');
      await refresh();
    } catch (ex) {
      setErr(formatApiError(ex.body || ex));
    } finally {
      setLoading(false);
    }
  }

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

  function sectionLink(w) {
    if (!w.direction?.id) return displaySectionLabelForWork(w);
    return (
      <Link to={`/author/sections/${w.direction.id}`}>{displaySectionLabelForWork(w)}</Link>
    );
  }

  return (
    <div>
      <div className="card">
        <h2>Кабинет автора</h2>
        <Link to="/">← Главная</Link>
        {err && <div className="err">{err}</div>}
        {ok && <div className="ok">{ok}</div>}
      </div>

      <div className="card">
        <h3>Секции</h3>
        <p className="hint">
          Работы подаются в тематические секции. У каждой секции может быть не более одной вашей работы.
        </p>
        {directionsSorted.length === 0 && <p>Секций в системе пока нет — обратитесь к администратору.</p>}
        {directionsSorted.length > 0 && (
          <div className="conference-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Секция</th>
                  <th>Код</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {directionsSorted.map((d) => (
                  <tr key={d.id}>
                    <td>{d.name}</td>
                    <td className="mono">{d.code}</td>
                    <td>
                      <Link to={`/author/sections/${d.id}`}>Открыть</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card">
        <h3>Новая работа</h3>
        {availableDirections.length > 0 ? (
          <>
            <p className="hint">Выберите секцию и создайте черновик. Затем загрузите PDF и отправьте на проверку.</p>
            <form onSubmit={createWork}>
              <div className="field">
                <label>Название</label>
                <input value={title} onChange={(e) => setTitle(e.target.value)} required />
              </div>
              <div className="field">
                <label>Аннотация</label>
                <textarea value={annotation} onChange={(e) => setAnnotation(e.target.value)} />
              </div>
              <div className="field">
                <label>Секция</label>
                <select
                  value={directionId}
                  onChange={(e) => setDirectionId(e.target.value)}
                  required
                >
                  {availableDirections.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.code} — {d.name}
                    </option>
                  ))}
                </select>
              </div>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                Создать черновик
              </button>
            </form>
          </>
        ) : directionsSorted.length > 0 ? (
          <p className="callout-info">
            У вас уже есть работа по каждой доступной секции (не более одной на секцию). При необходимости
            удалите черновик или дождитесь решения рецензента.
          </p>
        ) : (
          <p className="hint">Нет секций для подачи.</p>
        )}
      </div>

      <div className="card">
        <h3>Мои работы</h3>
        <button type="button" className="btn" onClick={() => refresh()}>
          Обновить
        </button>
        {works.length === 0 && <p>Нет работ.</p>}
        {works.map((w) => (
          <div key={w.id} style={{ marginTop: 16, paddingTop: 12, borderTop: '1px solid #eee' }}>
            <p>
              <strong>#{w.id}</strong>{' '}
              <Link to={`/author/works/${w.id}`}>{w.title}</Link>{' '}
              <span className="badge">{w.status}</span>
            </p>
            <p className="mono">
              Файл: {w.originalFilename || '—'} · Секция: {sectionLink(w)}
            </p>
            {(w.status === 'REVISION_REQUIRED' || w.status === 'REJECTED') && w.reviewerComment && (
              <pre className="comment-block" style={{ marginTop: 8 }}>
                {w.reviewerComment}
              </pre>
            )}
            <div className="row">
              <Link className="btn" to={`/author/works/${w.id}`} style={{ textDecoration: 'none' }}>
                Подробнее
              </Link>
              <label className="btn">
                Загрузить файл
                <input type="file" hidden onChange={(e) => uploadFile(w.id, e.target.files?.[0])} />
              </label>
              <button type="button" className="btn btn-primary" onClick={() => submitWork(w.id)}>
                Отправить на проверку
              </button>
              {w.originalFilename && (
                <button type="button" className="btn" onClick={() => downloadWorkFile(w.id, w.originalFilename)}>
                  Скачать
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
