// Copy this example into the app. The adapter supplies flat values and
// a save function that can throw or return a promise. No theme dependency.
function bindSettingsForm(form, { read, restore, preview, save }) {
  const submit = document.getElementById('save');
  const revert = document.getElementById('revert');
  const status = document.querySelector('[role="status"]');
  const dialog = document.querySelector('dialog');
  let saved = read();
  let pending = false;

  function changed(values) {
    return Object.keys(saved).some((key) => values[key] !== saved[key]);
  }

  function render(result = '', message = '') {
    const values = read();
    const dirty = changed(values);
    preview(values);
    // Preserve focus when a button becomes unavailable. The handlers below
    // guard the operation because aria-disabled alone does not block clicks.
    for (const action of [submit, revert]) {
      action.setAttribute('aria-disabled', String(pending || !dirty));
    }
    submit.setAttribute('aria-busy', String(pending));
    const text = pending ? 'Saving…' : message || (dirty ? 'Unsaved changes' : 'No changes');
    if (status.textContent !== text) status.textContent = text;
    status.dataset.result = result;
  }

  function showError(field, invalid) {
    const error = document.getElementById(field.dataset.error);
    if (!error) return;
    field.setAttribute('aria-invalid', String(invalid));
    if (invalid) field.setAttribute('aria-describedby', error.id);
    else field.removeAttribute('aria-describedby');
    error.hidden = !invalid;
  }

  form.noValidate = true;
  form.addEventListener('input', (event) => {
    if (event.target.dataset.error && event.target.validity.valid) showError(event.target, false);
    render();
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const draft = read();
    if (pending || !changed(draft)) return;
    const invalid = form.querySelector(':invalid:not(fieldset)');
    if (invalid) {
      if (invalid.dataset.error) {
        showError(invalid, true);
        invalid.focus();
        // Let WebKit finish its focus scroll before measuring the new message.
        // Enter can also submit a field that already has focus.
        requestAnimationFrame(() => {
          if (
            document.activeElement === invalid &&
            invalid.getAttribute('aria-invalid') === 'true'
          ) {
            invalid.dispatchEvent(new Event('juno-reveal', { bubbles: true }));
          }
        });
      } else form.reportValidity();
      return;
    }
    pending = true;
    render();
    try {
      await save(draft);
    } catch {
      pending = false;
      if (changed(read())) render('failed', 'Save failed. Try again.');
      else render();
      return;
    }
    // Edits made while saving belong to the next draft.
    saved = draft;
    pending = false;
    if (changed(read())) render();
    else render('saved', 'Saved on this device');
  });

  revert.addEventListener('click', () => {
    if (pending || !changed(read())) return;
    dialog.returnValue = 'cancel';
    dialog.showModal();
  });
  dialog.addEventListener('close', () => {
    if (dialog.returnValue === 'discard') {
      restore(saved);
      for (const field of form.querySelectorAll('[data-error]')) showError(field, false);
      render('', 'Changes discarded');
    }
    revert.focus({ preventScroll: true });
  });

  submit.disabled = revert.disabled = false;
  render('', 'On this device');
}
