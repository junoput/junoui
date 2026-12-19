import { createFocusReveal } from './focus-reveal.js';

// Standalone viewport measurement for an existing shell. Use the document
// element for portals mounted alongside the app. Focus assistance is opt-in.
const bindings = new WeakMap();
const noop = () => {};

function validBounds(height, offsetTop) {
  return Number.isFinite(height) && height > 0 && Number.isFinite(offsetTop);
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
  let reveal;
  let revealers = 0;
  const markers = new Map();

  function clearMarker(name, marker) {
    if (marker.owned && root.getAttribute(name) === '') root.removeAttribute(name);
    marker.owned = false;
  }

  function clearAssist() {
    reveal?.reset();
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
    reveal?.update(field, visible, top);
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
    if (revealFocus && revealers++ === 0) reveal = createFocusReveal(root, schedule, clearAssist);
    if (keyboardAttribute) {
      const marker = markers.get(keyboardAttribute) ?? { count: 0, owned: false };
      marker.count++;
      markers.set(keyboardAttribute, marker);
    }
    schedule();
    return () => {
      if (revealFocus && --revealers === 0) {
        reveal.stop();
        reveal = undefined;
      }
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
