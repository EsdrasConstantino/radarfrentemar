// Keep the original hero image available; avoid downloading motion for reduced-motion/data-saving users.
(() => {
  const video = document.querySelector('.hero__video');
  const layer = document.querySelector('.hero__video-layer');
  const toggle = document.querySelector('.hero__video-toggle');
  const hero = document.querySelector('.hero');
  if (!video || !layer || !toggle || !hero) return;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const connection = navigator.connection;
  let manuallyPaused = false;
  let visible = true;
  const allowed = () => !reducedMotion.matches && !connection?.saveData && !['slow-2g','2g'].includes(connection?.effectiveType);
  function fallback() { layer.classList.remove('is-playing'); toggle.hidden = true; }
  function label() { toggle.textContent = video.paused ? 'Reproduzir vídeo' : 'Pausar vídeo'; toggle.setAttribute('aria-label', `${toggle.textContent} de abertura`); }
  async function sync() {
    if (!allowed()) { video.pause(); fallback(); return; }
    if (!visible || document.hidden || manuallyPaused) { video.pause(); return; }
    if (!video.hasAttribute('src')) { video.src = video.dataset.src; video.muted = true; }
    try { await video.play(); } catch { fallback(); }
  }
  video.addEventListener('playing', () => { layer.classList.add('is-playing'); toggle.hidden = false; label(); });
  video.addEventListener('pause', label);
  video.addEventListener('error', fallback);
  toggle.addEventListener('click', () => { manuallyPaused = !video.paused; if (manuallyPaused) video.pause(); else sync(); });
  reducedMotion.addEventListener?.('change', sync);
  connection?.addEventListener?.('change', sync);
  document.addEventListener('visibilitychange', sync);
  if ('IntersectionObserver' in window) new IntersectionObserver(entries => { visible = entries[0].isIntersecting; sync(); }, { threshold: 0.1 }).observe(hero);
  else if (document.readyState === 'complete') sync();
  else window.addEventListener('load', sync, { once: true });
})();
