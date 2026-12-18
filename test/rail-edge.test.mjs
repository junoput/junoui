import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getEventListeners } from 'node:events';
import {
  resolveRailEdge,
  subscribeRailEdge,
  resolveRailPlacement,
  subscribeRailPlacement,
} from '@junoput01/junoui/rail-edge';

function phone() {
  const installed = Object.assign(new EventTarget(), { matches: true });
  const landscape = Object.assign(new EventTarget(), { matches: true });
  const modern = Object.assign(new EventTarget(), { angle: 90 });
  const view = Object.assign(new EventTarget(), {
    orientation: 90,
    screen: { orientation: modern },
    navigator: {},
    matchMedia(query) {
      return {
        '(display-mode: standalone)': installed,
        '(orientation: landscape)': landscape,
      }[query];
    },
  });
  return { view, modern, installed, landscape };
}

test('rail import is inert and returns a safe initial state without a window', () => {
  assert.equal(resolveRailEdge(), null);
  assert.equal(resolveRailEdge(null), null);
  assert.equal(resolveRailEdge({}), null);
  const updates = [];
  const stop = subscribeRailEdge((edge) => updates.push(edge));
  assert.deepEqual(updates, [null]);
  stop();
  stop();
});

test('only installed landscape with consistent angles can suggest a physical edge', () => {
  const { view, modern, installed, landscape } = phone();
  for (const [angle, legacy, expected] of [
    [90, 90, 'right'],
    [270, -90, 'left'],
    [90, -90, null],
    [270, 0, null],
    [0, 0, null],
    [180, 180, null],
    [undefined, -90, 'left'],
    [90, undefined, 'right'],
    [undefined, undefined, null],
    [NaN, Infinity, null],
    ['90', null, null],
  ]) {
    modern.angle = angle;
    view.orientation = legacy;
    assert.equal(resolveRailEdge(view), expected, String([angle, legacy]));
  }
  modern.angle = 90;
  view.orientation = 90;
  installed.matches = false;
  assert.equal(resolveRailEdge(view), null);
  view.navigator.standalone = true;
  assert.equal(resolveRailEdge(view), 'right');
  landscape.matches = false;
  assert.equal(resolveRailEdge(view), null);
});

test('a direct flip, restoration, tab switch and late media events report only changes', () => {
  const { view, modern, installed, landscape } = phone();
  const updates = [];
  const stop = subscribeRailEdge((edge) => updates.push(edge), view);
  assert.deepEqual(updates, ['right']);
  view.dispatchEvent(new Event('resize'));
  modern.angle = 270;
  modern.dispatchEvent(new Event('change'));
  assert.deepEqual(updates, ['right', null]);
  view.orientation = -90;
  view.dispatchEvent(new Event('orientationchange'));
  modern.dispatchEvent(new Event('change'));
  view.dispatchEvent(new Event('resize'));
  assert.deepEqual(updates, ['right', null, 'left']);
  modern.angle = view.orientation = 90;
  view.dispatchEvent(new Event('pageshow'));
  installed.matches = false;
  installed.dispatchEvent(new Event('change'));
  installed.matches = true;
  installed.dispatchEvent(new Event('change'));
  landscape.matches = false;
  landscape.dispatchEvent(new Event('change'));
  landscape.matches = true;
  view.dispatchEvent(new Event('resize'));
  assert.deepEqual(updates.slice(3), ['right', null, 'right', null, 'right']);
  stop();
  stop();
  for (const [target, event] of [
    [modern, 'change'],
    [landscape, 'change'],
    [installed, 'change'],
    [view, 'orientationchange'],
    [view, 'pageshow'],
    [view, 'resize'],
  ])
    assert.equal(getEventListeners(target, event).length, 0, event);
  installed.matches = false;
  view.dispatchEvent(new Event('pageshow'));
  assert.equal(updates.length, 8);
});

test('legacy-only windows work and independent observers can unmount separately', () => {
  const { view, landscape } = phone();
  const active = new Set();
  delete view.screen.orientation;
  landscape.addEventListener = landscape.removeEventListener = undefined;
  landscape.addListener = (fn) => active.add(fn);
  landscape.removeListener = (fn) => active.delete(fn);
  const edges = [];
  const first = subscribeRailEdge(() => {}, view);
  const second = subscribeRailEdge((edge) => edges.push(edge), view);
  first();
  view.orientation = -90;
  view.dispatchEvent(new Event('orientationchange'));
  landscape.matches = false;
  for (const update of active) update();
  assert.deepEqual(edges, ['right', 'left', null]);
  assert.equal(active.size, 1);
  second();
  assert.equal(active.size, 0);
});

test('tab placement is explicit and reacts to source-only changes while the default stays safe', () => {
  const { view, modern, installed, landscape } = phone();
  installed.matches = false;
  const readings = [];
  const safe = [];
  const empty = { edge: null, source: null };
  const right = { edge: 'right', source: 'tab' };
  const left = { edge: 'left', source: 'tab' };
  assert.deepEqual(resolveRailPlacement(), empty);
  assert.deepEqual(resolveRailPlacement(view), right);
  assert.equal(resolveRailEdge(view), null);
  const stop = subscribeRailPlacement((value) => readings.push(value), view);
  const release = subscribeRailEdge((edge) => safe.push(edge), view);
  landscape.matches = false;
  landscape.dispatchEvent(new Event('change'));
  modern.angle = 270;
  view.orientation = -90;
  landscape.matches = true;
  landscape.dispatchEvent(new Event('change'));
  view.dispatchEvent(new Event('resize'));
  modern.angle = view.orientation = 90;
  view.dispatchEvent(new Event('pageshow'));
  assert.deepEqual(readings, [right, empty, left, right]);
  assert.deepEqual(safe, [null]);
  installed.matches = true;
  installed.dispatchEvent(new Event('change'));
  installed.matches = false;
  installed.dispatchEvent(new Event('change'));
  assert.deepEqual(readings.slice(4), [{ edge: 'right', source: 'installed' }, right]);
  assert.deepEqual(safe, [null, 'right', null]);
  view.orientation = -90;
  view.dispatchEvent(new Event('orientationchange'));
  assert.deepEqual(readings.at(-1), empty);
  modern.angle = 270;
  modern.dispatchEvent(new Event('change'));
  assert.deepEqual(readings.at(-1), left);
  stop();
  release();
  assert.equal(getEventListeners(view, 'pageshow').length, 0);
});
