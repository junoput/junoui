// Optional example picker. The export code has no dependency on this file.
// Change these option attributes or replace the theme links for another design.
(() => {
  const picker = document.getElementById('theme');
  function apply() {
    const root = document.documentElement;
    const option = picker.selectedOptions[0];
    root.dataset.junoStyle = option.value;
    root.dataset.junoPalette = option.dataset.palette;
    root.dataset.junoMode = option.dataset.mode;
    for (const link of document.querySelectorAll('link[data-theme]')) {
      link.disabled = option.value === 'bare';
    }
  }

  const requested = new URLSearchParams(location.search).get('style');
  if ([...picker.options].some((option) => option.value === requested)) picker.value = requested;
  picker.addEventListener('change', apply);
  apply();
})();
