import { orbitalDrawing } from './orbit.js';
import { components, icon } from './catalogue.js';
import { copy, notify } from './feedback.js';

// The header illustration echoes the ellipses in the junoui mark. Only
// the drawing changes across styles. It never displaces the controls.
const illustrations = {
  ink: { width: 106, amplitude: 36, twist: -220, phase: 155, major: 94, minor: 55, offset: 0.88 },
  mist: { width: 110, amplitude: 28, twist: 180, phase: 0, major: 98, minor: 48, offset: -0.6 },
  graphite: {
    width: 106,
    amplitude: 24,
    twist: 215,
    phase: -120,
    major: 100,
    minor: 50,
    offset: 1.3,
  },
};

function drawRibbon() {
  const art = document.querySelector('.gallery-art');
  const style = document.documentElement.dataset.junoStyle;
  if (art.dataset.drawn === style) return;
  if (style === 'orbit') {
    art.innerHTML = orbitalDrawing();
    art.dataset.drawn = style;
    return;
  }
  const { width, amplitude, twist, phase, major, minor, offset } =
    illustrations[style] || illustrations.ink;
  const rings = [];
  const count = 52;
  for (let n = 0; n < count; n++) {
    const t = n / (count - 1);
    const x = (width * (2 * t - 1)).toFixed(2);
    const y = (amplitude * Math.cos(2 * Math.PI * t + offset)).toFixed(2);
    const angle = (phase + twist * t).toFixed(2);
    rings.push(
      `<ellipse cx="${x}" cy="${y}" rx="${major}" ry="${minor}" transform="rotate(${angle} ${x} ${y})"/>`,
    );
  }
  art.innerHTML = `<g transform="rotate(-12)">${rings.join('')}</g>`;
  art.dataset.drawn = style;
}

const previews = {
  buttons: `<div class="demo-row gallery-buttons">
      <button class="juno-btn" data-open="new-folder">${icon('plus')}Create</button>
      <button class="juno-btn juno-btn--ghost" data-open="share-library">${icon('export')}Share</button>
      <button class="juno-btn juno-btn--ghost juno-btn--icon" aria-label="Favorite" title="Favorite" aria-pressed="false" data-favorite>${icon('heart')}</button>
    </div>`,
  'forms#choices': `<div class="gallery-controls">
    <div class="demo-row">
      <label class="juno-switch"><input class="juno-switch__input" checked type="checkbox" role="switch" aria-label="Enable sound"><span class="juno-switch__track"></span></label>
      <label class="juno-switch"><input class="juno-switch__input" type="checkbox" role="switch" aria-label="Enable vibration"><span class="juno-switch__track"></span></label>
      <label class="juno-choice"><input class="juno-checkbox" type="checkbox" checked aria-label="Allow notifications"></label>
      <label class="juno-choice"><input class="juno-checkbox" type="checkbox" aria-label="Allow reminders"></label>
    </div>
    <div class="demo-row gallery-volume">
      ${icon('speaker-low')}
      <div class="juno-slider" role="slider" tabindex="0" aria-label="Volume" aria-valuenow="62" aria-valuemin="0" aria-valuemax="100">
        <span class="juno-slider__channel"></span><span class="juno-slider__lever"></span>
      </div>
      ${icon('speaker-high')}
    </div>
    </div>`,
  loaders: `<div class="demo-row gallery-loaders" aria-label="Loading indicators" role="img">
    <span class="juno-spinner"></span>
    <span class="juno-dots"></span>
    <span class="juno-arc juno-arc--indeterminate"></span>
  </div>`,
  forms: `<label class="juno-input-wrap">${icon('envelope')}<input class="juno-input" type="email" autocomplete="off" placeholder="Email address" aria-label="Email address"></label>`,
  'data-display#charts': `<div class="gallery-chart">
    <div><span class="juno-label">Page views</span><strong>2,840</strong></div>
    <svg role="img" aria-label="Page views trending up this week" viewBox="0 0 146 64">
      <defs><linearGradient id="area" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".14"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>
      <path id="curve" d="M2 49 Q8 49 14 42 T29 34 T42 30 T58 37 T76 31 T91 17 T107 22 T122 19 T141 6"/>
      <path fill="url(#area)" d="M2 49 Q8 49 14 42 T29 34 T42 30 T58 37 T76 31 T91 17 T107 22 T122 19 T141 6 V64H2Z"/>
      <circle cx="141" cy="6" r="3.5" fill="currentColor"/>
    </svg></div>`,
  tabs: `<fieldset class="juno-seg" aria-label="Time range">${['Day', 'Week', 'Month'].map((s, i) => `<label class="juno-seg__opt"><input type="radio" name="range" ${i === 1 ? 'checked' : ''}><span>${s}</span></label>`).join('')}</fieldset>`,
  alerts: `<button class="juno-btn juno-btn--ghost" data-toast="nominal" data-msg="Changes saved.">${icon('bell')}Show toast</button>`,
  overlays: `<button class="juno-btn juno-btn--ghost" data-open="share-library">${icon('squares-four')}Open dialog</button>`,
  'data-display': `<div class="demo-row"><span class="juno-avatar-group">${['MA', 'TL', '+3'].map((v) => `<span class="juno-avatar juno-avatar--lg">${v}</span>`).join('')}</span>
    <span class="juno-badge juno-badge--soft juno--nominal">${icon('check-circle')}Verified</span></div>`,
  tables: `<table class="juno-table juno-table--compact" aria-label="Files"><tbody>${[
    ['Outline', '12 KB'],
    ['Mockups', '2 MB'],
  ]
    .map(
      ([name, size]) =>
        `<tr><td>${icon('file')} ${name}</td><td class="juno-table__num">${size}</td></tr>`,
    )
    .join('')}</tbody></table>`,
  mobile: `<div class="gallery-dock" role="group" aria-label="Mobile destinations">${['house', 'magnifying-glass', 'heart', 'user'].map((name, i) => `<button class="demo-tool" aria-label="${['Home', 'Search', 'Favorites', 'Profile'][i]}" aria-pressed="${i === 0}">${icon(name)}</button>`).join('')}</div>`,
  layout: `<div class="gallery-layout" aria-hidden="true"><span></span><span></span><span></span><span></span></div>`,
};

