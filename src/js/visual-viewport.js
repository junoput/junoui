// Standalone viewport measurement for an existing shell. Use the document
// element for portals mounted alongside the app. Focus assistance is opt-in.
const bindings = new WeakMap();
const noop = () => {};

function validBounds(height, offsetTop) {
  return Number.isFinite(height) && height > 0 && Number.isFinite(offsetTop);
}

// Only scroll an actual pane inside the binding. scrollIntoView() can also
// move the page, horizontally pan the shell or reposition a sibling portal.
function revealWithin(root, field, top, bottom) {
  const doc = root.ownerDocument;
  for (let pane = field.parentElement; pane && root.contains(pane); pane = pane.parentElement) {
    if (pane === doc.body || pane === doc.documentElement) break;
    if (pane.scrollHeight <= pane.clientHeight) continue;
    const style = doc.defaultView.getComputedStyle(pane);
    if (!['auto', 'scroll', 'overlay'].includes(style.overflowY)) continue;
    const start = pane.getBoundingClientRect().top + pane.clientTop;
    const from = Math.max(start, top);
    const to = Math.min(start + pane.clientHeight, bottom);
    const rect = field.getBoundingClientRect();
    if (to <= from || rect.height > to - from) continue;
    const delta = Math.min(0, rect.top - from) || Math.max(0, rect.bottom - to);
    // Scroll positions can snap to whole pixels. Round away from zero so
    // even a fractional overlap clears the keyboard or the top of the pane.
    if (delta) {
      const distance = delta < 0 ? Math.floor(delta) : Math.ceil(delta);
      pane.scrollBy({ top: distance, behavior: 'instant' });
    }
  }
}

