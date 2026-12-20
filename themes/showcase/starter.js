const frame = document.querySelector('iframe');
const tools = document.querySelector('.preview-tools');
const download = document.querySelector('a[download]');
const params = new URL(location.href).searchParams;
const preview = params.get('preview')?.toLowerCase();
const choice =
  [...tools.querySelectorAll('input[name=style]')].find((input) => input.value === preview) ||
  tools.querySelector(
    'input[name=style][value="' + document.documentElement.dataset.junoStyle + '"]',
  );
if (params.get('device')?.toLowerCase() === 'phone') {
  tools.querySelector('input[value="phone"]').checked = true;
  frame.parentElement.dataset.device = 'phone';
}
if (choice) choice.checked = true;

function changeStyle() {
  const name = tools.querySelector('input[name=style]:checked').value;
  download.href =
    name === 'ink'
      ? '../dist/junoui-starter.zip'
      : '../dist/previews/junoui-starter-' + name + '.zip';
  document.querySelector('[data-library]').href = './starter/photos/library.html?style=' + name;
  document.querySelector('[data-photos]').href = './starter/photos/?style=' + name;
  document.querySelector('[data-system]').href = './starter/photos/system.html?style=' + name;
  document.querySelector('[data-flight]').href = './starter/mobile/?style=' + name;
  tools.querySelector('a').href = './starter/index.html?style=' + name;
  const control = frame.contentDocument?.querySelector('#theme');
  if (!control) return;
  control.value = name;
  control.dispatchEvent(new Event('change'));
}

let observer;
function connect() {
  const doc = frame.contentDocument;
  if (!doc?.querySelector('#theme') || doc.readyState !== 'complete') return;
  doc.querySelector('#theme-control').hidden = true;
  changeStyle();
  // Measure the contents, not the viewport. Reducing the preview's width
  // can move the tools under the artwork. Keep a single page scroller.
  const fit = () => {
    const header = doc.querySelector('header').offsetHeight;
    const main = doc.querySelector('main');
    const css = getComputedStyle(main);
    const body = main.querySelector('form').offsetHeight;
    frame.style.height =
      Math.ceil(header + body + parseFloat(css.paddingTop) + parseFloat(css.paddingBottom) + 4) +
      'px';
  };
  observer?.disconnect();
  observer = new ResizeObserver(fit);
  observer.observe(doc.querySelector('header'));
  observer.observe(doc.querySelector('form'));
  fit();
}
changeStyle();
frame.addEventListener('load', connect);
connect();
tools.addEventListener('change', (event) => {
  if (event.target.name === 'style') changeStyle();
  else frame.parentElement.dataset.device = event.target.value;
});

// The top-level comparison switch also changes the live preview. Keep the
// independent picker for comparing downloads without changing the site.
let libraryStyle = document.documentElement.dataset.junoStyle;
let previousPreview;
document.addEventListener('appearancechange', (event) => {
  const style = document.documentElement.dataset.junoStyle;
  if (style === libraryStyle) return;
  if (style === 'orbit') previousPreview = tools.querySelector('input[name=style]:checked').value;
  const name = event.detail?.restoring && previousPreview ? previousPreview : style;
  libraryStyle = style;
  const input = [...tools.querySelectorAll('input[name=style]')].find(
    (option) => option.value === name,
  );
  if (input) {
    input.checked = true;
    changeStyle();
  }
});
