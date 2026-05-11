import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiFetch, downloadPublicWorkFile, formatApiError } from '../api.js';
import WorkPdfViewer from '../components/WorkPdfViewer.jsx';

function formatAuthorsLine(work) {
  if (work?.authorsLine?.trim()) return work.authorsLine.trim();
  return '—';
}

export default function WorkPublicDetail() {
  const { workId } = useParams();
  const [work, setWork] = useState(null);
  const [err, setErr] = useState('');
  const [fileErr, setFileErr] = useState('');
  const [showPdf, setShowPdf] = useState(false);

  useEffect(() => {
    let c = false;
    (async () => {
      try {
        const w = await apiFetch(`/api/works/public/${workId}`);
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
      <div className="card">
        <h2>{title}</h2>
        <Link to="/readings">← К каталогу</Link>
        {err && <div className="err">{err}</div>}
        {work && (
          <>
            <p className="hint" style={{ marginTop: 12 }}>
              <strong>Секция:</strong> {work.direction?.name || '—'}
            </p>
            <p className="hint">
              <strong>Авторы:</strong> {formatAuthorsLine(work).split('\n').join(', ')}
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
                  downloadPublicWorkFile(work.id, work.originalFilename)
                    .catch((e) => setFileErr(e?.message || 'Не удалось скачать файл'))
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
              <WorkPdfViewer workId={work.id} publicMode onLoadError={(m) => setFileErr(m)} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

