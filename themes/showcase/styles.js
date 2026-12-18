import '../dist/icons/inline.js';
import { styles, setAppearance } from './themes.js';

// One set of export options, shared by every view.
const preview = document.querySelector('.looks');
const template = document.querySelector('#export-example');
let seed = 0;
const state = { format: 'png', scale: '2', sun: true };

for (const [key, style] of Object.entries(styles)) {
  const card = document.createElement('section');
  card.className = 'look';
  card.setAttribute('aria-label', style.name);
  card.innerHTML =
    '<h2 class="look__title"><span>0' +
    (preview.childElementCount + 1) +
    '</span>' +
    style.name +
    '</h2>' +
    '<div class="look__stage"></div>' +
    '<button type="button" class="juno-btn juno-btn--ghost look__apply">Use ' +
    style.name +
    ' <svg class="juno-icon" aria-hidden="true"><use href="#juno-i-arrow-right"/></svg></button>';
  const stage = card.querySelector('.look__stage');
  Object.assign(stage.dataset, {
    junoStyle: key,
    junoPalette: style.palette,
    junoMode: style.mode,
  });
  stage.append(template.content.cloneNode(true));
  stage.querySelector('form').setAttribute('aria-label', 'Export image in ' + style.name);
  card.querySelector('.look__apply').addEventListener('click', () => {
    setAppearance({ style: key });
    location.href = './index.html?style=' + key;
  });
  preview.append(card);
}

const forms = [...preview.querySelectorAll('form')];

function render() {
  for (const form of forms) {
    const fields = form.elements;
    fields.format.value = state.format;
    fields.scale.value = state.scale;
    fields.sun.checked = state.sun;
    const w = 800 * state.scale;
    const h = 360 * state.scale;
    fields.dimensions.value = w + ' × ' + h;
    const frame = form.querySelector('.artwork');
    frame.innerHTML =
      '<svg xmlns="http://www.w3.org/2000/svg" width="' +
      w +
      '" height="' +
      h +
      '" role="img" aria-label="Alpine study" viewBox="0 0 800 360">' +
      window.JunoArtwork.landscape(form.parentElement.dataset.junoStyle, state.sun, seed) +
      '</svg>';
  }
}

preview.addEventListener('change', ({ target }) => {
  state[target.name] = target.type === 'checkbox' ? target.checked : target.value;
  render();
});
preview.addEventListener('click', (event) => {
  if (event.target.closest('[data-regenerate]')) {
    seed += 1;
    render();
  }
});
preview.addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.target;
  const button = form.querySelector('[type=submit]');
  if (button.hasAttribute('aria-busy')) return;
  button.setAttribute('aria-busy', 'true');
  const format = state.format;
  const status = form.querySelector('[role=status]');
  try {
    await window.JunoArtwork.download(
      form.querySelector('.artwork svg'),
      format,
      'alpine-' + form.parentElement.dataset.junoStyle,
    );
    status.textContent = 'Download started';
    button.querySelector('use').setAttribute('href', '#juno-i-check');
    button.querySelector('span').textContent = 'Downloaded';
  } catch {
    status.textContent = 'Export failed. Try again.';
    button.querySelector('span').textContent = 'Try again';
  } finally {
    button.removeAttribute('aria-busy');
    setTimeout(() => {
      button.querySelector('use').setAttribute('href', '#juno-i-download-simple');
      button.querySelector('span').textContent = 'Download';
    }, 1800);
  }
});
render();
