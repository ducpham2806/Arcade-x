'use strict';
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const { JSDOM, ResourceLoader, VirtualConsole } = require(process.env.SKY_JSDOM || 'jsdom');

if (process.argv.length !== 3) throw Error('Usage: node verify-key-chord-ownership-18h.cjs path/to/offline.html');
const html = readFileSync(process.argv[2], 'utf8');
class Offline extends ResourceLoader {
  fetch(url) {
    assert.match(url, /^data:image\/png;base64,/, 'unpacked external resource');
    return null;
  }
}

function run(local, probe) {
  const errors = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', error => errors.push(error.message));
  const frames = [];
  const dom = new JSDOM(html, {
    url: 'file:///phao-dai-gio-key-ownership.html', runScripts: 'dangerously',
    pretendToBeVisual: true, resources: new Offline(), virtualConsole,
    beforeParse(w) {
      w.matchMedia = () => ({ matches: true });
      w.requestAnimationFrame = callback => frames.push(callback);
    },
  });
  try {
    const w = dom.window, d = w.document, id = key => d.getElementById(key);
    const read = key => id(key).textContent.trim();
    const key = (type, value, timeStamp, options = {}, alreadyConsumed = false) => {
      const event = new w.KeyboardEvent(type, {
        key: value, code: value === ' ' ? 'Space' : value, bubbles: true, cancelable: true, ...options,
      });
      Object.defineProperty(event, 'timeStamp', { value: timeStamp });
      if (alreadyConsumed) event.preventDefault();
      d.activeElement.dispatchEvent(event);
      return event.defaultPrevented;
    };
    function state() {
      return {
        angle: read('angle-value'), power: read('power-value'), turn: read('turn-label'),
        active: id('charge-track').dataset.active, recap: id('shot-recap').hidden,
      };
    }
    if (local) id('mode-local').click();
    else id('arena').focus();
    assert.equal(d.activeElement, id('arena'));
    assert.match(state().turn, local ? /^LƯỢT 1 · ĐỘI LÁ/ : /^LẦN BẮN 1/);
    probe({ d, w, id, read, key, state, frames });
    assert.deepEqual(errors, []);
  } finally { dom.window.close(); }
}

function isNext(s, local) {
  assert.match(s.state().turn, local ? /^LƯỢT 2 · ĐỘI MÂY/ : /^LẦN BẮN 2/);
  assert.equal(s.state().recap, local, 'recap is practice-only');
}

for (const local of [false, true]) {
  const mode = local ? '1v1' : 'Luyện';
  test(mode + ': arena leaves browser and IME chords alone but accepts a fresh F', () => run(local, s => {
    const initial = s.state();
    for (const [value, options] of [
      ['f', { ctrlKey: true }], ['f', { metaKey: true }], ['ArrowDown', { altKey: true }],
      [' ', { metaKey: true }], [' ', { isComposing: true }],
    ]) {
      assert.equal(s.key('keydown', value, 100, options), false, value + ' chord untouched');
      assert.deepEqual(s.state(), initial);
      if (value === ' ') assert.equal(s.key('keyup', value, 200, options), false);
    }
    assert.equal(s.key('keydown', ' ', 300, {}, true), true);  // consumed by an earlier listener
    assert.equal(s.key('keyup', ' ', 780), false);
    assert.deepEqual(s.state(), initial);
    assert.equal(s.key('keydown', 'f', 800), true);
    isNext(s, local);
    if (!local) assert.match(s.read('recap-detail'), /Góc 45° · Lực 65%/);
  }));

  test(mode + ': modified or consumed Space release cancels and restores pre-hold force', () => run(local, s => {
    const initial = s.state();
    let begin = 100;
    for (const [options, consumed] of [
      [{ ctrlKey: true }, false], [{ isComposing: true }, false], [{}, true],
    ]) {
      assert.equal(s.key('keydown', ' ', begin), true);
      assert.equal(s.state().active, 'true');
      for (const frame of s.frames.splice(0)) frame(begin + 240);
      assert.notEqual(s.state().power, initial.power, 'canh lực changed the live reading');
      assert.equal(s.key('keyup', ' ', begin + 500, options, consumed), consumed);
      assert.deepEqual(s.state(), initial);
      assert.match(s.read('charge-status'), /Đã hủy canh lực, chưa bắn/);
      assert.equal(s.key('keyup', ' ', begin + 510), false, 'stale plain keyup does not fire');
      begin += 800;
    }
    assert.equal(s.key('keydown', ' ', begin), true);
    assert.equal(s.key('keyup', ' ', begin + 850), true);
    isNext(s, local);
    assert.equal(s.key('keyup', ' ', begin + 960), false);
    isNext(s, local);
  }));

  test(mode + ': focused native Lực range owns arrows and neither F nor Space fires', () => run(local, s => {
    const initial = s.state();
    const slider = s.id('power');
    slider.focus();
    assert.equal(s.d.activeElement, slider);
    assert.equal(s.key('keydown', 'ArrowRight', 10), false);
    // JSDOM does not implement the native range key default. Reproduce the resulting input event only.
    slider.value = '66';
    slider.dispatchEvent(new s.w.Event('input', { bubbles: true }));
    assert.deepEqual(s.state(), { ...initial, power: '66%' });
    assert.equal(slider.getAttribute('aria-valuetext'), '66 phần trăm');
    assert.equal(s.key('keydown', 'f', 30), false);
    assert.equal(s.key('keydown', ' ', 50), false);
    assert.equal(s.key('keyup', ' ', 650), false);
    assert.deepEqual(s.state(), { ...initial, power: '66%' });
    assert.equal(s.d.activeElement, slider);
    s.id('arena').focus();
    assert.equal(s.key('keydown', 'f', 700), true);
    isNext(s, local);
    if (!local) assert.match(s.read('recap-detail'), /Góc 45° · Lực 66%/);
  }));
}
