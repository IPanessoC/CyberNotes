import { edgeFromPointer } from './direction.js';

const buttons = [
  '.pill-link', '.language-switch', '.theme-switch', '.top-search button',
  '.archive-filters button', '.archive-topics a', '.active-filters a',
  '.advanced-filters summary', '.dates summary', '.pagination a',
].join(', ');

export function directionalFill(root, gsap) {
  const listeners = new AbortController();
  const layers = [];
  for (const button of root.querySelectorAll(buttons)) {
    const layer = document.createElement('span');
    layer.className = 'action-fill';
    layer.setAttribute('aria-hidden', 'true');
    button.classList.add('has-action-fill');
    button.prepend(layer);
    layers.push({ button, layer });

    const collapse = event => {
      const { axis, origin } = edgeFromPointer(button, event);
      return { scaleX: axis === 'x' ? 0 : 1, scaleY: axis === 'y' ? 0 : 1, transformOrigin: origin };
    };
    button.addEventListener('pointerenter', event => {
      if (event.pointerType === 'touch') return;
      gsap.fromTo(layer, collapse(event), { scaleX: 1, scaleY: 1, duration: .28, ease: 'power2.out', overwrite: true });
    }, { signal: listeners.signal });
    button.addEventListener('pointerleave', event => {
      if (event.pointerType === 'touch') return;
      gsap.to(layer, { ...collapse(event), duration: .22, ease: 'power2.inOut', overwrite: true });
    }, { signal: listeners.signal });
  }
  return () => {
    listeners.abort();
    for (const { button, layer } of layers) {
      gsap.killTweensOf(layer);
      layer.remove();
      button.classList.remove('has-action-fill');
    }
  };
}
