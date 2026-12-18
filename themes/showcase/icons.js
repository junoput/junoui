import { icon } from './catalogue.js';
import { copyOrSelect } from './feedback.js';

const symbols = [...document.querySelectorAll('#juno-icon-sprite symbol')];
const icons = new Map(symbols.map((el) => [el.id.slice('juno-i-'.length), el]));
const grid = document.getElementById('icon-gallery');
const search = document.getElementById('find-icon');
const empty = document.getElementById('no-icons');
const count = document.getElementById('icon-count');
const aliases = {
  'magnifying-glass': 'find search zoom',
  gear: 'settings preferences',
  'gear-six': 'settings preferences',
  x: 'close remove dismiss cancel clear',
  house: 'home',
  trash: 'delete remove bin',
  heart: 'favorite like',
  check: 'done yes success',
  'check-circle': 'success ok verified',
  plus: 'add create new',
  envelope: 'email mail',
  'paper-plane-tilt': 'send',
  user: 'person account profile',
  'speaker-high': 'audio volume',
  'pencil-simple': 'edit rename',
  'sliders-horizontal': 'settings filter tune',
  list: 'menu hamburger',
  'dots-three': 'more overflow menu',
  bell: 'notifications',
  eye: 'show visible',
  'eye-slash': 'hide',
  'caret-down': 'chevron expand dropdown',
  link: 'url share',
};

grid.innerHTML = [...icons.keys()]
  .map(
    (name) => `<button type="button" data-name="${name}" aria-label="Copy ${name}">
  ${icon(name)}<span>${name}</span>
</button>`,
  )
  .join('');
function filter() {
  const query = search.value
    .toLowerCase()
    .trim()
    .split(/[\s_-]+/);
  let shown = 0;
  for (const button of grid.children) {
    const name = button.dataset.name;
    const keywords = name + ' ' + (aliases[name] || '');
    button.hidden = !query.every((word) => keywords.includes(word));
    if (!button.hidden) shown++;
  }
  count.textContent = shown + (shown === 1 ? ' icon' : ' icons');
  empty.hidden = shown > 0;
}
search.value = new URL(location.href).searchParams.get('q') || '';
filter();
search.addEventListener('input', filter);
empty.querySelector('button').addEventListener('click', () => {
  search.value = '';
  filter();
  search.focus();
});

const size = () => document.querySelector('[name=size]:checked').value;
const standalone = () => document.querySelector('[name=format]:checked').value === 'SVG';
function options() {
  grid.style.setProperty('--juno-icon-size', size() + 'px');
  document.getElementById('icon-help').hidden = standalone();
  document.getElementById('svg-help').hidden = !standalone();
}
document.querySelector('.icon-tools').addEventListener('change', options);
options();

grid.addEventListener('click', async (e) => {
  const button = e.target.closest('[data-name]');
  if (!button) return;
  const name = button.dataset.name;
  const symbol = icons.get(name);
  const svg = standalone()
    ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${symbol.getAttribute('viewBox')}" width="${size()}" height="${size()}" fill="currentColor" aria-hidden="true">${symbol.innerHTML}</svg>`
    : `<svg class="juno-icon" style="--juno-icon-size:${size()}px" aria-hidden="true"><use href="#${symbol.id}"></use></svg>`;
  if (await copyOrSelect(svg, 'Copied ' + name)) {
    button.classList.add('copied');
    setTimeout(() => button.classList.remove('copied'), 1100);
  }
});
