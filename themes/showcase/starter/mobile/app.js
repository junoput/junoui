// Replace the example's content and persistence without changing its skin.
(() => {
  const byId = (id) => document.getElementById(id);
  const main = document.querySelector('main');
  const links = Array.from(document.querySelectorAll('nav a'));
  const checks = Array.from(document.querySelectorAll('.tasks input'));
  const form = byId('new-note');
  const list = byId('notes');
  const storageKey = 'junoui:flight-log:' + location.pathname.replace(/index\.html$/, '');
  let notes = [];

  function navigate(focus) {
    const selected = links.find((a) => a.hash === location.hash) || links[0];
    for (const link of links) {
      if (link === selected) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
      byId('view-' + link.hash.slice(1)).hidden = link !== selected;
    }
    main.scrollTop = 0;
    if (focus) main.querySelector('section:not([hidden]) h2').focus({ preventScroll: true });
  }
  window.addEventListener('hashchange', () => navigate(true));
  navigate(false);

  function memoryOnly() {
    byId('storage').textContent =
      'Storage unavailable. Changes last until you close or reload this page.';
  }
  function persist() {
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({ notes, checks: checks.map((item) => item.checked) }),
      );
    } catch {
      memoryOnly();
    }
  }
  function progress() {
    const count = checks.filter((item) => item.checked).length;
    byId('progress').max = checks.length;
    byId('progress').value = count;
    for (const output of document.querySelectorAll('[data-count]'))
      output.textContent = `${count} of ${checks.length}`;
  }
  for (const check of checks)
    check.addEventListener('change', () => {
      progress();
      persist();
    });

  function entry(text) {
    const row = byId('entry').content.firstElementChild.cloneNode(true);
    row.querySelector('span').textContent = text;
    const remove = row.querySelector('button');
    remove.setAttribute('aria-label', 'Delete note ' + text);
    remove.addEventListener('click', () => {
      const next =
        (row.nextElementSibling || row.previousElementSibling)?.querySelector('button') ||
        form.elements.note;
      notes.splice([...list.children].indexOf(row), 1);
      row.remove();
      next.focus();
      byId('message').textContent = 'Note deleted.';
      persist();
    });
    return row;
  }
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved?.checks))
      checks.forEach((box, i) => {
        if (typeof saved.checks[i] === 'boolean') box.checked = saved.checks[i];
      });
    if (Array.isArray(saved?.notes))
      notes = saved.notes.filter((note) => typeof note === 'string' && note.length <= 240);
  } catch {
    memoryOnly();
  }
  progress();
  for (const text of notes) list.append(entry(text));

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const input = form.elements.note;
    const text = input.value.trim();
    if (!text) {
      input.focus();
      return;
    }
    notes.unshift(text);
    list.prepend(entry(text));
    input.value = '';
    input.blur();
    persist();
    byId('message').textContent = `Note added. ${notes.length} total.`;
  });

  // A local file or plain HTTP preview also works, without an offline cache.
  if ('serviceWorker' in navigator && isSecureContext && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      byId('storage').textContent += ' Offline launch unavailable.';
    });
  }
})();
