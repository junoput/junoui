import { current, icon, paths, sections } from './catalogue.js';
import {
  effectiveMode,
  flipMode,
  setAppearance,
  styles,
  systemDark,
  toggleOrbit,
  previousStyle,
} from './themes.js';

const root = document.documentElement;
const mark = `<svg class="brand-mark" viewBox="0 0 36 36" fill="none" aria-hidden="true">
  <g stroke="currentColor" stroke-width="3" transform="rotate(34 18 18)">
    <ellipse cx="18" cy="18" rx="14.5" ry="15.6"/>
    <ellipse cx="18" cy="18" rx="9.2" ry="15.6"/>
    <ellipse cx="18" cy="18" rx="3.4" ry="15.6"/>
  </g></svg>`;
const active = sections.find((p) => current === p.page)?.page || 'index';
const link = (
  item,
  glyph = false,
) => `<a href="${item.href}" ${item.page === active ? 'aria-current="page"' : ''}>
  ${glyph ? icon(item.glyph) : ''}${item.name}</a>`;
const choices = {
  style: ['Style', Object.entries(styles).map(([key, obj]) => [key, obj.name])],
  mode: [
    'Mode',
    [
      ['light', 'Light'],
      ['dark', 'Dark'],
      ['auto', 'System'],
    ],
  ],
  palette: [
    'Palette',
    [
      ['mono', 'Mono'],
      ['standard', 'Color'],
      ['soft', 'Soft'],
      ['colorblind', 'Contrast'],
      ['flight', 'Flight'],
    ],
  ],
  density: [
    'Spacing',
    [
      ['comfortable', 'Regular'],
      ['compact', 'Compact'],
      ['auto', 'Auto'],
    ],
  ],
  text: [
    'Text size',
    [
      ['base', '100%'],
      ['large', '112%'],
      ['xl', '125%'],
    ],
  ],
};

function toolbar() {
  const groups = Object.entries(choices)
    .map(
      ([key, [label, opts]]) => `
    <div class="demo-ctl">
      <span class="demo-ctl__label">${label}</span>
      <div class="juno-seg" role="group" aria-label="${label}">
        ${opts.map(([value, title]) => `<button class="juno-seg__opt" data-pref="${key}" value="${value}">${title}</button>`).join('')}
      </div>
    </div>`,
    )
    .join('');
  document.body.insertAdjacentHTML(
    'afterbegin',
    `
    <a class="demo-skip" href="#content">Skip to content</a>
    <header class="demo-header">
      <div class="demo-wrap demo-header__inner">
        <a class="brand" href="./index.html" aria-label="junoui home">${mark}junoui</a>
        <nav class="demo-nav" aria-label="Library">${sections.map((p) => link(p)).join('')}</nav>
        <div class="demo-tools">
          <button class="orbit-switch" type="button" data-orbit></button>
          <button class="demo-find" data-open="demo-search" aria-label="Search library" aria-keyshortcuts="Control+k Meta+k">
            ${icon('magnifying-glass')}<span>Search</span><kbd aria-hidden="true" data-keys="${navigator.platform.includes('Mac') ? '⌘' : 'Ctrl'} K"></kbd>
          </button>
          <span class="demo-tool-divider"></span>
          <button class="demo-tool" data-mode-flip></button>
          <button class="demo-tool" popovertarget="demo-settings" aria-label="Appearance" title="Appearance">${icon('sliders-horizontal')}</button>
          <button class="demo-tool demo-burger" popovertarget="demo-menu" aria-label="Navigation">${icon('list')}</button>
        </div>
      </div>
    </header>
    <nav popover class="juno-popover demo-menu" id="demo-menu" aria-label="Library menu">${sections.map((p) => link(p, true)).join('')}</nav>
    <div popover class="juno-popover demo-settings" id="demo-settings" role="dialog" aria-label="Appearance">
      <div class="demo-row"><strong>Appearance</strong><button class="demo-reset" type="button">Reset</button></div>
      ${groups}
      <a class="demo-inline" href="./styles.html">Compare styles ${icon('arrow-right')}</a>
    </div>
    <dialog class="juno-modal demo-search" id="demo-search" aria-label="Search library">
      <div class="demo-search__field">
        ${icon('magnifying-glass')}
        <input type="search" autocomplete="off" placeholder="Search components and guides" aria-label="Search components and guides" autofocus>
        <form method="dialog"><button class="demo-tool" aria-label="Close search">${icon('x')}</button></form>
      </div>
      <div class="demo-search__results"></div>
      <span class="juno-sr-only" role="status"></span>
    </dialog>`,
  );
  document.querySelector('.demo-main').id = 'content';
  document.body.insertAdjacentHTML(
    'beforeend',
    `
    <footer class="demo-footer demo-wrap">
      <a class="demo-inline" href="./index.html">${mark}junoui</a>
      <a class="demo-inline" href="./starter.html">Starter</a>
      <a class="demo-inline" href="../../showcase/index.html">Classic</a>
      <a class="demo-inline" href="https://github.com/junoput/junoui">GitHub ${icon('arrow-up-right')}</a>
    </footer>`,
  );
  if (!document.getElementById('toast-stack')) {
    document.body.insertAdjacentHTML(
      'beforeend',
      '<div class="juno-toast-stack" id="toast-stack" aria-live="polite" aria-atomic="false"></div>',
    );
  }
}

