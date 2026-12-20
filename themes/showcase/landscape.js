// An interactive comparison of the same running apps. These dimensions
// reproduce selected measurements from docs/research/iphone.json for the
// demo only. The production frames use the device's CSS environment.
(() => {
  const byId = (id) => document.getElementById(id);
  const stage = document.querySelector('.stage');
  const device = byId('device');
  const model = byId('model');
  const profiles = {
    notch: { short: 375, long: 812, side: 44, top: 44, curve: 40 },
    island: { short: 402, long: 874, side: 62, top: 62, curve: 60 },
  };
  const examples = [byId('photos'), byId('flight')];
  const actions = byId('actions');
  const statusBar = byId('status-bar');
  const flip = byId('flip');
  const inset = byId('inset');
  const options = new URLSearchParams(location.search);
  let cameraRight = options.get('camera') === 'right';
  if (['16', '20'].includes(options.get('inset'))) inset.value = options.get('inset');
  if (options.get('actions') === 'side') actions.value = 'side';
  if (options.get('status') === 'system') statusBar.value = 'system';
  let portrait = options.get('orientation') === 'portrait';
  if (options.get('phone') === '17') model.value = 'island';
  if (options.get('app') === 'flight') document.querySelector('[value="flight"]').checked = true;

  function measure() {
    const { short, long, side, top, curve } = profiles[model.value];
    const [w, h] = portrait ? [short, long] : [long, short];
    device.toggleAttribute('data-portrait', portrait);
    const system = portrait && statusBar.value === 'system';
    device.toggleAttribute('data-system-bar', system && !byId('photos').hidden);
    device.style.setProperty('--status-height', top + 'px');
    device.toggleAttribute('data-camera-right', cameraRight);
    flip.disabled = portrait;
    // Test a narrower centred rail only on this explicitly selected
    // profile. Never infer hardware from a live browser's dimensions.
    const measured = !portrait && model.value === 'island';
    byId('spacing').hidden = !measured || (!byId('photos').hidden && actions.value === 'side');
    device.toggleAttribute('data-island', model.value === 'island');
    device.style.setProperty('--curve', curve + 'px');
    device.style.setProperty('--w', w + 'px');
    device.style.setProperty('--h', h + 'px');
    // Scale the surrounding device only. Each iframe lays out at the
    // actual CSS pixel size and keeps its DOM, focus order and app state.
    const stageTop = stage.getBoundingClientRect().top + window.scrollY;
    const padding = parseFloat(getComputedStyle(stage).paddingTop) * 2;
    const bottom = parseFloat(getComputedStyle(document.body).paddingBottom);
    // Tool rows wrap as text grows. Fit the preview to the room they leave.
    // On very short screens allow scrolling down to a usable example.
    const available = innerHeight - stageTop - padding - bottom - 2;
    const scale = Math.min(
      1,
      (stage.clientWidth - 40) / (w + 20),
      Math.max(portrait ? 264 : 160, available) / (h + 20),
    );
    device.style.setProperty('--factor', scale);
    device.style.margin =
      ((h + 20) * (scale - 1)) / 2 + 'px ' + ((w + 20) * (scale - 1)) / 2 + 'px';
    for (const frame of examples) {
      const body = frame.contentDocument?.body;
      if (!body) continue;
      // The simulated device owns this edge. Do not read the outer
      // computer or phone's angle from the embedded preview.
      body.removeAttribute('data-juno-auto-rail');
      body.removeAttribute('data-juno-rail-source');
      if (portrait) body.removeAttribute('data-juno-rail-edge');
      else body.dataset.junoRailEdge = cameraRight ? 'left' : 'right';
      if (measured && inset.value !== 'safe')
        body.style.setProperty('--juno-rail-inset', inset.value + 'px');
      else body.style.removeProperty('--juno-rail-inset');
      const photo = frame.id === 'photos';
      const values = portrait ? [photo && system ? 0 : top, 0, 34, 0] : [0, side, 20, side];
      ['top', 'right', 'bottom', 'left'].forEach((edge, i) =>
        body.style.setProperty('--juno-safe-' + edge, values[i] + 'px'),
      );
      if (portrait && photo && !system) body.style.setProperty('--juno-frame-top', top + 24 + 'px');
      else body.style.removeProperty('--juno-frame-top');
    }
    const position = portrait ? 'Portrait' : cameraRight ? 'Camera right' : 'Camera left';
    const label = position + ' · ' + w + ' × ' + h + ' · Simulated insets';
    const out = document.querySelector('output');
    if (out.value !== label) out.value = label;
  }

  function selectActions() {
    const box = byId('photos').contentDocument?.getElementById('bottom');
    if (!box) return;
    box.checked = actions.value === 'bottom';
    box.dispatchEvent(new Event('change'));
  }

  function show() {
    const id = document.querySelector('[name="example"]:checked').value;
    for (const frame of examples) frame.hidden = frame.id !== id;
    byId('placement').hidden = id !== 'photos' || portrait;
    byId('status-choice').hidden = id !== 'photos' || !portrait;
    const system = statusBar.value === 'system';
    const url = new URL(id === 'photos' && system ? 'system.html' : '', byId(id).src);
    if (id === 'photos') url.searchParams.set('actions', actions.value);
    byId('open').href = url.href;
    byId('open').querySelector('span').textContent =
      id === 'flight' ? 'Open Flight log' : 'Open Photos';
    byId('hint').textContent =
      id === 'flight'
        ? 'Check a task or start a note, then rotate.'
        : portrait
          ? system
            ? 'Higher controls. The clock has its own strip.'
            : 'The photo fills the screen. iOS may soften the clock area.'
          : actions.value === 'bottom'
            ? 'Flip to move thumbnails. Actions stay at the bottom.'
            : 'Choose Bottom actions to move the thumbnail rail on flip.';
    measure();
  }
  for (const frame of examples) frame.addEventListener('load', measure);
  function syncSelection(event) {
    actions.value = event.target.checked ? 'bottom' : 'side';
    show();
  }
  function connectPhotos() {
    const box = byId('photos').contentDocument?.getElementById('bottom');
    if (!box) return;
    box.addEventListener('change', syncSelection);
    selectActions();
  }
  byId('photos').addEventListener('load', connectPhotos);
  connectPhotos();
  actions.addEventListener('change', selectActions);
  statusBar.addEventListener('change', show);
  flip.addEventListener('click', () => {
    cameraRight = !cameraRight;
    measure();
  });
  byId('turn').addEventListener('click', () => {
    portrait = !portrait;
    show();
  });
  document.querySelector('fieldset').addEventListener('change', show);
  model.addEventListener('change', measure);
  inset.addEventListener('change', measure);
  window.addEventListener('resize', measure);
  const toolbar = new ResizeObserver(measure);
  toolbar.observe(document.querySelector('header'));
  toolbar.observe(document.querySelector('.tools'));
  show();
})();
