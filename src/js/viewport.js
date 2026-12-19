// Optional enhancement for a full-screen app. iOS may pan the visual
// viewport over an unchanged layout viewport when the keyboard appears.
(() => {
  if (typeof window === 'undefined' || !window.visualViewport) return;

  function start() {
    const frame = document.querySelector('.juno-frame--screen[data-juno-viewport]');
    if (!frame) return;
    const viewport = window.visualViewport;
    let pending = 0;
    let settle;
    let applied = false;

    function fit() {
      pending = 0;
      const field = document.activeElement;
      const editing =
        frame.contains(field) &&
        (field.isContentEditable ||
          field.matches(
            'textarea, input:not([type=button], [type=submit], [type=checkbox], [type=radio], [type=range], [type=file], [type=reset], [type=color])',
          ));
      const unzoomed = Math.abs(viewport.scale - 1) < 0.01;
      // Keep CSS in charge while browsing or pinch zooming. A hardware
      // keyboard can focus a field without reducing the visible height.
      // Keep the frame fitted through blur until the keyboard actually
      // retracts. Focus can return to body before the viewport expands.
      if (
        !unzoomed ||
        !Number.isFinite(viewport.height) ||
        viewport.height <= 0 ||
        !Number.isFinite(viewport.offsetTop) ||
        (!editing && !applied) ||
        viewport.height >= document.documentElement.clientHeight - 1
      ) {
        if (applied) {
          frame.style.removeProperty('--juno-viewport-height');
          frame.style.removeProperty('--juno-viewport-offset');
          frame.removeAttribute('data-juno-keyboard');
          applied = false;
        }
        return;
      }
      // WebKit sometimes scrolls the root to reveal a field even though
      // only main can scroll. Restore the origin only for this explicit
      // full-screen body, never an embedded frame or a zoomed page.
      if (editing && frame === document.body && (window.scrollY > 0 || window.scrollX !== 0)) {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      }
      const height = viewport.height + 'px';
      const offset = Math.max(0, viewport.offsetTop) + 'px';
      if (frame.style.getPropertyValue('--juno-viewport-height') !== height)
        frame.style.setProperty('--juno-viewport-height', height);
      if (frame.style.getPropertyValue('--juno-viewport-offset') !== offset)
        frame.style.setProperty('--juno-viewport-offset', offset);
      if (!applied) frame.setAttribute('data-juno-keyboard', '');
      applied = true;

      // Scroll only the content pane. scrollIntoView() can also pan the page.
      if (!editing) return;
      const main = field.closest('.juno-frame__main');
      if (!main) return;
      const bounds = main.getBoundingClientRect();
      const rect = field.getBoundingClientRect();
      if (rect.height > bounds.height) return;
      if (rect.bottom > bounds.bottom) main.scrollTop += rect.bottom - bounds.bottom;
      else if (rect.top < bounds.top) main.scrollTop -= bounds.top - rect.top;
    }

    function schedule() {
      if (!pending) pending = requestAnimationFrame(fit);
    }
    function refresh() {
      schedule();
      // WebKit can finish changing keyboard geometry after the focus event.
      clearTimeout(settle);
      settle = setTimeout(schedule, 400);
    }
    viewport.addEventListener('resize', schedule);
    viewport.addEventListener('scroll', schedule);
    window.addEventListener('resize', refresh);
    window.addEventListener('pageshow', refresh);
    document.addEventListener('focusin', refresh);
    document.addEventListener('focusout', refresh);
    schedule();
  }

  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
