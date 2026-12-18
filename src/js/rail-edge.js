// For phones whose camera sits at the top in their natural portrait
// orientation. The return value describes the navigation side, not a
// measurement of hardware or permission to reduce a safe inset.
function degrees(angle) {
  return Number.isFinite(angle) ? ((angle % 360) + 360) % 360 : null;
}

const fallback = Object.freeze({ edge: null, source: null });

function readings(view, allowTab) {
  const landscape = view?.matchMedia?.('(orientation: landscape)');
  const installed = view?.matchMedia?.('(display-mode: standalone)');

  function read() {
    if (!landscape?.matches) return fallback;
    // Safari can retain both old angles after a half turn in a tab.
    // A hint is for placement only. Keep both hardware insets intact.
    const standalone = installed?.matches || view.navigator?.standalone === true;
    if (!standalone && !allowTab) return fallback;
    const modern = degrees(view.screen?.orientation?.angle);
    const legacy = degrees(view.orientation);
    if (modern !== null && legacy !== null && modern !== legacy) return fallback;
    const angle = modern ?? legacy;
    if (angle !== 90 && angle !== 270) return fallback;
    return Object.freeze({
      edge: angle === 90 ? 'right' : 'left',
      source: standalone ? 'installed' : 'tab',
    });
  }

  return { read, landscape, installed };
}

/** Return the physical rail edge, or null to keep the normal layout. */
export function resolveRailEdge(view = globalThis.window) {
  return readings(view, false).read().edge;
}

/** Report once on mount, then only on an edge change. Returns a cleanup function. */
export function subscribeRailEdge(listener, view = globalThis.window) {
  return subscribe(({ edge }) => listener(edge), view, false);
}

/** A tab placement hint can be stale. Never use it to tighten safe margins. */
export function resolveRailPlacement(view = globalThis.window) {
  return readings(view, true).read();
}

/** Report placement and its source, including switches at the same angle. */
export function subscribeRailPlacement(listener, view = globalThis.window) {
  return subscribe(listener, view, true);
}

function subscribe(listener, view, allowTab) {
  const { read, landscape, installed } = readings(view, allowTab);
  let current = read();
  listener(current);
  const cleanup = [];

  function update() {
    const next = read();
    if (next.edge === current.edge && next.source === current.source) return;
    current = next;
    listener(next);
  }

  function watch(target, type) {
    if (target?.addEventListener) {
      target.addEventListener(type, update);
      cleanup.push(() => target.removeEventListener(type, update));
    } else if (type === 'change' && target?.addListener) {
      target.addListener(update);
      cleanup.push(() => target.removeListener(update));
    }
  }

  // A direct flip can leave both dimensions unchanged. A resize can also
  // arrive before WebKit updates the media queries. Recheck on restoration.
  watch(landscape, 'change');
  watch(installed, 'change');
  watch(view?.screen?.orientation, 'change');
  watch(view, 'orientationchange');
  watch(view, 'resize');
  watch(view, 'pageshow');

  return () => {
    for (const remove of cleanup) remove();
    cleanup.length = 0;
  };
}
