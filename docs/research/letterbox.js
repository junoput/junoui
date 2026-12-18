// Optional example for an installed, full-width phone app where a measured
// portrait gap puts the home indicator below the bottom of the app window.
// Run once in the document head. The same check handles launch and rotation.
(() => {
  function syncLetterbox() {
    const installed =
      navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
    const { innerWidth: width, innerHeight: height, screen } = window;
    // On iOS the screen can keep portrait dimensions in either rotation.
    const shortEdge = Math.min(screen.width, screen.height);
    const longEdge = Math.max(screen.width, screen.height);
    const slack = 1;
    const lostBottom =
      installed &&
      shortEdge > 0 &&
      width > 0 &&
      height > width &&
      Math.abs(width - shortEdge) <= slack &&
      height < longEdge - slack;
    document.documentElement.toggleAttribute('data-juno-letterboxed', lostBottom);
  }

  syncLetterbox();
  for (const event of ['pageshow', 'resize', 'orientationchange'])
    window.addEventListener(event, syncLetterbox);
  window.visualViewport?.addEventListener('resize', syncLetterbox);
})();
