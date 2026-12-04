'use strict';
// Offline Mốc A preflight only: synthetic DOM actions, never a human/device test.
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { JSDOM, ResourceLoader, VirtualConsole } = require(process.env.SKY_JSDOM || 'jsdom');

if (process.argv.length !== 3) throw Error('Usage: node verify-moc-a-wind.cjs path/to/built-offline.html');
const bytes = readFileSync(process.argv[2]);
const html = bytes.toString('utf8');

class Offline extends ResourceLoader {
  fetch(url) {
    if (!url.startsWith('data:image/png;base64,')) throw Error(`Unexpected external resource: ${url}`);
    return null;
  }
}

function run(reducedMotion) {
  let time = 0;
  const errors = [], frames = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', error => errors.push(error.message));
  const dom = new JSDOM(html, {
    url: 'file:///phao-dai-gio.html',
    runScripts: 'dangerously',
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
    const content = key => id(key).textContent;
    const path = kind => id('arena').querySelector(`[data-aim-path="${kind}"]`);
    const points = kind => path(kind).getAttribute('points');
    const hp = () => [...d.querySelectorAll('[data-hp]')].map(n => n.textContent);
    const advance = delta => {
      assert.ok(frames.length, 'An animation frame must be queued');
      time += delta;
      for (const callback of frames.splice(0)) callback(time);
    };
    const setAim = (key, value) => {
      id(key).value = String(value);
      id(key).dispatchEvent(new w.Event('input', { bubbles: true }));
    };
    const assertAim = () => {
      assert.equal(content('angle-value'), '44°');
      assert.equal(content('power-value'), '65%');
    };
    const fire = previousRecap => {
      assert.equal((id('fire').getAttribute("aria-disabled")==="true"), false);
      id('fire').click();
      if (!reducedMotion) {
        assert.equal(content('shot-status'), 'Đạn đang bay…');
        assert.equal((id('fire').getAttribute("aria-disabled")==="true"), true);
        assert.equal(path('past'), null);
        assert.equal(content('recap-detail'), previousRecap);
        advance(16);
        assert.ok(id('arena').querySelector('[data-projectile-raster]'));
        advance(720);
      }
      assert.equal(id('shot-recap').hidden, false);
      assert.equal((id('fire').getAttribute("aria-disabled")==="true"), false);
    };
    assert.equal(Object.keys(w.SKY_RASTER_ASSETS).length, 35);
    assert.equal(id('mode-practice').getAttribute('aria-pressed'), 'true');
    assert.equal(id('lesson-select').value, 'free');
    assert.equal(id('shot-recap').hidden, true);
    assert.deepEqual(hp(), ['100/100', '100/100']);

    // Compare two real consecutive shots, not the dotted no-wind/no-column preview.
    setAim('angle', 44);
    setAim('power', 65);
    assertAim();
    assert.match(content('turn-label'), /^LẦN BẮN 1/);
    assert.equal(content('wind-label'), 'Gió: lặng');
    assert.match(content('arena'), /CỘT KHÍ/);
    const forecastCalm = points('practice');
    fire('');
    const first = content('recap-detail');
    assert.equal(first, 'Góc 44° · Lực 65% · Gió lúc bắn: lặng. Trúng bia.');
    assert.match(content('shot-status'), /^Trúng bia\./);
    assert.deepEqual(hp(), ['100/100', '66/100']);
    id('path-history-toggle').click();
    const calmPath = points('past');
    assert.equal(calmPath, forecastCalm);

    // No reset between shots: allow wind to advance; keep controls and cột khí unchanged.
    assertAim();
    assert.match(content('turn-label'), /^LẦN BẮN 2/);
    assert.equal(content('wind-label'), 'Gió: → phải 2');
    assert.match(content('arena'), /CỘT KHÍ/);
    const forecastRight = points('practice');
    assert.notEqual(forecastRight, calmPath);
    assert.match(content('mode-tip'), /bỏ gió và cột khí/);
    fire(first);
    const second = content('recap-detail');
    assert.equal(second, 'Góc 44° · Lực 65% · Gió lúc bắn: → phải 2. Đạn ra ngoài sân. Đạn thoát qua mép phải.');
    assert.match(content('shot-status'), /^Đạn ra ngoài sân\./);
    assert.deepEqual(hp(), ['100/100', '66/100']);
    assert.equal(id('path-history-toggle').getAttribute('aria-pressed'), 'true');
    assert.match(content('path-history-wind'), /Gió lúc bắn: → phải 2\./);
    const rightPath = points('past');
    assert.equal(rightPath, forecastRight);
    assert.notEqual(rightPath, calmPath);
    assert.match(content('turn-label'), /^LẦN BẮN 3/);
    assert.deepEqual(errors, []);
    return { first, second, calmPath, rightPath };
  } finally {
    dom.window.close();
  }
}

const animated = run(false);
const reduced = run(true);
assert.deepEqual(run(false), animated);
assert.deepEqual(run(true), reduced);
assert.deepEqual(animated, reduced);
console.log('PASS 2/2 motion modes, same results per fresh run and across modes');
console.log(animated.first);
console.log(animated.second);
console.log(`HTML SHA256 ${createHash('sha256').update(bytes).digest('hex')}`);
