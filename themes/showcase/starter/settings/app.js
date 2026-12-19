// Album-specific data lives here. The demo never changes the Photos library.
(() => {
  const form = document.getElementById('settings');
  const { album, cover, count } = form.elements;
  const image = document.getElementById('preview');
  const title = document.getElementById('album-title');
  const caption = document.getElementById('count');
  const key = 'junoui.demo.album.v1';

  function read() {
    return { album: album.value, cover: cover.value, count: count.checked };
  }

  function restore(values) {
    album.value = values.album;
    cover.value = values.cover;
    count.checked = values.count;
  }

  try {
    const values = JSON.parse(localStorage.getItem(key));
    if (
      typeof values?.album === 'string' &&
      values.album.trim() &&
      values.album.length <= album.maxLength &&
      [...cover].some((option) => option.value === values.cover) &&
      typeof values.count === 'boolean'
    ) {
      restore(values);
    }
  } catch {
    // A blocked store or damaged record must not prevent editing the example.
  }

  document.getElementById('theme-control').hidden = false;
  bindSettingsForm(form, {
    read,
    restore,
    preview(values) {
      const option = form.querySelector('[name=cover]:checked');
      const photo = option.nextElementSibling;
      if (image.src !== photo.src) image.src = photo.src;
      image.alt = option.getAttribute('aria-label');
      title.textContent = values.album.trim() || 'Untitled';
      caption.hidden = !values.count;
    },
    save(values) {
      localStorage.setItem(key, JSON.stringify(values));
    },
  });
})();
