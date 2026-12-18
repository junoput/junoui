import { icon } from './catalogue.js';
import { notify } from './feedback.js';

const files = document.getElementById('files');
const table = document.getElementById('file-table');
const viewport = table.parentElement;
const body = table.tBodies[0];
const rows = [...body.rows];
const header = table.tHead;
const all = header.querySelector('input');
const bar = files.querySelector('.juno-table__bulk');
const search = files.querySelector('input[type=search]');
const size = files.querySelector('select');
const empty = files.querySelector('.juno-table__empty');
const range = files.querySelector('#range');
const [prev, next] = files.querySelectorAll('.juno-table__foot button');
let page = 0;
let visible = [];

const checkbox = (row) => row.querySelector('.juno-checkbox');
const selected = () => rows.filter((row) => checkbox(row).checked);
function sync() {
  for (const row of rows) row.setAttribute('aria-selected', String(checkbox(row).checked));
  const count = selected().length;
  const current = visible.filter((row) => checkbox(row).checked).length;
  all.disabled = !visible.length;
  all.checked = current > 0 && current === visible.length;
  all.indeterminate = current > 0 && current < visible.length;
  bar.hidden = !count;
  bar.querySelector('[role=status]').textContent =
    `${count} selected` + (current < count ? ` (${count - current} on other pages)` : '');
}

// Filtering and page changes only toggle visibility. The same nodes keep their
// checkbox and edit state across pagination, sorting and appearance changes.
function render() {
  const query = search.value.trim().toLowerCase();
  const matched = rows.filter((row) => row.textContent.toLowerCase().includes(query));
  const length = size.value === 'all' ? rows.length : Number(size.value);
  page = Math.max(0, Math.min(page, Math.ceil(matched.length / length) - 1));
  const start = page * length;
  visible = matched.slice(start, start + length);
  for (const row of rows) row.hidden = !visible.includes(row);
  empty.hidden = matched.length > 0;
  range.textContent = matched.length
    ? `${start + 1}–${start + visible.length} of ${matched.length}`
    : '0 results';
  prev.disabled = page === 0;
  next.disabled = start + length >= matched.length;
  sync();
}

function sort() {
  const headerCell = header.querySelector('th[aria-sort]');
  const column = headerCell.cellIndex;
  const order = headerCell.getAttribute('aria-sort') === 'ascending' ? 1 : -1;
  const numeric = headerCell.classList.contains('juno-table__num');
  const value = (row) => row.cells[column].textContent.trim();
  rows.sort(
    (a, b) =>
      order *
      (numeric
        ? parseFloat(value(a)) - parseFloat(value(b))
        : value(a).localeCompare(value(b), 'en', { numeric: true })),
  );
  body.append(...rows);
  render();
}

header.querySelectorAll('.juno-table__sort').forEach((button) => {
  const th = button.closest('th');
  th.addEventListener('click', () => {
    const descending = th.getAttribute('aria-sort') === 'ascending';
    header.querySelector('[aria-sort]')?.removeAttribute('aria-sort');
    th.setAttribute('aria-sort', descending ? 'descending' : 'ascending');
    page = 0;
    sort();
    viewport.scrollTop = 0;
  });
});

function resetPage() {
  page = 0;
  viewport.scrollTop = 0;
  render();
}
function clearSelection() {
  for (const row of rows) checkbox(row).checked = false;
}
search.addEventListener('input', () => {
  clearSelection();
  resetPage();
});
size.addEventListener('change', resetPage);
files
  .querySelector('#zebra')
  .addEventListener('change', (e) => table.classList.toggle('juno-table--zebra', e.target.checked));
empty.querySelector('button').addEventListener('click', () => {
  search.value = '';
  search.focus();
  resetPage();
});
prev.addEventListener('click', () => {
  page--;
  render();
  viewport.scrollTop = 0;
});
next.addEventListener('click', () => {
  page++;
  render();
  viewport.scrollTop = 0;
});
body.addEventListener('change', sync);
all.addEventListener('change', () => {
  for (const row of visible) checkbox(row).checked = all.checked;
  sync();
});
bar.addEventListener('click', (e) => {
  const action = e.target.closest('[data-bulk]')?.dataset.bulk;
  if (!action) return;
  if (action !== 'clear') {
    const choices = selected();
    const publish = action === 'publish';
    for (const row of choices) {
      const badge = row.querySelector('.juno-badge');
      badge.className = publish
        ? 'juno-badge juno-badge--soft juno--nominal'
        : 'juno-badge juno-badge--outline juno--muted';
      badge.innerHTML = publish ? icon('check-circle') + ' Published' : icon('pencil') + ' Draft';
    }
    notify(
      `${choices.length} ${choices.length === 1 ? 'file' : 'files'} ${publish ? 'published' : 'moved to drafts'}.`,
    );
  }
  clearSelection();
  sort();
  (all.disabled ? search : all).focus({ preventScroll: true });
});

body.addEventListener('click', (e) => {
  const button = e.target.closest('.juno-table__mark');
  if (!button) return;
  const row = button.closest('tr');
  const label = button.querySelector('span');
  const previous = label.textContent;
  const field = document.createElement('input');
  field.className = 'juno-table__edit-input';
  field.value = previous;
  field.maxLength = 32;
  field.setAttribute('aria-label', 'File name');
  button.replaceWith(field);
  field.focus();
  field.select();
  let restore = false;
  field.addEventListener('keydown', (event) => {
    if (event.isComposing || !['Enter', 'Escape'].includes(event.key)) return;
    event.preventDefault();
    if (event.key === 'Escape') field.value = previous;
    restore = true;
    field.blur();
  });
  field.addEventListener(
    'blur',
    () => {
      const name = field.value.trim() || previous;
      label.textContent = name;
      checkbox(row).setAttribute('aria-label', 'Select ' + name);
      button.setAttribute('aria-label', 'Rename ' + name);
      field.replaceWith(button);
      if (name !== previous) {
        sort();
        notify('Renamed to ' + name + '.');
      }
      if (restore) (row.hidden ? search : button).focus({ preventScroll: true });
    },
    { once: true },
  );
});
render();
