import { accountRequest, accountError } from './account-api.js';
import { passwordHint, passwordValid } from './password-policy.js';

const fragment = new URLSearchParams(location.hash.slice(1));
const type = fragment.get('type');
let token = fragment.get('token_hash');
history.replaceState(null, '', location.pathname);
const info = document.getElementById('account-link-status');
const verify = document.getElementById('account-link-verify');
const reset = document.getElementById('account-link-reset');
const submit = reset.querySelector('[type=submit]');
document.getElementById('reset-password-hint').textContent = passwordHint;
reset.elements.password.addEventListener('input', () => reset.elements.password.setCustomValidity(''));

try {
  const { stage } = await accountRequest('session');
  if (token && type === 'email') verify.hidden = false;
  else if ((token && type === 'recovery') || stage === 'recovery') {
    reset.hidden = false;
    submit.disabled = false;
  } else info.textContent = 'Open your verification or password reset email to continue.';
} catch (error) {
  info.textContent = accountError(error);
}

verify.addEventListener('click', async () => {
  verify.disabled = true;
  try {
    await accountRequest('verify_email', { token });
    token = null;
    verify.hidden = true;
    info.textContent = 'Email verified. You can now sign in.';
  } catch (error) {
    info.textContent = accountError(error);
  } finally {
    verify.disabled = false;
  }
});

reset.addEventListener('submit', async (event) => {
  event.preventDefault();
  const password = reset.elements.password.value;
  if (!passwordValid(password)) {
    reset.elements.password.setCustomValidity(passwordHint);
    reset.elements.password.reportValidity();
    return;
  }
  submit.disabled = true;
  reset.reset();
  try {
    if (token) {
      await accountRequest('verify_recovery', { token });
      token = null;
    }
    await accountRequest('reset_password', { password });
    reset.hidden = true;
    info.textContent = 'Password changed. Sign in with your new password.';
  } catch (error) {
    info.textContent = accountError(error);
  } finally {
    submit.disabled = false;
  }
});
