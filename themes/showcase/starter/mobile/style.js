// Compare visual layers on the same controls, without rebuilding the page.
(() => {
  const root = document.documentElement;
  const button = document.getElementById('style');
  const theme = document.querySelector('meta[name="theme-color"]');
  const styles = {
    bare: ['mono', 'light', 'Scaffold'],
    ink: ['mono', 'light', 'Ink'],
    mist: ['standard', 'light', 'Mist'],
    graphite: ['mono', 'dark', 'Graphite'],
    orbit: ['flight', 'dark', 'Orbit'],
  };
  const requested = new URLSearchParams(location.search).get('style');
  const first = Object.hasOwn(styles, requested) ? requested : root.dataset.junoStyle;
  const other = first === 'orbit' ? 'ink' : 'orbit';
  function apply(key) {
    const [palette, mode] = styles[key];
    root.dataset.junoStyle = key;
    root.dataset.junoPalette = palette;
    root.dataset.junoMode = mode;
    for (const link of document.querySelectorAll('link[data-theme]'))
      link.disabled = key === 'bare';
    const color = getComputedStyle(root).getPropertyValue('--juno-s0').trim();
    if (theme && !theme.hasAttribute('data-fixed')) theme.content = color || '#ffffff';
    button.querySelector('span').textContent =
      key === first ? 'Try ' + styles[other][2] : 'Restore ' + styles[first][2];
  }
  button.addEventListener('click', () => apply(root.dataset.junoStyle === first ? other : first));
  apply(first);
})();
