import { notify } from './feedback.js';

const library = document.getElementById('library');
const back = library.querySelector('.juno-navbar__back');
const title = library.querySelector('.juno-navbar__title');
const content = library.querySelector('.juno-app-shell__main');
const list = library.querySelector('.juno-list');
const items = [...list.querySelectorAll('li')];
const empty = list.querySelector('.juno-empty');
const links = [...library.querySelectorAll('.juno-dock__item')];
const detail = document.getElementById('file-detail');
const favorite = detail.querySelector('input');
const archive = detail.querySelector('button');
let current = 0;
let file;

function showList(index) {
  current = index;
  const destination = links[index];
  for (const link of links) link.removeAttribute('aria-current');
  destination.setAttribute('aria-current', 'page');
  title.textContent = destination.querySelector('.juno-dock__label').textContent;
  for (const item of items) {
    const archived = item.dataset.archived === 'true';
    item.hidden =
      index === 2 ? !archived : archived || (index === 1 && item.dataset.favorite !== 'true');
  }
  const none = items.every((item) => item.hidden);
  list.querySelector('ul').hidden = none;
  empty.hidden = !none;
  list.hidden = false;
  detail.hidden = true;
  back.hidden = true;
  content.scrollTop = 0;
}
links.forEach((link, index) => link.addEventListener('click', () => showList(index)));
list.addEventListener('click', (e) => {
  const item = e.target.closest('li');
  if (!item) return;
  file = item;
  const name = file.querySelector('.juno-list__label').textContent;
  title.textContent = name;
  detail.querySelector('p').textContent = file.querySelector('.juno-list__support').textContent;
  favorite.checked = file.dataset.favorite === 'true';
  archive.querySelector('span').textContent =
    file.dataset.archived === 'true' ? 'Restore file' : 'Archive';
  back.hidden = false;
  list.hidden = true;
  detail.hidden = false;
  title.focus({ preventScroll: true });
});
back.addEventListener('click', () => {
  showList(current);
  (file.hidden ? links[current] : file.querySelector('button')).focus({ preventScroll: true });
});
favorite.addEventListener('change', () => (file.dataset.favorite = String(favorite.checked)));
archive.addEventListener('click', () => {
  const archived = file.dataset.archived !== 'true';
  file.dataset.archived = String(archived);
  showList(current);
  links[current].focus({ preventScroll: true });
  notify(archived ? 'Moved to Archive.' : 'Restored to Files.');
});
