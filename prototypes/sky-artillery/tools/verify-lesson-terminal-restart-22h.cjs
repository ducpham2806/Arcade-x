'use strict';
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const { JSDOM, ResourceLoader, VirtualConsole } = require(process.env.SKY_JSDOM || 'jsdom');

if (process.argv.length !== 3) throw Error('Usage: node verify-lesson-terminal-restart-22h.cjs phao-dai-gio-offline.html');
const html = readFileSync(process.argv[2], 'utf8');
class InlineOnly extends ResourceLoader {
  fetch(url) {
    assert.match(url, /^data:image\/png;base64,/, 'offline entry requested an external resource');
    return null;
  }
}

function boot(t, reduced) {
  const frames = [], errors = [];
  let now = 0;
  const report = new VirtualConsole();
  report.on('jsdomError', err => errors.push(err.message));
  const dom = new JSDOM(html, {
    url: 'file:///phao-dai-gio-terminal-restart.html', runScripts: 'dangerously',
    resources: new InlineOnly(), virtualConsole: report, pretendToBeVisual: true,
    beforeParse(w) {
      w.matchMedia = () => ({ matches: reduced });
      w.requestAnimationFrame = fn => (frames.push(fn), frames.length);
    },
  });
  const { window: w } = dom, d = w.document;
  t.after(() => {
    w.close();
    assert.deepEqual(errors, []);
  });
  const get = id => d.getElementById(id);
  const read = id => get(id).textContent.trim();
  const set = (id, type, value) => {
    get(id).value = String(value);
    get(id).dispatchEvent(new w.Event(type, { bubbles: true }));
  };
  const advance = ms => {
    now += ms;
    for (const step of frames.splice(0)) step(now);
  };
  const settle = () => {
    if (reduced) return;
    assert.ok(frames.length > 0, 'flight must schedule animation');
    advance(16);
    advance(720);
  };
  const key = key => {
    const ev = new w.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
    d.activeElement.dispatchEvent(ev);
    return ev.defaultPrevented;
  };
  const activate = detail => get('restart').dispatchEvent(new w.MouseEvent('click', { detail, bubbles: true }));
  const hp = () => [...d.querySelectorAll('[data-hp]')].map(n => n.textContent);
  const result = () => get('lesson-feedback').dataset.result;
  const past = () => get('arena').querySelector('[data-aim-path="past"]');
  return { d, get, read, set, settle, key, activate, hp, result, past, advance, frames };
}

function terminal(s, lesson) {
  s.set('lesson-select', 'change', lesson);
  for (const [i, power] of [92, 92, 95].entries()) {
    assert.equal(s.get('fire').disabled, false);
    s.set('angle', 'input', 15);
    s.set('power', 'input', power);
    s.get('fire').click();
    s.settle();
    assert.deepEqual(s.hp(), ['100/100', Math.max(0, 100 - (i + 1) * 34) + '/100']);
  }
  assert.match(s.read('turn-label'), /ĐÃ HẠ BIA/);
  assert.match(s.read('lesson-hint'), /Đã hạ bia.*Thử lại cùng điều kiện/);
  assert.equal(s.get('lesson-select').disabled, true);
  assert.equal(s.get('retry-aim').disabled, true);
  assert.equal(s.get('fire').disabled, true);
  assert.equal(s.get('shot-recap').hidden, false);
  assert.match(s.read('recap-detail'), /^Góc 15° · Lực 95%/);
  assert.notEqual(s.result(), 'idle');
  assert.ok(s.read('lesson-feedback'));
  s.get('path-history-toggle').click();
  assert.equal(s.get('path-history-toggle').getAttribute('aria-pressed'), 'true');
  assert.ok(s.past());
}

