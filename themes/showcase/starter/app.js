// App state belongs to the native form, independent of the active stylesheet.
(() => {
  // Replace the following example with your app's behavior.
  const form = document.querySelector('#export-form');
  const fields = form.elements;
  const art = document.querySelector('#art');
  const status = form.querySelector('[role="status"]');
  const submit = form.querySelector('button[type="submit"]');
  let seed = 0;

  function render() {
    const scale = Number(fields.scale.value);
    art.setAttribute('width', 800 * scale);
    art.setAttribute('height', 360 * scale);
    art.innerHTML = window.JunoArtwork.landscape('ink', fields.sun.checked, seed);
    fields.dimensions.value = 800 * scale + ' × ' + 360 * scale + ' px';
    status.textContent = '';
  }

  form.addEventListener('change', (event) => {
    if (event.target.name === 'scale' || event.target.name === 'sun') render();
    else status.textContent = '';
  });
  form.addEventListener('reset', () => {
    seed = 0;
    // Read the fields after the browser has restored their default values.
    setTimeout(render, 0);
  });
  document.querySelector('#regenerate').addEventListener('click', () => {
    seed++;
    render();
  });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submit.hasAttribute('aria-busy')) return;
    const filename = fields.filename.value.trim();
    const format = fields.format.value;
    submit.setAttribute('aria-busy', 'true');
    submit.setAttribute('aria-disabled', 'true');
    status.textContent = 'Preparing image…';
    try {
      await window.JunoArtwork.download(art, format, filename);
      status.textContent = 'Download started for ' + filename + '.' + format;
    } catch {
      status.textContent = 'Could not export the image. Try a smaller scale.';
    } finally {
      submit.removeAttribute('aria-busy');
      submit.removeAttribute('aria-disabled');
    }
  });
  render();
})();
