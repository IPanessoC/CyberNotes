export function pageBackground(root, gsap) {
  const light = root.querySelector('.page-backdrop-light');
  const lines = root.querySelector('.page-backdrop-lines');
  const header = root.querySelector('.header-ambient');
  if (!light || !lines || !header) return;

  const motion = gsap.timeline({ repeat: -1, yoyo: true, defaults: { ease: 'sine.inOut' } });
  motion
    .to(light, { xPercent: 6, yPercent: -6, scale: 1.08, duration: 18 }, 0)
    .to(lines, { x: -24, y: 24, duration: 18 }, 0)
    .to(header, { xPercent: 10, yPercent: -8, opacity: .8, duration: 18 }, 0);

  const onVisibility = () => motion.paused(root.hidden);
  root.addEventListener('visibilitychange', onVisibility);
  onVisibility();
  return () => root.removeEventListener('visibilitychange', onVisibility);
}
