'use strict';
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const { JSDOM, ResourceLoader, VirtualConsole } = require(process.env.SKY_JSDOM || 'jsdom');

if (process.argv.length !== 3) throw Error('Usage: node verify-lesson-mode-21h.cjs phao-dai-gio-offline.html');
const html = readFileSync(process.argv[2], 'utf8');
class InlineOnly extends ResourceLoader {
  fetch(url) {
    assert.match(url, /^data:image\/png;base64,/, 'offline entry requested an external resource');
    return null;
  }
}
function run(probe) {
  const frames = [], errors = [];
  const console = new VirtualConsole();
  console.on('jsdomError', e => errors.push(e.message));
  const dom = new JSDOM(html, {
    url: 'file:///phao-dai-gio-lesson.html',
    runScripts: 'dangerously', pretendToBeVisual: true,
    resources: new InlineOnly(), virtualConsole: console,
    beforeParse(w) {
      w.matchMedia = () => ({ matches: false });
      w.requestAnimationFrame = fn => frames.push(fn);
    },
  });
  try {
    const { window: w } = dom, d = w.document;
    const get = id => d.getElementById(id);
    const set = (id, type, value) => {
      const node = get(id);
      node.value = String(value);
      node.dispatchEvent(new w.Event(type, { bubbles: true }));
    };
    const read = id => get(id).textContent.trim();
    const hp = () => [...d.querySelectorAll('[data-hp]')].map(node => node.textContent);
    const selector = get('lesson-select'), feedback = get('lesson-feedback');
    const idle = () => {
      assert.equal(feedback.dataset.result, 'idle');
      assert.equal(read('lesson-feedback'), '');
      assert.equal(get('shot-recap').hidden, true);
      assert.deepEqual(hp(), ['100/100', '100/100']);
    };
    const takeFrame = () => {
      const fn = frames.shift();
      assert.equal(typeof fn, 'function', 'expected an actual queued frame');
      return fn;
    };
    const select = name => set('lesson-select', 'change', name);
    const setAim = lesson => set('angle', 'input', lesson === 'aim' ? 44 : 45);
    const fire = () => get('fire').click();
    const firing = lesson => {
      assert.equal(selector.value, lesson);
      assert.equal(selector.disabled, true);
      assert.equal(get('fire').disabled, true);
      assert.match(read('turn-label'), /ĐẠN ĐANG BAY/);
      idle();
    };
    const settled = lesson => {
      assert.equal(selector.value, lesson);
      assert.equal(selector.disabled, false);
      assert.equal(feedback.dataset.result, 'pass');
      assert.match(read('lesson-feedback'), lesson === 'aim' ? /Đạt: đã chỉnh thông số và bắn trúng bia/ : /Đạt: qua cột khí.*Bỏ riêng cột khí/);
      assert.equal(get('shot-recap').hidden, false);
      assert.match(read('recap-detail'), lesson === 'aim' ? /^Góc 44° · Lực 65%/ : /^Góc 45° · Lực 65%/);
      assert.deepEqual(hp(), ['100/100', '66/100']);
      assert.match(read('turn-label'), /LẦN BẮN 2/);
    };
    probe({ d, get, idle, select, setAim, fire, firing, settled, takeFrame, selector, frames });
    assert.deepEqual(errors, []);
  } finally { dom.window.close(); }
}

for (const first of ['aim', 'column']) {
  const next = first === 'aim' ? 'column' : 'aim';
  test(`same Practice mode does not reset in-flight ${first} lesson`, () => run(s => {
    s.select(first);
    s.setAim(first);
    s.fire();
    s.takeFrame()(100); // First visible frame has queued the real settlement callback.
    s.firing(first);
    s.get('mode-practice').click();
    s.select(next); // Synthetic change still respects the disabled in-flight state.
    s.firing(first);
    assert.equal(s.frames.length, 1);
    s.takeFrame()(850);
    s.settled(first);
  }));
  test(`old ${first} flight cannot score after 1v1 and a fresh ${next} lesson`, () => run(s => {
    s.select(first);
    s.setAim(first);
    s.fire();
    s.takeFrame()(100);
    const abandoned = s.takeFrame();
    s.get('mode-local').click();
    assert.equal(s.get('mode-local').getAttribute('aria-pressed'), 'true');
    assert.equal(s.get('lesson-panel').hidden, true);
    assert.equal(s.selector.disabled, true);
    s.select(first);
    assert.equal(s.selector.value, 'free');
    s.idle();

    s.get('mode-practice').click();
    assert.equal(s.get('mode-practice').getAttribute('aria-pressed'), 'true');
    assert.equal(s.d.activeElement, s.get('arena'));
    assert.equal(s.get('lesson-panel').hidden, false);
    assert.equal(s.selector.disabled, false);
    assert.equal(s.selector.value, 'free');
    assert.equal(s.get('lesson-hint').hidden, true);
    s.select(next);
    s.setAim(next);
    assert.equal(s.get('lesson-hint').hidden, false);
    abandoned(850);
    s.idle();
    assert.equal(s.selector.value, next);
    assert.equal(s.get('fire').disabled, false);
    assert.equal(s.frames.length, 0, 'an invalidated flight must not enqueue frames');

    s.fire();
    s.firing(next);
    s.takeFrame()(900);
    s.takeFrame()(1650);
    s.settled(next);
  }));
}
