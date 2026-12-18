export const paths = [
  ['index', 'Components', 'squares-four', 'Library'],
  ['foundations', 'Foundations', 'stack', 'Library', 'tokens color typography spacing motion'],
  ['icons', 'Icons', 'shapes', 'Library', 'symbols glyphs sprite'],
  [
    'styles',
    'Styles',
    'swatches',
    'Library',
    'compare ink mist graphite orbit flight cockpit aviation spacecraft themes',
  ],
  ['starter', 'Starter', 'code', 'Library', 'scaffold template download example app'],
  [
    'landscape',
    'Phone preview',
    'arrows-clockwise',
    'Examples',
    'landscape portrait rotate orientation horizontal iPhone photos flight side rail',
  ],
  [
    'starter/photos/index',
    'Photos',
    'images',
    'Examples',
    'mobile gallery image full screen viewer overlay iPhone',
  ],
  [
    'starter/photos/system',
    'Photos with system bar',
    'device-mobile',
    'Examples',
    'sharp top edge status clock blur notch iPhone photos',
  ],
  [
    'starter/mobile/index',
    'Flight log',
    'airplane-tilt',
    'Examples',
    'mobile airplane checklist notes iPhone',
  ],
  [
    'device/fit/index',
    'Screen fit',
    'device-mobile',
    'Examples',
    'mobile viewport safe area island notch home screen iPhone orientation keyboard',
  ],
  ['buttons', 'Buttons', 'cursor-click', 'Controls', 'actions press primary icon cancel save busy'],
  [
    'forms#choices',
    'Selection controls',
    'toggle-right',
    'Controls',
    'checkbox radio switch slider toggle volume',
  ],
  ['loaders', 'Loaders', 'spinner', 'Feedback', 'loading spinner progress bar animation skeleton'],
  [
    'forms',
    'Text fields',
    'cursor-text',
    'Controls',
    'forms input select search textarea validation',
  ],
  ['data-display#charts', 'Charts', 'chart-line-up', 'Data', 'gauges metrics trends sparklines'],
  ['tabs', 'Tabs', 'tabs', 'Navigation', 'accordion segmented disclosure'],
  ['alerts', 'Alerts & toasts', 'bell', 'Feedback', 'notifications messages error warning success'],
  ['overlays', 'Overlays', 'cards', 'Feedback', 'modal dialog drawer popover tooltip menu'],
  ['data-display', 'Badges & avatars', 'user', 'Data', 'status labels chips tags cards readouts'],
  ['tables', 'Tables', 'table', 'Data', 'grid search pagination filter rows sort edit'],
  ['mobile', 'Mobile', 'device-mobile', 'Navigation', 'dock pillbar navbar list'],
  [
    'layout',
    'Layout',
    'layout',
    'Navigation',
    'stack rail sidebar responsive grid stepper breadcrumb pagination',
  ],
].map(([route, name, glyph, group, tags = '']) => {
  const [page, anchor] = route.split('#');
  return {
    route,
    page,
    name,
    glyph,
    group,
    tags,
    href: './' + page + '.html' + (anchor ? '#' + anchor : ''),
  };
});

export const icon = (name, cls = '') =>
  `<svg class="juno-icon ${cls}" aria-hidden="true"><use href="#juno-i-${name}"></use></svg>`;

export const current = (location.pathname.split('/').pop() || 'index.html').replace('.html', '');
export const sections = paths.filter((p) => p.group === 'Library');
export const components = paths.filter((p) => p.group !== 'Library' && p.group !== 'Examples');
