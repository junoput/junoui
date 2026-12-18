import { styles } from './presets.js';
export { styles };

export const systemDark = matchMedia('(prefers-color-scheme: dark)');
export const effectiveMode = () =>
  document.documentElement.dataset.junoMode || (systemDark.matches ? 'dark' : 'light');

// The preview must survive navigation and still restore a custom combination,
// including system mode (represented by an absent data-juno-mode).
const restoreKey = 'juno:themes:before-orbit';
let previous = {
  style: 'ink',
  palette: 'mono',
  mode: 'auto',
  density: 'comfortable',
  text: 'base',
};
try {
  const saved = JSON.parse(localStorage.getItem(restoreKey));
  if (saved && Object.hasOwn(styles, saved.style) && saved.style !== 'orbit') {
    // Keep only the five appearance keys from the stored snapshot.
    for (const key of Object.keys(previous)) {
      if (typeof saved[key] === 'string') previous[key] = saved[key];
    }
  }
} catch {
  /* Navigation still works without storage. */
}

export const previousStyle = () => styles[previous.style].name;

export function toggleOrbit() {
  const restore = document.documentElement.dataset.junoStyle === 'orbit';
  setAppearance(restore ? previous : { style: 'orbit' }, restore);
}

function prefer(key, value) {
  const attr = 'data-juno-' + key;
  if (key === 'mode' && value === 'auto') document.documentElement.removeAttribute(attr);
  else document.documentElement.setAttribute(attr, value);
  try {
    localStorage.setItem('juno:themes:' + key, value);
  } catch {
    /* In-memory preferences still work on this page. */
  }
}

// Resolve a preset first, then apply any explicit user overrides.
// Update subscribers once so they never render a partly applied theme.
export function setAppearance({ style, ...overrides }, restoring = false) {
  const root = document.documentElement;
  if (style === 'orbit' && root.dataset.junoStyle !== 'orbit') {
    for (const key of Object.keys(previous)) {
      previous[key] = root.getAttribute('data-juno-' + key) || 'auto';
    }
    try {
      localStorage.setItem(restoreKey, JSON.stringify(previous));
    } catch {
      /* In-memory restore. */
    }
  }
  if (Object.hasOwn(styles, style)) {
    prefer('style', style);
    prefer('palette', styles[style].palette);
    prefer('mode', styles[style].mode);
  }
  for (const [key, value] of Object.entries(overrides)) prefer(key, value);
  document.dispatchEvent(new CustomEvent('appearancechange', { detail: { restoring } }));
}

export function flipMode() {
  setAppearance({ mode: effectiveMode() === 'dark' ? 'light' : 'dark' });
}