function refresh() {
  document.querySelectorAll('[data-pref]').forEach((button) => {
    const val = root.getAttribute('data-juno-' + button.dataset.pref) || 'auto';
    button.setAttribute('aria-pressed', String(button.value === val));
  });
  const compare = document.querySelector('[data-orbit]');
  const inOrbit = root.dataset.junoStyle === 'orbit';
  const name = inOrbit ? 'Restore ' + previousStyle() : 'Try Orbit';
  compare.title = inOrbit ? name : 'Try Orbit · aviation-inspired controls';
  compare.setAttribute('aria-label', name);
  compare.innerHTML =
    (inOrbit
      ? '<svg class="juno-icon" fill="none" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" d="M7 4 2 9l5 5M2 9h12a6 6 0 0 1 0 12H9" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/></svg>'
      : '<svg class="juno-icon" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="7.5"/><ellipse cx="12" cy="12" rx="12" ry="3.75" transform="rotate(-37 12 12)"/></g></svg>') +
    '<span class="full-label">' +
    name +
    '</span><span class="short-label">' +
    (inOrbit ? 'Restore' : 'Orbit') +
    '</span>';
  const flip = document.querySelector('[data-mode-flip]');
  const dark = effectiveMode() === 'dark';
  flip.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
  flip.setAttribute('aria-label', flip.title);
  flip.innerHTML = icon(dark ? 'sun' : 'moon');
}

function settings() {
  document.addEventListener('appearancechange', refresh);
  const requested = new URL(location.href).searchParams.get('style');
  if (requested && Object.hasOwn(styles, requested)) {
    setAppearance({ style: requested });
    const url = new URL(location.href);
    url.searchParams.delete('style');
    history.replaceState(history.state, '', url);
  }
  document.querySelector('[data-orbit]').addEventListener('click', toggleOrbit);
  document.querySelector('.demo-reset').addEventListener('click', () => {
    setAppearance({ style: 'ink', mode: 'auto', density: 'comfortable', text: 'base' });
  });
  document.querySelector('[data-mode-flip]').addEventListener('click', flipMode);
  document.querySelector('#demo-settings').addEventListener('click', (e) => {
    const button = e.target.closest('[data-pref]');
    if (!button) return;
    setAppearance({ [button.dataset.pref]: button.value });
  });
  systemDark.addEventListener('change', () => {
    if (!root.dataset.junoMode) document.dispatchEvent(new Event('appearancechange'));
  });
  refresh();
}

function search() {
  const dialog = document.getElementById('demo-search');
  const input = dialog.querySelector('input');
  const results = dialog.querySelector('.demo-search__results');
  function render() {
    const term = input.value.trim().toLowerCase();
    const rows = paths.filter((p) =>
      [p.name, p.group, p.tags].join(' ').toLowerCase().includes(term),
    );
    results.innerHTML =
      rows
        .map(
          (p) =>
            `<a href="${p.href}">${icon(p.glyph)}${p.name}<span>${p.group}</span>${icon('arrow-up-right')}</a>`,
        )
        .join('') || '<p>No matches. Try “switch” or “table”.</p>';
    dialog.querySelector('[role="status"]').textContent = rows.length + ' results';
    results.scrollTop = 0;
  }
  input.addEventListener('input', render);
  dialog.addEventListener('close', () => {
    input.value = '';
    render();
  });
  dialog.addEventListener('click', (e) => {
    if (e.target.closest('a')) dialog.close();
  });
  dialog.addEventListener('keydown', (e) => {
    const matches = Array.from(results.querySelectorAll('a'));
    const index = matches.indexOf(document.activeElement);
    if (e.key === 'Enter' && e.target === input) {
      e.preventDefault();
      matches[0]?.click();
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const next = e.key === 'ArrowDown' ? index + 1 : index < 0 ? matches.length - 1 : index - 1;
      (matches[next] || input).focus();
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      if (!document.querySelector('dialog[open]')) dialog.showModal();
      if (dialog.open) input.select();
    }
  });
  render();
}

export function setupShell() {
  toolbar();
  settings();
  search();
  document.addEventListener('click', (e) => {
    if (e.target instanceof HTMLDialogElement) {
      const r = e.target.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
        e.target.close();
    }
  });
}
