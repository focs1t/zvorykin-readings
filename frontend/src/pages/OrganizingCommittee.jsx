import { useEffect, useMemo, useState } from 'react';
import InfoPage from '../components/InfoPage.jsx';
import { Link } from 'react-router-dom';
import { apiFetch, formatApiError } from '../api.js';

export default function OrganizingCommittee() {
  const currentYear = new Date().getFullYear();
  const [years, setYears] = useState([]);
  const [activeYear, setActiveYear] = useState(currentYear);
  const [entries, setEntries] = useState([]);
  const [err, setErr] = useState('');

  useEffect(() => {
    let c = false;
    (async () => {
      try {
        const ys = await apiFetch('/api/committees/years');
        const list = Array.isArray(ys) ? ys : [];
        if (!c) {
          setYears(list);
          if (list.length && !list.includes(currentYear)) setActiveYear(list[0]);
          if (list.length && list.includes(currentYear)) setActiveYear(currentYear);
        }
      } catch (ex) {
        if (!c) setErr(formatApiError(ex.body || ex));
      }
    })();
    return () => {
      c = true;
    };
  }, [currentYear]);

  useEffect(() => {
    let c = false;
    (async () => {
      try {
        setErr('');
        const data = await apiFetch(`/api/committees?type=ORGANIZING&year=${activeYear}`);
        if (!c) setEntries(Array.isArray(data) ? data : []);
      } catch (ex) {
        if (!c) setErr(formatApiError(ex.body || ex));
      }
    })();
    return () => {
      c = true;
    };
  }, [activeYear]);

  const groups = useMemo(() => {
    const map = new Map();
    for (const e of entries) {
      const key = e.groupTitle || '—';
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(e);
    }
    return Array.from(map.entries()).map(([title, list]) => ({
      title,
      entries: [...list].sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0)),
    }));
  }, [entries]);

  return (
    <div>
      <div className="author-back-row">
        <Link className="author-back-link" to="/">
          ← Главная
        </Link>
      </div>
      <InfoPage
        eyebrow={`${activeYear} год`}
        title="Организационный комитет"
        intro="Состав организационного комитета по выбранному году."
      >
        <div className="info-page-prose">
          <div className="field" style={{ marginTop: 0 }}>
            <label>Год</label>
            <select value={String(activeYear)} onChange={(e) => setActiveYear(Number(e.target.value))}>
              {(years.length ? years : [currentYear]).map((y) => (
                <option key={y} value={String(y)}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          {err && <div className="err">{err}</div>}

          {!err && entries.length === 0 && (
            <p className="hint">Состав организационного комитета за {activeYear} год не задан.</p>
          )}

          {groups.map((g) => {
            const many = g.entries.length > 1;
            return (
              <div key={g.title} style={{ marginTop: 16 }}>
                <h2 className="info-page-h2">{g.title}</h2>
                {many ? (
                  <ul className="info-page-ul">
                    {g.entries.map((e) => (
                      <li key={e.id ?? `${e.orderIndex}-${e.personName}`}>
                        <strong>{e.personName}</strong>
                        {e.personInfo?.trim() ? ` — ${e.personInfo.trim()}` : ''}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>
                    <strong>{g.entries[0]?.personName}</strong>
                    {g.entries[0]?.personInfo?.trim() ? ` — ${g.entries[0].personInfo.trim()}` : ''}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </InfoPage>
    </div>
  );
}
