const ROOT = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';
function getToken() {
  return sessionStorage.getItem('resynqToken') || localStorage.getItem('resynqToken') ||
    localStorage.getItem('token') || sessionStorage.getItem('token') || '';
}
export function buildQuery(values = {}) {
  const q = new URLSearchParams();
  Object.entries(values).forEach(([k, v]) => { if (v != null && v !== '' && v !== 'all') q.set(k, String(v)); });
  return q.toString() ? `?${q}` : '';
}
export async function adminApi(path, { body, method = 'GET', signal } = {}) {
  const token = getToken();
  const response = await fetch(`${ROOT}/api/admin${path}`, {
    method, signal,
    headers: { Authorization: `Bearer ${token}`, ...(body == null ? {} : { 'Content-Type': 'application/json' }) },
    ...(body == null ? {} : { body: JSON.stringify(body) }),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(payload.message || `Admin request failed (${response.status}).`);
    err.status = response.status; throw err;
  }
  return payload;
}
export async function downloadRecordsCsv(values = {}) {
  const response = await fetch(`${ROOT}/api/admin/export/records.csv${buildQuery(values)}`, {
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  if (!response.ok) {
    const p = await response.json().catch(() => ({}));
    throw new Error(p.message || 'Export failed.');
  }
  const url = URL.createObjectURL(await response.blob());
  const anchor = document.createElement('a');
  anchor.href = url; anchor.download = 'resynq-admin-records.csv';
  document.body.appendChild(anchor); anchor.click(); anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
