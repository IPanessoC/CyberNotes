import { edgeFromPointer } from './direction.js';

const links = [
  '.navigation a', '.text-link', '.country-recent a', '.story h3 a', '.compact-story h3 a',
  '.lead-story h3 a', '.edition-links a', '.digest a', '.desk h2 a', '.source-name', '.source-card h3 a',
].join(', ');

export function directionalUnderline(root, gsap) {
  const listeners = new AbortController();
  const layers = [];
  for (const link of root.querySelectorAll(links)) {
    const line = document.createElement('span');
    line.className = 'direction-underline';
    line.setAttribute('aria-hidden', 'true');
    link.classList.add('has-direction-underline');
    const marker = link.querySelector('[data-underline-target]') ?? link;
    marker.append(line);
    layers.push({ link, line });
    link.addEventListener('pointerenter', event => {
      if (event.pointerType === 'touch') return;
      const { inline } = edgeFromPointer(link, event);
      gsap.fromTo(line, { scaleX: 0, transformOrigin: inline }, { scaleX: 1, duration: .24, ease: 'power2.out', overwrite: true });
    }, { signal: listeners.signal });
    link.addEventListener('pointerleave', event => {
      if (event.pointerType === 'touch') return;
      const { inline } = edgeFromPointer(link, event);
      gsap.to(line, { scaleX: 0, transformOrigin: inline, duration: .18, ease: 'power2.in', overwrite: true });
    }, { signal: listeners.signal });
  }
  return () => {
    listeners.abort();
    for (const { link, line } of layers) {
      gsap.killTweensOf(line);
      line.remove();
      link.classList.remove('has-direction-underline');
    }
  };
}
