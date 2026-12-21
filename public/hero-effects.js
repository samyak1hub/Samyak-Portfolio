/* Pointer-driven layered depth. No WebGL, external assets or continuous frame loop. */
(() => {
  const scene = document.querySelector('.journey-scene');
  if (!scene || !window.matchMedia) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = matchMedia('(hover: hover) and (pointer: fine)');
  let frame = 0;
  let x = 0;
  let y = 0;
  const reset = () => {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    for (const property of ['--near-x', '--near-y', '--far-x', '--far-y']) {
      scene.style.removeProperty(property);
    }
  };
  scene.addEventListener('pointermove', event => {
    if (motion.matches || !pointer.matches || event.pointerType === 'touch') return;
    const rect = scene.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    x = Math.max(-1, Math.min(1, 2 * (event.clientX - rect.left) / rect.width - 1));
    y = Math.max(-1, Math.min(1, 2 * (event.clientY - rect.top) / rect.height - 1));
    if (!frame) frame = requestAnimationFrame(() => {
      frame = 0;
      scene.style.setProperty('--near-x', `${x * 15}px`);
      scene.style.setProperty('--near-y', `${y * 7}px`);
      scene.style.setProperty('--far-x', `${-x * 6}px`);
      scene.style.setProperty('--far-y', `${-y * 3}px`);
    });
  }, { passive: true });
  scene.addEventListener('pointerleave', reset);
  scene.addEventListener('pointercancel', reset);
  document.addEventListener('visibilitychange', reset);
  motion.addEventListener?.('change', reset);
  pointer.addEventListener?.('change', reset);
})();
