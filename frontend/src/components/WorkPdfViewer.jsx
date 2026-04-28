import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import { fetchPublicWorkFileBlob, fetchWorkFileBlob } from '../api.js';

import 'react-pdf/dist/esm/Page/TextLayer.css';
import 'react-pdf/dist/esm/Page/AnnotationLayer.css';

import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
pdfjs.GlobalWorkerOptions.workerSrc = pdfWorker;

const PAGE_WIDTH = 620;

function clamp01(x) {
  return Math.max(0, Math.min(1, x));
}

function findPageNumberFromNode(shell, node) {
  let el = node?.nodeType === Node.TEXT_NODE ? node.parentElement : node;
  while (el && el !== shell) {
    const p = el.dataset?.pageNumber;
    if (p != null) return parseInt(p, 10);
    el = el.parentElement;
  }
  return null;
}

function mergeRangeToRelativeRect(range, pageEl) {
  const pr = pageEl.getBoundingClientRect();
  if (pr.width < 1 || pr.height < 1) return null;
  const rects = range.getClientRects();
  if (!rects?.length) return null;
  let minL = Infinity;
  let minT = Infinity;
  let maxR = -Infinity;
  let maxB = -Infinity;
  for (let i = 0; i < rects.length; i++) {
    const r = rects[i];
    if (r.width < 1 && r.height < 1) continue;
    minL = Math.min(minL, r.left);
    minT = Math.min(minT, r.top);
    maxR = Math.max(maxR, r.right);
    maxB = Math.max(maxB, r.bottom);
  }
  if (minL === Infinity) return null;
  const left = clamp01((minL - pr.left) / pr.width);
  const top = clamp01((minT - pr.top) / pr.height);
  const width = clamp01((maxR - minL) / pr.width);
  const height = clamp01((maxB - minT) / pr.height);
  return { left, top, width, height };
}

/**
 * Просмотр PDF; тезис — через контекстное меню (как у браузера) → диалог с замечанием.
 * ref.focusAnchor({ page, rect }) — прокрутка и подсветка фрагмента.
 */
