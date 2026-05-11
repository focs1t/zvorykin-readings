const BASE = import.meta.env.VITE_API_BASE ?? '';

/** Полный URL к API (учитывает `VITE_API_BASE` в проде). */
export function buildApiUrl(path) {
  const p = path.startsWith('/') ? path : `/${path}`;
  return `${BASE}${p}`;
}

export function getStoredToken() {
  return localStorage.getItem('zv_token');
}

export function setStoredAuth(token, user) {
  if (token) localStorage.setItem('zv_token', token);
  else localStorage.removeItem('zv_token');
  if (user) localStorage.setItem('zv_user', JSON.stringify(user));
  else localStorage.removeItem('zv_user');
}

export function getStoredUser() {
  const raw = localStorage.getItem('zv_user');
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function formatApiError(err) {
  if (err == null) return 'Неизвестная ошибка';
  if (err.body) return formatApiError(err.body);
  if (typeof err === 'string') return err;
  if (err.message && typeof err.message === 'string') return err.message;
  if (err.fieldErrors && typeof err.fieldErrors === 'object') {
    return Object.entries(err.fieldErrors)
      .map(([k, v]) => `${k}: ${v}`)
      .join('\n');
  }
  try {
    return JSON.stringify(err);
  } catch {
    return String(err);
  }
}

/**
 * @param {string} path — путь от корня, например /api/auth/login
 * @param {RequestInit} options
 */
export async function apiFetch(path, options = {}) {
  const headers = new Headers(options.headers || {});

  if (options.body != null && !(options.body instanceof FormData)) {
    if (!headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
  }

  const token = getStoredToken();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const url = path.startsWith('http') ? path : `${BASE}${path}`;
  const res = await fetch(url, { ...options, headers });

  if (res.status === 204) {
    return null;
  }

  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }

  if (!res.ok) {
    let msg = `HTTP ${res.status}`;
    if (data) {
      if (data.message) msg = data.message;
      else if (data.fieldErrors) {
        msg = Object.entries(data.fieldErrors)
          .map(([k, v]) => `${k}: ${v}`)
          .join('; ');
      } else if (data.error) msg = data.error;
    }
    const error = new Error(msg);
    error.status = res.status;
    error.body = data;
    throw error;
  }

  return data;
}

/**
 * Загрузка файла работы с авторизацией (для просмотра в браузере).
 * @param {number|string} workId
 * @returns {Promise<Blob>}
 */
export async function fetchWorkFileBlob(workId) {
  const token = getStoredToken();
  const headers = new Headers();
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const url = `${BASE}/api/works/${workId}/download`;
  const res = await fetch(url, { headers });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `HTTP ${res.status}`);
  }
  return res.blob();
}

export async function fetchPublicWorkFileBlob(workId) {
  const url = `${BASE}/api/works/public/${workId}/download`;
  const res = await fetch(url);
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `HTTP ${res.status}`);
  }
  return res.blob();
}

/**
 * Сборник одобренных PDF по секции и году (публичный endpoint).
 * @returns {Promise<Blob>}
 */
export async function fetchApprovedBundleBlob(year, directionId, { inline = true } = {}) {
  const params = new URLSearchParams({
    year: String(year),
    directionId: String(directionId),
  });
  if (inline) params.set('inline', 'true');
  const url = `${BASE}/api/works/approved/bundle?${params}`;
  const headers = new Headers();
  const token = getStoredToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  const res = await fetch(url, { headers });
  if (!res.ok) {
    const text = await res.text();
    let msg = text || `HTTP ${res.status}`;
    try {
      const j = JSON.parse(text);
      if (j?.message) msg = j.message;
    } catch {
      /* не JSON */
    }
    throw new Error(msg);
  }
  return res.blob();
}

export async function downloadPublicWorkFile(workId, suggestedName) {
  const url = `${BASE}/api/works/public/${workId}/download`;
  const res = await fetch(url);
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `HTTP ${res.status}`);
  }
  const blob = await res.blob();
  const cd = res.headers.get('Content-Disposition');
  let name = suggestedName || 'work-file';
  if (cd) {
    const m = cd.match(/filename="?([^";]+)"?/i);
    if (m) name = m[1];
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

export async function downloadWorkFile(workId, suggestedName) {
  const token = getStoredToken();
  const headers = new Headers();
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const url = `${BASE}/api/works/${workId}/download`;
  const res = await fetch(url, { headers });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `HTTP ${res.status}`);
  }
  const blob = await res.blob();
  const cd = res.headers.get('Content-Disposition');
  let name = suggestedName || 'work-file';
  if (cd) {
    const m = cd.match(/filename="?([^";]+)"?/i);
    if (m) name = m[1];
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}
