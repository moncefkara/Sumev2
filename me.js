import { accountRequest, getAccountSession } from './account-api.js';

const byId = (id) => document.getElementById(`me-${id}`);
const form = byId('form');
const nameField = form.elements.displayName;
const edit = byId('edit');
const name = byId('name');
const profileStatus = byId('profile-status');
const logoutStatus = byId('logout-status');
const root = document.documentElement;
let displayName = '';
let generation = 0;

function message(node, key) {
  node.hidden = !key;
  if (!key) delete node.dataset.i18n;
  if (key) document.dispatchEvent(new CustomEvent('sume:account-copy', { detail: { node, key } }));
}

function setState(state) {
  for (const item of ['loading', 'active', 'gate', 'unavailable']) byId(item).hidden = item !== state;
  if (state !== 'active') {
    displayName = '';
    name.textContent = '';
    byId('email').textContent = '';
    edit.disabled = true;
    edit.hidden = false;
    form.hidden = true;
    nameField.value = '';
  }
}

function renderName(value) {
  displayName = value;
  name.textContent = value;
  message(name, value ? '' : 'me.noName');
  name.hidden = false;
}

async function refresh() {
  const attempt = ++generation;
  setState('loading');
  try {
    const session = await getAccountSession();
    if (attempt !== generation) return;
    if ((session.stage === 'active' && session.role !== 'rider') || ['mfa', 'recovery'].includes(session.stage)) {
      location.replace('account.html');
      return;
    }
    if (session.stage !== 'active') return setState('gate');
    byId('email').textContent = session.email;
    setState('active');
    try {
      const profile = await accountRequest('profile');
      if (attempt !== generation) return;
      renderName(profile.displayName);
      edit.disabled = false;
      message(profileStatus);
      if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
    } catch (error) {
      if (attempt !== generation) return;
      if (error.message === 'signed_out') setState('gate');
      else message(profileStatus, 'me.unavailable');
    }
  } catch {
    if (attempt === generation) setState('unavailable');
  }
}

edit.addEventListener('click', () => {
  message(profileStatus);
  form.hidden = false;
  edit.hidden = true;
  nameField.value = displayName;
  nameField.focus();
});

function closeForm() {
  form.hidden = true;
  edit.hidden = false;
  edit.focus();
}

byId('cancel').addEventListener('click', closeForm);
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const save = byId('save');
  if (save.disabled) return;
  const attempt = generation;
  const value = nameField.value.trim();
  if (!value || [...value].length > 80) return message(profileStatus, 'me.invalidName');
  save.disabled = true;
  byId('cancel').disabled = true;
  nameField.readOnly = true;
  message(profileStatus);
  try {
    const profile = await accountRequest('save_profile', { displayName: value });
    if (attempt !== generation) return;
    renderName(profile.displayName);
    closeForm();
    message(profileStatus, 'me.saved');
  } catch (error) {
    if (attempt !== generation) return;
    if (error.message === 'signed_out') setState('gate');
    else message(profileStatus, error.message === 'invalid_profile_name' ? 'me.invalidName' : 'me.failed');
  } finally {
    save.disabled = false;
    byId('cancel').disabled = false;
    nameField.readOnly = false;
  }
});

byId('logout').addEventListener('click', async (event) => {
  const button = event.currentTarget;
  button.disabled = true;
  try {
    await accountRequest('logout', {});
    location.assign('account.html?mode=login');
  } catch {
    message(logoutStatus, 'me.failed');
  } finally {
    button.disabled = false;
  }
});

function syncPreferences() {
  byId('language').value = root.dataset.languagePreference || 'system';
  byId('theme').value = root.dataset.themePreference || 'dark';
}

for (const key of ['language', 'theme']) {
  byId(key).addEventListener('change', (event) => {
    document.dispatchEvent(new CustomEvent('sume:preferences', { detail: { [key]: event.currentTarget.value } }));
  });
}
new MutationObserver(syncPreferences).observe(root, { attributeFilter: ['data-language-preference', 'data-theme-preference'] });
syncPreferences();
document.addEventListener('sume:session', ({ detail }) => {
  if (detail.stage === 'signed_out' && !byId('active').hidden) {
    generation++;
    setState('gate');
  }
});
byId('retry').addEventListener('click', () => void refresh());
window.addEventListener('pageshow', (event) => { if (event.persisted) void refresh(); });
document.addEventListener('sume:session-changed', () => void refresh());
void refresh();
