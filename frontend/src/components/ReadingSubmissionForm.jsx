import { useState } from 'react';
import { apiFetch, formatApiError } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useAuthModal } from '../context/AuthModalContext.jsx';

export default function ReadingSubmissionForm({ direction, onSubmitted }) {
  const { user, isAuthenticated } = useAuth();
  const { openLogin } = useAuthModal();
  const [title, setTitle] = useState('');
  const [authorsLine, setAuthorsLine] = useState('');
  const [university, setUniversity] = useState('');
  const [city, setCity] = useState('');
  const [annotation, setAnnotation] = useState('');
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!isAuthenticated || user?.role !== 'AUTHOR') {
      openLogin();
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      const work = await apiFetch('/api/works', {
        method: 'POST',
        body: JSON.stringify({
          directionId: direction.id,
          title,
          annotation: annotation.trim() || undefined,
          authorsLine: authorsLine.trim() || undefined,
          university: university.trim() || undefined,
          city: city.trim() || undefined,
        }),
      });
      if (file) {
        const fd = new FormData();
        fd.append('file', file);
        await apiFetch(`/api/works/${work.id}/file`, { method: 'POST', body: fd });
      }
      await apiFetch(`/api/works/${work.id}/submit`, { method: 'POST' });
      setFeedback('Работа отправлена на проверку рецензенту.');
      setTitle('');
      setAuthorsLine('');
      setUniversity('');
      setCity('');
      setAnnotation('');
      setFile(null);
      onSubmitted?.();
    } catch (ex) {
      setFeedback(formatApiError(ex.body || ex));
    } finally {
      setBusy(false);
    }
  }

  if (!isAuthenticated || user?.role !== 'AUTHOR') {
    return (
      <div className="readings-detail-panel readings-detail-panel-muted">
        <p className="readings-detail-lead">
          Чтобы подать работу в секцию «{direction.name}», войдите как автор.
        </p>
        <button type="button" className="btn btn-primary" onClick={openLogin}>
          Войти
        </button>
      </div>
    );
  }

  return (
    <div className="readings-detail-panel">
      <h4 className="readings-detail-heading">Новая работа в секции «{direction.name}»</h4>
      <p className="hint readings-detail-hint mono">
        Код секции: {direction.code || '—'} · одна работа автора на секцию.
      </p>
      <form className="readings-submit-form" onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor={`rs-title-${direction.id}`}>Название работы</label>
          <input
            id={`rs-title-${direction.id}`}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            maxLength={500}
            disabled={busy}
          />
        </div>
        <div className="field">
          <label htmlFor={`rs-authors-${direction.id}`}>Авторы</label>
          <textarea
            id={`rs-authors-${direction.id}`}
            value={authorsLine}
            onChange={(e) => setAuthorsLine(e.target.value)}
            placeholder="ФИО нескольких авторов через запятую или с новой строки"
            rows={3}
            disabled={busy}
          />
        </div>
        <div className="row readings-submit-row">
          <div className="field" style={{ flex: '1 1 200px' }}>
            <label htmlFor={`rs-vuz-${direction.id}`}>Вуз</label>
            <input
              id={`rs-vuz-${direction.id}`}
              value={university}
              onChange={(e) => setUniversity(e.target.value)}
              maxLength={500}
              disabled={busy}
            />
          </div>
          <div className="field" style={{ flex: '1 1 140px' }}>
            <label htmlFor={`rs-city-${direction.id}`}>Город</label>
            <input
              id={`rs-city-${direction.id}`}
              value={city}
              onChange={(e) => setCity(e.target.value)}
              maxLength={200}
              disabled={busy}
            />
          </div>
        </div>
        <div className="field">
          <label htmlFor={`rs-ann-${direction.id}`}>Аннотация (необязательно)</label>
          <textarea
            id={`rs-ann-${direction.id}`}
            value={annotation}
            onChange={(e) => setAnnotation(e.target.value)}
            rows={3}
            disabled={busy}
          />
        </div>
        <div className="field">
          <label htmlFor={`rs-file-${direction.id}`}>Файл работы (PDF)</label>
          <input
            id={`rs-file-${direction.id}`}
            type="file"
            accept=".pdf,application/pdf"
            required
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            disabled={busy}
          />
        </div>
        {feedback && <div className={feedback.includes('отправлена') ? 'ok' : 'err'}>{feedback}</div>}
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? 'Отправка…' : 'Отправить на проверку'}
        </button>
      </form>
    </div>
  );
}
