import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch, formatApiError } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useAuthModal } from '../context/AuthModalContext.jsx';

export default function ReadingSubmissionForm({
  direction,
  onSubmitted,
  submissionAllowed = true,
  closedMessage = '',
  existingWork = null,
}) {
  const { user, isAuthenticated } = useAuth();
  const { openLogin } = useAuthModal();
  const [title, setTitle] = useState('');
  const [coauthorInputs, setCoauthorInputs] = useState(['']);
  const [coauthorModalOpen, setCoauthorModalOpen] = useState(false);
  const [activeCoauthorIdx, setActiveCoauthorIdx] = useState(0);
  const [coauthorSearchQuery, setCoauthorSearchQuery] = useState('');
  const [coauthorOptions, setCoauthorOptions] = useState([]);
  const [coauthorBusy, setCoauthorBusy] = useState(false);
  const [university, setUniversity] = useState('');
  const [city, setCity] = useState('');
  const [annotation, setAnnotation] = useState('');
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const selfAuthorLabel = useMemo(() => {
    if (!user) return '';
    const fi = user.firstName ? `${user.firstName[0]}.` : '';
    const mi = user.middleName ? `${user.middleName[0]}.` : '';
    return [user.lastName, `${fi}${mi}`.trim()].filter(Boolean).join(' ').trim();
  }, [user]);

  function formatShortName(u) {
    const fi = u?.firstName ? `${u.firstName[0]}.` : '';
    const mi = u?.middleName ? `${u.middleName[0]}.` : '';
    return [u?.lastName, `${fi}${mi}`.trim()].filter(Boolean).join(' ');
  }

  function setCoauthorInputAt(index, value) {
    setCoauthorInputs((prev) => prev.map((v, i) => (i === index ? value : v)));
  }

  function removeCoauthorAt(index) {
    setCoauthorInputs((prev) => {
      if (prev.length <= 1) return [''];
      const out = prev.filter((_, i) => i !== index);
      return out.length ? out : [''];
    });
  }

  function addCoauthorField() {
    setCoauthorInputs((prev) => [...prev, '']);
  }

  async function searchCoauthors() {
    const q = coauthorSearchQuery.trim();
    if (q.length < 2) {
      setCoauthorOptions([]);
      return;
    }
    setCoauthorBusy(true);
    try {
      const list = await apiFetch(`/api/works/coauthors/search?q=${encodeURIComponent(q)}`);
      setCoauthorOptions(list || []);
    } catch {
      setCoauthorOptions([]);
    } finally {
      setCoauthorBusy(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!isAuthenticated || user?.role !== 'AUTHOR') {
      openLogin();
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      if (!selfAuthorLabel) {
        setFeedback('Укажите хотя бы одного автора.');
        return;
      }
      const normalizedCoauthors = coauthorInputs.map((x) => x.trim()).filter(Boolean);
      const normalizedAuthors = [selfAuthorLabel, ...normalizedCoauthors];
      if (!file) {
        setFeedback('Перед отправкой необходимо выбрать файл работы (PDF).');
        return;
      }
      const fd = new FormData();
      fd.append('directionId', String(direction.id));
      fd.append('title', title);
      if (annotation.trim()) fd.append('annotation', annotation.trim());
      if (normalizedAuthors.length) fd.append('authorsLine', normalizedAuthors.join('\n'));
      if (university.trim()) fd.append('university', university.trim());
      if (city.trim()) fd.append('city', city.trim());
      fd.append('file', file);

      await apiFetch('/api/works/submit-new', {
        method: 'POST',
        body: fd,
      });
      setFeedback('Работа отправлена на проверку рецензенту.');
      setTitle('');
      setCoauthorInputs(['']);
      setCoauthorSearchQuery('');
      setCoauthorOptions([]);
      setCoauthorModalOpen(false);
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

  if (!submissionAllowed) {
    return (
      <div className="readings-detail-panel readings-detail-panel-muted">
        <p className="readings-detail-lead">{closedMessage || 'Подача работ по расписанию сейчас недоступна.'}</p>
      </div>
    );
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

  if (existingWork) {
    return (
      <div className="readings-detail-panel readings-detail-panel-muted">
        <p className="readings-detail-lead">
          В этой секции у вас уже есть работа: <strong>{existingWork.title}</strong>.
        </p>
        <p className="hint">
          Новую работу загрузить нельзя.{' '}
          <Link to={`/author/works/${existingWork.id}`}>Перейти к своей работе</Link>.
        </p>
      </div>
    );
  }

  return (
    <div className="readings-detail-panel">
      <h4 className="readings-detail-heading">Новая работа в секции «{direction.name}»</h4>
      <p className="hint readings-detail-hint">Одна работа автора на секцию.</p>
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
          <label>Авторы</label>
          <div className="author-row" style={{ marginTop: 0 }}>
            <div className="coauthor-input-wrap">
              <input value={selfAuthorLabel} placeholder="Автор" disabled readOnly className="author-self-input" />
            </div>
          </div>
          {coauthorInputs.map((val, idx) => (
            <div className="author-row" style={{ marginTop: idx === 0 ? 8 : 8 }} key={`author-${idx}`}>
              <div className="coauthor-input-wrap">
                <input
                  value={val}
                  onChange={(e) => setCoauthorInputAt(idx, e.target.value)}
                  placeholder="Соавтор: Фамилия И.О."
                  disabled={busy}
                />
                <button
                  type="button"
                  className="coauthor-search-btn"
                  title="Поиск автора"
                  aria-label="Поиск автора"
                  onClick={() => {
                    setActiveCoauthorIdx(idx);
                    setCoauthorModalOpen(true);
                  }}
                  disabled={busy}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
                    <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.8" />
                    <path d="M16 16l4.25 4.25" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                  </svg>
                </button>
              </div>
              {idx === coauthorInputs.length - 1 && (
                <button type="button" className="btn author-action-btn author-add-btn" onClick={addCoauthorField} disabled={busy} title="Добавить автора">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden>
                    <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                </button>
              )}
              {coauthorInputs.length > 1 && (
                <button
                  type="button"
                  className="btn author-action-btn author-remove-btn"
                  onClick={() => removeCoauthorAt(idx)}
                  disabled={busy}
                  title="Удалить автора"
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden>
                    <path d="M4 7h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                    <path d="M9 7V5h6v2M8 7l.6 11.1c.03.55.49.9 1.04.9h4.72c.55 0 1.01-.35 1.04-.9L16 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              )}
            </div>
          ))}
          <div className="hint" style={{ marginTop: 8 }}>
            Автор фиксирован. Для добавления соавтора нажмите «+».
          </div>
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
            className="readings-file-input"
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

      {coauthorModalOpen && (
        <div className="modal-backdrop" onClick={() => setCoauthorModalOpen(false)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <h4 style={{ marginTop: 0 }}>Поиск автора</h4>
            <p className="hint">Введите ФИО или email автора и выберите из списка.</p>
            <div className="row">
              <input
                className="readings-modal-search-input"
                value={coauthorSearchQuery}
                onChange={(e) => setCoauthorSearchQuery(e.target.value)}
                placeholder="Например: Иванов или ivanov@mail.ru"
                autoFocus
              />
              <button type="button" className="btn" onClick={searchCoauthors} disabled={coauthorBusy}>
                {coauthorBusy ? 'Поиск…' : 'Найти'}
              </button>
            </div>
            <div className="coauthor-search-results">
              {!coauthorOptions.length ? (
                <p className="hint" style={{ marginTop: 10 }}>Нет результатов.</p>
              ) : (
                coauthorOptions.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    className="coauthor-result-item"
                    onClick={() => {
                      const v = formatShortName(u);
                      setCoauthorInputAt(activeCoauthorIdx, v);
                      setCoauthorModalOpen(false);
                    }}
                  >
                    {formatShortName(u)} <span className="hint">({u.email})</span>
                  </button>
                ))
              )}
            </div>
            <div className="modal-actions">
              <button type="button" className="btn" onClick={() => setCoauthorModalOpen(false)}>
                Закрыть
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
