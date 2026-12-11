let csrfToken = null;

async function readResponse(response) {
  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json') ? await response.json() : await response.text();
  if (!response.ok) {
    const error = new Error(typeof payload === 'object' ? payload.error || payload.detail || 'Request failed.' : payload || 'Request failed.');
    error.status = response.status;
    throw error;
  }
  return payload;
}

export async function ensureCsrf() {
  const response = await fetch('/api/auth/csrf', { credentials: 'same-origin' });
  const payload = await readResponse(response);
  csrfToken = payload.token;
  return csrfToken;
}

export async function api(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const headers = new Headers(options.headers || {});
  const isForm = options.body instanceof FormData;
  if (options.body && !isForm && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    if (!csrfToken) await ensureCsrf();
    headers.set('X-XSRF-TOKEN', csrfToken);
  }
  const response = await fetch(`/api${path}`, {
    ...options,
    method,
    headers,
    credentials: 'same-origin',
  });
  return readResponse(response);
}

export function taskSocket(taskId) {
  const scheme = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return new WebSocket(`${scheme}//${window.location.host}/ws/tasks/${encodeURIComponent(taskId)}`);
}
