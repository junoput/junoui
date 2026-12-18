// Optional example for an installed, full-width phone app where a measured
// portrait gap puts the home indicator below the bottom of the app window.
// Run after the base stylesheet in the document head. A system status bar
// can reserve the same space above the app instead. Keep the inset if unsure.
(() => {
  function syncLetterbox() {
    const installed =
      navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
    const { innerWidth: width, innerHeight: height, screen } = window;
    // On iOS the screen can keep portrait dimensions in either rotation.
    const shortEdge = Math.min(screen.width, screen.height);
    const longEdge = Math.max(screen.width, screen.height);
    const root = document.documentElement;
    const inset = getComputedStyle(root).getPropertyValue('--juno-safe-top').trim();
    const top = inset.endsWith('px') ? parseFloat(inset) : 0;
    const slack = 1;
    const lostBottom =
      installed &&
      shortEdge > 0 &&
      width > 0 &&
      height > width &&
      Math.abs(width - shortEdge) <= slack &&
      height < longEdge - slack &&
      top > 0 &&
      Math.abs(longEdge - height - top) <= slack;
    root.toggleAttribute('data-juno-letterboxed', lostBottom);
  }

  syncLetterbox();
  for (const event of ['pageshow', 'resize', 'orientationchange'])
    window.addEventListener(event, syncLetterbox);
  window.visualViewport?.addEventListener('resize', syncLetterbox);
})();
