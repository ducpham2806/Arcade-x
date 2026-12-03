#!/usr/bin/env node
'use strict';

// Visual state bindings of the six approved HUD glyphs. This is an offline DOM probe, not a rendered screenshot.
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const { JSDOM, ResourceLoader, VirtualConsole } = require(process.env.SKY_JSDOM || 'jsdom');

if (process.argv.length !== 4) {
  throw new Error('Usage: node verify-hud-glyph-states-16h.cjs <offline.html> <prototype-dir>');
}
const [, , htmlPath, proto] = process.argv;
const html = readFileSync(htmlPath, 'utf8');
const names = ['turn-a', 'turn-b', 'turn-wait', 'wind-calm', 'wind-left', 'wind-right'];
const glyphs = Object.fromEntries(names.map(name => [name, readFileSync(join(proto, 'pixel', 'ui', name + '.png'))]));
const uri = name => 'data:image/png;base64,' + glyphs[name].toString('base64');
const windNames = {
  '0': ['wind-calm', 'lặng'], '1': ['wind-right', '→ phải 1'], '2': ['wind-right', '→ phải 2'],
  '-1': ['wind-left', '← trái 1'], '-2': ['wind-left', '← trái 2'],
};
const hitAim = [
  { '0': [44, 65], '2': [35, 61], '-2': [35, 73] },
  { '0': [44, 65], '2': [35, 73], '-2': [35, 61] },
];
const hud = ['ĐỘI LÁ', 'ĐỘI MÂY'];

class Offline extends ResourceLoader {
  fetch(url) { throw new Error('unexpected resource fetch: ' + url); }
}

function withScene(reduced, run) {
  let now = 0;
  const queue = [], errors = [];
  const consoleBridge = new VirtualConsole();
  consoleBridge.on('jsdomError', error => errors.push(error.message));
  const dom = new JSDOM(html, {
    url: 'file:///phao-dai-gio.html',
    runScripts: 'dangerously',
    resources: new Offline(),
    virtualConsole: consoleBridge,
    pretendToBeVisual: true,
    beforeParse(window) {
      window.matchMedia = () => ({ matches: reduced });
      window.requestAnimationFrame = callback => queue.push(callback);
    },
  });
  try {
    const w = dom.window, d = w.document, id = key => d.getElementById(key);
    const hp = () => [...d.querySelectorAll('[data-hp]')].map(node => node.textContent);
    const fire = id('fire');
    const tick = delta => {
      assert.ok(queue.length, 'expected queued animation frame');
      now += delta;
      for (const cb of queue.splice(0)) cb(now);
    };
    const frames = () => queue.length;
    const input = (name, value) => {
      const control = id(name);
      assert.equal(control.disabled, false);
      control.value = value;
      control.dispatchEvent(new w.Event('input', { bubbles: true }));
    };
    const current = (turnArt, caption, wind, context) => {
      const [windArt, windCaption] = windNames[wind];
      assert.equal(id('turn-glyph').getAttribute('src'), uri(turnArt), context + ': turn glyph');
      assert.equal(id('turn-label').textContent, caption, context + ': turn caption');
      assert.equal(id('wind-glyph').getAttribute('src'), uri(windArt), context + ': wind glyph');
      assert.equal(id('wind-label').textContent, 'Gió ngang: ' + windCaption, context + ': wind caption');
    };
    const ready = (turn, wind) => {
      const player = (turn - 1) % 2;
      current(player ? 'turn-b' : 'turn-a', `LƯỢT ${turn} · ${hud[player]}`, wind, 'ready ' + turn);
      assert.equal(fire.disabled, false);
    };
    const shot = (angle, power, turn, launchWind) => {
      input('angle', angle);
      input('power', power);
      ready(turn, launchWind);
      const before = hp();
      fire.click();
      if (reduced) {
        assert.equal(frames(), 0, 'reduced preference advances directly without flight RAF');
      } else {
        for (const [i, delta] of [16, 360].entries()) {
          current('turn-wait', 'ĐẠN ĐANG BAY', launchWind, `flight ${turn}/${i + 1}`);
          assert.equal(fire.disabled, true, 'shot input locked during flight');
          assert.deepEqual(hp(), before, 'flight has not committed any damage');
          tick(delta);
        }
        current('turn-wait', 'ĐẠN ĐANG BAY', launchWind, 'flight before settle ' + turn);
        assert.equal(fire.disabled, true);
        tick(360); // exactly 720 ms from the first tick
      }
    };
    run({ w, id, hp, tick, frames, current, ready, shot });
    assert.deepEqual(errors, [], 'offline document has no JSDOM errors');
  } finally {
    dom.window.close();
  }
}

test('six distinct approved RGBA files are embedded and decorative next to readable labels', () => {
  for (const [name, bytes] of Object.entries(glyphs)) {
    const dimensions = name.startsWith('turn-') ? [40, 40] : [46, 32];
    assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', name);
    assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], dimensions, name);
    assert.deepEqual([bytes[24], bytes[25]], [8, 6], name + ' 8-bit RGBA');
  }
  assert.equal(new Set(names.map(uri)).size, 6);
  withScene(true, ({ w, id, current }) => {
    for (const name of names) assert.equal(w.SKY_RASTER_ASSETS['ui/' + name + '.png'], uri(name), name);
    for (const kind of ['turn', 'wind']) {
      const icon = id(kind + '-glyph'), label = id(kind + '-label');
      assert.equal(icon.getAttribute('alt'), '');
      assert.equal(icon.nextElementSibling, label);
      assert.equal(label.hidden, false);
    }
    current('turn-a', 'LẦN BẮN 1 · LUYỆN', 0, 'initial practice');
  });
});

for (const reduced of [false, true]) {
  const motion = reduced ? 'reduced' : 'normal';
  test(`${motion}: two actors see the proper wind glyph and literal label across five winds and wrap`, () => {
    withScene(reduced, ({ id, hp, ready, shot }) => {
      id('mode-local').click();
      const cycle = [0, 0, 2, 2, -2, -2, 1, 1, -1, -1, 0];
      for (let i = 0; i < cycle.length - 1; i++) {
        shot(45, 1, i + 1, cycle[i]); // short neutral fixture, no damage
        ready(i + 2, cycle[i + 1]);
        assert.deepEqual(hp(), ['100/100', '100/100']);
      }
    });
  });
  for (const winner of [0, 1]) {
    test(`${motion}: won by ${hud[winner]}, terminal wait plus winner text, and clean reset`, () => {
      withScene(reduced, ({ id, hp, current, ready, shot, tick, frames }) => {
        id('mode-local').click();
        let turn = 1;
        for (const [round, wind] of [0, 2, -2].entries()) {
          if (winner === 1) shot(45, 1, turn++, wind);
          shot(...hitAim[winner][wind], turn++, wind);
          const losingHp = ['66/100', '32/100', '0/100'][round];
          assert.deepEqual(hp(), winner === 0 ? ['100/100', losingHp] : [losingHp, '100/100']);
          if (round < 2 && winner === 0) shot(45, 1, turn++, wind);
        }
        current('turn-wait', hud[winner] + ' THẮNG', -2, 'terminal');
        assert.equal(id('fire').disabled, true);
        id('fire').click();
        current('turn-wait', hud[winner] + ' THẮNG', -2, 'blocked terminal input');
        id('restart').click();
        if (frames()) tick(1000);
        ready(1, 0);
        assert.deepEqual(hp(), ['100/100', '100/100']);
      });
    });
  }
}
console.log('HTML SHA-256', createHash('sha256').update(html).digest('hex'));
