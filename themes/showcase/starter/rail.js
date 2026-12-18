// Optional navigation for a full-screen phone whose camera is at the
// portrait top. Always preserve both hardware insets by default.
(() => {
  const frame = document.querySelector('[data-juno-auto-rail]');
  if (!frame) return;
  const landscape = matchMedia('(orientation: landscape)');
  const installed = matchMedia('(display-mode: standalone)');
  function turn(angle) {
    return Number.isFinite(angle) ? (angle + 360) % 360 : null;
  }
  function railEdge() {
    // Safari can keep the same angle after a half turn in a tab. Never
    // infer a clear edge there, even when a resize event was delivered.
    if (!landscape.matches || !(installed.matches || navigator.standalone === true)) return null;
    const modern = turn(screen.orientation?.angle);
    const legacy = turn(window.orientation);
    if (modern !== null && legacy !== null && modern !== legacy) return null;
    const degrees = modern ?? legacy;
    if (degrees === 90) return 'right';
    if (degrees === 270) return 'left';
    return null;
  }
  function place() {
    if (!frame.hasAttribute('data-juno-auto-rail')) return;
    const edge = railEdge();
    if (edge === frame.getAttribute('data-juno-rail-edge')) return;
    if (edge) frame.setAttribute('data-juno-rail-edge', edge);
    else frame.removeAttribute('data-juno-rail-edge');
  }
  place();
  // A half turn can leave both dimensions unchanged. WebKit can also
  // deliver a resize before the orientation media query updates.
  landscape.addEventListener('change', place);
  installed.addEventListener('change', place);
  screen.orientation?.addEventListener?.('change', place);
  for (const type of ['resize', 'orientationchange', 'pageshow'])
    window.addEventListener(type, place);
})();
