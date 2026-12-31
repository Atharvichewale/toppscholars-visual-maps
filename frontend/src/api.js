const KEY = 'teacher-key';
export const teacherKey = {
  get: () => sessionStorage.getItem(KEY) || '',
  set: (value) => sessionStorage.setItem(KEY, value),
  clear: () => sessionStorage.removeItem(KEY),
};

async function call(path, { method = 'GET', body } = {}) {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  // Header values must be plain ASCII, so an odd key is encoded and simply will not match.
  if (path.startsWith('/teacher')) headers['X-Teacher-Key'] = encodeURI(teacherKey.get());
  let res;
  try {
    res = await fetch('/api' + path, { method, headers, body: body && JSON.stringify(body) });
  } catch {
    throw new Error('The server could not be reached. Check your connection and try again.');
  }
  const data = await res.json().catch(() => null);
  if (res.ok) return data;
  const detail = data?.detail;
  const error = new Error(typeof detail === 'string' ? detail : 'Something in the form is missing or too long.');
  error.status = res.status;
  throw error;
}

const at = (id) => '/teacher/chapters/' + encodeURIComponent(id);
export const api = {
  chapters: () => call('/chapters'),
  map: (id) => call(`/chapters/${encodeURIComponent(id)}/map`),
  teacherChapters: () => call('/teacher/chapters'),
  teacherChapter: (id) => call(at(id)),
  create: (body) => call('/teacher/chapters', { method: 'POST', body }),
  update: (id, body) => call(at(id), { method: 'PUT', body }),
  draft: (id, mode) => call(at(id) + '/draft', { method: 'POST', body: { mode } }),
  saveDraft: (id, body) => call(at(id) + '/draft', { method: 'PUT', body }),
  approve: (id) => call(at(id) + '/approve', { method: 'POST' }),
};
