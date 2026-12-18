// Optional starter enhancement for a phone with a camera at the portrait top.
// A half turn can swap the physical edges without changing viewport dimensions.
// Keep the physical insets on both edges, even when the camera side is known.
(() => {
  const frame = document.querySelector('[data-juno-auto-rail]');
  if (!frame) return;
  const landscape = matchMedia('(orientation: landscape)');
  function place() {
    if (!frame.hasAttribute('data-juno-auto-rail')) return;
    const angle = screen.orientation?.angle;
    const degrees = Number.isFinite(angle) ? angle : window.orientation;
    const turn = (degrees + 360) % 360;
    // The observed mapping on a portrait-native iPhone. Leave other
    // orientations at the CSS default, including landscape-native displays.
    const edge =
      landscape.matches && turn === 90
        ? 'right'
        : landscape.matches && turn === 270
          ? 'left'
          : null;
    if (edge === frame.getAttribute('data-juno-rail-edge')) return;
    if (edge) frame.setAttribute('data-juno-rail-edge', edge);
    else frame.removeAttribute('data-juno-rail-edge');
  }
  place();
  // WebKit can deliver resize before the orientation media query updates.
  landscape.addEventListener('change', place);
  screen.orientation?.addEventListener?.('change', place);
  for (const type of ['resize', 'orientationchange', 'pageshow'])
    window.addEventListener(type, place);
})();
