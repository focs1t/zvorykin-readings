import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiFetch, downloadWorkFile, formatApiError } from '../api.js';
import WorkPdfViewer from '../components/WorkPdfViewer.jsx';
import { WORK_STATUS_RU } from '../data/workStatusLabels.js';

function statusClass(status) {
  if (status === 'APPROVED') return 'approved';
  if (status === 'REJECTED') return 'rejected';
  if (status === 'REVISION_REQUIRED') return 'revision';
  if (status === 'UNDER_REVIEW') return 'review';
  if (status === 'SUBMITTED') return 'submitted';
  return 'default';
}

function formatAuthorShort(u) {
  if (!u) return '';
  const fi = u.firstName ? `${u.firstName[0]}.` : '';
  const mi = u.middleName ? `${u.middleName[0]}.` : '';
  return [u.lastName, `${fi}${mi}`.trim()].filter(Boolean).join(' ').trim();
}

function normalizeNameToInitials(s) {
  return String(s || '')
    .replace(/\s+/g, ' ')
    .replace(/[^\p{L}\s.]/gu, '')
    .trim()
    .toLowerCase();
}

function parseLastAndInitials(s) {
  const n = normalizeNameToInitials(s);
  if (!n) return null;
  const parts = n.split(' ').filter(Boolean);
  if (!parts.length) return null;
  const last = parts[0] || '';
  const rest = parts.slice(1).join('');
  const letters = rest.replace(/[^a-zа-яё]/giu, '');
  const first = letters[0] || '';
  const middle = letters[1] || '';
  if (!last || !first) return null;
  return { last, first, middle };
}

function samePersonByInitials(a, b) {
  const pa = parseLastAndInitials(a);
  const pb = parseLastAndInitials(b);
  if (!pa || !pb) return false;
  if (pa.last !== pb.last) return false;
  if (pa.first !== pb.first) return false;
  // Если в одной строке нет отчества (только "М."), считаем совпадением с "М.А."
  if (!pa.middle || !pb.middle) return true;
  return pa.middle === pb.middle;
}

function formatAuthorsList(work) {
  const primary = formatAuthorShort(work?.author);
  const extra = String(work?.authorsLine || '')
    .split(/[\n,;·]+/g)
    .map((s) => s.trim())
    .filter(Boolean);

  const list = [];
  if (primary) list.push(primary);
  for (const v of extra) {
    if (!v) continue;
    if (primary && samePersonByInitials(primary, v)) continue;
    list.push(v);
  }
  return list;
}

export default function AdminWorkDetail() {
  const { workId } = useParams();
  const [work, setWork] = useState(null);
  const [err, setErr] = useState('');
  const [fileErr, setFileErr] = useState('');
  const [showPdf, setShowPdf] = useState(false);

  useEffect(() => {
    let c = false;
    (async () => {
      try {
        const w = await apiFetch(`/api/works/${workId}`);
        if (!c) setWork(w);
      } catch (ex) {
        if (!c) setErr(formatApiError(ex.body || ex));
      }
    })();
    return () => {
      c = true;
    };
  }, [workId]);

  const title = useMemo(() => work?.title || `Работа #${workId}`, [work, workId]);

  return (
    <div>
      <div className="author-back-row">
        <Link className="author-back-link" to="/admin">
          ← Админка
        </Link>
      </div>

      <div className="card">
        <h2>{title}</h2>
        {err && <div className="err">{err}</div>}
        {work && (
          <>
            <p className="hint" style={{ marginTop: 12 }}>
              <strong>Статус:</strong>{' '}
              <span className={`work-status-pill work-status-pill--${statusClass(work.status)}`}>
                {WORK_STATUS_RU[work.status] || work.status}
              </span>
            </p>
            <p className="hint">
              <strong>Секция:</strong> {work.direction?.name || '—'}
            </p>
            <p className="hint">
              <strong>Авторы:</strong> {formatAuthorsList(work).join(', ') || '—'}
            </p>
            <p className="hint">
              <strong>Вуз:</strong> {work.university?.trim() || '—'} · <strong>Город:</strong> {work.city?.trim() || '—'}
            </p>
            <div className="row" style={{ marginTop: 10 }}>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!work.originalFilename}
                onClick={() =>
                  downloadWorkFile(work.id, work.originalFilename).catch((e) =>
                    setFileErr(e?.message || 'Не удалось скачать файл'),
                  )
                }
              >
                Скачать PDF
              </button>
              {!work.originalFilename && (
                <span className="hint" style={{ margin: 0 }}>
                  Файл не загружен
                </span>
              )}
            </div>
            {fileErr && <div className="err">{fileErr}</div>}
          </>
        )}
      </div>

      {work && (
        <div className="card">
          <h3>Просмотр</h3>
          <div className="row" style={{ marginTop: 10 }}>
            <button
              type="button"
              className="btn btn-primary"
              disabled={!work.originalFilename}
              onClick={() => setShowPdf((v) => !v)}
            >
              {showPdf ? 'Скрыть PDF' : 'Показать PDF'}
            </button>
            {!work.originalFilename && (
              <span className="hint" style={{ margin: 0 }}>
                Файл не загружен
              </span>
            )}
          </div>
          {showPdf && (
            <div style={{ marginTop: 12 }}>
              <WorkPdfViewer workId={work.id} onLoadError={(m) => setFileErr(m)} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

