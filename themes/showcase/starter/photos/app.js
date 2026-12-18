// The files and favorites here are demo data. Replace these records with
// your own photo model and keep the frame, controls and native scroll track.
(() => {
  const samples = [
    [
      'matterhorn',
      'Matterhorn',
      'Sam Ferrara',
      'A snow-covered peak breaking through cloud at sunset',
      '39% 50%',
    ],
    [
      'waves',
      'Tide line',
      'Matthew Kane',
      'A turquoise wave meeting a pale beach from above',
      '54% 50%',
    ],
    [
      'dusk',
      'Cloud level',
      'Paul-Vincent Roll',
      'A plane wing against a peach evening sky',
      '50% 45%',
    ],
    [
      'woodland',
      'Low cloud',
      'Roksolana Zasiadko',
      'Mountain fog rising between dark evergreen trees',
      '48% 50%',
    ],
    [
      'sandstone',
      'Sandstone',
      'Fineas Anton',
      'Sunlit sandstone cliffs against a blue sky',
      '56% 50%',
    ],
    [
      'horizon',
      'Majorca',
      'Benjamin Voros',
      'Sunset over the coast through an airplane window',
      '50% 60%',
    ],
    [
      'valley',
      'Alpine valley',
      'Gabriel Garcia Marengo',
      'A green valley below distant snowy peaks',
      '60% 50%',
    ],
    [
      'forest',
      'Pine forest',
      'Laura Lefurgey-Smith',
      'Blue pine trees fading into white mist',
      '54% 52%',
    ],
  ];
  const photos = [];
  const id = (name) => document.getElementById(name);
  const header = document.querySelector('header');
  const footer = document.querySelector('footer');
  const viewer = id('viewer');
  const strip = id('strip');
  const grid = id('grid');
  const controls = document.querySelector('.controls');
  const filters = document.querySelector('.filters');
  const details = id('details');
  const shortMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let index = 0;
  let favoritesOnly = false;
  let scrollFrame;
  let target;
  let noticeTimer;
  const storageKey = 'junoui:photo-favorites';
  const favorites = new Set();
  try {
    for (const name of JSON.parse(localStorage.getItem(storageKey)) || []) {
      if (samples.some((sample) => sample[0] === name)) favorites.add(name);
    }
  } catch {
    /* The viewer can keep working without storage. */
  }

  function announce(message) {
    id('notice').textContent = message;
    id('notice').hidden = false;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => {
      id('notice').hidden = true;
    }, 3500);
  }
  function glyph(button, name) {
    button.querySelector('use').setAttribute('href', '#juno-i-' + name);
  }
  function label(button, text) {
    button.setAttribute('aria-label', text);
    button.title = text;
  }
  function activeButton(button, active) {
    button.setAttribute('aria-pressed', String(active));
  }
  function favoriteButton(photo) {
    const button = id('heart');
    activeButton(button, photo.favorite);
    glyph(button, photo.favorite ? 'heart-fill' : 'heart');
    photo.tile.querySelector('.juno-icon').toggleAttribute('hidden', !photo.favorite);
  }
  const zoom = createPhotoZoom(
    viewer,
    id('pinch'),
    () => chrome(header.hidden),
    (scale) => {
      const enlarged = scale > 1;
      if (enlarged === id('fit').hasAttribute('data-reset')) return;
      id('fit').toggleAttribute('data-reset', enlarged);
      label(id('fit'), enlarged ? 'Reset zoom' : 'Fit whole photo');
      glyph(
        id('fit'),
        enlarged
          ? 'magnifying-glass'
          : viewer.classList.contains('fit')
            ? 'arrows-out'
            : 'bounding-box',
      );
      if (enlarged) id('fit').removeAttribute('aria-pressed');
      else activeButton(id('fit'), viewer.classList.contains('fit'));
    },
  );
  function chrome(visible) {
    header.hidden = footer.hidden = !visible;
    if (visible) centerThumb();
    const slide = photos[index].slide;
    label(slide, visible ? 'Hide controls' : 'Show controls');
    slide.focus({ preventScroll: true });
  }
  function addPhoto(photo) {
    const at = photos.length;
    function imageButton(container, text) {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', text);
      const image = document.createElement('img');
      image.alt = '';
      image.src = photo.url;
      image.draggable = false;
      image.style.objectPosition = photo.position;
      button.append(image);
      container.append(button);
      return button;
    }
    const slide = imageButton(viewer, 'Hide controls');
    const image = slide.firstElementChild;
    image.alt = photo.alt;
    slide.tabIndex = -1;
    slide.setAttribute('aria-hidden', 'true');
    // Touch taps are handled on the image so a pair of taps is one zoom.
    // Keep keyboard, assistive technology and mouse activation native.
    slide.addEventListener('click', (event) => {
      if (!event.detail || !zoom.handledTouch()) chrome(header.hidden);
    });
    const thumb = imageButton(strip, `View ${photo.name}`);
    thumb.addEventListener('click', () => show(at));
    const tile = imageButton(grid, `Open ${photo.name}`);
    tile.addEventListener('click', () => library(false, at));
    const star = id('heart').querySelector('svg').cloneNode(true);
    star.querySelector('use').setAttribute('href', '#juno-i-heart-fill');
    star.toggleAttribute('hidden', !photo.favorite);
    tile.append(star);
    photos.push({ ...photo, slide, image, thumb, tile });
  }
  for (const [key, name, author, alt, position] of samples) {
    addPhoto({
      key,
      name,
      author,
      alt,
      position,
      url: './images/' + key + '.jpg',
      favorite: favorites.has(key),
    });
  }

  // Safari may extend the page colour around the camera. Match the visible
  // crop in either entry point. Only bundled examples go through canvas.
  const edgeTheme = document.querySelector('meta[name="theme-color"]');
  function setEdge(color = '#101114') {
    const style = document.documentElement.style;
    if (style.getPropertyValue('--photo-edge') !== color) style.setProperty('--photo-edge', color);
    if (edgeTheme && edgeTheme.content !== color) edgeTheme.content = color;
  }
  function matchEdge() {
    const photo = photos[index];
    const img = photo.image;
    const w = viewer.clientWidth,
      h = viewer.clientHeight;
    if (!photo.key || !w || !h || viewer.classList.contains('fit')) return setEdge();
    if (!img.complete) {
      img.onload = img.onerror = matchEdge;
      return;
    }
    if (!img.naturalWidth) return setEdge();
    const crop = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const [left, top] = getComputedStyle(img).objectPosition.split(' ').map(parseFloat);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d');
    if (!ctx) return setEdge();
    try {
      ctx.drawImage(
        img,
        ((img.naturalWidth - w / crop) * left) / 100,
        ((img.naturalHeight - h / crop) * top) / 100,
        w / crop,
        Math.min(8, h / crop),
        0,
        0,
        1,
        1,
      );
      const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
      setEdge('#' + [r, g, b].map((value) => value.toString(16).padStart(2, '0')).join(''));
    } catch {
      // File URLs and private canvases can prevent pixel reads.
      setEdge();
    }
  }

  function centerThumb() {
    // The selection can change while controls are hidden. Re-read the
    // current axis on reveal, without scrolling the document or the photo.
    if (!strip.clientWidth) return;
    const thumb = photos[index].thumb.getBoundingClientRect();
    const bounds = strip.getBoundingClientRect();
    if (getComputedStyle(strip).flexDirection === 'column') {
      strip.scrollTop += thumb.top + thumb.height / 2 - bounds.top - bounds.height / 2;
    } else {
      strip.scrollLeft += thumb.left + thumb.width / 2 - bounds.left - bounds.width / 2;
    }
  }
  function select(at) {
    if (at !== index) zoom.reset();
    const last = photos[index];
    const moveFocus = document.activeElement === last.slide && index !== at;
    last.slide.tabIndex = -1;
    last.thumb.removeAttribute('aria-current');
    index = at;
    const current = photos[index];
    current.slide.tabIndex = 0;
    current.slide.removeAttribute('aria-hidden');
    label(current.slide, header.hidden ? 'Show controls' : 'Hide controls');
    current.slide.setAttribute('aria-description', current.alt);
    if (moveFocus) current.slide.focus({ preventScroll: true });
    if (last !== current) last.slide.setAttribute('aria-hidden', 'true');
    id('title').textContent = current.name;
    id('number').textContent = `${at + 1} of ${photos.length}`;
    current.thumb.setAttribute('aria-current', 'true');
    centerThumb();
    id('prev').disabled = index === 0;
    id('next').disabled = index === photos.length - 1;
    favoriteButton(current);
    matchEdge();
  }
  const direction = () => (getComputedStyle(viewer).direction === 'rtl' ? -1 : 1);
  function show(at, animate = true) {
    if (at < 0 || at >= photos.length) return;
    // A quick Favorite or Info tap during a transition should belong to
    // the chosen photo. Ignore the intermediate scroll positions until a
    // swipe, wheel event or new navigation takes over.
    const left = direction() * at * viewer.clientWidth;
    const smooth =
      animate && !shortMotion.matches && Math.abs(left - viewer.scrollLeft) <= viewer.clientWidth;
    target = smooth && Math.abs(left - viewer.scrollLeft) > 0.5 ? left : undefined;
    select(at);
    viewer.scrollTo({ left, behavior: smooth ? 'smooth' : 'instant' });
  }
  function interrupt() {
    target = undefined;
  }
  for (const event of ['pointerdown', 'touchstart', 'wheel']) {
    viewer.addEventListener(event, interrupt, { passive: true });
  }
  viewer.addEventListener('scroll', () => {
    if (scrollFrame || viewer.hidden) return;
    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = 0;
      if (!viewer.clientWidth || syncGeometry()) return;
      if (target !== undefined && Math.abs(target - viewer.scrollLeft) > 0.5) return;
      target = undefined;
      const visible = Math.round(Math.abs(viewer.scrollLeft) / viewer.clientWidth);
      if (visible !== index && photos[visible]) select(visible);
    });
  });
  // WebKit can send a scroll event before a resize callback, and mirrors
  // the old scroll position on a direction change. Anchor the selected
  // photo before interpreting that offset as a swipe.
  let lastWidth = viewer.clientWidth;
  let lastHeight = viewer.clientHeight;
  let lastDirection = direction();
  function syncGeometry() {
    const nextDirection = direction();
    if (
      viewer.clientWidth === lastWidth &&
      viewer.clientHeight === lastHeight &&
      nextDirection === lastDirection
    )
      return false;
    lastWidth = viewer.clientWidth;
    lastHeight = viewer.clientHeight;
    lastDirection = nextDirection;
    zoom.reset();
    if (lastWidth && !viewer.hidden) show(index, false);
    return true;
  }
  new ResizeObserver(syncGeometry).observe(viewer);
  id('prev').addEventListener('click', () => show(index - 1));
  id('next').addEventListener('click', () => show(index + 1));
  id('heart').addEventListener('click', () => {
    const current = photos[index];
    current.favorite = !current.favorite;
    favoriteButton(current);
    if (!current.key) return;
    if (current.favorite) favorites.add(current.key);
    else favorites.delete(current.key);
    try {
      localStorage.setItem(storageKey, JSON.stringify([...favorites]));
    } catch {
      announce('Favorites will last only for this visit.');
    }
  });
  id('fit').addEventListener('click', () => {
    if (zoom.active) {
      zoom.reset();
      return;
    }
    const fitting = viewer.classList.toggle('fit');
    matchEdge();
    activeButton(id('fit'), fitting);
    glyph(id('fit'), fitting ? 'arrows-out' : 'bounding-box');
  });

  const params = new URLSearchParams(location.search);
  // The photo stays mounted when the action row moves. A preview URL can
  // demonstrate either layout without overwriting the installed preference.
  const bottom = id('bottom');
  const layoutKey = 'junoui:landscape-actions';
  const requested = params.get('actions');
  if (requested === 'bottom' || requested === 'side') bottom.checked = requested === 'bottom';
  else {
    try {
      bottom.checked = localStorage.getItem(layoutKey) === 'bottom';
    } catch {
      /* optional */
    }
  }
  function positionActions() {
    for (const group of [controls, filters])
      group.toggleAttribute('data-juno-bottom-actions', bottom.checked);
  }
  positionActions();
  bottom.addEventListener('change', () => {
    positionActions();
    if (window !== window.top) return;
    try {
      localStorage.setItem(layoutKey, bottom.checked ? 'bottom' : 'side');
    } catch {
      /* The choice is still usable for this visit. */
    }
  });

  // An explicit library link opens a bundled photo. Ignore unknown keys.
  const entry = photos.findIndex((photo) => photo.key === params.get('photo'));
  const libraryButton = id('library');
  if (entry >= 0) {
    label(libraryButton, 'Back to Landscapes');
    glyph(libraryButton, 'caret-left');
    libraryButton.removeAttribute('aria-expanded');
    libraryButton.removeAttribute('aria-controls');
  }
  function toggleLibrary() {
    if (entry < 0) return library(grid.hidden);
    const destination = new URL('./library.html', location.href);
    const referrer = document.referrer && new URL(document.referrer);
    if (
      history.length > 1 &&
      referrer &&
      referrer.origin === destination.origin &&
      referrer.pathname === destination.pathname
    ) {
      history.back();
      return;
    }
    // A direct link or new tab has no previous library entry.
    if (location.pathname.endsWith('/system.html'))
      destination.searchParams.set('status', 'system');
    destination.searchParams.set('style', document.documentElement.dataset.junoStyle);
    if (params.get('size') === 'large') destination.searchParams.set('size', 'large');
    if (requested === 'bottom' || requested === 'side')
      destination.searchParams.set('actions', bottom.checked ? 'bottom' : 'side');
    destination.hash = photos[index].key || photos[entry].key;
    location.replace(destination.href);
  }
  function filter(only) {
    favoritesOnly = only;
    activeButton(id('all'), !only);
    activeButton(id('favorites'), only);
    let count = 0;
    for (const photo of photos) {
      photo.tile.hidden = only && !photo.favorite;
      if (!photo.tile.hidden) count++;
    }
    id('empty').hidden = count > 0;
    id('title').textContent = only ? 'Favorites' : 'Library';
    id('number').textContent = count + (count === 1 ? ' photo' : ' photos');
    grid.scrollTop = 0;
  }
  function library(open, at = index) {
    if (entry < 0) {
      libraryButton.setAttribute('aria-expanded', String(open));
      label(libraryButton, open ? 'Close library' : 'Open library');
      glyph(libraryButton, open ? 'x' : 'squares-four');
    }
    grid.hidden = filters.hidden = !open;
    viewer.hidden = controls.hidden = strip.hidden = open;
    if (open) {
      zoom.reset();
      matchEdge();
      filter(favoritesOnly);
      const target = photos[index].tile;
      if (!target.hidden) target.focus();
      else id('all').focus();
    } else {
      id('empty').hidden = true;
      show(at, false);
      photos[at].slide.focus({ preventScroll: true });
    }
  }
  libraryButton.addEventListener('click', toggleLibrary);
  id('all').addEventListener('click', () => filter(false));
  id('favorites').addEventListener('click', () => filter(true));
  document.addEventListener('keydown', (event) => {
    if (details.open || event.metaKey || event.ctrlKey || event.altKey) return;
    if (!viewer.hidden && zoom.key(event)) return;
    if (event.key === 'Escape') {
      if (viewer.hidden) library(false);
      else if (header.hidden) chrome(true);
      else toggleLibrary();
      return;
    }
    if (viewer.hidden) return;
    const step = direction();
    const keys = {
      ArrowRight: index + step,
      ArrowLeft: index - step,
      Home: 0,
      End: photos.length - 1,
    };
    if (Object.hasOwn(keys, event.key)) {
      event.preventDefault();
      show(keys[event.key]);
    }
  });

  // Some browsers don't focus a button on a pointer click. Restore the
  // dialog's opener explicitly so Tab continues in the same toolbar.
  details.addEventListener('close', () => id('info').focus({ preventScroll: true }));
  id('info').addEventListener('click', () => {
    const current = photos[index];
    id('name').textContent = current.name;
    id('pixels').textContent = `${current.image.naturalWidth} × ${current.image.naturalHeight}`;
    id('author').textContent = current.author;
    id('save').href = current.url;
    id('save').download = current.key ? current.key + '.jpg' : current.name;
    id('zoom').textContent = zoom.active ? 'Reset zoom' : 'Zoom in';
    details.showModal();
  });
  id('zoom').addEventListener('click', () => {
    details.close();
    if (zoom.active) zoom.reset();
    else zoom.adjust(1);
  });
  id('add').addEventListener('click', () => id('files').click());
  id('files').addEventListener('change', async (event) => {
    const files = Array.from(event.target.files);
    event.target.value = '';
    const start = photos.length;
    let failed = 0;
    for (const file of files) {
      if (!file.type.startsWith('image/')) {
        failed++;
        continue;
      }
      const url = URL.createObjectURL(file);
      const image = new Image();
      image.src = url;
      try {
        await image.decode();
        addPhoto({
          name: file.name,
          author: 'This device',
          url,
          alt: file.name,
          position: 'center',
          favorite: false,
        });
      } catch {
        URL.revokeObjectURL(url);
        failed++;
      }
    }
    if (photos.length > start) library(false, start);
    if (failed) announce('Some files could not be opened on this device.');
  });
  show(Math.max(entry, 0), false);
  if ('serviceWorker' in navigator && isSecureContext && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker
      .register('./sw.js')
      .catch(() => announce('Offline launch unavailable.'));
  }

  // Optional photo interaction. At 1× the browser owns horizontal paging.
  // Only the media surface handles two-finger input and one-finger panning.
  function createPhotoZoom(viewer, enabled, toggle, update) {
    let image, start, press, lastTap, tapTimer;
    let touchTime = -Infinity;
    const surface = viewer.closest('.juno-frame--bleed');
    function cancelTap() {
      clearTimeout(tapTimer);
      lastTap = undefined;
    }
    const tapDelay = 270;
    function tap(position, ended) {
      if (position.repeat) {
        if (scale > 1) {
          reset();
          return;
        }
        begin(position);
        draw(position, 2);
        start = undefined;
        return;
      }
      lastTap = { x: position.x, y: position.y, ended };
      clearTimeout(tapTimer);
      tapTimer = setTimeout(() => {
        lastTap = undefined;
        toggle();
      }, tapDelay);
    }
    let scale = 1;
    let x = 0,
      y = 0;
    let width, height;
    const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
    const bound = (point, frame, content) =>
      content < frame ? (frame - content) / 2 : clamp(point, frame - content, 0);

    function reset() {
      cancelTap();
      press = undefined;
      if (image) {
        for (const prop of ['width', 'height', 'transform']) image.style.removeProperty(prop);
        image.removeAttribute('data-zoomed');
      }
      image = start = undefined;
      scale = 1;
      viewer.removeAttribute('data-zoomed');
      update(1);
    }

    // Use the actual image rectangle so even pixels cropped by object-fit:
    // cover are reachable. Record the image point under the pinch midpoint.
    function begin(point) {
      if (!image) {
        const photo = viewer.querySelector('button[tabindex="0"] img');
        if (!photo?.naturalWidth) return;
        const fit = viewer.classList.contains('fit');
        const ratio = (fit ? Math.min : Math.max)(
          viewer.clientWidth / photo.naturalWidth,
          viewer.clientHeight / photo.naturalHeight,
        );
        width = photo.naturalWidth * ratio;
        height = photo.naturalHeight * ratio;
        const pos = getComputedStyle(photo).objectPosition.split(' ').map(parseFloat);
        x = ((viewer.clientWidth - width) * pos[0]) / 100;
        y = ((viewer.clientHeight - height) * pos[1]) / 100;
        image = photo;
      }
      start = {
        x: (point.x - x) / scale,
        y: (point.y - y) / scale,
        scale,
        distance: point.distance,
      };
    }
    function draw(point, next) {
      if (!start) return;
      scale = clamp(next, 1, 4);
      x = bound(point.x - start.x * scale, viewer.clientWidth, width * scale);
      y = bound(point.y - start.y * scale, viewer.clientHeight, height * scale);
      viewer.setAttribute('data-zoomed', '');
      image.setAttribute('data-zoomed', '');
      image.style.width = width + 'px';
      image.style.height = height + 'px';
      image.style.transform = `translate3d(${x}px,${y}px,0) scale(${scale})`;
      update(scale);
    }
    const center = () => ({ x: viewer.clientWidth / 2, y: viewer.clientHeight / 2 });
    function adjust(amount) {
      if (scale + amount <= 1) {
        reset();
        return;
      }
      begin(center());
      draw(center(), scale + amount);
      start = undefined;
    }

    function point(touches) {
      const rect = viewer.getBoundingClientRect();
      const [a, b = a] = touches;
      return {
        x: (a.clientX + b.clientX) / 2 - rect.left,
        y: (a.clientY + b.clientY) / 2 - rect.top,
        distance: Math.max(1, Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY)),
      };
    }
    function cancel(event) {
      if (event.cancelable) event.preventDefault();
    }
    function touch(event) {
      if (viewer.hidden || event.target.closest('dialog')) return;
      const list = event.touches;
      const onPhoto = viewer.contains(event.target);
      if (!onPhoto && list.length < 2 && !start) return;
      if (onPhoto) touchTime = performance.now();
      if (event.type === 'touchcancel') {
        press = undefined;
        if (start && scale <= 1.01) reset();
        start = undefined;
        return;
      }
      if (!list.length) {
        if (press && event.timeStamp - press.when < 450) {
          cancel(event);
          tap(press, event.timeStamp);
        }
        press = undefined;
        if (start && scale <= 1.01) reset();
        start = undefined;
        return;
      }
      const here = point(list);
      if (list.length > 1) {
        cancel(event);
        press = undefined;
        cancelTap();
        if (!enabled.checked) return;
      } else if (event.type === 'touchstart' && onPhoto) {
        // Reserve a double tap on contact. The second press can finish
        // after the single-tap delay, or turn into a drag or pinch.
        const repeat =
          lastTap &&
          event.timeStamp - lastTap.ended <= tapDelay &&
          Math.hypot(lastTap.x - here.x, lastTap.y - here.y) < 32;
        if (repeat) cancelTap();
        press = { ...here, when: event.timeStamp, repeat };
      } else if (press && Math.hypot(here.x - press.x, here.y - press.y) > 10) press = undefined;
      if (list.length === 1 && scale === 1 && !start) return;
      if (event.type === 'touchmove') {
        cancel(event);
        if (start) draw(here, (start.scale * here.distance) / start.distance);
      } else begin(here);
    }
    // One finger can land over the filmstrip during a pinch. Handle the
    // pair on the common frame, leaving ordinary button taps and swipes alone.
    for (const event of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) {
      surface.addEventListener(event, touch, { passive: false, capture: true });
    }
    for (const event of ['gesturestart', 'gesturechange']) {
      surface.addEventListener(
        event,
        (e) => {
          if (!e.target.closest('dialog')) cancel(e);
        },
        { passive: false },
      );
    }

    function key(event) {
      const arrows = {
        ArrowUp: [0, 60],
        ArrowDown: [0, -60],
        ArrowLeft: [60, 0],
        ArrowRight: [-60, 0],
      };
      if (event.key === '+' || event.key === '=') adjust(0.5);
      else if (event.key === '-') adjust(-0.5);
      else if (scale > 1 && (event.key === '0' || event.key === 'Escape')) reset();
      else if (scale > 1 && Object.hasOwn(arrows, event.key)) {
        const [dx, dy] = arrows[event.key];
        const p = center();
        begin(p);
        draw({ x: p.x + dx, y: p.y + dy }, scale);
        start = undefined;
      } else return false;
      event.preventDefault();
      return true;
    }
    enabled.addEventListener('change', () => {
      if (!enabled.checked) reset();
      try {
        localStorage.setItem('junoui:photo-pinch', String(enabled.checked));
      } catch {
        /* Session only. */
      }
    });
    try {
      enabled.checked = localStorage.getItem('junoui:photo-pinch') !== 'false';
    } catch {
      /* Default on. */
    }
    return {
      reset,
      adjust,
      key,
      handledTouch: () => performance.now() - touchTime < 500,
      get active() {
        return scale > 1;
      },
    };
  }
})();
