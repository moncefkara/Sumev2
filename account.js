import { accountRequest, accountError, getAccountSession } from './account-api.js';
import { purgeLegacySumeStorage } from './dev/legacy-storage-cleanup.mjs';
import { passwordHint, passwordValid } from './password-policy.js';

const byId = (id) => document.getElementById(id);
const sections = {
  signed_out: byId('account-access'),
  active: byId('account-session'),
  mfa: byId('account-mfa'),
};
const notice = byId('account-notice');
const message = byId('account-message');
const forms = {
  register: byId('account-register'),
  login: byId('account-login'),
  recover: byId('account-recover'),
  staff_mfa: sections.mfa.querySelector('form'),
  change_password: byId('account-change-password').querySelector('form'),
  delete_account: byId('account-delete').querySelector('form'),
};
const modes = [...sections.signed_out.querySelectorAll('[data-account-mode]')];
const staff = byId('account-staff');
const reauth = byId('account-password-reauth');
let ready = false;
let busy = false;

function say(text = '') {
  message.hidden = !text;
  message.textContent = text;
}

function render({ stage, email, role }) {
  for (const [key, section] of Object.entries(sections)) section.hidden = stage !== key;
  byId('account-email').textContent = email || '';
  staff.hidden = !['owner', 'admin'].includes(role);
  byId('account-profile-link').hidden = role !== 'rider';
  if (stage === 'active' && ['#account-change-password', '#account-delete'].includes(location.hash)) {
    const section = document.querySelector(location.hash);
    section.open = true;
    section.scrollIntoView();
  }
  if (stage === 'recovery') location.replace('account-link.html');
}

function available() {
  for (const form of Object.values(forms)) form.querySelector('[type=submit]').disabled = busy || !ready;
}

async function run(operation) {
  if (!ready || busy) return;
  busy = true;
  available();
  say();
  try {
    await operation();
  } catch (error) {
    if (error.message === 'reauth_needed') reauth.hidden = false;
    say(accountError(error));
  } finally {
    busy = false;
    available();
  }
}

function showMode(selected) {
  for (const [mode, form] of Object.entries(forms)) {
    if (!['register', 'login', 'recover'].includes(mode)) continue;
    form.hidden = mode !== selected;
    if (form.elements.password) form.elements.password.value = '';
  }
  for (const button of modes) {
    const active = button.dataset.accountMode === selected;
    button.setAttribute('aria-pressed', String(active));
    button.classList.toggle('button-accent', active);
    button.classList.toggle('button-secondary', !active);
  }
  say();
}

for (const button of modes) button.addEventListener('click', () => { if (!busy) showMode(button.dataset.accountMode); });
byId('account-recover-toggle').addEventListener('click', () => { if (!busy) showMode('recover'); });

for (const [action, form] of Object.entries(forms)) {
  if (['register', 'change_password'].includes(action)) {
    form.elements.password.addEventListener('input', () => form.elements.password.setCustomValidity(''));
  }
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!ready || busy) return;
    const values = Object.fromEntries(new FormData(form));
    if (['register', 'change_password'].includes(action) && !passwordValid(values.password)) {
      form.elements.password.setCustomValidity(passwordHint);
      form.elements.password.reportValidity();
      return;
    }
    if (action === 'change_password') {
      if (!values.nonce) delete values.nonce;
      form.elements.current_password.value = '';
    }
    if (action === 'delete_account') {
      if (!confirm('Permanently delete your SUME account? This cannot be undone.')) return;
      values.confirm = values.confirm === 'on';
    }
    if (form.elements.password) form.elements.password.value = '';
    void run(async () => {
      const result = await accountRequest(action, values);
      form.reset();
      if (result.accepted) {
        say(action === 'recover' ? 'If the account can be recovered, you will receive an email.'
          : 'Check your email for the verification link.');
      } else {
        if (result.deleted) byId('account-delete').open = false;
        if (result.changed) {
          byId('account-change-password').open = false;
          reauth.hidden = true;
        }
        const current = await getAccountSession();
        if (['login', 'staff_mfa'].includes(action)
            && ['/staff-access.html#admin', '/staff-access.html#owner'].includes(current.destination)) {
          location.assign(current.destination);
          return;
        }
        render(current);
        if (result.deleted) say('Your account was deleted.');
        if (result.changed) {
          showMode('login');
          say('Password changed. Sign in with your new password.');
        }
      }
    });
  });
}

for (const hint of document.querySelectorAll('[data-password-hint]')) hint.textContent = passwordHint;
byId('account-send-reauth').addEventListener('click', () => void run(async () => {
  await accountRequest('password_reauthenticate', {});
  say('Check your email for a verification code.');
  forms.change_password.elements.nonce.focus();
}));

for (const id of ['account-logout', 'account-mfa-cancel']) {
  byId(id).addEventListener('click', () => void run(async () => render(await accountRequest('logout', {}))));
}
staff.addEventListener('click', () => void run(async () => {
  const current = await getAccountSession();
  if (['/staff-access.html#admin', '/staff-access.html#owner'].includes(current.destination)) {
    location.assign(current.destination);
  } else render(current);
}));

byId('account-cleanup').addEventListener('click', () => {
  if (!confirm('Remove old SUME credentials, surveys, suggestions, and contact data from this browser? Theme and language will be kept.')) return;
  const result = purgeLegacySumeStorage({ includePrototypeData: true });
  say(result.ok ? 'Legacy browser data was cleared.' : 'Some browser storage could not be cleared.');
});

const requestedMode = new URLSearchParams(location.search).get('mode');
if (['login', 'recover'].includes(requestedMode)) showMode(requestedMode);

document.addEventListener('sume:session', ({ detail }) => {
  if (ready && !busy) render(detail);
});

try {
  render(await getAccountSession());
  ready = true;
  available();
} catch (error) {
  notice.textContent = accountError(error);
}
