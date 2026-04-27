import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch, downloadWorkFile, formatApiError } from '../api.js';

const CONF_STATUS_RU = {
  DRAFT: 'Черновик',
  ACCEPTING_SUBMISSIONS: 'Приём работ',
  FINAL_REVIEW: 'Финальные проверки',
  SUBMISSIONS_CLOSED: 'Список сформирован',
  IN_PROGRESS: 'Чтения идут',
  COMPLETED: 'Завершено',
};

function shortSubmissionHint(c) {
  if (c.submissionOpen) return 'Можно подать новую работу.';
  if (c.status === 'DRAFT') {
    return 'Черновик: приём ещё не открыт (до даты начала или пока админ не запустит приём).';
  }
  if (c.status === 'ACCEPTING_SUBMISSIONS' && !c.submissionOpen) {
    const now = Date.now();
    const end = c.submissionEndDate ? new Date(c.submissionEndDate).getTime() : 0;
    const start = c.submissionStartDate ? new Date(c.submissionStartDate).getTime() : 0;
    if (now > end) return 'Срок приёма истёк.';
    if (now < start) return 'Приём по статусу открыт, по датам начало ещё впереди.';
  }
  if (['FINAL_REVIEW', 'SUBMISSIONS_CLOSED', 'IN_PROGRESS', 'COMPLETED'].includes(c.status)) {
    return 'Приём работ закрыт.';
  }
  return 'Подача сейчас недоступна.';
}

export default function Author() {
  const [allConferences, setAllConferences] = useState([]);
  const [works, setWorks] = useState([]);
  const [title, setTitle] = useState('');
  const [annotation, setAnnotation] = useState('');
  const [conferenceId, setConferenceId] = useState('');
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
        const list = await apiFetch('/api/conferences');
        if (!c) {
          setAllConferences(list || []);
        }
        await refresh();
      } catch (ex) {
        if (!c) setErr(formatApiError(ex.body || ex));
      }
    })();
    return () => {
      c = true;
    };
  }, []);

  const conferenceById = Object.fromEntries(allConferences.map((x) => [String(x.id), x]));

  const myConferenceIds = useMemo(() => {
    const s = new Set();
    works.forEach((w) => {
      if (w.conferenceId != null) s.add(Number(w.conferenceId));
    });
    return s;
  }, [works]);

  const openForCreate = useMemo(
    () =>
      allConferences.filter(
        (x) =>
          x.status === 'ACCEPTING_SUBMISSIONS' &&
          x.submissionOpen &&
          !myConferenceIds.has(Number(x.id))
      ),
    [allConferences, myConferenceIds]
  );

  const anyOpenSubmission = useMemo(
    () =>
      allConferences.some((x) => x.status === 'ACCEPTING_SUBMISSIONS' && x.submissionOpen),
    [allConferences]
  );

  useEffect(() => {
    if (!openForCreate.length) return;
    const ids = new Set(openForCreate.map((c) => String(c.id)));
    if (!conferenceId || !ids.has(conferenceId)) {
      setConferenceId(String(openForCreate[0].id));
    }
  }, [openForCreate, conferenceId]);

  const conferencesSorted = useMemo(() => {
    return [...allConferences].sort((a, b) => {
      const ta = a.submissionStartDate || '';
      const tb = b.submissionStartDate || '';
      if (ta !== tb) return tb.localeCompare(ta);
      return (b.id || 0) - (a.id || 0);
    });
  }, [allConferences]);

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
          conferenceId: Number(conferenceId),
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

  function readingLabel(w) {
    if (!w.conferenceId) return '— (без привязки к чтениям)';
    const conf = conferenceById[String(w.conferenceId)];
    if (conf) return `«${conf.title}» (${conf.direction?.name || 'направление'})`;
    return `чтения #${w.conferenceId}`;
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
        <h3>Чтения</h3>
        <p className="hint">
          Здесь все запланированные и текущие чтения. Статус «Черновик» значит, что приём ещё не открыт —
          это ожидаемо, пока не наступит дата начала приёма и планировщик (или администратор) не переведёт
          чтения в режим приёма. Откройте страницу чтений, чтобы увидеть сроки и свои работы в них.
        </p>
        {conferencesSorted.length === 0 && <p>Чтений в системе пока нет.</p>}
        {conferencesSorted.length > 0 && (
          <div className="conference-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Чтения</th>
                  <th>Направление</th>
                  <th>Статус</th>
                  <th>Приём работ</th>
                  <th>Подача</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {conferencesSorted.map((c) => (
                  <tr key={c.id}>
                    <td>{c.title}</td>
                    <td>{c.direction?.name || '—'}</td>
                    <td>{CONF_STATUS_RU[c.status] || c.status}</td>
                    <td className="mono">
                      {c.submissionStartDate?.slice(0, 10)} — {c.submissionEndDate?.slice(0, 10)}
                    </td>
                    <td>{shortSubmissionHint(c)}</td>
                    <td>
                      <Link to={`/author/readings/${c.id}`}>Открыть</Link>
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
        {openForCreate.length > 0 ? (
          <>
            <p className="hint">
              На одно чтение — одна ваша работа. Направление и рецензент подставятся из выбранных чтений.
            </p>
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
                <label>Чтения</label>
                <select
                  value={conferenceId}
                  onChange={(e) => setConferenceId(e.target.value)}
                  required
                >
                  {openForCreate.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title} — {c.direction?.name} (до {c.submissionEndDate?.slice(0, 10)})
                    </option>
                  ))}
                </select>
              </div>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                Создать черновик
              </button>
            </form>
          </>
        ) : conferencesSorted.length > 0 ? (
          anyOpenSubmission ? (
            <p className="callout-info">
              Сейчас нельзя создать ещё одну работу: для всех чтений с открытым приёмом у вас уже есть работа
              (разрешена <strong>одна работа на чтение</strong>), либо откройте другие чтения после открытия приёма.
            </p>
          ) : (
            <p className="callout-info">
              <strong>Форма подачи пока скрыта</strong>: чтения есть в таблице выше, но приём ещё не открыт
              (часто статус «Черновик» или до даты начала). После открытия приёма здесь появится форма.
            </p>
          )
        ) : (
          <p className="hint">
            В системе пока нет ни одних чтений — новую работу создать нельзя. Обратитесь к администратору.
          </p>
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
              Файл: {w.originalFilename || '—'} ·{' '}
              {w.conferenceId ? (
                <Link to={`/author/readings/${w.conferenceId}`}>{readingLabel(w)}</Link>
              ) : (
                readingLabel(w)
              )}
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
                <input
                  type="file"
                  hidden
                  onChange={(e) => uploadFile(w.id, e.target.files?.[0])}
                />
              </label>
              <button type="button" className="btn btn-primary" onClick={() => submitWork(w.id)}>
                Отправить на проверку
              </button>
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
        ))}
      </div>
    </div>
  );
}
