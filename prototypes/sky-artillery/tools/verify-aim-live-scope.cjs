'use strict';
// Actual offline HTML. DOM semantics and synthetic events, never a screen reader.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { createHash } = require('node:crypto');
const { test } = require('node:test');
const { JSDOM, ResourceLoader, VirtualConsole } = require(process.env.SKY_JSDOM || 'jsdom');
if (process.argv.length !== 3) throw Error('Usage: node verify-aim-live-scope.cjs path/to/built-offline.html');
const raw = readFileSync(process.argv[2]);
class Offline extends ResourceLoader {
  fetch(url) {
    if (!url.startsWith('data:image/png;base64,')) throw Error(`Unexpected network resource: ${url}`);
    return null;
  }
}
function boot(reduced, verify) {
  const frames = [], errors = [];
  let now = 0;
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', error => errors.push(error.message));
  const dom = new JSDOM(raw.toString('utf8'), {
    runScripts: 'dangerously', url: 'file:///phao-dai-gio.html', pretendToBeVisual: true,
    resources: new Offline(), virtualConsole,
    beforeParse(w) {
      w.matchMedia = () => ({ matches: reduced });require("./test-motion.cjs")(w,reduced);
      w.requestAnimationFrame = callback => (frames.push(callback), frames.length);
    },
  });
  try {
    const w = dom.window, d = w.document;
    const id = name => d.getElementById(name);
    const text = name => id(name).textContent.trim();
    const key = (type, key, code = key) => {
      const e = new w.KeyboardEvent(type, { key, code, bubbles: true, cancelable: true });
      d.activeElement.dispatchEvent(e);
      return e.defaultPrevented;
    };
    const frame = delta => {
      assert.ok(frames.length, 'expected queued frame');
      now += delta;
      for (const draw of frames.splice(0)) draw(now);
    };
    const hp = () => [...d.querySelectorAll('[data-hp]')].map(n => n.textContent);
    const live = name => {
      const node = id(name);
      return node.getAttribute('aria-live') ??
        (node.tagName === 'OUTPUT' || node.getAttribute('role') === 'status' ? 'polite' : 'off');
    };
    assert.equal(Object.keys(w.SKY_RASTER_ASSETS).length, 35);
    verify({ w, d, id, text, key, frame, hp, live });
    assert.deepEqual(errors, []);
  } finally {
    dom.window.close();
  }
}
function assertIdle({ text, hp, id }) {
  assert.match(text('turn-label'), /^LẦN BẮN 1/);
  assert.deepEqual(hp(), ['100/100', '100/100']);
  assert.equal(id('shot-recap').hidden, true);
}

test('numeric mirrors remain visible and passive, event notices remain live', () => {
  boot(true, ({ id, text, live }) => {
    for (const [name, value, label] of [
      ['angle-value', '45°', ['angle', 'Góc', '45 độ']],
      ['power-value', '65%', ['power', 'Lực bắn', '65 phần trăm']],
      ['charge-reading', '65%', null],
    ]) {
      const node = id(name);
      assert.equal(node.tagName, 'OUTPUT');
      assert.equal(node.hasAttribute('aria-hidden'), false);
      assert.equal(node.hidden, false);
      assert.equal(text(name), value);
      if (label) {
        const [control, caption, current] = label;
        assert.equal(node.htmlFor.value, control);
        assert.equal(id(control).labels[0].textContent.trim(), caption);
        assert.equal(id(control).getAttribute('aria-valuetext'), current);
      }
    }
    assert.deepEqual(['angle-value', 'power-value', 'charge-reading'].map(live), ['off', 'off', 'off']);
    for (const name of ['charge-status', 'shot-status', 'recap-message', 'lesson-feedback']) {
      assert.equal(id(name).getAttribute('role'), 'status');
      assert.equal(live(name), 'polite');
    }
  });
});

test('Space samples mirror live values visually, Escape restores aim without claiming a shot', () => {
  boot(false, state => {
    const { id, text, live, key, frame, d } = state;
    id('arena').focus();
    assert.equal(key('keydown', 'ArrowDown'), true);
    assert.equal(text('angle-value'), '44°');
    assert.equal(id('angle').getAttribute('aria-valuetext'), '44 độ');
    assert.equal(key('keydown', ' ', 'Space'), true);
    assert.match(text('charge-status'), /^Đang canh lực/);
    const samples = [];
    for (const step of [16, 160, 160]) {
      frame(step);
      samples.push(text('charge-reading'));
      assert.equal(text('power-value'), text('charge-reading'));
      assert.equal(id('power').getAttribute('aria-valuetext'), text('power-value').replace('%', ' phần trăm'));
    }
    assert.ok(new Set(samples).size >= 2);
    assertIdle(state);
    assert.equal(key('keydown', 'Escape'), true);
    key('keyup', ' ', 'Space');
    frame(160);
    assert.equal(text('power-value'), '65%');
    assert.equal(text('charge-reading'), '65%');
    assert.match(text('charge-status'), /^Đã hủy canh lực, chưa bắn/);
    assert.equal(d.activeElement, id('arena'));
    assertIdle(state);
    assert.deepEqual([live('power-value'), live('charge-reading'), live('charge-status')], ['off', 'off', 'polite']);
  });
});

test('touch samples also update the passive mirrors and cancel without firing', () => {
  boot(true, state => {
    const { w, id, text, live } = state;
    const track = id('charge-track');
    let capture = null;
    track.setPointerCapture = n => { capture = n; };
    track.hasPointerCapture = n => capture === n;
    track.releasePointerCapture = () => { capture = null; };
    track.getBoundingClientRect = () => ({ left: 10, top: 10, width: 100, height: 40 });
    const touch = (type, x) => {
      const event = new w.Event(type, { bubbles: true, cancelable: true });
      Object.assign(event, { button: 0, buttons: 1, clientX: x, clientY: 15, pointerType: 'touch', pointerId: 7, isPrimary: true });
      track.dispatchEvent(event);
    };
    touch('pointerdown', 20);
    assert.equal(capture, 7);
    for (const [x, v] of [[38, '29%'], [81, '71%']]) {
      touch('pointermove', x);
      assert.equal(text('charge-reading'), v);
      assert.equal(text('power-value'), v);
    }
    touch('pointercancel', 81);
    touch('pointerup', 81);
    assert.equal(capture, null);
    assert.equal(text('power-value'), '65%');
    assert.match(text('charge-status'), /^Đã hủy canh lực, chưa bắn/);
    assertIdle(state);
    assert.deepEqual([live('power-value'), live('charge-reading'), live('charge-status')], ['off', 'off', 'polite']);
  });
});

for (const reduced of [false, true]) {
  test(`real shot notices and settled arena state still update (reduced motion ${reduced})`, () => {
    boot(reduced, ({ id, text, live, key, frame, hp }) => {
      id('arena').focus();
      key('keydown', 'ArrowDown');
      assert.equal(key('keydown', 'f', 'KeyF'), true);
      if (!reduced) {
        assert.match(text('shot-status'), /^Đạn đang bay/);
        frame(16); frame(720);
      }
      assert.equal(live('shot-status'), 'polite');
      assert.match(text('shot-status'), /^Trúng bia/);
      assert.match(text('turn-label'), /^LẦN BẮN 2/);
      assert.deepEqual(hp(), ['100/100', '66/100']);
      assert.equal(text('recap-detail'), 'Góc 44° · Lực 65% · Gió lúc bắn: lặng. Trúng bia.');
    });
  });
}
console.log(`HTML SHA256 ${createHash('sha256').update(raw).digest('hex')}`);