function filterGallery() {
  const filters = document.querySelector('.gallery-filters');
  const gallery = document.getElementById('gallery');
  const groups = ['All', 'Controls', 'Feedback', 'Navigation', 'Data'];
  filters.innerHTML = groups.map((g) => `<button value="${g}">${g}</button>`).join('');
  const select = document.querySelector('.gallery-select select');
  select.innerHTML = groups
    .map((g) => `<option value="${g}">${g === 'All' ? 'All components' : g}</option>`)
    .join('');
  select.addEventListener('change', () =>
    filters.querySelector('button[value="' + select.value + '"]').click(),
  );
  function update() {
    const params = new URLSearchParams(location.search);
    const group = groups.find((g) => g.toLowerCase() === params.get('group')) || 'All';
    const view = params.get('view') === 'list' ? 'list' : 'grid';
    select.value = group;
    gallery.dataset.view = view;
    filters
      .querySelectorAll('button')
      .forEach((b) => b.setAttribute('aria-pressed', String(group === b.value)));
    document
      .querySelectorAll('button[data-view]')
      .forEach((b) => b.setAttribute('aria-pressed', String(view === b.dataset.view)));
    for (const el of gallery.children) el.hidden = group !== 'All' && group !== el.dataset.group;
    document.getElementById('gallery-count').textContent =
      gallery.querySelectorAll('.tile:not([hidden])').length + ' component groups';
  }
  document.querySelector('.gallery-toolbar').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const url = new URL(location.href);
    const key = b.dataset.view ? 'view' : 'group';
    const value = b.dataset.view || b.value.toLowerCase();
    if (value === 'all' || value === 'grid') url.searchParams.delete(key);
    else url.searchParams.set(key, value);
    history.replaceState(null, '', url);
    update();
  });
  update();
}

export function gallery() {
  drawRibbon();
  document.addEventListener('appearancechange', drawRibbon);
  document.getElementById('gallery').innerHTML = components
    .map(
      (item) => `
    <article class="tile" data-group="${item.group}">
      <h2><a href="${item.href}">${icon(item.glyph, 'tile__glyph')}${item.name}<span>${item.group}</span>${icon('arrow-up-right')}</a></h2>
      <div class="tile__preview">${previews[item.route]}</div>
    </article>`,
    )
    .join('');
  filterGallery();
  const heart = document.querySelector('[data-favorite]');
  heart.addEventListener('click', () => {
    const checked = heart.getAttribute('aria-pressed') !== 'true';
    heart.setAttribute('aria-pressed', String(checked));
    heart
      .querySelector('use')
      .setAttribute('href', checked ? '#juno-i-heart-fill' : '#juno-i-heart');
  });
  const dock = document.querySelector('.gallery-dock');
  dock.addEventListener('click', (e) => {
    const button = e.target.closest('button');
    if (button)
      dock
        .querySelectorAll('button')
        .forEach((b) => b.setAttribute('aria-pressed', String(button === b)));
  });
  const form = document.getElementById('create-folder');
  form
    .querySelector('[data-cancel]')
    .addEventListener('click', () => form.closest('dialog').close());
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    form.closest('dialog').close();
    notify('Created “' + form.elements.folder.value.trim() + '” in the demo.');
    form.reset();
  });
  const share = document.getElementById('share-library');
  document.querySelectorAll('[data-open="share-library"]').forEach((trigger) => {
    trigger.addEventListener(
      'click',
      () => (document.getElementById('share-url').value = location.href),
    );
  });
  document.querySelector('[data-copy-link]').addEventListener('click', async () => {
    const ok = await copy(location.href);
    if (ok) share.close();
    else document.getElementById('share-url').select();
  });
}
