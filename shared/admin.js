/**
 * MoroGames — puerta de administración (web pública y USB).
 * La clave viaja en el cliente: es una cortina de uso, no un candado de servidor.
 */
(function (global) {
  const ADMIN_PASS = 'MoroHub.26!';
  const ADMIN_NAMES = ['admin', 'clarigp', 'clari', 'diego', 'moro'];
  const SESSION_KEY = 'morogames_admin_ok';

  function normalize(value) {
    return String(value == null ? '' : value).trim();
  }

  function checkPass(value) {
    return normalize(value) === ADMIN_PASS;
  }

  function isAdminName(name) {
    return ADMIN_NAMES.includes(normalize(name).toLowerCase());
  }

  function unlock() {
    try { global.sessionStorage.setItem(SESSION_KEY, '1'); } catch (_) { /* ignore */ }
  }

  function isUnlocked() {
    try { return global.sessionStorage.getItem(SESSION_KEY) === '1'; } catch (_) { return false; }
  }

  function bindGate(options) {
    const opts = options || {};
    const loginEl = document.getElementById(opts.loginId || 'login-screen');
    const panelEl = document.getElementById(opts.panelId || 'admin-panel');
    const inputEl = document.getElementById(opts.inputId || 'admin-pass');
    const buttonEl = document.getElementById(opts.buttonId || 'login-btn');
    const errorEl = opts.errorId ? document.getElementById(opts.errorId) : null;

    function showPanel() {
      if (loginEl) {
        loginEl.hidden = true;
        loginEl.style.display = 'none';
        loginEl.classList.add('hidden');
      }
      if (panelEl) {
        panelEl.hidden = false;
        panelEl.style.display = opts.panelDisplay || '';
        panelEl.classList.remove('hidden');
      }
      if (typeof opts.onUnlock === 'function') opts.onUnlock();
    }

    function tryUnlock() {
      if (checkPass(inputEl && inputEl.value)) {
        unlock();
        if (errorEl) errorEl.hidden = true;
        showPanel();
      } else if (errorEl) {
        errorEl.hidden = false;
        errorEl.textContent = 'Clave incorrecta';
      } else {
        alert('Clave incorrecta');
      }
    }

    if (isUnlocked()) {
      showPanel();
      return;
    }

    if (buttonEl) buttonEl.addEventListener('click', tryUnlock);
    if (inputEl) {
      inputEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') tryUnlock();
      });
    }
  }

  global.MoroGamesAdmin = {
    ADMIN_NAMES,
    checkPass,
    isAdminName,
    unlock,
    isUnlocked,
    bindGate
  };
})(typeof window !== 'undefined' ? window : globalThis);
