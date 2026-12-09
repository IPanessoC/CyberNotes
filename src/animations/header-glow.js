export function headerGlow(root, gsap) {
  const header = root.querySelector('.site-header');
  if (!header) return () => {};
  const listeners = new AbortController();
  const glow = document.createElement('span');
  glow.className = 'header-glow';
  glow.setAttribute('aria-hidden', 'true');
  header.prepend(glow);
  gsap.set(glow, { xPercent: -50, yPercent: -50, opacity: 0 });
  const x = gsap.quickTo(glow, 'x', { duration: .55, ease: 'power3.out' });
  const y = gsap.quickTo(glow, 'y', { duration: .55, ease: 'power3.out' });
  const move = event => {
    const rect = header.getBoundingClientRect();
    x(event.clientX - rect.left);
    y(event.clientY - rect.top);
  };
  header.addEventListener('pointerenter', event => {
    if (event.pointerType === 'touch') return;
    const rect = header.getBoundingClientRect();
    gsap.set(glow, { x: event.clientX - rect.left, y: event.clientY - rect.top });
    gsap.to(glow, { opacity: 1, duration: .24, overwrite: 'auto' });
  }, { signal: listeners.signal });
  header.addEventListener('pointermove', event => {
    if (event.pointerType !== 'touch') move(event);
  }, { signal: listeners.signal, passive: true });
  header.addEventListener('pointerleave', () => gsap.to(glow, { opacity: 0, duration: .35, overwrite: 'auto' }), { signal: listeners.signal });
  return () => {
    listeners.abort();
    x.tween.kill();
    y.tween.kill();
    gsap.killTweensOf(glow);
    glow.remove();
  };
}
