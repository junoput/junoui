// Showcase behavior stays separate from the zero-JS component CSS.
import { guides } from './guides.js';
import '../dist/icons/inline.js';
import { setupShell } from './shell.js';
import { showToast } from './feedback.js';
import { current } from './catalogue.js';
import { gallery } from './gallery.js';

// ── modal + pressed toggles (demo wiring — apps own this, not junoui) ─────
//  Popover + menu need no JS: they use the native Popover API (popovertarget),
//  so open/close, light-dismiss, and ESC are the platform's job.
document.addEventListener('click', (e) => {
  const open = e.target.closest('[data-open]');
  if (open) {
    const dialog = document.getElementById(open.dataset.open);
    if (dialog) {
      dialog.returnValue = '';
      dialog.showModal();
    }
  }

  const tb = e.target.closest('.juno-toggle-btn:not(:disabled)');
  if (tb) {
    const selected = tb.getAttribute('aria-pressed') !== 'true';
    tb.setAttribute('aria-pressed', String(selected));
    const status = tb.querySelector('.juno-toggle-btn__status');
    if (status) status.textContent = selected ? 'On' : 'Off';
  }

  // chips: toggle filter chips, and dismiss removable ones (demo wiring)
  const rm = e.target.closest('.juno-chip__remove');
  if (rm) {
    const tag = rm.closest('.juno-chip');
    const undo = tag.parentElement.querySelector('[data-demo="restore-chip"]');
    if (undo) {
      tag.hidden = true;
      undo.hidden = false;
      undo.focus({ preventScroll: true });
      undo.addEventListener(
        'click',
        () => {
          undo.hidden = true;
          tag.hidden = false;
          rm.focus({ preventScroll: true });
        },
        { once: true },
      );
    } else tag.remove();
    return;
  }
  const ct = e.target.closest('.juno-chip--toggle:not(:disabled)');
  if (ct) ct.setAttribute('aria-pressed', String(ct.getAttribute('aria-pressed') !== 'true'));
});

// ── sliders (demo: app drives value%, drag + keys; junoui ships the look) ─
function initSliders() {
  document.querySelectorAll('.juno-slider').forEach((el) => {
    const lo = +el.getAttribute('aria-valuemin') || 0;
    const hi = +el.getAttribute('aria-valuemax') || 100;
    const step = hi - lo > 100 ? 10 : 1;
    const out = el.parentElement.querySelector('.js-sval');
    const setVal = (v) => {
      v = Math.max(lo, Math.min(hi, Math.round(v / step) * step));
      el.setAttribute('aria-valuenow', v);
      el.style.setProperty('--juno-slider-pct', ((v - lo) / (hi - lo)) * 100);
      if (out) out.textContent = v;
    };
    const rtl = () => getComputedStyle(el).direction === 'rtl';
    const fromX = (x) => {
      const r = el.getBoundingClientRect();
      const pct = Math.max(0, Math.min(1, (x - r.left) / r.width));
      return lo + (rtl() ? 1 - pct : pct) * (hi - lo);
    };
    setVal(Number(el.getAttribute('aria-valuenow') ?? lo));
    if (el.getAttribute('aria-disabled') === 'true') return;
    el.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      el.setPointerCapture(e.pointerId);
      el.focus({ preventScroll: true });
      setVal(fromX(e.clientX));
    });
    el.addEventListener('pointermove', (e) => {
      if (el.hasPointerCapture(e.pointerId)) setVal(fromX(e.clientX));
    });
    el.addEventListener('keydown', (e) => {
      const current = +el.getAttribute('aria-valuenow');
      const values = {
        Home: lo,
        End: hi,
        PageUp: current + 10 * step,
        PageDown: current - 10 * step,
        ArrowUp: current + step,
        ArrowDown: current - step,
        ArrowRight: current + (rtl() ? -step : step),
        ArrowLeft: current + (rtl() ? step : -step),
      };
      if (Object.hasOwn(values, e.key)) {
        e.preventDefault();
        setVal(values[e.key]);
      }
    });
  });
}

// ── tooltips: promote each bubble to a top-layer hint popover so it can't be
//  clipped by an ancestor's overflow. Stateless enhancer — show on hover/focus
//  of the trigger, hide on leave/blur; CSS owns the look (a no-JS consumer
//  still gets the pure-CSS hover reveal, just clippable). ───────────────────
function initTooltips() {
  document.querySelectorAll('.juno-tooltip').forEach((wrap, i) => {
    const trigger = wrap.querySelector('button, [tabindex]');
    const bubble = wrap.querySelector('.juno-tooltip__bubble');
    if (!trigger || !bubble || !('popover' in bubble)) return;
    const name = `--juno-tip-${i}`;
    trigger.style.anchorName = name;
    bubble.style.positionAnchor = name;
    bubble.popover = 'hint';
    const show = () => bubble.matches(':popover-open') || bubble.showPopover();
    const hide = () => bubble.matches(':popover-open') && bubble.hidePopover();
    trigger.addEventListener('pointerenter', show);
    trigger.addEventListener('pointerleave', hide);
    trigger.addEventListener('focus', show);
    trigger.addEventListener('blur', hide);
  });
}

// ── alerts + toasts (demo: app owns dismiss + auto-timeout) ──────────────
function initAlerts() {
  document.addEventListener('click', (e) => {
    const close = e.target.closest('.juno-alert__close');
    if (close) {
      const alert = close.closest('.juno-alert');
      const undo = alert.parentElement.querySelector('[data-demo="restore-alert"]');
      if (undo) {
        alert.hidden = true;
        undo.hidden = false;
        undo.focus({ preventScroll: true });
        undo.addEventListener(
          'click',
          () => {
            undo.hidden = true;
            alert.hidden = false;
            close.focus({ preventScroll: true });
          },
          { once: true },
        );
      } else alert.remove();
    }

    const trig = e.target.closest('[data-toast]');
    if (trig) {
      const stack = document.getElementById(trig.dataset.toastStack || 'toast-stack');
      if (stack) showToast(stack, trig.dataset.toast, trig.dataset.msg || 'Notification');
    }
  });
}

// ── tabs (demo: app owns switching + roving focus; junoui ships the look) ─
function initTabs() {
  document.querySelectorAll('.juno-tabs').forEach((tabs) => {
    const tablist = tabs.querySelector('[role="tablist"]');
    if (!tablist) return;
    const items = [...tablist.querySelectorAll('[role="tab"]')];
    const select = (tab) => {
      items.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        const panel = document.getElementById(t.getAttribute('aria-controls'));
        if (panel) panel.hidden = !on;
      });
    };
    items.forEach((tab) => {
      tab.addEventListener('click', () => {
        if (!tab.disabled) select(tab);
      });
      tab.tabIndex = tab.getAttribute('aria-selected') === 'true' ? 0 : -1;
    });
    tablist.addEventListener('keydown', (e) => {
      const enabled = items.filter((t) => !t.disabled);
      const i = enabled.indexOf(document.activeElement);
      if (i < 0) return;
      let next;
      const order = getComputedStyle(tabs).direction === 'rtl' ? -1 : 1;
      if (e.key === 'ArrowRight') next = enabled[(i + order + enabled.length) % enabled.length];
      else if (e.key === 'ArrowLeft') next = enabled[(i - order + enabled.length) % enabled.length];
      else if (e.key === 'Home') next = enabled[0];
      else if (e.key === 'End') next = enabled[enabled.length - 1];
      if (next) {
        e.preventDefault();
        select(next);
        next.focus();
      }
    });
  });
}

setupShell();
guides();
if (current === 'index') gallery();
initSliders();
initTooltips();

initAlerts();
initTabs();
