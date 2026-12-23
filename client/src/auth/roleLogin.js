/**
 * The role is ALWAYS verified with the server after the existing sign-in succeeds.
 * The selected card only expresses which portal the user intended to open.
 *
 * Use from your existing Login.jsx success handler:
 *   await completeResynqSignIn({ loginResponse: data, navigate });
 */
const API_ROOT = import.meta.env?.VITE_API_BASE_URL || 'http://localhost:5000';

export function selectedLoginRole(search = window.location.search) {
  const role = new URLSearchParams(search).get('role');
  return role === 'student' || role === 'admin' ? role : null;
}

export function extractSignInToken(response = {}) {
  return (
    response.token ||
    response.accessToken ||
    response.access_token ||
    response.jwt ||
    response.data?.token ||
    response.data?.accessToken ||
    ''
  );
}

function removeStoredTokens() {
  for (const store of [sessionStorage, localStorage]) {
    store.removeItem('resynqToken');
    store.removeItem('token');
  }
}

/**
 * This function should be called IN PLACE OF the old unconditional navigate('/dashboard')
 * after a successful credential check. Keep your current validation, fetch, and register flow.
 */
export async function completeResynqSignIn({
  loginResponse = {}, navigate, fetcher = fetch, search = window.location.search,
  studentDestination = '/dashboard',
}) {
  const selected = selectedLoginRole(search);
  if (!selected) throw new Error('Please select Student or Administrator before signing in.');
  if (typeof navigate !== 'function') throw new Error('Login navigation is not configured.');

  // Read the new token before clearing stale tokens. Existing login code might
  // already have written it to one of these locations.
  const token = extractSignInToken(loginResponse) ||
    sessionStorage.getItem('resynqToken') || localStorage.getItem('resynqToken') ||
    sessionStorage.getItem('token') || localStorage.getItem('token');
  if (!token) throw new Error('Login response has no session token. Check the existing /api/auth/login response.');

  const reply = await fetcher(`${API_ROOT}/api/auth/role`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await reply.json().catch(() => ({}));
  if (!reply.ok || !data?.user) {
    removeStoredTokens();
    throw new Error(data.message || `Unable to verify login role (${reply.status}).`);
  }

  const actualRole = String(data.user.role || '').trim().toLowerCase();
  if (selected !== actualRole) {
    removeStoredTokens();
    throw new Error(selected === 'admin'
      ? 'This account is registered as a Student. Select Student to sign in.'
      : 'This account is registered as an Administrator. Select Administrator to sign in.');
  }
  if (actualRole === 'admin' && data.user.isVerified !== true) {
    removeStoredTokens();
    throw new Error('Your administrator account has not been verified.');
  }

  // Admin API in v1 first checks sessionStorage.resynqToken, so replace any
  // stale value before navigation. Existing student pages accept this key too.
  removeStoredTokens();
  sessionStorage.setItem('resynqToken', token);
  localStorage.setItem('resynqToken', token);
  localStorage.setItem('resynqUser', JSON.stringify(data.user));

  // Preserve the existing student onboarding route if their school/profile setup is incomplete.
  const destination = actualRole === 'admin' ? '/admin' : studentDestination;
  navigate(destination, { replace: true });
  return { role: actualRole, destination };
}
