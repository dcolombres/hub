/**
 * MoroGames — modo de ejecución (web vs portable/USB).
 * Web: http(s). Portable: file:// u origen sin host.
 */
(function (global) {
  function detectMode() {
    try {
      const p = global.location && global.location.protocol;
      if (p === 'http:' || p === 'https:') return 'web';
    } catch (_) { /* ignore */ }
    return 'portable';
  }

  const mode = detectMode();
  global.MOROGAMES_MODE = mode;
  global.MOROGAMES_IS_WEB = mode === 'web';

  /** Aplica data-mode al <html> y oculta nodos .portable-only / .web-only */
  function applyModeToDom(root) {
    const doc = root || (global.document && global.document.documentElement);
    if (!doc) return;
    if (doc.setAttribute) doc.setAttribute('data-morogames-mode', mode);
    const scope = root && root.querySelectorAll ? root : global.document;
    if (!scope) return;
    scope.querySelectorAll('.portable-only').forEach((el) => {
      el.hidden = mode === 'web';
      if (mode === 'web') el.style.display = 'none';
    });
    scope.querySelectorAll('.web-only').forEach((el) => {
      el.hidden = mode !== 'web';
      if (mode !== 'web') el.style.display = 'none';
    });
  }

  global.MoroGamesMode = { mode, isWeb: mode === 'web', applyModeToDom };

  if (global.document) {
    if (global.document.readyState === 'loading') {
      global.document.addEventListener('DOMContentLoaded', () => applyModeToDom());
    } else {
      applyModeToDom();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
