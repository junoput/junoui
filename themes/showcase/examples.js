// These are local interactions for the guides. A real app supplies the
// request, progress events and error recovery for its own data.
import { icon } from './catalogue.js';
import { copy, notify } from './feedback.js';

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const action = (name) => document.querySelector(`[data-demo="${name}"]`);

for (const button of document.querySelectorAll('[data-demo="save"]')) {
  button.addEventListener('click', async () => {
    if (button.ariaBusy === 'true') return;
    button.setAttribute('aria-busy', 'true');
    button.setAttribute('aria-disabled', 'true');
    await delay(1250);
    button.removeAttribute('aria-busy');
    button.removeAttribute('aria-disabled');
    notify('Changes saved in this example.');
  });
}

for (const button of document.querySelectorAll('[data-demo="copy-link"]')) {
  button.addEventListener('click', async () => {
    if (!(await copy(location.href))) {
      const input = document.createElement('input');
      input.value = location.href;
      input.className = 'juno-input';
      input.ariaLabel = 'Page link';
      input.readOnly = true;
      input.addEventListener('blur', () => input.remove(), { once: true });
      button.after(input);
      input.select();
    }
  });
}

action('favorite')?.addEventListener('click', (e) => {
  const button = e.currentTarget;
  const on = button.getAttribute('aria-pressed') !== 'true';
  button.setAttribute('aria-pressed', String(on));
  button.innerHTML = icon(on ? 'heart-fill' : 'heart');
});

const draft = document.querySelector('#remove-draft');
if (draft) {
  const button = document.querySelector('[data-open="remove-draft"]');
  const original = button.innerHTML;
  draft.addEventListener('close', () => {
    if (draft.returnValue !== 'confirm') return;
    button.removeAttribute('data-open');
    button.innerHTML = icon('arrow-bend-up-left') + ' Restore draft';
    notify('Sample draft deleted.');
    button.addEventListener(
      'click',
      (e) => {
        e.stopPropagation();
        button.innerHTML = original;
        button.dataset.open = draft.id;
        notify('Draft restored.');
      },
      { once: true },
    );
  });
}

const invite = document.querySelector('#invite');
if (invite) {
  const email = invite.elements.email;
  const hint = invite.querySelector('#invite-hint');
  const list = invite.querySelector('output');
  const people = new Set();
  const message = hint.textContent;
  function validate() {
    const valid = email.validity.valid;
    email.setAttribute('aria-invalid', String(!valid));
    hint.className = valid ? 'juno-field__help' : 'juno-field__error';
    hint.textContent = valid ? 'This demo won’t send an invitation.' : message;
    return valid;
  }
  email.addEventListener('input', validate);
  invite.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validate()) return email.focus();
    if (people.has(email.value)) return notify('Already on the list.', 'active');
    people.add(email.value);
    list.hidden = false;
    list.textContent = 'Added ' + Array.from(people).join(', ');
    email.select();
  });
  invite.addEventListener('reset', () => {
    people.clear();
    list.hidden = true;
    list.textContent = '';
    requestAnimationFrame(validate);
  });
}

const transfer = document.getElementById('transfer');
if (transfer) {
  const run = action('run');
  const reset = action('reset');
  const bar = transfer.querySelector('[role="progressbar"]');
  const label = transfer.querySelector('[role="status"]');
  let value = 42;
  let timer;
  function render() {
    const complete = value === 100;
    const verb = timer ? 'Pause' : complete ? 'Replay' : value ? 'Resume' : 'Start';
    const glyph = timer ? 'pause' : complete ? 'arrow-clockwise' : 'play';
    if (run.textContent.trim() !== verb) run.innerHTML = icon(glyph) + ' ' + verb;
    const status = timer
      ? 'Exporting…'
      : complete
        ? 'Export complete'
        : value
          ? 'Export paused'
          : 'Ready to export';
    if (label.textContent !== status) label.textContent = status;
    transfer.querySelector('[data-percent]').textContent = value + '%';
    bar.style.setProperty('--juno-progress', value);
    bar.setAttribute('aria-valuenow', String(value));
  }
  function stop() {
    clearInterval(timer);
    timer = undefined;
  }
  run.addEventListener('click', () => {
    if (timer) stop();
    else {
      if (value === 100) value = 0;
      timer = setInterval(() => {
        value++;
        if (value === 100) stop();
        render();
      }, 80);
    }
    render();
  });
  reset.addEventListener('click', () => {
    stop();
    value = 0;
    render();
  });
}

const recent = document.getElementById('recent-files');
if (recent) {
  action('retry').addEventListener('click', async () => {
    recent.dataset.junoState = 'loading';
    await delay(1100);
    recent.dataset.junoState = 'empty';
    if (document.activeElement === document.body) action('restart').focus({ preventScroll: true });
  });
  action('restart').addEventListener('click', () => {
    recent.dataset.junoState = 'error';
    action('retry').focus({ preventScroll: true });
  });
}

for (const [id, message] of [
  ['ov-modal', 'Sample project shared.'],
  ['ov-modal-danger', 'Changes discarded in this example.'],
]) {
  const dialog = document.getElementById(id);
  dialog?.addEventListener('close', () => {
    if (dialog.returnValue === 'confirm') notify(message);
  });
}

const sync = action('sync');
if (sync) {
  const alert = sync.closest('.juno-alert');
  const title = alert.querySelector('.juno-alert__title');
  const text = alert.querySelector('.juno-alert__text');
  const initial = [title.textContent, text.textContent, sync.textContent];
  const symbol = alert.querySelector('.juno-alert__icon');
  sync.addEventListener('click', async () => {
    if (sync.hasAttribute('aria-busy')) return;
    if (alert.classList.contains('juno--nominal')) {
      alert.classList.replace('juno--nominal', 'juno--warning');
      [title.textContent, text.textContent, sync.textContent] = initial;
      symbol.innerHTML = icon('cloud');
    } else {
      sync.setAttribute('aria-busy', 'true');
      sync.setAttribute('aria-disabled', 'true');
      title.textContent = 'Connecting…';
      await delay(1100);
      alert.classList.replace('juno--warning', 'juno--nominal');
      symbol.innerHTML = icon('cloud-check');
      title.textContent = 'Sync complete';
      text.textContent = 'All changes in this example are up to date.';
      sync.textContent = 'Replay example';
      sync.removeAttribute('aria-busy');
      sync.removeAttribute('aria-disabled');
    }
  });
}

const visits = document.getElementById('visits');
if (visits) {
  const line = visits.querySelector('polyline');
  const trends = {
    Day: [
      '486',
      'Down 4% from yesterday',
      '0,8 25,12 50,36 75,22 100,27 125,10 150,24 175,37 200,68 225,52 250,65 275,80 300,62 325,58 350,67 375,54 400,64',
    ],
    Week: ['2,840', 'Up 14% from last week', line.getAttribute('points')],
    Month: [
      '12,194',
      'Up 22% from last month',
      '0,85 20,66 40,80 60,55 80,60 100,49 120,35 140,60 160,51 180,67 200,48 220,55 240,42 260,46 280,24 300,39 320,32 340,14 360,21 380,7 400,10',
    ],
  };
  visits.addEventListener('change', (e) => {
    const [value, description, points] = trends[e.target.value];
    visits.querySelector('strong').textContent = value;
    visits.querySelector('p').textContent = description;
    visits.querySelector('svg').setAttribute('aria-label', 'Page views. ' + description);
    line.setAttribute('points', points);
  });
}