function fresh(s, lesson) {
  assert.equal(s.get('mode-practice').getAttribute('aria-pressed'), 'true');
  assert.equal(s.get('lesson-select').value, lesson, 'reset must preserve selected exercise');
  assert.equal(s.get('lesson-select').disabled, false);
  assert.equal(s.get('lesson-hint').hidden, false);
  assert.match(s.read('lesson-hint'), lesson === 'aim' ? /44° \/ 65%/ : /45° \/ 65%/);
  assert.doesNotMatch(s.read('lesson-hint'), /Đã hạ bia/);
  assert.equal(s.result(), 'idle');
  assert.equal(s.read('lesson-feedback'), '');
  assert.equal(s.read('recap-detail'), '');
  assert.equal(s.read('recap-message'), '');
  assert.equal(s.get('shot-recap').hidden, true);
  assert.equal(s.get('path-history').hidden, true);
  assert.equal(s.get('path-history-toggle').getAttribute('aria-pressed'), 'false', 'reset must clear historical-trail visibility');
  assert.equal(s.past(), null);
  assert.deepEqual(s.hp(), ['100/100', '100/100']);
  assert.match(s.read('turn-label'), /^LẦN BẮN 1 /);
  assert.equal(s.read('wind-label'), 'Gió ngang: lặng');
  assert.equal(s.read('angle-value'), '45°');
  assert.equal(s.read('power-value'), '65%');
  assert.equal(s.get('fire').disabled, false);
}

for (const lesson of ['aim', 'column']) {
  for (const reduced of [false, true]) {
    const motion = reduced ? 'reduced motion' : 'animated';
    test(`terminal ${lesson} keyboard restart restores arena and scores only the new shot (${motion})`, t => {
      const s = boot(t, reduced);
      terminal(s, lesson);
      s.get('restart').focus();
      assert.equal(s.d.activeElement, s.get('restart'));
      s.activate(0); // Browser-delivered keyboard click is represented by detail=0; this is not native key automation.
      assert.equal(s.d.activeElement, s.get('arena'), 'keyboard restart must return arena focus');
      fresh(s, lesson);
      if (!reduced) {
        assert.ok(s.frames.length > 0, 'terminal impact left an old queued frame');
        s.advance(160);
        assert.equal(s.frames.length, 0, 'discarded animation must not schedule another frame');
        fresh(s, lesson);
      }
      assert.equal(s.key('ArrowDown'), true);
      assert.equal(s.read('angle-value'), '44°');
      if (lesson === 'column') {
        assert.equal(s.key('ArrowUp'), true);
        assert.equal(s.read('angle-value'), '45°');
      }
      assert.equal(s.result(), 'idle', 'adjusting the new shot is not lesson completion');
      assert.equal(s.key('f'), true);
      if (!reduced) {
        assert.match(s.read('turn-label'), /ĐẠN ĐANG BAY/);
        assert.equal(s.result(), 'idle');
        assert.deepEqual(s.hp(), ['100/100', '100/100']);
      }
      s.settle();
      assert.equal(s.result(), 'pass');
      assert.match(s.read('lesson-feedback'), lesson === 'aim' ? /Đạt: đã chỉnh thông số và bắn trúng bia/ : /Đạt: qua cột khí.*Bỏ riêng cột khí/);
      assert.match(s.read('recap-detail'), lesson === 'aim' ? /^Góc 44° · Lực 65% · Gió lúc bắn: lặng/ : /^Góc 45° · Lực 65% · Gió lúc bắn: lặng/);
      assert.match(s.read('turn-label'), /^LẦN BẮN 2 /);
      assert.deepEqual(s.hp(), ['100/100', '66/100']);
      assert.equal(s.past(), null);
    });
    test(`terminal ${lesson} pointer restart keeps focus and does not fire (${motion})`, t => {
      const s = boot(t, reduced);
      terminal(s, lesson);
      s.get('restart').focus();
      s.activate(1);
      assert.equal(s.d.activeElement, s.get('restart'), 'pointer restart must not steal focus');
      fresh(s, lesson);
      assert.equal(s.key('ArrowDown'), false, 'the restart button must not own the arena shortcut');
      assert.equal(s.key('f'), false);
      fresh(s, lesson);
    });
  }
}
console.log('HTML SHA256 ' + createHash('sha256').update(html).digest('hex'));
