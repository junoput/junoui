import { icon } from './catalogue.js';

document.querySelector('[aria-controls="side"]').addEventListener('click', (e) => {
  const collapsed = document.getElementById('side').classList.toggle('juno-rail--collapsed');
  e.currentTarget.setAttribute('aria-expanded', String(!collapsed));
});

const form = document.getElementById('preview-steps');
const steps = [...form.querySelectorAll('li')];
const panels = [...form.querySelectorAll('fieldset,p')];
const [back, next] = form.querySelectorAll('button');
let step = 0;

function show(index) {
  step = index;
  steps.forEach((item, n) => {
    item.dataset.state = n === step ? 'current' : n < step ? 'complete' : 'upcoming';
    item.removeAttribute('aria-current');
    if (step === n) item.setAttribute('aria-current', 'step');
    item.querySelector('.juno-stepper__marker').innerHTML =
      n < step ? icon('check', 'juno-icon--sm') : String(n + 1);
    panels[n].hidden = n !== step;
  });
  back.disabled = step === 0;
  const reviewing = step === steps.length - 1;
  if (reviewing)
    panels[step].textContent =
      `${form.elements.preview.value} · ${form.elements.device.value} preview`;
  next.innerHTML = reviewing
    ? 'Open starter ' + icon('arrow-up-right')
    : 'Next ' + icon('arrow-right');
  (panels[step].querySelector('input:checked') || next).focus({ preventScroll: true });
}

back.addEventListener('click', () => show(step - 1));
form.addEventListener('submit', (e) => {
  if (step === steps.length - 1) return;
  e.preventDefault();
  show(step + 1);
});

const pagination = document.querySelector('.juno-pagination');
const buttons = [...pagination.querySelectorAll('button')];
let page = 1;
pagination.addEventListener('click', (e) => {
  const n = buttons.indexOf(e.target.closest('button'));
  if (n < 0) return;
  page = n === 0 ? page - 1 : n === buttons.length - 1 ? page + 1 : n;
  pagination.querySelector('[aria-current]').removeAttribute('aria-current');
  buttons[page].setAttribute('aria-current', 'page');
  buttons[0].disabled = page === 1;
  buttons.at(-1).disabled = page === buttons.length - 2;
  pagination.previousElementSibling.textContent = `${page * 10 - 9}–${Math.min(page * 10, 25)} of 25 files`;
  if (buttons[n].disabled) buttons[page].focus();
});
