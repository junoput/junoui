(() => {
  const byId = (id) => document.getElementById(id);
  const main = document.querySelector('main');
  const header = document.querySelector('header');
  const footer = document.querySelector('footer');
  const field = byId('field');
  const viewport = window.visualViewport;
  const probes = byId('probes');
  const clearance = byId('clearance');
  const samples = [];
  const angleLabel = (n) => (n == null ? 'Unavailable' : n + '°');
  const cleanAngle = (n) => (Number.isFinite(n) ? n : null);
  const types = [
    'landscape-primary',
    'landscape-secondary',
    'portrait-primary',
    'portrait-secondary',
  ];
  let lastRotation;
  const round = (n) => Math.round(n * 100) / 100;
  const size = (w, h) => `${w} × ${h}`;
  const pair = (a, b) => `${a} / ${b}`;
  const home = () =>
    navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  const rect = (el) => el.getBoundingClientRect();

  function read() {
    const style = getComputedStyle(probes, '::after');
    const [vh, svh, lvh, dvh] = Array.from(probes.children, (el) => round(rect(el).height));
    const root = document.documentElement;
    // Client rects on iOS may already include the keyboard pan. Express
    // visual and element coordinates relative to the same origin.
    const top = (viewport?.pageTop ?? scrollY) + rect(root).top;
    const height = viewport?.height ?? innerHeight;
    const width = viewport?.width ?? innerWidth;
    const frame = getComputedStyle(document.body);
    const fieldBox = rect(field);
    return {
      standalone: Number(home()),
      lockApi: Number(typeof screen.orientation?.lock === 'function'),
      landscape: Number(matchMedia('(orientation: landscape)').matches),
      screenType: types.includes(screen.orientation?.type) ? screen.orientation.type : null,
      screenAngle: cleanAngle(screen.orientation?.angle),
      windowAngle: cleanAngle(window.orientation),
      screenWidth: screen.width,
      screenHeight: screen.height,
      dpr: devicePixelRatio,
      layoutWidth: root.clientWidth,
      layoutHeight: root.clientHeight,
      visualWidth: round(width),
      visualHeight: round(height),
      visualTop: round(viewport?.offsetTop ?? 0),
      scale: round(viewport?.scale ?? 1),
      vh,
      svh,
      lvh,
      dvh,
      windowGap:
        home() &&
        (viewport?.scale ?? 1) === 1 &&
        !document.elementFromPoint(Math.floor(width / 2), lvh - 1)
          ? Math.max(0, round(lvh - root.clientHeight))
          : 0,
      appliedBottom: parseFloat(frame.paddingBottom),
      extraTop: round(parseFloat(frame.paddingTop) - parseFloat(style.paddingTop)),
      top: parseFloat(style.paddingTop),
      right: parseFloat(style.paddingRight),
      bottom: parseFloat(style.paddingBottom),
      left: parseFloat(style.paddingLeft),
      focused: Number(document.activeElement === field),
      pageX: round(scrollX),
      pageY: round(scrollY),
      scroll: round(main.scrollTop),
      overflow: Math.max(
        0,
        root.scrollWidth - root.clientWidth,
        main.scrollWidth - main.clientWidth,
        document.body.scrollWidth - document.body.clientWidth,
      ),
      headerGap: round(rect(header).top - parseFloat(frame.paddingTop) - top),
      footerGap: round(top + height - parseFloat(frame.paddingBottom) - rect(footer).bottom),
      fieldVisible: Number(fieldBox.top >= top - 1 && fieldBox.bottom <= top + height + 1),
    };
  }
  function stable(s) {
    return (
      s.scale === 1 &&
      s.fieldVisible &&
      [s.headerGap, s.footerGap, s.pageX, s.pageY, s.overflow].every((v) => Math.abs(v) <= 1)
    );
  }
  function render(s) {
    const pane = rect(main);
    const counter = rect(byId('scroll'));
    const counterVisible = counter.bottom >= pane.top && counter.top <= pane.bottom;
    const entries = {
      mode: s.standalone ? 'Home Screen' : 'Browser',
      orientation: s.landscape ? 'landscape' : 'portrait',
      visual: size(s.visualWidth, s.visualHeight),
      page: pair(s.pageX, s.pageY) + ' px',
      overflow: s.overflow + ' px',
      // Reflowing a counter above the pane can snap WebKit back to a
      // fragment while scrolling. Always export the actual scroll position.
      ...(counterVisible && { scroll: s.scroll + ' px' }),
      drift: pair(s.headerGap, s.footerGap) + ' px',
      top: s.top,
      right: s.right,
      bottom: s.bottom,
      left: s.left,
      screen: size(s.screenWidth, s.screenHeight),
      screenType: s.screenType ?? 'Unavailable',
      screenAngle: angleLabel(s.screenAngle),
      windowAngle: angleLabel(s.windowAngle),
      layout: size(s.layoutWidth, s.layoutHeight),
      offset: s.visualTop + ' px',
      heights: pair(s.vh, s.dvh),
      limits: pair(s.svh, s.lvh),
      zoom: round(s.scale * 100) + '%',
      state: s.scale !== 1 ? 'Zoomed' : stable(s) ? '✓ Bars aligned' : 'Check movement',
    };
    for (const [key, value] of Object.entries(entries)) {
      if (byId(key).textContent !== String(value)) byId(key).textContent = value;
    }
    byId('mark-side').hidden = !s.landscape;
    byId('turn-sideways').hidden = Boolean(s.landscape);
    const direction = [s.landscape, s.screenType, s.screenAngle, s.windowAngle].join('/');
    if (direction !== lastRotation) byId('side-result').textContent = '';
    lastRotation = direction;
    // The system effect is composited outside the page. Let a person
    // compare the same header at different positions on the actual screen.
    const adjustable = Boolean(s.standalone && !s.landscape && s.top > 0);
    byId('edge-check').hidden = !adjustable;
    byId('reserved').hidden = adjustable;
    if (adjustable) {
      clearance.max = String(Math.min(48, Math.floor(s.top)));
      const extra = Math.round(s.extraTop);
      if (clearance.valueAsNumber !== extra) clearance.valueAsNumber = extra;
      const label = extra + ' px';
      if (byId('extra').value !== label) byId('extra').value = label;
      clearance.setAttribute('aria-valuetext', label);
    }
    byId('shortfall').hidden = !s.windowGap;
    const hint = s.windowGap
      ? `${s.windowGap} px outside the app window. Bottom padding is ${s.appliedBottom} px.`
      : '';
    if (byId('shortfall').textContent !== hint) byId('shortfall').textContent = hint;
    byId('state').toggleAttribute('data-ok', Boolean(stable(s)));
  }
  function record(reason) {
    const s = read();
    render(s);
    samples.push({ reason, ...s });
    if (samples.length > 50) samples.shift();
    document.dispatchEvent(new CustomEvent('juno:measurement', { detail: s }));
    return s;
  }
  let pending = 0;
  let settled;
  function refresh(event) {
    if (!pending)
      pending = requestAnimationFrame(() => {
        pending = 0;
        render(read());
      });
    clearTimeout(settled);
    settled = setTimeout(() => record(event.type), 450);
  }
  for (const event of ['resize', 'scroll', 'focusin', 'focusout', 'orientationchange', 'pageshow'])
    window.addEventListener(event, refresh);
  for (const event of ['resize', 'scroll']) viewport?.addEventListener(event, refresh);
  // A half turn can leave both viewport dimensions unchanged.
  screen.orientation?.addEventListener?.('change', refresh);
  main.addEventListener('scroll', refresh);
  const readings = byId('direction');
  readings.addEventListener('toggle', () => {
    if (!readings.open) return;
    // Only move the scroll pane. The keyboard row must remain anchored.
    const pane = rect(main);
    const panel = rect(readings);
    if (panel.bottom > pane.bottom)
      main.scrollTop += Math.ceil(Math.min(panel.bottom - pane.bottom, panel.top - pane.top));
  });
  for (const button of document.querySelectorAll('[data-camera]'))
    button.addEventListener('click', () => {
      if (!matchMedia('(orientation: landscape)').matches) return;
      record('camera-' + button.dataset.camera);
      byId('side-result').textContent = button.textContent + ' edge recorded.';
    });
  clearance.addEventListener('input', () => {
    document.body.style.setProperty('--juno-status-clearance', clearance.value + 'px');
    render(read());
  });
  clearance.addEventListener('change', () => record('clearance'));
  byId('reset-clearance').addEventListener('click', () => {
    document.body.style.removeProperty('--juno-status-clearance');
    record('clearance-reset');
  });
  byId('keyboard').addEventListener('submit', (e) => {
    e.preventDefault();
    field.blur();
  });
  byId('scroll-test').addEventListener('click', async (e) => {
    const button = e.currentTarget;
    button.disabled = true;
    const start = record('before');
    const wait = () =>
      new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    main.scrollTop = start.scroll > 1 ? 0 : main.scrollHeight;
    await wait();
    const end = record('scrolled');
    main.scrollTop = start.scroll;
    await wait();
    const returned = record('returned');
    const pass =
      [start, end, returned].every(stable) && Math.abs(returned.scroll - start.scroll) <= 1;
    byId('result').textContent =
      start.scroll === end.scroll
        ? 'No scroll range at this size.'
        : pass
          ? 'Passed. Both bars stayed aligned.'
          : 'Check the page offsets and bar gaps at 100% zoom.';
    button.disabled = false;
  });
  byId('save').addEventListener('click', () => {
    record('save');
    const link = document.createElement('a');
    link.download = 'junoui-fit.json';
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify(samples, null, 2)], { type: 'application/json' }),
    );
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  });
  // A request is optional. Keep the example usable when orientation APIs
  // are absent, rejected by the browser or restricted to full screen.
  const orientation = screen.orientation;
  const supported =
    typeof orientation?.lock === 'function' && typeof orientation?.unlock === 'function';
  const buttons = [...byId('rotation').querySelectorAll('.juno-seg button')];
  const guard = document.querySelector('.juno-orientation');
  const status = byId('lock');
  const idle = supported
    ? 'Select an orientation to try a browser lock.'
    : 'No lock API here. Try the rotate prompt instead.';
  status.textContent = idle;
  let locked = false;
  function release() {
    if (!locked) return;
    try {
      orientation.unlock();
    } catch {
      /* This document may no longer be active. */
    }
    locked = false;
  }
  function selectOrientation(value) {
    buttons.forEach((item) => item.setAttribute('aria-pressed', String(item.value === value)));
    guard.dataset.junoOrientation = value;
    byId('requested').textContent = value;
  }
  for (const button of buttons)
    button.addEventListener('click', async () => {
      const value = button.value;
      release();
      selectOrientation(value);
      status.textContent = idle;
      if (!supported || value === 'any') return;
      const request = Symbol();
      activeRequest = request;
      try {
        await orientation.lock(value);
        locked = true;
        if (activeRequest !== request || guard.dataset.junoOrientation === 'any' || document.hidden)
          release();
        else status.textContent = 'The browser accepted the lock. Choose Either to release it.';
      } catch {
        if (activeRequest === request && guard.dataset.junoOrientation !== 'any')
          status.textContent = 'The browser declined the lock. The rotate prompt still works.';
      }
    });
  let activeRequest;
  window.addEventListener('pagehide', () => {
    activeRequest = null;
    release();
    selectOrientation('any');
    status.textContent = idle;
  });
  record('ready');
})();
