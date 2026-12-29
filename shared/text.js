/**
 * MoroGames — texto seguro para rankings y datos editables.
 */
(function (global) {
  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function setText(el, value) {
    if (el) el.textContent = value == null ? '' : String(value);
  }

  global.MoroGamesText = { escapeHtml, setText };
})(typeof window !== 'undefined' ? window : globalThis);
