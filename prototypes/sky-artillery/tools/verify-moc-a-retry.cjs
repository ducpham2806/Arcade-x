'use strict';
// Exercise the shipped offline HTML, not a substitute simulation.
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const { JSDOM, ResourceLoader, VirtualConsole } = require(process.env.SKY_JSDOM || 'jsdom');

if (process.argv.length !== 3) throw Error('Usage: node verify-moc-a-retry.cjs path/to/offline.html');
const raw = readFileSync(process.argv[2]);
class Offline extends ResourceLoader {
  fetch(url) {
    assert.match(url, /^data:image\/png;base64,/, 'unexpected external resource');
    return null;
  }
}
function run(reduced) {
  let now = 0;
  const frames = [], errors = [];
  const consoleCapture = new VirtualConsole();
  consoleCapture.on('jsdomError', e => errors.push(e.message));
  const dom = new JSDOM(raw.toString('utf8'), {
    url: 'file:///phao-dai-gio-retry.html', runScripts: 'dangerously', resources: new Offline(),
    virtualConsole: consoleCapture, pretendToBeVisual: true,
    beforeParse(w) {
      w.matchMedia = () => ({ matches: reduced });
      w.requestAnimationFrame = cb => frames.push(cb);
    },
  });
  try {
    const w = dom.window, d = w.document;
    const id = key => d.getElementById(key);
    const text = key => id(key).textContent.trim();
    const path = kind => id('arena').querySelector('[data-aim-path="' + kind + '"]');
    const coords = kind => path(kind)?.getAttribute('points');
    const hp = () => [...d.querySelectorAll('[data-hp]')].map(n => n.textContent);
    const adjust = (key, value) => {
      const input = id(key);
      assert.equal(input.disabled, false);
      input.value = String(value);
      input.dispatchEvent(new w.Event('input', { bubbles: true }));
    };
    const frame = delta => {
      assert.ok(frames.length, 'animation frame must be pending');
      now += delta;
      for (const next of frames.splice(0)) next(now);
    };
    const initial = () => {
      assert.equal(id('mode-practice').getAttribute('aria-pressed'), 'true');
      assert.equal(id('lesson-select').value, 'free');
      assert.match(text('turn-label'), /^LẦN BẮN 1 /);
      assert.equal(text('wind-label'), 'Gió ngang: lặng');
      assert.equal(text('angle-value'), '45°');
      assert.equal(text('power-value'), '65%');
      assert.deepEqual(hp(), ['100/100', '100/100']);
      assert.equal(id('shot-recap').hidden, true);
      assert.equal(text('recap-detail'), '');
      assert.equal(id('path-history').hidden, true);
      assert.equal(id('path-history-toggle').getAttribute('aria-pressed'), 'false');
      assert.equal(path('past'), null);
      assert.equal(id('fire').disabled, false);
    };
    const attempt = (number, expectedWind, expectedRecap) => {
      const launchTurn = text('turn-label'), launchWind = text('wind-label');
      assert.match(launchTurn, new RegExp('^LẦN BẮN ' + number + ' '));
      assert.equal(launchWind, 'Gió ngang: ' + expectedWind);
      assert.equal(text('angle-value'), '44°');
      assert.equal(text('power-value'), '65%');
      const forecast = coords('practice');
      assert.ok(forecast && forecast.split(' ').length > 12);
      id('fire').click();
      if (!reduced) {
        assert.equal(id('fire').disabled, true);
        assert.equal(text('turn-label'), 'ĐẠN ĐANG BAY');
        frame(16);
        frame(720);
      }
      assert.equal(id('fire').disabled, false);
      assert.equal(id('shot-recap').hidden, false);
      assert.equal(text('recap-detail'), expectedRecap);
      if (number === 1) {
        assert.equal(path('past'), null);
        id('path-history-toggle').click();
      }
      assert.equal(id('path-history-toggle').getAttribute('aria-pressed'), 'true');
      const actual = coords('past');
      assert.equal(actual, forecast);
      assert.ok(text('path-history-wind').includes('Gió lúc bắn: ' + expectedWind + '.'));
      assert.deepEqual(hp(), ['100/100', '66/100']);
      assert.match(text('turn-label'), new RegExp('^LẦN BẮN ' + (number + 1) + ' '));
      return { launchTurn, launchWind, actual, hp: hp(), recap: text('recap-detail'), afterWind: text('wind-label'), afterTurn: text('turn-label') };
    };
    const pair = () => {
      adjust('angle', 44);
      const a = attempt(1, 'lặng', 'Góc 44° · Lực 65% · Gió lúc bắn: lặng. Trúng bia.');
      const b = attempt(2, '→ phải 2', 'Góc 44° · Lực 65% · Gió lúc bắn: → phải 2. Đạn ra ngoài sân. Đạn thoát qua mép phải.');
      assert.notEqual(a.actual, b.actual);
      return [a, b];
    };
    initial();
    const first = pair();
    id('restart').click();
    initial();
    assert.deepEqual(pair(), first);
    assert.deepEqual(errors, []);
    return first;
  } finally {
    dom.window.close();
  }
}
let normal;
test('same-instance two-shot retry, normal motion', () => { normal = run(false); });
test('same-instance two-shot retry, reduced motion matches normal', () => {
  const reduced = run(true);
  assert.ok(normal, 'normal-mode proof must pass first');
  assert.deepEqual(reduced, normal);
});
console.log('HTML SHA256 ' + createHash('sha256').update(raw).digest('hex'));
