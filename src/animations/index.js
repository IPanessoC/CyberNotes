import { gsap } from 'gsap';
import { directionalFill } from './directional-fill.js';
import { directionalUnderline } from './directional-underline.js';
import { headerGlow } from './header-glow.js';
import { pageBackground } from './page-background.js';

const media = gsap.matchMedia();
media.add('(prefers-reduced-motion: no-preference)', () => pageBackground(document, gsap));
media.add('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
  const cleanupHeader = headerGlow(document, gsap);
  let clearControls;
  const bindControls = () => {
    clearControls?.();
    const cleanupFill = directionalFill(document, gsap);
    const cleanupUnderline = directionalUnderline(document, gsap);
    clearControls = () => { cleanupFill(); cleanupUnderline(); };
  };
  bindControls();
  document.addEventListener('diario:archive-rendered', bindControls);
  return () => {
    document.removeEventListener('diario:archive-rendered', bindControls);
    clearControls();
    cleanupHeader();
  };
});
