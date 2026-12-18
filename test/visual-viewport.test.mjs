import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bindViewport } from '@junoput01/junoui/visual-viewport';

const h = '--juno-viewport-height';
const y = '--juno-viewport-offset';

function fixture() {
  const values = new Map();
  const writes = [];
  const style = {
    getPropertyValue: (key) => values.get(key)?.value ?? '',
    getPropertyPriority: (key) => values.get(key)?.priority ?? '',
    setProperty(key, value, priority = '') {
      writes.push([key, value]);
      values.set(key, { value, priority });
    },
    removeProperty(key) {
      writes.push([key, null]);
      values.delete(key);
    },
  };
  const vv = Object.assign(new EventTarget(), { height: 812, offsetTop: 0, scale: 1 });
  const frames = new Map();
  let nextId = 0;
  const view = Object.assign(new EventTarget(), {
    visualViewport: vv,
    requestAnimationFrame(fn) {
      frames.set(nextId, fn);
      return nextId++;
    },
    cancelAnimationFrame(id) {
      frames.delete(id);
    },
  });
  const root = { ownerDocument: { defaultView: view }, style };
  function flush() {
    const queued = [...frames.values()];
    frames.clear();
    for (const callback of queued) callback();
    return writes.splice(0);
  }
  return { root, vv, view, frames, flush, style };
}

test('import and teardown are safe on the server and without the Visual Viewport API', () => {
  assert.doesNotThrow(() => bindViewport()());
  assert.doesNotThrow(() => bindViewport(null)());
  const { view, root, flush } = fixture();
  delete view.visualViewport;
  const stop = bindViewport(root);
  stop();
  stop();
  assert.deepEqual(flush(), []);
});

test('one frame per burst, only changed CSS values, no input or frame element required', () => {
  const { root, vv, view, frames, flush, style } = fixture();
  const release = bindViewport(root);
  assert.deepEqual(flush(), [
    [h, '812px'],
    [y, '0px'],
  ]);
  for (let i = 0; i < 10; i++) {
    vv.dispatchEvent(new Event('scroll'));
    vv.dispatchEvent(new Event('resize'));
    view.dispatchEvent(new Event('resize'));
  }
  assert.equal(frames.size, 1);
  assert.deepEqual(flush(), []);
  vv.height = 400;
  vv.dispatchEvent(new Event('resize'));
  vv.height = 443.5;
  vv.dispatchEvent(new Event('resize'));
  assert.deepEqual(flush(), [[h, '443.5px']]);
  vv.offsetTop = 35.25;
  vv.dispatchEvent(new Event('scroll'));
  assert.deepEqual(flush(), [[y, '35.25px']]);
  vv.offsetTop = -0.5;
  view.dispatchEvent(new Event('pageshow'));
  assert.deepEqual(flush(), [[y, '0px']]);
  for (const value of [NaN, 0, -1, Infinity]) {
    vv.height = value;
    vv.dispatchEvent(new Event('resize'));
    assert.deepEqual(flush(), []);
  }
  assert.equal(style.getPropertyValue(h), '443.5px');
  release();
  assert.deepEqual(flush(), [
    [h, null],
    [y, null],
  ]);
});

test('shared bindings survive unmounts, release on pinch and restore the host styles', () => {
  const { root, vv, view, frames, flush, style } = fixture();
  style.setProperty(h, '95dvh', 'important');
  style.setProperty(y, '0px');
  style.setProperty('--juno-safe-bottom', '20px');
  flush();
  const a = bindViewport(root);
  const b = bindViewport(root);
  assert.deepEqual(flush(), [[h, '812px']]);
  a();
  a();
  assert.deepEqual(flush(), []);
  vv.scale = 2;
  vv.dispatchEvent(new Event('resize'));
  assert.deepEqual(flush(), [[h, '95dvh']]);
  assert.equal(style.getPropertyPriority(h), 'important');
  vv.scale = 1;
  vv.height = 400;
  vv.dispatchEvent(new Event('resize'));
  assert.deepEqual(flush(), [[h, '400px']]);
  vv.dispatchEvent(new Event('resize'));
  assert.equal(frames.size, 1);
  b();
  assert.equal(frames.size, 0);
  assert.deepEqual(flush(), [[h, '95dvh']]);
  assert.equal(style.getPropertyPriority(h), 'important');
  assert.equal(style.getPropertyValue('--juno-safe-bottom'), '20px');
  vv.dispatchEvent(new Event('scroll'));
  view.dispatchEvent(new Event('pageshow'));
  assert.equal(frames.size, 0);
  const c = bindViewport(root);
  style.setProperty(h, '88vh');
  c();
  assert.equal(style.getPropertyValue(h), '88vh');
});

test('teardown restores priority even when rotation returns to the initial height', () => {
  const { root, vv, flush, style } = fixture();
  style.setProperty(h, '812px', 'important');
  flush();
  const release = bindViewport(root);
  assert.deepEqual(flush(), [[y, '0px']]);
  for (const height of [375, 812]) {
    vv.height = height;
    vv.dispatchEvent(new Event('resize'));
    flush();
  }
  release();
  assert.equal(style.getPropertyValue(h), '812px');
  assert.equal(style.getPropertyPriority(h), 'important');
});
