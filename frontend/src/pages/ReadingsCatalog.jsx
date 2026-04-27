import { useEffect, useMemo, useState } from 'react';
import { apiFetch, formatApiError } from '../api.js';
import ReadingSubmissionForm from '../components/ReadingSubmissionForm.jsx';
import { CONFERENCE_SECTIONS, normalizeSectionTitle } from '../data/conferenceSections.js';

function workYear(w) {
  const iso = w.reviewedAt || w.submittedAt || w.createdAt;
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d.getFullYear();
}

/** Сопоставление с записью directions по внутреннему коду или по названию. */
function resolveDirection(directions, catalogSection) {
  if (!catalogSection) return null;
  const code = catalogSection.code ? String(catalogSection.code).toUpperCase() : '';
  if (code) {
    const byCode = directions.find(
      (d) => d.code && String(d.code).toUpperCase() === code
    );
    if (byCode) return byCode;
  }
  const t = normalizeSectionTitle(catalogSection.title);
  return directions.find((d) => normalizeSectionTitle(d?.name) === t) ?? null;
}

function formatAuthorsCell(w) {
  if (w.authorsLine?.trim()) return w.authorsLine.trim();
  const a = w.author;
  if (!a) return '—';
  return [a.lastName, a.firstName].filter(Boolean).join(' ');
}

export default function ReadingsCatalog() {
  const [directions, setDirections] = useState([]);
  const [approvedWorks, setApprovedWorks] = useState([]);
  /** Внутренний ключ секции (совпадает с БД); в UI не показываем. */
  const [activeSectionCode, setActiveSectionCode] = useState(
    () => CONFERENCE_SECTIONS[0]?.code ?? ''
  );
  const [activeYear, setActiveYear] = useState('all');
  const [err, setErr] = useState('');

  async function reloadData() {
    const [dirs, appr] = await Promise.all([
      apiFetch('/api/directions'),
      apiFetch('/api/works/approved'),
    ]);
    setDirections(dirs || []);
    setApprovedWorks(appr || []);
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await reloadData();
      } catch (ex) {
        if (!cancelled) setErr(formatApiError(ex.body || ex));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const worksAfterYear = useMemo(() => {
    if (activeYear === 'all') return approvedWorks;
    return approvedWorks.filter((w) => workYear(w) === activeYear);
  }, [approvedWorks, activeYear]);

  const yearOptions = useMemo(() => {
    const ys = new Set();
    for (const w of approvedWorks) {
      const y = workYear(w);
      if (y != null) ys.add(y);
    }
    return [...ys].sort((a, b) => b - a);
  }, [approvedWorks]);

  const countsBySectionCode = useMemo(() => {
    const map = new Map();
    for (const s of CONFERENCE_SECTIONS) {
      const dir = resolveDirection(directions, s);
      if (!dir) {
        map.set(s.code, 0);
        continue;
      }
      const n = worksAfterYear.filter((w) => String(w.direction?.id) === String(dir.id)).length;
      map.set(s.code, n);
    }
    return map;
  }, [directions, worksAfterYear]);

  const activeCatalogSection = useMemo(
    () => CONFERENCE_SECTIONS.find((s) => s.code === activeSectionCode) ?? null,
    [activeSectionCode]
  );

  const dir = useMemo(
    () => (activeCatalogSection ? resolveDirection(directions, activeCatalogSection) : null),
    [directions, activeCatalogSection]
  );

  const worksHere = useMemo(() => {
    if (!dir) return [];
    return worksAfterYear.filter((w) => String(w.direction?.id) === String(dir.id));
  }, [worksAfterYear, dir]);

  return (
    <section className="readings-page">
      <div className="card">
        <h2>Секции и работы</h2>
        <p className="hint">
          Слева выберите секцию. Справа укажите год и посмотрите одобренные работы или подайте материал в выбранную
          секцию.
        </p>
        {err && <div className="err">{err}</div>}
      </div>

      {!err && (
        <div className="readings-layout">
          <aside className="readings-sidebar card">
            <h3 className="readings-sidebar-title">Секции</h3>
            {CONFERENCE_SECTIONS.map((s) => (
              <button
                key={s.code}
                type="button"
                className={`readings-nav-item ${activeSectionCode === s.code ? 'active' : ''}`}
                onClick={() => setActiveSectionCode(s.code)}
                title={s.title}
              >
                <span className="readings-nav-label">{s.title}</span>
                <span className="badge">{countsBySectionCode.get(s.code) ?? 0}</span>
              </button>
            ))}
          </aside>

          <div className="readings-content card readings-main-detail">
            {activeCatalogSection ? (
              <>
                <h3 className="readings-content-title">{activeCatalogSection.title}</h3>

                <div className="readings-toolbar">
                  <div className="readings-toolbar-item">
                    <label htmlFor="readings-year">Год</label>
                    <select
                      id="readings-year"
                      value={activeYear === 'all' ? 'all' : String(activeYear)}
                      onChange={(e) => {
                        const v = e.target.value;
                        setActiveYear(v === 'all' ? 'all' : Number(v));
                      }}
                    >
                      <option value="all">Все годы</option>
                      {yearOptions.map((y) => (
                        <option key={y} value={String(y)}>
                          {y}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {!dir && (
                  <p className="hint">
                    В базе нет записи для секции «{activeCatalogSection.title}». Обратитесь к администратору или
                    проверьте миграции базы данных.
                  </p>
                )}

                {dir && (
                  <div className="readings-detail-stack">
                    <section className="readings-submit-block" aria-labelledby="readings-submit-heading">
                      <h4 id="readings-submit-heading" className="readings-detail-heading">
                        Подача работы
                      </h4>
                      <ReadingSubmissionForm direction={dir} onSubmitted={() => reloadData()} />
                    </section>

                    <section className="readings-detail-panel" aria-labelledby="readings-approved-heading">
                      <h4 id="readings-approved-heading" className="readings-detail-heading">
                        Одобренные работы ({worksHere.length})
                      </h4>
                      {!worksHere.length ? (
                        <p className="hint">За выбранный период одобренных работ нет.</p>
                      ) : (
                        <div className="readings-approved-wrap">
                          <table className="readings-approved-table">
                            <thead>
                              <tr>
                                <th>Название</th>
                                <th>Авторы</th>
                                <th>Вуз</th>
                                <th>Город</th>
                              </tr>
                            </thead>
                            <tbody>
                              {worksHere.map((w) => (
                                <tr key={w.id}>
                                  <td>{w.title}</td>
                                  <td>{formatAuthorsCell(w)}</td>
                                  <td>{w.university?.trim() || '—'}</td>
                                  <td>{w.city?.trim() || '—'}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </section>
                  </div>
                )}
              </>
            ) : (
              <p>Нет настроенных секций.</p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