function observe(root, view, viewport) {
  const style = root.style;
  // Save the consumer's inline value on first use. Don't overwrite a later
  // change by the host when a subscriber leaves or the page starts zooming.
  function property(name) {
    let last;
    let previous;
    let priority;
    return (value) => {
      if (last === value) return;
      const current = style.getPropertyValue(name);
      const important = style.getPropertyPriority(name);
      if (last === undefined || current !== last || important) {
        previous = current;
        priority = important;
      }
      if (value === undefined) {
        if (current === last && !important && (current !== previous || priority)) {
          if (previous) style.setProperty(name, previous, priority);
          else style.removeProperty(name);
        }
      } else if (current !== value) {
        style.setProperty(name, value);
      }
      last = value;
    };
  }

  const height = property('--juno-viewport-height');
  const offset = property('--juno-viewport-offset');
  let pending = null;
  let revealFrame = null;
  let focused = null;
  let previousHeight;
  let revealers = 0;
  const markers = new Map();

  function clearMarker(name, marker) {
    if (marker.owned && root.getAttribute(name) === '') root.removeAttribute(name);
    marker.owned = false;
  }

  function cancelReveal() {
    if (revealFrame !== null) view.cancelAnimationFrame(revealFrame);
    revealFrame = null;
    focused = null;
  }

  function clearAssist() {
    cancelReveal();
    for (const [name, marker] of markers) clearMarker(name, marker);
  }

  function assist(visible, top) {
    if (!revealers && !markers.size) return;
    const field = root.ownerDocument.activeElement;
    const editing =
      view.innerHeight - visible > 1 &&
      field &&
      root.contains(field) &&
      (field.isContentEditable ||
        field.matches(
          'textarea:enabled:not([readonly]), input:enabled:not([readonly], [type=button], [type=submit], [type=checkbox], [type=radio], [type=range], [type=file], [type=reset], [type=color], [type=image])',
        ));
    if (!editing) return clearAssist();
    for (const [name, marker] of markers) {
      if (!root.hasAttribute(name)) {
        root.setAttribute(name, '');
        marker.owned = true;
      }
    }
    if (!revealers) return;
    // A scroll or a pan is not a new focus request. Never pull a field
    // back into view when someone scrolls the form to read another line.
    if (field === focused && previousHeight === visible) return;
    cancelReveal();
    focused = field;
    previousHeight = visible;
    revealFrame = view.requestAnimationFrame(() => {
      revealFrame = null;
      // A resize can arrive after this callback was queued but before it runs.
      const { height: current, offsetTop } = viewport;
      if (!validBounds(current, offsetTop)) return clearAssist();
      if (
        root.ownerDocument.activeElement !== field ||
        current !== visible ||
        !(Math.abs(viewport.scale - 1) < 0.01)
      )
        return;
      revealWithin(root, field, top, top + visible);
    });
  }

  function update() {
    pending = null;
    // Pinch zoom changes the visual rectangle as well. Let the browser
    // magnify the layout instead of shrinking it under the user's fingers.
    if (!(Math.abs(viewport.scale - 1) < 0.01)) {
      height();
      offset();
      return clearAssist();
    }
    const { height: visible, offsetTop } = viewport;
    // Keep the last good CSS rectangle through a bad rotation sample, but
    // discard keyboard state so the same field can be revealed on recovery.
    if (!validBounds(visible, offsetTop)) return clearAssist();
    const gap = view.innerHeight - visible;
    const top = Math.max(0, gap >= 0 ? Math.min(gap, offsetTop) : offsetTop);
    height(visible + 'px');
    offset(top + 'px');
    assist(visible, top);
  }

  function schedule() {
    if (pending === null) pending = view.requestAnimationFrame(update);
  }

  const events = [
    [viewport, 'resize'],
    [viewport, 'scroll'],
    [view, 'resize'],
    [view, 'pageshow'],
  ];
  for (const [target, name] of events) target.addEventListener(name, schedule);
  update();
  function enable({ revealFocus, keyboardAttribute }) {
    if (!revealFocus && !keyboardAttribute) return noop;
    if (!revealers && !markers.size) {
      root.addEventListener('focusin', schedule);
      root.addEventListener('focusout', schedule);
    }
    if (revealFocus) revealers++;
    if (keyboardAttribute) {
      const marker = markers.get(keyboardAttribute) ?? { count: 0, owned: false };
      marker.count++;
      markers.set(keyboardAttribute, marker);
    }
    schedule();
    return () => {
      if (revealFocus && --revealers === 0) cancelReveal();
      if (keyboardAttribute) {
        const marker = markers.get(keyboardAttribute);
        if (--marker.count === 0) {
          clearMarker(keyboardAttribute, marker);
          markers.delete(keyboardAttribute);
        }
      }
      if (!revealers && !markers.size) {
        root.removeEventListener('focusin', schedule);
        root.removeEventListener('focusout', schedule);
      }
    };
  }

  function stop() {
    for (const [target, name] of events) target.removeEventListener(name, schedule);
    if (pending !== null) view.cancelAnimationFrame(pending);
    height();
    offset();
  }
  return { enable, stop };
}

/**
 * Expose the visual height and top offset as inherited CSS lengths.
 * Returns an idempotent cleanup function. Safe on the server.
 */
export function bindViewport(root = globalThis.document?.documentElement, options = {}) {
  const view = root?.ownerDocument?.defaultView;
  const viewport = view?.visualViewport;
  if (!viewport || !root.style) return noop;

  if (
    options.keyboardAttribute &&
    !/^data-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(options.keyboardAttribute)
  )
    throw new TypeError('keyboardAttribute must be a data-* attribute name');

  // Several routes or portals may share the same root during a transition.
  let binding = bindings.get(root);
  if (!binding) {
    binding = { count: 0, ...observe(root, view, viewport) };
    bindings.set(root, binding);
  }
  binding.count++;
  const disable = binding.enable(options);
  return () => {
    if (!binding) return;
    disable();
    if (--binding.count === 0) {
      binding.stop();
      bindings.delete(root);
    }
    binding = null;
  };
}
