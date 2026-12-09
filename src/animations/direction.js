export function edgeFromPointer(element, event) {
  const rect = element.getBoundingClientRect();
  const x = (event.clientX - rect.left) / Math.max(rect.width, 1);
  const y = (event.clientY - rect.top) / Math.max(rect.height, 1);
  const edges = [
    { distance: Math.abs(x), origin: 'left center', axis: 'x' },
    { distance: Math.abs(1 - x), origin: 'right center', axis: 'x' },
    { distance: Math.abs(y), origin: 'center top', axis: 'y' },
    { distance: Math.abs(1 - y), origin: 'center bottom', axis: 'y' },
  ];
  const closest = edges.reduce((nearest, edge) => edge.distance < nearest.distance ? edge : nearest);
  return { ...closest, inline: x < .5 ? 'left center' : 'right center' };
}
