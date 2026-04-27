import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch, formatApiError } from '../api.js';

export default function PublicWorks() {
  const [list, setList] = useState([]);
  const [err, setErr] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await apiFetch('/api/works/approved');
        if (!cancelled) setList(data || []);
      } catch (ex) {
        if (!cancelled) setErr(formatApiError(ex.body || ex));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="card">
      <h2>Одобренные работы</h2>
      <p>Публичный список (<code className="mono">GET /api/works/approved</code>).</p>
      <Link to="/">← На главную</Link>
      {err && <div className="err">{err}</div>}
      {!err && list.length === 0 && <p>Пока пусто.</p>}
      {list.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Название</th>
              <th>Направление</th>
              <th>Автор</th>
            </tr>
          </thead>
          <tbody>
            {list.map((w) => (
              <tr key={w.id}>
                <td>{w.id}</td>
                <td>{w.title}</td>
                <td>{w.direction?.name}</td>
                <td>
                  {w.author?.lastName} {w.author?.firstName}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
