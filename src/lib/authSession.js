export const SESSION_KEY = 'kolfe_pro_student_session';
export const SESSION_CHANGED_EVENT = 'kolfe-session-changed';

function dispatchSessionChanged() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(SESSION_CHANGED_EVENT));
}

export function readStoredSession() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export function saveStoredSession(session) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    dispatchSessionChanged();
  } catch {
    // Ignore storage quota or privacy-mode errors.
  }
}

export function clearStoredSession() {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(SESSION_KEY);
    dispatchSessionChanged();
  } catch {
    // Ignore storage errors.
  }
}

export async function verifySessionWithServer(session, { signal } = {}) {
  const email = String(session?.account?.email || '').trim().toLowerCase();
  const accountId = session?.account?.id ?? null;

  if (!email) {
    return {
      state: 'invalid',
      status: 'missing',
      message: 'Please log in with your professional account to continue.',
    };
  }

  try {
    const response = await fetch('/api/pro-account', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
      signal,
      body: JSON.stringify({
        action: 'verify',
        accountId,
        email,
      }),
    });

    const data = await response.json().catch(() => null);

    if (!response.ok || !data) {
      return {
        state: 'error',
        message: data?.error || 'Unable to verify your account right now. Please try again.',
      };
    }

    if (!data.accessActive) {
      return {
        state: 'invalid',
        status: data.status || 'inactive',
        message: data.message || 'Your account is not active. Please contact 0947257165.',
      };
    }

    return {
      state: 'active',
      account: data.account || session.account,
      subscription: data.subscription || null,
    };
  } catch (err) {
    if (err?.name === 'AbortError') {
      return { state: 'aborted' };
    }
    return {
      state: 'error',
      message: 'Network error while verifying your account. Please check your connection and try again.',
    };
  }
}
