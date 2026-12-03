'use strict';
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const { JSDOM, ResourceLoader, VirtualConsole } = require(process.env.SKY_JSDOM || 'jsdom');

if (process.argv.length !== 3) throw Error('Usage: node verify-visibility-charge-20h.cjs phao-dai-gio-offline.html');
const html = readFileSync(process.argv[2], 'utf8');
class InlineOnly extends ResourceLoader {
  fetch(url) {
    assert.match(url, /^data:image\/png;base64,/, 'external resource in offline entry');
    return null;
  }
}

function run(local, probe) {
  const errors = [];
  const console = new VirtualConsole();
  console.on('jsdomError', e => errors.push(e.message));
  const frames = [];
  const dom = new JSDOM(html, {
    url: 'file:///phao-dai-gio-visibility.html', runScripts: 'dangerously',
    pretendToBeVisual: true, resources: new InlineOnly(), virtualConsole: console,
    beforeParse(w) {
      w.matchMedia = () => ({ matches: true });
      w.requestAnimationFrame = fn => frames.push(fn);
    },
  });
  try {
    const { window: w } = dom;
    const { document: d } = w;
    const id = s => d.getElementById(s);
    const track = id('charge-track');
    const read = s => id(s).textContent.trim();
    let captured = null;
    let hidden = false;
    const captureCalls = [];
    Object.defineProperty(d, 'hidden', { configurable: true, get: () => hidden });
    function pointer(type, pointerId, clientX, pointerType = 'mouse') {
      const event = new w.Event(type, { bubbles: true, cancelable: true });
      const buttons = type === 'pointerdown' || type === 'pointermove' ? 1 : 0;
      for (const [key, value] of Object.entries({ pointerId, clientX, clientY: 30, pointerType, button: 0, buttons, isPrimary: true })) {
        Object.defineProperty(event, key, { value });
      }
      return track.dispatchEvent(event);
    }
    track.getBoundingClientRect = () => ({ left: 100, top: 10, width: 400, height: 50 });
    track.setPointerCapture = n => {
      assert.equal(captured, null);
      captured = n;
      captureCalls.push(['set', n]);
    };
    track.hasPointerCapture = n => captured === n;
    track.releasePointerCapture = n => {
      assert.equal(captured, n);
      captured = null;
      captureCalls.push(['release', n]);
      pointer('lostpointercapture', n, 100);
    };
    function key(type, timeStamp, repeat = false) {
      const event = new w.KeyboardEvent(type, { key: ' ', code: 'Space', repeat, bubbles: true, cancelable: true });
      Object.defineProperty(event, 'timeStamp', { value: timeStamp });
      id('arena').dispatchEvent(event);
      return event.defaultPrevented;
    }
    function visibility(next) {
      hidden = next;
      d.dispatchEvent(new w.Event('visibilitychange'));
    }
    function state() {
      return {
        angle: read('angle-value'), turn: read('turn-label'), active: track.dataset.active,
        label: read('power-value'), range: id('power').value, aria: id('power').getAttribute('aria-valuetext'),
        fireDisabled: id('fire').disabled, recapHidden: id('shot-recap').hidden,
      };
    }
    if (local) id('mode-local').click();
    id('arena').focus();
    assert.equal(d.activeElement, id('arena'));
    assert.match(state().turn, local ? /^LƯỢT 1 · ĐỘI LÁ/ : /^LẦN BẮN 1/);
    probe({ d, track, read, state, pointer, key, visibility, captureCalls, captured: () => captured,
      tick: time => { for (const fn of frames.splice(0)) fn(time); },
    });
    assert.deepEqual(errors, []);
  } finally { dom.window.close(); }
}

function shot(s, local) {
  assert.match(s.state().turn, local ? /^LƯỢT 2 · ĐỘI MÂY/ : /^LẦN BẮN 2/);
  assert.equal(s.state().recapHidden, local, 'recap is practice-only');
  assert.equal(s.state().active, 'false');
}

for (const local of [false, true]) {
  const mode = local ? '1v1' : 'Luyện';
  for (const input of ['mouse', 'touch']) {
    test(`${mode}: the document hides mid-${input} drag, releasing capture and restoring aim immediately`, () => run(local, s => {
      const initial = s.state();
      s.pointer('pointerdown', 51, 130, input);
      s.pointer('pointermove', 51, 435, input);
      assert.equal(s.captured(), 51);
      assert.equal(s.state().active, 'true');
      assert.equal(s.state().label, '84%');
      assert.equal(s.state().range, '84');
      const armed = s.state();
      s.visibility(false);
      assert.deepEqual(s.state(), armed, 'a visible-only notification does not cancel live input');

      s.visibility(true);
      assert.equal(s.captured(), null, 'must release before any up/cancel event');
      assert.deepEqual(s.state(), initial, 'HUD restores immediately while hidden');
      assert.match(s.read('charge-status'), /Đã hủy canh lực, chưa bắn/);
      s.pointer('pointerdown', 52, 130, input);
      assert.equal(s.captured(), null, 'a hidden document cannot arm another drag');
      s.visibility(false);
      s.pointer('pointermove', 51, 470, input);
      s.pointer('pointerup', 51, 470, input);
      s.track.click();
      assert.deepEqual(s.state(), initial, 'returning old gesture cannot shoot or alter aim');

      s.pointer('pointerdown', 53, 130, input);
      s.pointer('pointermove', 53, 405, input);
      s.pointer('pointerup', 53, 420, input);
      s.track.click();
      shot(s, local);
      if (!local) assert.match(s.read('recap-detail'), /Lực 80%/);
      assert.deepEqual(s.captureCalls, [['set', 51], ['release', 51], ['set', 53], ['release', 53]]);
    }));
  }

  test(`${mode}: a held Space interrupted by hide cannot leak a delayed frame, repeat, or release`, () => run(local, s => {
    const initial = s.state();
    assert.equal(s.key('keydown', 100), true);
    s.tick(100);
    s.tick(520);
    assert.equal(s.state().active, 'true');
    assert.notEqual(s.state().label, initial.label);

    s.visibility(true);
    assert.deepEqual(s.state(), initial, 'must restore aim before keyup or another RAF');
    assert.match(s.read('charge-status'), /Đã hủy canh lực, chưa bắn/);
    s.visibility(false);
    s.tick(790);
    s.key('keydown', 820, true);
    s.tick(900);
    assert.equal(s.key('keyup', 950), false);
    assert.deepEqual(s.state(), initial, 'queued frame and held-key repeat release leave ready turn intact');

    assert.equal(s.key('keydown', 1000), true);
    assert.equal(s.state().active, 'true');
    assert.equal(s.key('keyup', 1600), true);
    shot(s, local);
    if (!local) assert.match(s.read('recap-detail'), /Góc 45° · Lực 51%/);
    const settled = s.state();
    assert.equal(s.key('keyup', 1800), false);
    s.tick(1900);
    assert.deepEqual(s.state(), settled);
  }));
}
