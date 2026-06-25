// ════════════════════════════════════════════════════════════════════════
//  ÉCLATS D'ÉTHER — Amorçage de l'application
// ════════════════════════════════════════════════════════════════════════

document.addEventListener('DOMContentLoaded', () => {
  UI.init();
});

// Enregistrement du service worker (mode hors-ligne / installable).
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {/* hors-ligne ignoré */});
  });
}
