// The document already scrolls without script. Enhance only the presentation
// and destinations. Leave browser scroll restoration and gestures intact.
(() => {
  const wall = document.querySelector('main');
  const tiles = [...wall.querySelectorAll('a')];
  const grid = document.getElementById('grid');
  const large = document.getElementById('large');
  const style = document.getElementById('style');
  const params = new URLSearchParams(location.search);
  // A library launched from the Home Screen has no translucent override.
  // Keep the same status bar when opening a photo or adding a fresh icon.
  const system =
    params.get('status') === 'system' ||
    navigator.standalone === true ||
    matchMedia('(display-mode: standalone)').matches;
  function linkPhotos() {
    for (const tile of tiles) {
      const target = new URL(system ? './system.html' : './index.html', location.href);
      target.searchParams.set('photo', tile.id);
      const actions = params.get('actions');
      if (actions === 'bottom' || actions === 'side') target.searchParams.set('actions', actions);
      target.searchParams.set('style', document.documentElement.dataset.junoStyle);
      if (wall.classList.contains('large')) target.searchParams.set('size', 'large');
      tile.href = target.href;
    }
  }
  function resize(useLarge) {
    const y = window.innerHeight / 2;
    const anchor = scrollY > 0 && tiles.find((tile) => tile.getBoundingClientRect().bottom > y);
    const before = anchor && anchor.getBoundingClientRect().top;
    wall.classList.toggle('large', useLarge);
    grid.setAttribute('aria-pressed', String(!useLarge));
    large.setAttribute('aria-pressed', String(useLarge));
    linkPhotos();
    if (anchor) window.scrollBy(0, anchor.getBoundingClientRect().top - before);
  }
  function remember() {
    try {
      history.replaceState(
        {
          large: wall.classList.contains('large'),
          style: document.documentElement.dataset.junoStyle,
        },
        '',
      );
    } catch {
      // Some file: contexts disallow session history writes.
    }
  }
  if (history.state?.style && history.state.style !== document.documentElement.dataset.junoStyle)
    style.click();
  resize(history.state?.large ?? params.get('size') === 'large');
  grid.addEventListener('click', () => {
    resize(false);
    remember();
  });
  large.addEventListener('click', () => {
    resize(true);
    remember();
  });
  style.addEventListener('click', () => {
    linkPhotos();
    remember();
  });
  if ('serviceWorker' in navigator && isSecureContext && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
})();
