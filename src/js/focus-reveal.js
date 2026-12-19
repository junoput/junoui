// Shared by the automatic screen frame and the optional viewport binding.
// Correct only the vertical overlap. scrollIntoView() could move the page,
// pan the shell sideways or scroll a pane outside the binding.
function reveal(pane, field, group, from, to) {
  let rect = field.getBoundingClientRect();
  if (!rect.height || rect.height > to - from) return;
  if (group && group !== pane && pane.contains(group)) {
    const box = group.getBoundingClientRect();
    if (box.top <= rect.top && box.bottom >= rect.bottom && box.height <= to - from) rect = box;
  }
  const delta = Math.min(0, rect.top - from) || Math.max(0, rect.bottom - to);
  if (!delta) return;
  // Pixel snapping must not leave a fractional overlap on either edge.
  pane.scrollBy({ top: delta < 0 ? Math.floor(delta) : Math.ceil(delta), behavior: 'instant' });
}

function revealWithin(root, field, top, height, mainOnly) {
  if (!field.parentElement) return;
  const doc = root.ownerDocument;
  const view = doc.defaultView;
  const group = field.parentElement.closest('[data-juno-reveal]');
  const overlay = field.closest(
    'dialog, [popover], [role="dialog"], [role="alertdialog"], [aria-modal="true"], [data-juno-portal]',
  );
  let page =
    !mainOnly &&
    root === doc.documentElement &&
    group?.getAttribute('data-juno-reveal') === 'document' &&
    field.form?.contains(group);
  for (let pane = field; pane && root.contains(pane); pane = pane.parentElement) {
    const { position, overflowY } = view.getComputedStyle(pane);
    const outer = pane === doc.body || pane === doc.documentElement;
    if (position === 'absolute' || (['hidden', 'clip'].includes(overflowY) && pane !== field))
      page = false;
    if (pane !== field && !outer && ['auto', 'scroll', 'overlay'].includes(overflowY)) {
      page = false;
      if (
        (!mainOnly || pane.matches('.juno-frame__main')) &&
        pane.scrollHeight > pane.clientHeight
      ) {
        const start = pane.getBoundingClientRect().top + pane.clientTop;
        reveal(
          pane,
          field,
          group,
          Math.max(start, top),
          Math.min(start + pane.clientHeight, top + height),
        );
        if (mainOnly) return;
      }
    }
    // A floating panel may scroll itself, never the pane or page behind it.
    if (pane === overlay || position === 'fixed' || position === 'sticky') return;
  }
  if (page && doc.scrollingElement) {
    // Fixed panes follow the measured CSS offset. A normal document stays
    // in layout coordinates, including during a pan between the two frames.
    const y = Math.max(0, Math.min(view.innerHeight - height, view.visualViewport.offsetTop));
    reveal(doc.scrollingElement, field, group, y, y + height);
  }
}

export function createFocusReveal(root, schedule, invalid, mainOnly = false) {
  const doc = root.ownerDocument;
  const view = doc.defaultView;
  const viewport = view.visualViewport;
  let pending = null;
  let focused = null;
  let previousHeight;

  function reset() {
    if (pending !== null) view.cancelAnimationFrame(pending);
    pending = null;
    focused = null;
  }

  function request(event) {
    // Validation can add an explanation while this field already has focus.
    if (event.target !== doc.activeElement || !event.target.closest('[data-juno-reveal]')) return;
    reset();
    schedule();
  }

  function update(field, height, top) {
    // Panning, scrolling and delayed geometry checks are not new requests.
    if (field === focused && previousHeight === height) return;
    reset();
    focused = field;
    previousHeight = height;
    // A viewport pan can finish opening the keyboard without moving the
    // form. Only a changed scroll position should interrupt this request.
    const positions = [];
    for (let node = field.parentElement; node && root.contains(node); node = node.parentElement) {
      positions.push([node, node.scrollTop]);
    }
    pending = view.requestAnimationFrame(() => {
      pending = null;
      const { height: current, offsetTop, scale } = viewport;
      if (!Number.isFinite(current) || current <= 0 || !Number.isFinite(offsetTop))
        return invalid();
      if (
        doc.activeElement !== field ||
        !root.contains(field) ||
        current !== height ||
        !(Math.abs(scale - 1) < 0.01) ||
        positions.some(([node, y]) => node.scrollTop !== y)
      )
        return;
      revealWithin(root, field, top, height, mainOnly);
    });
  }

  root.addEventListener('juno-reveal', request);
  return {
    update,
    reset,
    stop() {
      reset();
      root.removeEventListener('juno-reveal', request);
    },
  };
}
