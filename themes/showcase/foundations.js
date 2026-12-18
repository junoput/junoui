import { TOKENS } from '../dist/js/tokens.js';
import { icon } from './catalogue.js';
import { copyOrSelect, notify } from './feedback.js';
import { effectiveMode, flipMode, setAppearance } from './themes.js';

const colors = document.getElementById('token-grid');
const palettes = {
  Mono: 'mono',
  Color: 'standard',
  Soft: 'soft',
  Contrast: 'colorblind',
  Flight: 'flight',
};
const invert = document.getElementById('invert');
const palette = document.querySelector('[name="color"]').closest('fieldset');
const swatches = [
  [
    ['s0', 'Page'],
    ['s1', 'Panel'],
    ['s2', 'Inset'],
    ['s3', 'Selection'],
    ['border', 'Divider'],
  ],
  [
    ['data', 'Text'],
    ['label', 'Label'],
    ['muted', 'Secondary'],
    ['data-dim', 'Decoration'],
    ['border-strong', 'Outline'],
  ],
  [
    ['nominal', 'Success', 'check-circle'],
    ['active', 'Action', 'cursor-click'],
    ['target', 'Target', 'flag'],
    ['caution', 'Caution', 'warning'],
    ['warning', 'Error', 'warning-circle'],
  ],
];

function display() {
  const key = document.documentElement.dataset.junoPalette;
  const mode = effectiveMode();
  for (const option of palette.querySelectorAll('input'))
    option.checked = key === palettes[option.value];
  invert.innerHTML = mode === 'dark' ? icon('sun') + ' Light mode' : icon('moon') + ' Dark mode';
  colors.innerHTML = swatches
    .map(
      (group) => `<div class="color-row">
    ${group
      .map(
        ([
          token,
          name,
          symbol,
        ]) => `<button type="button" data-token="${token}" title="Copy --juno-${token}">
      <span class="swatch" style="background:var(--juno-${token})">${symbol ? icon(symbol, 'juno-icon--lg') : ''}</span>
      <span class="color-name">${name}</span>
      <code>${TOKENS[key][mode][token]}</code>
    </button>`,
      )
      .join('')}
  </div>`,
    )
    .join('');
}
palette.addEventListener('change', (e) => {
  setAppearance({ palette: palettes[e.target.value] });
});
invert.addEventListener('click', flipMode);
document.addEventListener('appearancechange', display);
display();

const css = getComputedStyle(document.documentElement);
for (const tile of document.querySelectorAll('[data-duration]')) {
  const duration = css.getPropertyValue('--juno-motion-duration-' + tile.dataset.duration).trim();
  tile.querySelector('.juno-label').textContent = duration;
  tile.setAttribute('aria-label', 'Play ' + tile.textContent.trim() + ' transition');
  tile.addEventListener('click', () => {
    if (css.getPropertyValue('--juno-motion').trim() === 'none') {
      notify('Reduced motion is on.', 'active');
      return;
    }
    tile
      .querySelector('.motion-track span')
      .animate([{ insetInlineStart: '0%' }, { insetInlineStart: 'calc(100% - 16px)' }], {
        duration: parseFloat(duration),
        easing: css.getPropertyValue('--juno-motion-ease-standard').trim(),
        iterations: 2,
        direction: 'alternate',
      });
  });
}

document.querySelectorAll('.reference [data-token]').forEach((button) => {
  button.title = 'Copy --juno-' + button.dataset.token;
});
document.querySelector('article').addEventListener('click', (e) => {
  const token = e.target.closest('[data-token]')?.dataset.token;
  if (token) copyOrSelect(`var(--juno-${token})`, `Copied --juno-${token}`);
});

document.querySelector('.snippet button').addEventListener('click', () => {
  copyOrSelect(document.querySelector('.snippet code').textContent, 'Imports copied');
});

const imports = document.querySelector('.snippet code');
const entries = { page: ['scaffold', 'themes'], scoped: ['scoped'] };
const optional = ['themes/fonts.css', 'themes/icons/inline'];
const setupHelp = document.getElementById('setup-help');
const advice = setupHelp.textContent;
const setup = document.getElementById('setup');
function updateImports() {
  const key = setup.querySelector(':checked').value;
  imports.textContent = [...entries[key], ...optional]
    .map((name) => "import '@junoput01/junoui/" + name + "'")
    .join('\n');
  setupHelp.textContent =
    key === 'scoped'
      ? 'Wrap the controls in <section class="juno-theme">. The scoped CSS applies only inside the wrapper. This needs browser support for CSS @scope. The font and icon imports are optional.'
      : advice;
}
setup.addEventListener('change', updateImports);
updateImports();
