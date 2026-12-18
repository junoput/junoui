// A file preview uses the normal layout and both insets. Installed pages
// cache the optional module with the rest of the starter for offline use.
(() => {
  const frame = document.querySelector('[data-juno-auto-rail]');
  if (!frame || location.protocol === 'file:') return;

  function mark(name, value) {
    if (value === frame.getAttribute(name)) return;
    if (value) frame.setAttribute(name, value);
    else frame.removeAttribute(name);
  }

  function place({ edge, source }) {
    if (!frame.hasAttribute('data-juno-auto-rail')) return;
    mark('data-juno-rail-source', source);
    mark('data-juno-rail-edge', edge);
  }

  import('../../dist/js/rail-edge.js').then(({ subscribeRailEdge, subscribeRailPlacement }) => {
    if (frame.dataset.junoAutoRail === 'placement') subscribeRailPlacement(place);
    else subscribeRailEdge((edge) => place({ edge, source: edge ? 'installed' : null }));
  });
})();
