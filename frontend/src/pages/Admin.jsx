import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch, formatApiError } from '../api.js';

const CONFERENCE_STATUSES = [
  'DRAFT',
  'ACCEPTING_SUBMISSIONS',
  'FINAL_REVIEW',
  'SUBMISSIONS_CLOSED',
  'IN_PROGRESS',
  'COMPLETED',
];

function padIsoLocal(s) {
  if (!s) return s;
  return s.length === 16 ? `${s}:00` : s;
}

export default function Admin() {
  const [tab, setTab] = useState('users');
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');

  const [users, setUsers] = useState([]);
  const [reviewers, setReviewers] = useState([]);
  const [worksPage, setWorksPage] = useState(null);
  const [worksPageNum, setWorksPageNum] = useState(0);
  const [directions, setDirections] = useState([]);
  const [conferences, setConferences] = useState([]);

  const [dirForm, setDirForm] = useState({ code: '', name: '', description: '', reviewerId: '' });
  const [revForm, setRevForm] = useState({
    firstName: '',
    lastName: '',
    middleName: '',
    email: '',
    password: '',
    organization: '',
    directionId: '',
  });
  const [confForm, setConfForm] = useState({
    title: '',
    description: '',
    directionId: '',
    submissionStartDate: '',
    submissionEndDate: '',
    readingStartDate: '',
    readingEndDate: '',
  });
  const [assign, setAssign] = useState({ directionId: '', reviewerId: '' });
  const [forceConf, setForceConf] = useState({ id: '', status: 'DRAFT' });
  const [delWorkId, setDelWorkId] = useState('');
  const [delUserId, setDelUserId] = useState('');

  async function loadUsers() {
    const u = await apiFetch('/api/admin/users');
    setUsers(u || []);
  }

  async function loadReviewers() {
    const r = await apiFetch('/api/admin/users/reviewers');
    setReviewers(r || []);
  }

  async function loadDirections() {
    const d = await apiFetch('/api/admin/directions');
    setDirections(d || []);
  }

  async function loadWorks(page) {
    const w = await apiFetch(`/api/admin/works?page=${page}&size=15`);
    setWorksPage(w);
    setWorksPageNum(page);
  }

  async function loadConferences() {
    const c = await apiFetch('/api/conferences');
    setConferences(c || []);
  }

  useEffect(() => {
    if (tab !== 'users') return;
    let c = false;
    (async () => {
      try {
        await loadUsers();
      } catch (ex) {
        if (!c) setErr(formatApiError(ex.body || ex));
      }
    })();
    return () => {
      c = true;
    };
  }, [tab]);

  useEffect(() => {
    if (tab !== 'reviewers') return;
    let c = false;
    (async () => {
      try {
        await loadReviewers();
        await loadDirections();
      } catch (ex) {
        if (!c) setErr(formatApiError(ex.body || ex));
      }
    })();
    return () => {
      c = true;
    };
  }, [tab]);

  useEffect(() => {
    if (tab !== 'works') return;
    let c = false;
    (async () => {
      try {
        await loadWorks(0);
      } catch (ex) {
        if (!c) setErr(formatApiError(ex.body || ex));
      }
    })();
    return () => {
      c = true;
    };
  }, [tab]);

  useEffect(() => {
    if (tab !== 'directions') return;
    let c = false;
    (async () => {
      try {
        await loadDirections();
        await loadReviewers();
      } catch (ex) {
        if (!c) setErr(formatApiError(ex.body || ex));
      }
    })();
    return () => {
      c = true;
    };
  }, [tab]);

  useEffect(() => {
    if (tab !== 'conferences') return;
    let c = false;
    (async () => {
      try {
        await loadConferences();
        await loadDirections();
      } catch (ex) {
        if (!c) setErr(formatApiError(ex.body || ex));
      }
    })();
    return () => {
      c = true;
    };
  }, [tab]);

  async function createDirection(e) {
    e.preventDefault();
    setErr('');
    setOk('');
    try {
      await apiFetch('/api/admin/directions', {
        method: 'POST',
        body: JSON.stringify({
          code: dirForm.code,
          name: dirForm.name,
          description: dirForm.description || undefined,
          reviewerId: dirForm.reviewerId ? Number(dirForm.reviewerId) : undefined,
        }),
      });
      setOk('Направление создано');
      setDirForm({ code: '', name: '', description: '', reviewerId: '' });
      await loadDirections();
    } catch (ex) {
      setErr(formatApiError(ex.body || ex));
    }
  }

  async function createReviewer(e) {
    e.preventDefault();
    setErr('');
    setOk('');
    try {
      await apiFetch('/api/admin/users/reviewers', {
        method: 'POST',
        body: JSON.stringify({
          firstName: revForm.firstName,
          lastName: revForm.lastName,
          middleName: revForm.middleName || undefined,
          email: revForm.email,
          password: revForm.password,
          organization: revForm.organization || undefined,
          directionId: revForm.directionId ? Number(revForm.directionId) : undefined,
        }),
      });
      setOk('Рецензент создан');
      setRevForm({
        firstName: '',
        lastName: '',
        middleName: '',
        email: '',
        password: '',
        organization: '',
        directionId: '',
      });
      await loadReviewers();
      await loadDirections();
    } catch (ex) {
      setErr(formatApiError(ex.body || ex));
    }
  }

  async function assignReviewer(e) {
    e.preventDefault();
    setErr('');
    setOk('');
    try {
      await apiFetch(
        `/api/admin/directions/${assign.directionId}/reviewer/${assign.reviewerId}`,
        { method: 'PATCH' }
      );
      setOk('Рецензент назначен');
      await loadDirections();
    } catch (ex) {
      setErr(formatApiError(ex.body || ex));
    }
  }

  async function createConference(e) {
    e.preventDefault();
    setErr('');
    setOk('');
    try {
      await apiFetch('/api/conferences', {
        method: 'POST',
        body: JSON.stringify({
          title: confForm.title,
          description: confForm.description || undefined,
          directionId: Number(confForm.directionId),
          submissionStartDate: padIsoLocal(confForm.submissionStartDate),
          submissionEndDate: padIsoLocal(confForm.submissionEndDate),
          readingStartDate: padIsoLocal(confForm.readingStartDate),
          readingEndDate: padIsoLocal(confForm.readingEndDate),
        }),
      });
      setOk('Чтения созданы');
      await loadConferences();
    } catch (ex) {
      setErr(formatApiError(ex.body || ex));
    }
  }

  async function forceConferenceStatus(e) {
    e.preventDefault();
    if (!forceConf.id) return;
    setErr('');
    setOk('');
    try {
      await apiFetch(
        `/api/conferences/${forceConf.id}/status?status=${encodeURIComponent(forceConf.status)}`,
        { method: 'PATCH' }
      );
      setOk('Статус обновлён');
      await loadConferences();
    } catch (ex) {
      setErr(formatApiError(ex.body || ex));
    }
  }

  async function deleteWork(e) {
    e.preventDefault();
    if (!delWorkId) return;
    if (!window.confirm(`Удалить работу #${delWorkId}?`)) return;
    setErr('');
    setOk('');
    try {
      await apiFetch(`/api/admin/works/${delWorkId}`, { method: 'DELETE' });
      setOk('Работа удалена');
      setDelWorkId('');
      await loadWorks(worksPageNum);
    } catch (ex) {
      setErr(formatApiError(ex.body || ex));
    }
  }

  async function deleteUser(e) {
    e.preventDefault();
    if (!delUserId) return;
    if (!window.confirm(`Удалить пользователя #${delUserId}?`)) return;
    setErr('');
    setOk('');
    try {
      await apiFetch(`/api/admin/users/${delUserId}`, { method: 'DELETE' });
      setOk('Пользователь удалён');
      setDelUserId('');
      await loadUsers();
    } catch (ex) {
      setErr(formatApiError(ex.body || ex));
    }
  }

  async function toggleUser(userId) {
    setErr('');
    try {
      await apiFetch(`/api/admin/users/${userId}/toggle-enabled`, { method: 'PATCH' });
      await loadUsers();
    } catch (ex) {
      setErr(formatApiError(ex.body || ex));
    }
  }

  return (
    <div>
      <div className="card">
        <h2>Администрирование</h2>
        <Link to="/">← Главная</Link>
        {err && <div className="err">{err}</div>}
        {ok && <div className="ok">{ok}</div>}
      </div>

      <div className="tabs">
        {['users', 'reviewers', 'works', 'directions', 'conferences'].map((t) => (
          <button key={t} type="button" className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>
            {t === 'users' && 'Пользователи'}
            {t === 'reviewers' && 'Рецензенты'}
            {t === 'works' && 'Работы'}
            {t === 'directions' && 'Направления'}
            {t === 'conferences' && 'Чтения'}
          </button>
        ))}
      </div>

      {tab === 'users' && (
        <div className="card">
          <h3>Все пользователи</h3>
          <button type="button" className="btn" onClick={() => loadUsers().catch(() => {})}>
            Обновить
          </button>
          <table style={{ marginTop: 12 }}>
            <thead>
              <tr>
                <th>ID</th>
                <th>Email</th>
                <th>Роль</th>
                <th>Активен</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>{u.id}</td>
                  <td>{u.email}</td>
                  <td>{u.role}</td>
                  <td>{u.enabled ? 'да' : 'нет'}</td>
                  <td>
                    <button type="button" className="btn" onClick={() => toggleUser(u.id)}>
                      Вкл/выкл
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <form onSubmit={deleteUser} style={{ marginTop: 16 }}>
            <div className="row">
              <input
                placeholder="ID пользователя для удаления"
                value={delUserId}
                onChange={(e) => setDelUserId(e.target.value)}
              />
              <button type="submit" className="btn btn-danger">
                Удалить пользователя
              </button>
            </div>
          </form>
        </div>
      )}

      {tab === 'reviewers' && (
        <div className="card">
          <h3>Создать рецензента</h3>
          <form onSubmit={createReviewer}>
            <div className="row field" style={{ flexWrap: 'wrap' }}>
              <input
                placeholder="Имя"
                value={revForm.firstName}
                onChange={(e) => setRevForm({ ...revForm, firstName: e.target.value })}
                required
              />
              <input
                placeholder="Фамилия"
                value={revForm.lastName}
                onChange={(e) => setRevForm({ ...revForm, lastName: e.target.value })}
                required
              />
              <input
                placeholder="Email"
                type="email"
                value={revForm.email}
                onChange={(e) => setRevForm({ ...revForm, email: e.target.value })}
                required
              />
              <input
                placeholder="Пароль"
                type="password"
                value={revForm.password}
                onChange={(e) => setRevForm({ ...revForm, password: e.target.value })}
                required
                minLength={8}
              />
            </div>
            <div className="field">
              <label>Назначить на направление (необязательно)</label>
              <select
                value={revForm.directionId}
                onChange={(e) => setRevForm({ ...revForm, directionId: e.target.value })}
              >
                <option value="">—</option>
                {directions.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.code} — {d.name}
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" className="btn btn-primary">
              Создать
            </button>
          </form>
          <h3 style={{ marginTop: 24 }}>Список рецензентов</h3>
          <ul>
            {reviewers.map((r) => (
              <li key={r.id}>
                #{r.id} {r.email} — {r.firstName} {r.lastName}
              </li>
            ))}
          </ul>
        </div>
      )}

      {tab === 'works' && (
        <div className="card">
          <h3>Все работы (постранично)</h3>
          {worksPage && (
            <>
              <p className="mono">
                Страница {worksPage.pageNumber + 1} / {worksPage.totalPages} · всего{' '}
                {worksPage.totalElements}
              </p>
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Название</th>
                    <th>Статус</th>
                    <th>Автор</th>
                  </tr>
                </thead>
                <tbody>
                  {(worksPage.content || []).map((w) => (
                    <tr key={w.id}>
                      <td>{w.id}</td>
                      <td>{w.title}</td>
                      <td>{w.status}</td>
                      <td>{w.author?.email}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="row" style={{ marginTop: 12 }}>
                <button
                  type="button"
                  className="btn"
                  disabled={worksPage.pageNumber === 0}
                  onClick={() => loadWorks(worksPageNum - 1)}
                >
                  Назад
                </button>
                <button
                  type="button"
                  className="btn"
                  disabled={worksPage.last}
                  onClick={() => loadWorks(worksPageNum + 1)}
                >
                  Вперёд
                </button>
              </div>
            </>
          )}
          <form onSubmit={deleteWork} style={{ marginTop: 16 }}>
            <div className="row">
              <input
                placeholder="ID работы для удаления"
                value={delWorkId}
                onChange={(e) => setDelWorkId(e.target.value)}
              />
              <button type="submit" className="btn btn-danger">
                Удалить работу
              </button>
            </div>
          </form>
        </div>
      )}

      {tab === 'directions' && (
        <div className="card">
          <h3>Новое направление</h3>
          <form onSubmit={createDirection}>
            <div className="field">
              <label>Код (например GF)</label>
              <input
                value={dirForm.code}
                onChange={(e) => setDirForm({ ...dirForm, code: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label>Название</label>
              <input
                value={dirForm.name}
                onChange={(e) => setDirForm({ ...dirForm, name: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label>Описание</label>
              <textarea
                value={dirForm.description}
                onChange={(e) => setDirForm({ ...dirForm, description: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Рецензент</label>
              <select
                value={dirForm.reviewerId}
                onChange={(e) => setDirForm({ ...dirForm, reviewerId: e.target.value })}
              >
                <option value="">—</option>
                {reviewers.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.email}
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" className="btn btn-primary">
              Создать
            </button>
          </form>

          <h3 style={{ marginTop: 24 }}>Назначить рецензента</h3>
          <form onSubmit={assignReviewer}>
            <div className="row">
              <select
                value={assign.directionId}
                onChange={(e) => setAssign({ ...assign, directionId: e.target.value })}
                required
              >
                <option value="">Направление</option>
                {directions.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.code}
                  </option>
                ))}
              </select>
              <select
                value={assign.reviewerId}
                onChange={(e) => setAssign({ ...assign, reviewerId: e.target.value })}
                required
              >
                <option value="">Рецензент</option>
                {reviewers.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.email}
                  </option>
                ))}
              </select>
              <button type="submit" className="btn btn-primary">
                Назначить
              </button>
            </div>
          </form>

          <h3 style={{ marginTop: 24 }}>Список</h3>
          <ul>
            {directions.map((d) => (
              <li key={d.id}>
                #{d.id} {d.code} — {d.name} (рецензент: {d.reviewer?.email || '—'})
              </li>
            ))}
          </ul>
        </div>
      )}

      {tab === 'conferences' && (
        <div className="card">
          <h3>Новые чтения</h3>
          <p className="mono">Даты в формате локального времени браузера.</p>
          <form onSubmit={createConference}>
            <div className="field">
              <label>Тема</label>
              <input
                value={confForm.title}
                onChange={(e) => setConfForm({ ...confForm, title: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label>Описание</label>
              <textarea
                value={confForm.description}
                onChange={(e) => setConfForm({ ...confForm, description: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Направление</label>
              <select
                value={confForm.directionId}
                onChange={(e) => setConfForm({ ...confForm, directionId: e.target.value })}
                required
              >
                <option value="">—</option>
                {directions.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.code} — {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Начало приёма работ</label>
              <input
                type="datetime-local"
                value={confForm.submissionStartDate}
                onChange={(e) => setConfForm({ ...confForm, submissionStartDate: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label>Конец приёма работ</label>
              <input
                type="datetime-local"
                value={confForm.submissionEndDate}
                onChange={(e) => setConfForm({ ...confForm, submissionEndDate: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label>Начало чтений</label>
              <input
                type="datetime-local"
                value={confForm.readingStartDate}
                onChange={(e) => setConfForm({ ...confForm, readingStartDate: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label>Конец чтений</label>
              <input
                type="datetime-local"
                value={confForm.readingEndDate}
                onChange={(e) => setConfForm({ ...confForm, readingEndDate: e.target.value })}
                required
              />
            </div>
            <button type="submit" className="btn btn-primary">
              Создать чтения
            </button>
          </form>

          <h3 style={{ marginTop: 24 }}>Принудительный статус (тест)</h3>
          <form onSubmit={forceConferenceStatus} className="row">
            <input
              placeholder="ID чтений"
              value={forceConf.id}
              onChange={(e) => setForceConf({ ...forceConf, id: e.target.value })}
            />
            <select
              value={forceConf.status}
              onChange={(e) => setForceConf({ ...forceConf, status: e.target.value })}
            >
              {CONFERENCE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <button type="submit" className="btn">
              Применить
            </button>
          </form>

          <h3 style={{ marginTop: 24 }}>Список чтений</h3>
          <button type="button" className="btn" onClick={() => loadConferences()}>
            Обновить
          </button>
          <ul>
            {conferences.map((c) => (
              <li key={c.id}>
                <strong>#{c.id}</strong> {c.title} — <span className="badge">{c.status}</span> ·{' '}
                {c.direction?.name} · приём до {c.submissionEndDate}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
