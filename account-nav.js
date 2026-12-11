import { accountRequest, getAccountSession } from './account-api.js';

const root = document.querySelector('[data-account-disclosure]');
if (root) {
  const trigger = root.querySelector('[data-account-trigger]');
  const panel = root.querySelector('[data-account-panel]');
  const logout = root.querySelector('[data-nav-logout]');
  const error = root.querySelector('[data-nav-error]');
  const links = [...document.querySelectorAll('[data-session-link]')];
  const loading = root.querySelector('[data-session-loading]');
  const copy = {
    en: ['Sign Up', 'Account'], fr: ['Créer un compte', 'Compte'], ar: ['إنشاء حساب', 'الحساب'],
  };
  let stage = 'loading';

  function labels() {
    const [signUp, account] = copy[document.documentElement.lang] || copy.en;
    for (const link of links) link.textContent = stage === 'signed_out' ? signUp : account;
  }

  function setOpen(open, returnFocus = false) {
    trigger.setAttribute('aria-expanded', String(open));
    panel.hidden = !open;
    if (returnFocus) trigger.focus();
  }

  function render(session) {
    stage = session?.stage || 'unavailable';
    const active = stage === 'active';
    const focusWasInMenu = root.contains(document.activeElement) && !active;
    if (!active) setOpen(false);
    loading.hidden = stage !== 'loading';
    trigger.hidden = !active;
    for (const link of links) link.hidden = active || stage === 'loading';
    for (const link of panel.querySelectorAll('[data-rider-link]')) link.hidden = session?.role !== 'rider';
    labels();
    if (focusWasInMenu) links.find((link) => link.getClientRects().length)?.focus();
  }

  trigger.addEventListener('click', () => setOpen(panel.hidden));
  root.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || panel.hidden) return;
    event.stopPropagation();
    setOpen(false, true);
  });
  root.addEventListener('focusout', (event) => {
    if (!root.contains(event.relatedTarget) && !logout.disabled) setOpen(false);
  });
  document.addEventListener('click', (event) => {
    if (!root.contains(event.target)) setOpen(false);
  });
  logout.addEventListener('click', async () => {
    error.hidden = true;
    logout.disabled = true;
    try {
      await accountRequest('logout', {});
      if (['account', 'me', 'staff-access'].includes(document.body.dataset.page)) location.assign('account.html?mode=login');
    } catch {
      error.hidden = false;
      logout.disabled = false;
      if (!panel.hidden) logout.focus();
    } finally {
      logout.disabled = false;
    }
  });

  document.addEventListener('sume:session', ({ detail }) => render(detail));
  new MutationObserver(labels).observe(document.documentElement, { attributeFilter: ['lang'] });
  const check = () => getAccountSession().catch(() => render(null));
  document.addEventListener('sume:session-changed', () => void check());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void check();
  });
  window.addEventListener('pageshow', (event) => { if (event.persisted) void check(); });
  void check();
}
