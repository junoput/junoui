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
  const options = new URLSearchParams(location.search);
  let portrait = options.get('orientation') === 'portrait';
  if (options.get('phone') === '17') model.value = 'island';
  if (options.get('app') === 'flight') document.querySelector('[value="flight"]').checked = true;

  function measure() {
    const { short, long, side, top, curve } = profiles[model.value];
    const [w, h] = portrait ? [short, long] : [long, short];
    device.toggleAttribute('data-portrait', portrait);
    device.toggleAttribute('data-island', model.value === 'island');
    device.style.setProperty('--curve', curve + 'px');
    device.style.setProperty('--w', w + 'px');
    device.style.setProperty('--h', h + 'px');
    // Scale the surrounding device only. Each iframe lays out at the
    // actual CSS pixel size and keeps its DOM, focus order and app state.
    const scale = Math.min(
      1,
      (stage.clientWidth - 40) / (w + 20),
      Math.max(360, innerHeight - 270) / (h + 20),
    );
    device.style.setProperty('--factor', scale);
    device.style.margin =
      ((h + 20) * (scale - 1)) / 2 + 'px ' + ((w + 20) * (scale - 1)) / 2 + 'px';
    for (const frame of examples) {
      const body = frame.contentDocument?.body;
      if (!body) continue;
      const values = portrait ? [top, 0, 34, 0] : [0, side, 20, side];
      ['top', 'right', 'bottom', 'left'].forEach((edge, i) =>
        body.style.setProperty('--juno-safe-' + edge, values[i] + 'px'),
      );
      if (portrait && frame.id === 'photos')
        body.style.setProperty('--juno-frame-top', top + 24 + 'px');
      else body.style.removeProperty('--juno-frame-top');
    }
    const label =
      (portrait ? 'Portrait' : 'Landscape') + ' · ' + w + ' × ' + h + ' · Simulated insets';
    const out = document.querySelector('output');
    if (out.value !== label) out.value = label;
  }

  function show() {
    const id = document.querySelector('[name="example"]:checked').value;
    for (const frame of examples) frame.hidden = frame.id !== id;
    byId('open').href = byId(id).src;
    byId('open').querySelector('span').textContent =
      id === 'flight' ? 'Open Flight log' : 'Open Photos';
    byId('hint').textContent =
      id === 'flight'
        ? 'Check a task or start a note, then rotate.'
        : 'Choose a photo, then rotate to keep viewing it.';
    measure();
  }
  for (const frame of examples) frame.addEventListener('load', measure);
  byId('turn').addEventListener('click', () => {
    portrait = !portrait;
    measure();
  });
  document.querySelector('fieldset').addEventListener('change', show);
  model.addEventListener('change', measure);
  window.addEventListener('resize', measure);
  show();
})();
