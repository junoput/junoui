import { components, current, icon } from './catalogue.js';
import { copy } from './feedback.js';

// Snapshot the HTML before the showcase adds event wiring and temporary state.
function sourceFor(face) {
  const example = face.querySelector('[data-source]') || face;
  const copy = example.cloneNode(true);
  copy.querySelectorAll('[data-demo]').forEach((el) => el.removeAttribute('data-demo'));
  const lines = copy.innerHTML.split('\n');
  const indent = Math.min(...lines.filter((line) => line.trim()).map((line) => line.search(/\S/)));
  return lines
    .map((line) => line.slice(indent))
    .join('\n')
    .trim();
}

function snippet(sample) {
  const header = sample.querySelector('header');
  const name = header.querySelector('h2').textContent;
  const face = sample.querySelector('.sample__face');
  const source = sourceFor(face);
  const id = 'source-' + sample.id;
  header.insertAdjacentHTML(
    'beforeend',
    `
    <div class="sample__tools">
      <button type="button" class="juno-btn juno-btn--quiet juno-btn--sm" aria-expanded="false" aria-controls="${id}" aria-label="Code for ${name}">
        ${icon('code')}<span>Code</span>
      </button>
      <button type="button" class="juno-btn juno-btn--quiet juno-btn--sm juno-btn--icon" aria-label="Copy ${name} HTML" title="Copy HTML">${icon('copy')}</button>
    </div>`,
  );
  const [toggle, copyButton] = header.querySelectorAll('button');
  const sourcePanel = document.createElement('div');
  sourcePanel.id = id;
  sourcePanel.hidden = true;
  sourcePanel.className = 'sample__code';
  sourcePanel.innerHTML =
    '<pre tabindex="0"><code></code></pre><p>HTML for <a href="./foundations.html#setup">junoui</a>. Your app handles custom actions and state.</p>';
  const code = sourcePanel.querySelector('code');
  face.after(sourcePanel);
  const show = (visible) => {
    code.textContent = visible ? source : '';
    sourcePanel.hidden = !visible;
    toggle.setAttribute('aria-expanded', String(visible));
  };
  toggle.addEventListener('click', () => show(sourcePanel.hidden));
  copyButton.addEventListener('click', async () => {
    if (await copy(source, 'HTML copied')) {
      copyButton.innerHTML = icon('check');
      setTimeout(() => (copyButton.innerHTML = icon('copy')), 1500);
    } else {
      show(true);
      code.parentElement.focus();
      window.getSelection().selectAllChildren(code);
    }
  });
}

export function guides() {
  const guide = document.querySelector('.guide');
  if (guide) {
    const nav = document.createElement('nav');
    nav.setAttribute('aria-label', 'Component guides');
    nav.className = 'guide-nav';
    nav.innerHTML = Array.from(new Set(components.map((p) => p.group)))
      .map(
        (group) => `
      <div>
        <h2>${group}</h2>
        ${components
          .filter((p) => p.group === group)
          .map((p) => `<a href="${p.href}">${icon(p.glyph)}${p.name}</a>`)
          .join('')}
      </div>`,
      )
      .join('');
    guide.prepend(nav);
    guide
      .querySelector('.demo-hero')
      .insertAdjacentHTML(
        'afterbegin',
        `<a class="demo-inline guide-back" href="./index.html">${icon('arrow-left')}Components</a>`,
      );
    function update() {
      const exact = components.find((item) => item.route === current + location.hash);
      const page = exact || components.find((item) => item.route === current);
      for (const link of nav.querySelectorAll('a')) {
        if (link.getAttribute('href') === page?.href) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      }
    }
    update();
    window.addEventListener('hashchange', update);
  }
  document.querySelectorAll('.sample').forEach(snippet);
}
