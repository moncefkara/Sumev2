import { passwordHint } from './password-policy.js';

let csrf;
let sessionRequest;
let revision = 0;
const sessionChanges = new Set(['login', 'logout', 'staff_mfa', 'verify_recovery', 'reset_password', 'change_password', 'delete_account']);
const sessionChannel = typeof window !== 'undefined' && typeof BroadcastChannel === 'function'
  ? new BroadcastChannel('sume-session') : null;

function invalidateSession() {
  revision++;
  sessionRequest = undefined;
}

sessionChannel?.addEventListener('message', ({ data }) => {
  if (data !== 'session-changed') return;
  invalidateSession();
  document.dispatchEvent(new Event('sume:session-changed'));
});

export function getAccountSession() {
  if (!sessionRequest) {
    const pending = accountRequest('session').finally(() => {
      if (sessionRequest === pending) sessionRequest = undefined;
    });
    sessionRequest = pending;
  }
  return sessionRequest;
}

export async function accountRequest(action, body) {
  const read = body === undefined;
  const startedAt = revision;
  const response = await fetch(`/api/auth?action=${encodeURIComponent(action)}`, {
    method: read ? 'GET' : 'POST',
    credentials: 'same-origin',
    cache: 'no-store',
    redirect: 'error',
    ...(read ? {} : {
      headers: { 'Content-Type': 'application/json', 'X-Sume-CSRF': csrf || '' },
      body: JSON.stringify(body),
    }),
  });
  if (action === 'session' && startedAt !== revision) return getAccountSession();
  const result = await response.json();
  if (action === 'session' && startedAt !== revision) return getAccountSession();
  if (!response.ok) throw new Error(result.error || 'unavailable');
  if (result.csrf) csrf = result.csrf;
  if (sessionChanges.has(action)) {
    invalidateSession();
    sessionChannel?.postMessage('session-changed');
  }
  if (action === 'session' || action === 'logout') {
    document.dispatchEvent(new CustomEvent('sume:session', { detail: result }));
  }
  return result;
}

export function accountError(error) {
  return {
    preview_auth_disabled: 'SUME sign-in is not configured on this preview. Use the local sume-dev site to test your account.',
    invalid_credentials: 'Incorrect email or password, or your email is not verified.',
    invalid_password: `Choose a different password that meets the requirements. ${passwordHint}`,
    current_password: 'Enter your correct current password.',
    reauth_needed: 'Request an email code to verify this password change.',
    invalid_reauth_code: 'The email code was not accepted. Check it or request a new one.',
    invalid_code: 'The authenticator code was not accepted.',
    invalid_link: 'This link is invalid or has expired.',
    mfa_unavailable: 'A verified authenticator is required. Contact your account administrator.',
    try_later: 'Too many attempts. Try again later.',
    retry: 'Another account request is in progress. Try again.',
    csrf: 'This page needs to be refreshed before trying again.',
    last_owner: 'Assign another owner before deleting this account.',
  }[error.message] || 'Account access is unavailable. Try again.';
}
