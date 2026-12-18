// Run before CSS on every page to avoid painting a different style on navigation.
(() => {
  const root = document.documentElement;
  const options = {
    style: ['ink', 'mist', 'graphite', 'orbit'],
    palette: ['mono', 'standard', 'soft', 'colorblind', 'flight'],
    mode: ['auto', 'dark', 'light'],
    density: ['comfortable', 'compact', 'auto'],
    text: ['base', 'large', 'xl'],
  };
  for (const [key, choices] of Object.entries(options)) {
    let choice;
    try {
      choice = localStorage.getItem('juno:themes:' + key);
    } catch {
      /* storage may be blocked */
    }
    if (!choices.includes(choice)) choice = choices[0];
    if (key !== 'mode' || choice !== 'auto') root.setAttribute('data-juno-' + key, choice);
  }
})();
