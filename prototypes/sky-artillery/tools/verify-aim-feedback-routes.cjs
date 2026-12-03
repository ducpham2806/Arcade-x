'use strict';
// DOM preflight of the real bundled game. This does not run or emulate a screen reader.
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const { JSDOM, ResourceLoader, VirtualConsole } = require(process.env.SKY_JSDOM || 'jsdom');

if (process.argv.length !== 3) throw Error('Usage: node verify-aim-feedback-routes.cjs path/to/offline.html');
const raw = readFileSync(process.argv[2]);
class Offline extends ResourceLoader {
  fetch(url) {
    if (!url.startsWith('data:image/png;base64,')) throw Error('Unexpected network resource: ' + url);
    return null;
  }
}

function practice(run) {
  const frames = [], errors = [];
  let now = 0;
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', error => errors.push(error.message));
  const dom = new JSDOM(raw.toString('utf8'), {
    runScripts: 'dangerously',
    resources: new Offline(),
    url: 'file:///phao-dai-gio.html',
    pretendToBeVisual: true,
    virtualConsole,
    beforeParse(w) {
      w.matchMedia = () => ({ matches: false });
      w.requestAnimationFrame = cb => (frames.push(cb), frames.length);
    },
  });
  try {
    const w = dom.window, d = w.document;
    const by = name => d.getElementById(name);
    const text = name => by(name).textContent.trim();
    const key = (type, key, code = key) => {
      const event = new w.KeyboardEvent(type, { key, code, bubbles: true, cancelable: true });
      d.activeElement.dispatchEvent(event);
      return event.defaultPrevented;
    };
    const frame = elapsed => {
      now += elapsed;
      for (const ready of frames.splice(0)) ready(now);
    };
    const aim = (angle, power) => {
      assert.equal(by('angle').value, String(angle));
      assert.equal(by('angle').getAttribute('aria-valuetext'), angle + ' độ');
      assert.equal(text('angle-value'), angle + '°');
      assert.equal(by('power').value, String(power));
      assert.equal(by('power').getAttribute('aria-valuetext'), power + ' phần trăm');
      assert.equal(text('power-value'), power + '%');
      assert.equal(text('charge-reading'), power + '%');
    };
    const shotState = () => ({
      turn: text('turn-label'), wind: text('wind-label'),
      hp: [...d.querySelectorAll('[data-hp]')].map(n => n.textContent),
      recapHidden: by('shot-recap').hidden, historyHidden: by('path-history').hidden,
      shotNotice: text('shot-status'),
    });
    assert.equal(by('mode-practice').getAttribute('aria-pressed'), 'true');
    assert.equal(by('lesson-select').value, 'free');
    assert.equal(by('angle').labels[0].textContent.trim(), 'Góc');
    assert.equal(by('power').labels[0].textContent.trim(), 'Lực bắn');
    aim(45, 65);
    const initial = shotState();
    assert.match(initial.turn, /^LẦN BẮN 1/);
    assert.deepEqual(initial.hp, ['100/100', '100/100']);
    assert.equal(initial.recapHidden, true);
    assert.equal(initial.historyHidden, true);
    assert.equal(by('fire').disabled, false);
    run({ w, d, by, text, key, frame, aim });
    assert.deepEqual(shotState(), initial, 'aim or cancel must not consume a shot');
    assert.equal(by('fire').disabled, false);
    assert.deepEqual(errors, []);
  } finally {
    dom.window.close();
  }
}

test('Góc range owns focus: one native-equivalent value change 45° → 44°', () => {
  practice(({ by, d, w, text, aim }) => {
    const slider = by('angle');
    slider.focus();
    // JSDOM does not carry out the keyboard default action for a range.
    slider.stepDown();
    slider.dispatchEvent(new w.Event('input', { bubbles: true }));
    assert.equal(d.activeElement, slider);
    aim(44, 65);
    assert.equal(text('charge-status'), '');
  });
});

test('Tăng lực bắn retains button focus: 65% → 66%, unfocused range still named and updated', () => {
  practice(({ d, text, aim }) => {
    const plus = d.querySelector('[data-adjust="power"][data-step="1"]');
    assert.equal(plus.getAttribute('aria-label'), 'Tăng lực bắn');
    plus.focus();
    // Dispatch activation, not a claim about native Enter/Space or AT key routing.
    plus.click();
    assert.equal(d.activeElement, plus);
    aim(45, 66);
    assert.equal(text('charge-status'), '');
  });
});

test('Arena retains focus and owns Down: 45° → 44°, turn/wind/help references preserved', () => {
  practice(({ d, by, text, key, aim }) => {
    const arena = by('arena');
    const describedBy = arena.getAttribute('aria-describedby').trim().split(/\s+/);
    assert.ok(['turn-label', 'wind-label', 'charge-help'].every(n => describedBy.includes(n) && text(n)));
    arena.focus();
    assert.equal(key('keydown', 'ArrowDown'), true);
    assert.equal(d.activeElement, arena);
    aim(44, 65);
    assert.equal(text('charge-status'), '');
  });
});

test('Space/Escape control: cancel restores aim and does not turn off the cancellation notice', () => {
  practice(({ d, by, text, key, frame, aim }) => {
    const arena = by('arena');
    arena.focus();
    assert.equal(key('keydown', ' ', 'Space'), true);
    assert.match(text('charge-status'), /^Đang canh lực/);
    frame(16);
    frame(160);
    assert.notEqual(text('charge-reading'), '65%');
    assert.equal(key('keydown', 'Escape'), true);
    key('keyup', ' ', 'Space');
    frame(160);
    aim(45, 65);
    assert.equal(d.activeElement, arena);
    assert.match(text('charge-status'), /^Đã hủy canh lực, chưa bắn/);
    assert.equal(by('charge-status').getAttribute('role'), 'status');
    assert.equal(by('charge-status').getAttribute('aria-live') === 'off', false);
    for (const n of ['angle-value', 'power-value', 'charge-reading']) {
      assert.equal(by(n).getAttribute('aria-live'), 'off');
    }
  });
});

console.log('DOM preflight only; speech, real focus routing and inspection require native QA.');
console.log('HTML SHA256 ' + createHash('sha256').update(raw).digest('hex'));
