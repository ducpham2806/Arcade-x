'use strict';
// Exact offline HTML: synthetic DOM focus and key events, not native Tab traversal.
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const { JSDOM, ResourceLoader, VirtualConsole } = require(process.env.SKY_JSDOM || 'jsdom');

if (process.argv.length !== 3) throw Error('Usage: node verify-moc-a-keyboard.cjs path/to/built-offline.html');
const bytes = readFileSync(process.argv[2]);
const html = bytes.toString('utf8');

class Offline extends ResourceLoader {
  fetch(url) {
    if (!url.startsWith('data:image/png;base64,')) throw Error(`Unexpected external resource: ${url}`);
    return null;
  }
}

function boot(reducedMotion, run) {
  const errs = [], frames = [];
  let now = 0;
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', error => errs.push(error.message));
  const dom = new JSDOM(html, {
    url: 'file:///phao-dai-gio.html',
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    virtualConsole,
    resources: new Offline(),
    beforeParse(window) {
      window.matchMedia = () => ({ matches: reducedMotion });require("./test-motion.cjs")(window,reducedMotion);
      window.requestAnimationFrame = callback => (frames.push(callback), frames.length);
    },
  });
  try {
    const w = dom.window, d = w.document;
    const id = key => d.getElementById(key);
    const text = key => id(key).textContent.trim();
    const key = (key, extra = {}) => {
      const event = new w.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...extra });
      d.activeElement.dispatchEvent(event);
      return event.defaultPrevented;
    };
    const focus = name => {
      id(name).focus();
      assert.equal(d.activeElement, id(name));
    };
    const frame = delta => {
      assert.ok(frames.length, 'Expected queued animation');
      now += delta;
      for (const draw of frames.splice(0)) draw(now);
    };
    const hp = () => [...d.querySelectorAll('[data-hp]')].map(n => n.textContent);
    assert.equal(Object.keys(w.SKY_RASTER_ASSETS).length, 35);
    run({ d, id, text, key, focus, frame, hp });
    assert.deepEqual(errs, []);
  } finally {
    dom.window.close();
  }
}

test('Bắn does not promise F while focused; arena still describes that shortcut', () => {
  boot(true, ({ d, id, text, key, focus }) => {
    assert.equal(id('fire').tagName, 'BUTTON');
    assert.equal(id('fire').type, 'button');
    assert.equal(text('fire'), 'Bắn');
    assert.equal(id('fire').querySelector('kbd'), null);
    assert.equal(id('fire').hasAttribute('aria-keyshortcuts'), false);
    assert.ok(id('arena').getAttribute('aria-describedby').split(/\s+/).includes('charge-help'));
    assert.match(text('charge-help'), /^Khi sân đang được chọn.*\bbấm F để bắn ngay/);
    assert.equal(d.activeElement, d.body);
    for (const target of ['fire', 'angle', 'power']) {
      focus(target);
      assert.equal(key('f'), false, `F is not an action on ${target}`);
      assert.match(text('turn-label'), /^LẦN BẮN 1/);
      assert.equal(id('shot-recap').hidden, true);
    }
  });
});

for (const reduced of [false, true]) {
  test(`arena-only keys reproduce the Mốc A pair (${reduced ? 'reduced motion' : 'normal motion'})`, () => {
    boot(reduced, ({ d, id, text, key, focus, frame, hp }) => {
      assert.equal(id('mode-practice').getAttribute('aria-pressed'), 'true');
      assert.equal(id('lesson-select').value, 'free');
      assert.deepEqual(hp(), ['100/100', '100/100']);
      focus('arena');
      assert.equal(text('angle-value'), '45°');
      assert.equal(key('ArrowDown'), true);
      assert.equal(text('angle-value'), '44°');
      const aimUnchanged = () => {
        assert.equal(text('angle-value'), '44°');
        assert.equal(text('power-value'), '65%');
        assert.equal(d.activeElement, id('arena'));
      };
      const fire = () => {
        assert.equal((id('fire').getAttribute("aria-disabled")==="true"), false);
        assert.equal(key('f'), true);
        if (!reduced) {
          assert.equal(text('turn-label'), 'ĐẠN ĐANG BAY');
          assert.equal((id('fire').getAttribute("aria-disabled")==="true"), true);
          frame(16); frame(720);
        }
        assert.equal((id('fire').getAttribute("aria-disabled")==="true"), false);
        assert.equal(id('shot-recap').hidden, false);
      };
      aimUnchanged();
      assert.equal(text('wind-label'), 'Gió: lặng');
      fire();
      aimUnchanged();
      assert.equal(text('recap-detail'), 'Góc 44° · Lực 65% · Gió lúc bắn: lặng. Trúng bia.');
      assert.deepEqual(hp(), ['100/100', '66/100']);
      assert.equal(text('wind-label'), 'Gió: → phải 2');
      assert.match(text('turn-label'), /^LẦN BẮN 2/);
      assert.equal(key('f', { repeat: true }), false);
      assert.match(text('turn-label'), /^LẦN BẮN 2/, 'key repeat must not fire');
      fire();
      aimUnchanged();
      assert.equal(text('recap-detail'), 'Góc 44° · Lực 65% · Gió lúc bắn: → phải 2. Đạn ra ngoài sân. Đạn thoát qua mép phải.');
      assert.deepEqual(hp(), ['100/100', '66/100']);
      assert.match(text('turn-label'), /^LẦN BẮN 3/);
    });
  });
}
console.log(`HTML SHA256 ${createHash('sha256').update(bytes).digest('hex')}`);
