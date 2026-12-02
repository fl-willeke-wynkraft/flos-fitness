(() => {
  const AUTH_KEY = 'flos-fitness-auth-v1';
  const EXPECTED_HASH = 'REMOVED_LEGACY_HASH';
  const overlay = document.querySelector('#loginOverlay');
  const form = document.querySelector('#loginForm');
  const userInput = document.querySelector('#loginUser');
  const passwordInput = document.querySelector('#loginPassword');
  const errorBox = document.querySelector('#loginError');
  const logoutButton = document.querySelector('#logoutButton');

  async function sha256(value) {
    const bytes = new TextEncoder().encode(value);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, '0')).join('');
  }

  function syncViewport() {
    if (!document.body.classList.contains('auth-locked')) return;
    const viewport = window.visualViewport;
    document.documentElement.style.setProperty('--login-vh', (viewport?.height || window.innerHeight) + 'px');
    document.documentElement.style.setProperty('--login-top', (viewport?.offsetTop || 0) + 'px');
  }
  function setAppHidden(locked) {
    document.documentElement.classList.toggle('auth-locked', locked);
    document.body.classList.toggle('auth-locked', locked);
    document.querySelectorAll('body > header, body > main, #motivationModal').forEach(el => { el.inert = locked; });
    if (overlay) {
      overlay.hidden = !locked;
      overlay.classList.toggle('is-hidden', !locked);
      overlay.style.display = locked ? 'grid' : 'none';
    }
    if (locked) { window.scrollTo(0, 0); syncViewport(); }
    else { document.documentElement.style.removeProperty('--login-vh'); document.documentElement.style.removeProperty('--login-top'); }
    document.dispatchEvent(new CustomEvent('fitness:authchange', {detail:{locked}}));
  }
  function lock() { setAppHidden(true); }
  function unlock() {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    setAppHidden(false);
    window.scrollTo(0,0);
  }
  window.visualViewport?.addEventListener('resize', syncViewport);
  window.visualViewport?.addEventListener('scroll', syncViewport);
  window.addEventListener('resize', syncViewport);

  function isAuthenticated() {
    return localStorage.getItem(AUTH_KEY) === 'ok';
  }

  if (isAuthenticated()) unlock(); else lock();

  if (form) {
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const user = (userInput?.value || '').trim();
      const password = passwordInput?.value || '';
      const hash = await sha256(`${user}:${password}`);
      if (hash === EXPECTED_HASH) {
        localStorage.setItem(AUTH_KEY, 'ok');
        if (passwordInput) passwordInput.value = '';
        if (errorBox) errorBox.textContent = '';
        unlock();
        return;
      }
      if (errorBox) errorBox.textContent = 'Login falsch. Versuch es nochmal.';
      if (passwordInput) passwordInput.value = '';
    });
  }

  if (logoutButton) {
    logoutButton.addEventListener('click', () => {
      localStorage.removeItem(AUTH_KEY);
      lock();
    });
  }
})();
