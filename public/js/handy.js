'use strict';
// Handy: Vollbild, Querformat, Pause beim Wegwischen, installierbar
(() => {
  const touch = matchMedia('(pointer: coarse)').matches;
  // Beim Spielstart Vollbild anfordern (iPhone unterstützt das nicht)
  document.addEventListener('click', async e => {
    if (!touch || !e.target.closest('[data-mode], #rtBtn') || document.fullscreenElement) return;
    try { await document.documentElement.requestFullscreen(); await screen.orientation.lock('landscape'); } catch (_) {}
  }, true);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && G && !G.over && !G.paused) document.getElementById('pauseBtn').click();
  });
  // Querformat-Hinweis nur kurz zu Spielbeginn
  let was = false, since = 0;
  setInterval(() => {
    const now = !!(G && !G.over);
    if (now && !was) since = Date.now();
    was = now;
    document.body.classList.toggle('playing', now && Date.now() - since < 5000);
  }, 500);
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
