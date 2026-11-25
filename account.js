document.addEventListener('DOMContentLoaded', () => {
  const backend = window.SumeBackend;
  const access = document.getElementById('account-access');
  const session = document.getElementById('account-session');
  const emailDisplay = document.getElementById('account-email');
  const message = document.getElementById('account-message');
  const modes = [...access.querySelectorAll('[data-account-mode]')];
  const forms = {
    register: document.getElementById('account-register'),
    login: document.getElementById('account-login'),
  };
  let busy = false;

  function setMessage(key) {
    message.hidden = !key;
    if (key) {
      message.dataset.i18n = key;
      message.textContent = translate(key);
    } else {
      delete message.dataset.i18n;
      message.textContent = '';
    }
  }

  function renderSession() {
    const email = backend.getRiderSession();
    access.hidden = Boolean(email);
    session.hidden = !email;
    emailDisplay.textContent = email || '';
  }

  for (const button of modes) {
    button.addEventListener('click', () => {
      if (busy) return;
      const mode = button.dataset.accountMode;
      for (const item of modes) {
        const active = item === button;
        item.setAttribute('aria-pressed', String(active));
        item.classList.toggle('button-accent', active);
        item.classList.toggle('button-secondary', !active);
      }
      for (const [id, form] of Object.entries(forms)) {
        form.hidden = id !== mode;
        form.elements.password.value = '';
      }
      setMessage();
    });
  }

  for (const [mode, form] of Object.entries(forms)) {
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (busy) return;
      const fields = new FormData(form);
      const email = String(fields.get('email')).trim().toLowerCase();
      const password = String(fields.get('password'));
      const submit = form.querySelector('[type="submit"]');
      busy = submit.disabled = true;
      setMessage();

      try {
        if (mode === 'login') {
          if (backend.authenticateAdmin(email, password)) {
            backend.setAdminSession(true);
            window.location.assign('admin.html');
            return;
          }
          if (!(await backend.authenticateRider(email, password))) {
            setMessage('account.invalid');
            return;
          }
        } else if (!(await backend.registerRider(email, password))) {
          setMessage('account.unavailable');
          return;
        }

        backend.setRiderSession(email);
        form.reset();
        renderSession();
        document.getElementById('account-logout').focus();
      } catch {
        setMessage('account.storageError');
      } finally {
        busy = submit.disabled = false;
      }
    });
  }

  document.getElementById('account-logout').addEventListener('click', () => {
    backend.setRiderSession(null);
    renderSession();
    modes.find((button) => button.getAttribute('aria-pressed') === 'true')?.focus();
  });

  renderSession();
});