const WorkPdfViewer = forwardRef(function WorkPdfViewer(
  { workId, allowThesisFromSelection = false, onAddThesis, onLoadError, publicMode = false },
  ref
) {
  const shellRef = useRef(null);
  const pageWrapRefs = useRef({});
  const highlightTimerRef = useRef(null);
  const [fileUrl, setFileUrl] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [numPages, setNumPages] = useState(0);
  const [contextMenu, setContextMenu] = useState(null);
  const [thesisModal, setThesisModal] = useState(null);
  const [reviewerNoteDraft, setReviewerNoteDraft] = useState('');
  const [highlight, setHighlight] = useState(null);

  const clearHighlightSoon = useCallback(() => {
    if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    highlightTimerRef.current = setTimeout(() => setHighlight(null), 3200);
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      focusAnchor: ({ page, rect }) => {
        const wrap = pageWrapRefs.current[page];
        if (wrap) {
          wrap.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        if (rect && typeof rect.left === 'number') {
          setHighlight({ page, rect });
          clearHighlightSoon();
        } else {
          setHighlight(null);
        }
      },
    }),
    [clearHighlightSoon]
  );

  useEffect(() => {
    let url = null;
    let cancelled = false;
    (async () => {
      try {
        const blob = publicMode ? await fetchPublicWorkFileBlob(workId) : await fetchWorkFileBlob(workId);
        if (cancelled) return;
        url = URL.createObjectURL(blob);
        setFileUrl(url);
        setLoadError(null);
      } catch (e) {
        if (!cancelled) {
          const msg = e?.message || 'Не удалось загрузить файл';
          setLoadError(msg);
          onLoadError?.(msg);
        }
      }
    })();
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    };
  }, [workId]);

  const closeContextMenu = useCallback(() => setContextMenu(null), []);

  const handleContextMenu = useCallback(
    (e) => {
      if (!allowThesisFromSelection) return;
      const sel = window.getSelection();
      const text = sel?.toString()?.replace(/\s+/g, ' ')?.trim();
      if (!text || text.length < 2) return;
      const root = shellRef.current;
      if (!root || !sel.anchorNode || !root.contains(sel.anchorNode)) return;
      let range;
      try {
        range = sel.getRangeAt(0);
      } catch {
        return;
      }
      const pageNum = findPageNumberFromNode(root, sel.anchorNode);
      if (pageNum == null) return;
      const pageEl = pageWrapRefs.current[pageNum];
      if (!pageEl) return;
      const rel = mergeRangeToRelativeRect(range, pageEl);
      e.preventDefault();
      e.stopPropagation();
      setContextMenu({
        x: e.clientX,
        y: e.clientY,
        pending: { text, page: pageNum, rect: rel },
      });
    },
    [allowThesisFromSelection]
  );

  useEffect(() => {
    if (!contextMenu) return undefined;
    const close = () => closeContextMenu();
    const onKey = (ev) => {
      if (ev.key === 'Escape') close();
    };
    const t = window.setTimeout(() => {
      document.addEventListener('mousedown', close);
      document.addEventListener('scroll', close, true);
      document.addEventListener('keydown', onKey);
    }, 0);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener('mousedown', close);
      document.removeEventListener('scroll', close, true);
      document.removeEventListener('keydown', onKey);
    };
  }, [contextMenu, closeContextMenu]);

  const openThesisModal = useCallback(() => {
    if (!contextMenu?.pending) return;
    setThesisModal(contextMenu.pending);
    setReviewerNoteDraft('');
    closeContextMenu();
  }, [contextMenu, closeContextMenu]);

  const confirmThesisModal = useCallback(() => {
    if (!thesisModal || !onAddThesis) return;
    const rectStr =
      thesisModal.rect != null ? JSON.stringify(thesisModal.rect) : null;
    onAddThesis({
      content: thesisModal.text,
      reviewerNote: reviewerNoteDraft.trim() || undefined,
      sourcePage: thesisModal.page,
      sourceRect: rectStr || undefined,
    });
    window.getSelection()?.removeAllRanges?.();
    setThesisModal(null);
    setReviewerNoteDraft('');
  }, [thesisModal, reviewerNoteDraft, onAddThesis]);

  const onDocumentLoadSuccess = useCallback(({ numPages: n }) => {
    setNumPages(n);
    setLoadError(null);
  }, []);

  const onDocumentLoadError = useCallback(
    (err) => {
      const msg = err?.message || 'Ошибка PDF';
      setLoadError(msg);
      onLoadError?.(msg);
    },
    [onLoadError]
  );

  useEffect(() => {
    if (!thesisModal) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setThesisModal(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [thesisModal]);

  const menuStyle = contextMenu
    ? {
        position: 'fixed',
        left: Math.min(contextMenu.x, window.innerWidth - 200),
        top: Math.min(contextMenu.y, window.innerHeight - 48),
        zIndex: 1000,
      }
    : null;

  if (loadError && !fileUrl) {
    return <p className="err">{loadError}</p>;
  }

  return (
    <div className="pdf-viewer-outer">
      <p className="hint pdf-viewer-hint">
        {allowThesisFromSelection ? (
          <>
            Выделите текст и нажмите <strong>правую кнопку мыши</strong> — в меню выберите «Добавить тезис…»,
            затем при необходимости укажите замечание.
          </>
        ) : (
          <>{publicMode ? 'Просмотр PDF.' : 'Просмотр в браузере. Добавление тезисов доступно только рецензенту.'}</>
        )}
      </p>
      <div
        ref={shellRef}
        className="pdf-viewer-shell"
        onContextMenu={handleContextMenu}
        role="presentation"
      >
        {fileUrl && (
          <Document
            file={fileUrl}
            onLoadSuccess={onDocumentLoadSuccess}
            onLoadError={onDocumentLoadError}
            loading={<p className="mono">Загрузка PDF…</p>}
          >
            {Array.from({ length: numPages }, (_, i) => {
              const n = i + 1;
              return (
                <div
                  key={n}
                  className="pdf-page-wrap"
                  data-page-number={n}
                  ref={(el) => {
                    if (el) pageWrapRefs.current[n] = el;
                    else delete pageWrapRefs.current[n];
                  }}
                >
                  <Page
                    pageNumber={n}
                    width={PAGE_WIDTH}
                    renderTextLayer
                    renderAnnotationLayer
                  />
                  {highlight?.page === n && highlight.rect && (
                    <div
                      className="pdf-highlight-flash"
                      style={{
                        left: `${highlight.rect.left * 100}%`,
                        top: `${highlight.rect.top * 100}%`,
                        width: `${highlight.rect.width * 100}%`,
                        height: `${highlight.rect.height * 100}%`,
                      }}
                      aria-hidden
                    />
                  )}
                </div>
              );
            })}
          </Document>
        )}
      </div>

      {contextMenu && allowThesisFromSelection && (
        <div
          className="native-context-menu"
          style={menuStyle}
          role="menu"
          onMouseDown={(e) => e.stopPropagation()}
        >
          <button type="button" role="menuitem" className="native-context-menu-item" onClick={openThesisModal}>
            Добавить тезис…
          </button>
        </div>
      )}

      {thesisModal && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="thesis-modal-title"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setThesisModal(null);
          }}
        >
          <div className="modal-panel" onMouseDown={(e) => e.stopPropagation()}>
            <h4 id="thesis-modal-title" style={{ marginTop: 0 }}>
              Новый тезис
            </h4>
            <label className="field-label">Фрагмент из работы</label>
            <blockquote className="thesis-quote-preview">{thesisModal.text}</blockquote>
            <label className="field-label" htmlFor="reviewer-note-input">
              Замечание (в чём ошибка){' '}
              <span className="mono" style={{ fontWeight: 400 }}>
                — необязательно
              </span>
            </label>
            <textarea
              id="reviewer-note-input"
              className="modal-textarea"
              rows={4}
              placeholder="Например: неточная формулировка, проверьте ссылку на источник…"
              value={reviewerNoteDraft}
              onChange={(e) => setReviewerNoteDraft(e.target.value)}
            />
            <div className="modal-actions">
              <button type="button" className="btn" onClick={() => setThesisModal(null)}>
                Отмена
              </button>
              <button type="button" className="btn btn-primary" onClick={confirmThesisModal}>
                Сохранить тезис
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});

export default WorkPdfViewer;
