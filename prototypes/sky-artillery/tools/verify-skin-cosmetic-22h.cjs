#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const { readFileSync, readdirSync } = require('node:fs');
const { join, sep } = require('node:path');
const { JSDOM, ResourceLoader, VirtualConsole } = require(process.env.SKY_JSDOM || 'jsdom');
const [offlinePath, prototype] = process.argv.slice(2);
if (process.argv.length !== 4) throw new Error('Usage: node verify-skin-cosmetic-22h.cjs <offline.html> <prototype-dir>');
const html = readFileSync(offlinePath, 'utf8');
const pixel = join(prototype, 'pixel');
const names = readdirSync(pixel, { recursive: true }).map(name => name.split(sep).join('/'))
  .filter(name => name.endsWith('.png')).sort();
const assets = Object.fromEntries(names.map(name =>
  [name, 'data:image/png;base64,' + readFileSync(join(pixel, name)).toString('base64')]));
const folder = skin => skin === 'rang-dong' ? 'la-rang-dong' : 'la';

class Offline extends ResourceLoader {
  fetch(url) { assert.match(url, /^data:image\/png;base64,/); return null; }
}

function launch(reduced) {
  const errors = [], vc = new VirtualConsole();
  let now = 0, frames = [], serial = 0;
  vc.on('jsdomError', error => errors.push(error.message));
  const dom = new JSDOM(html, {
    runScripts: 'dangerously', pretendToBeVisual: true, resources: new Offline(),
    url: 'file:///phao-dai-gio.html', virtualConsole: vc,
    beforeParse(w) {
      w.matchMedia = () => ({ matches: reduced });
      w.requestAnimationFrame = fn => (frames.push(fn), ++serial);
    },
  });
  const w = dom.window, d = w.document, id = name => d.getElementById(name);
  function tick(delta) {
    now += delta;
    const ready = frames; frames = [];
    for (const fn of ready) fn(now);
  }
  function change(name, value, type = 'input') {
    const node = id(name);
    assert.ok(!node.disabled, name);
    node.value = value;
    node.dispatchEvent(new w.Event(type, { bubbles: true }));
  }
  const actor = slot => {
    const actors = d.querySelectorAll(`[data-player="${slot}"]`);
    assert.equal(actors.length, 1);
    return actors[0];
  };
  function pose(slot, skin, expected) {
    const node = actor(slot), dir = slot === 1 ? 'may' : folder(skin);
    assert.equal(node.dataset.skin, dir, 'correct mounted palette');
    assert.equal(node.dataset.pose, expected, 'correct animation state');
    assert.equal(node.getAttribute('src'), assets[`characters/${dir}/${expected}.png`], 'exact approved pixel PNG');
    assert.equal(node.getAttribute('alt'), '');
    assert.equal(node.getAttribute('aria-hidden'), 'true');
  }
  function geometry() {
    return [0, 1].map(slot => {
      const a = actor(slot);
      return [a.dataset.worldX, a.dataset.feetY, a.style.left, a.style.top, a.style.width, a.style.height,
        a.style.transform, a.style.opacity, a.nextElementSibling.textContent];
    });
  }
  function readout() {
    const text = ['turn-label', 'wind-label', 'angle-value', 'power-value', 'shot-status', 'recap-detail', 'wind-explain'];
    return {
      text: text.map(name => id(name).textContent),
      hp: [...d.querySelectorAll('[data-hp]')].map(node => node.textContent),
      forecast: [...d.querySelectorAll('[data-aim-path]')].map(node => [node.dataset.aimPath, node.getAttribute('points')]),
      recap: id('shot-recap').hidden,
      projectile: d.querySelector('[data-projectile-raster]')?.getAttribute('style') ?? null,
      effects: [...d.querySelectorAll('[data-vfx]')].map(node =>
        [node.dataset.vfx, node.dataset.vfxFrame, node.style.left, node.style.top, node.style.width, node.style.height]),
      map: [...d.querySelectorAll('[data-map-raster]')].map(node => node.getAttribute('src')),
      actors: geometry(),
    };
  }
  function fire(angle, power) {
    change('angle', angle);
    change('power', power);
    assert.equal(id('fire').disabled, false);
    id('fire').click();
  }
  function keyboard(type, key, code = key) {
    id('arena').dispatchEvent(new w.KeyboardEvent(type, { key, code, bubbles: true, cancelable: true }));
  }
  return { w, d, id, tick, pose, readout, fire, keyboard, change,
    skin(value) { change('skin-select', value, 'change'); },
    close() { dom.window.close(); assert.deepEqual(errors, [], 'no JSDOM runtime errors'); },
  };
}

test('single-file app embeds only the 33 source PNGs and labels skin as cosmetic', () => {
  const g = launch(true);
  try {
    assert.equal(names.length, 33);
    assert.deepEqual(Object.keys(g.w.SKY_RASTER_ASSETS).sort(), names);
    for (const name of names) assert.equal(g.w.SKY_RASTER_ASSETS[name], assets[name]);
    assert.deepEqual([...g.id('skin-select').options].map(item => item.value), ['base', 'rang-dong']);
    assert.equal(g.id('skin-select').getAttribute('aria-describedby'), 'skin-help');
    assert.equal(g.id('skin-help').textContent, 'Chỉ đổi hình, không đổi sức bắn.');
  } finally { g.close(); }
});

for (const reduced of [false, true]) {
  const motion = reduced ? 'reduced' : 'normal';

  test(`${motion}: Lá cosmetic round-trip preserves populated practice recap, aim, geometry and mounted Mây`, () => {
    const g = launch(reduced);
    try {
      g.pose(0, 'base', 'idle');
      g.fire(44, 65);
      if (!reduced) { g.tick(1); g.tick(720); }
      const prior = g.readout();
      assert.deepEqual(prior.hp, ['100/100', '66/100']);
      assert.equal(prior.recap, false);
      assert.match(prior.text[5], /Trúng bia/);
      g.skin('rang-dong'); g.pose(0, 'rang-dong', 'idle'); g.pose(1, 'rang-dong', 'idle');
      assert.deepEqual(g.readout(), prior);
      g.skin('base'); g.pose(0, 'base', 'idle'); g.pose(1, 'base', 'idle');
      assert.deepEqual(g.readout(), prior);
    } finally { g.close(); }
  });

  test(`${motion}: matched local rounds use same paths, effects, HP and turn; approved poses remain actor-owned`, () => {
    function local(skin) {
      const g = launch(reduced);
      try {
        const snapshots = [], check = (a = 'idle', b = 'idle') => {
          g.pose(0, skin, a); g.pose(1, skin, b); snapshots.push(g.readout());
        };
        g.skin(skin);
        g.id('mode-local').click();
        check();
        g.keyboard('keydown', ' ', 'Space');
        check(reduced ? 'idle' : 'anticipation');
        g.keyboard('keydown', 'Escape');
        g.keyboard('keyup', ' ', 'Space');
        check();
        g.fire(44, 65);
        if (!reduced) {
          check('recoil', 'idle');
          g.tick(1); g.tick(180); check();
          assert.match(snapshots.at(-1).text[0], /ĐANG BAY/);
          g.tick(540);
        }
        check();
        assert.deepEqual(snapshots.at(-1).hp, ['100/100', '66/100']);
        assert.match(snapshots.at(-1).text[0], /ĐỘI MÂY/);
        g.keyboard('keydown', ' ', 'Space');
        check('idle', reduced ? 'idle' : 'anticipation');
        g.keyboard('keydown', 'Escape');
        g.keyboard('keyup', ' ', 'Space');
        g.fire(44, 65);
        if (!reduced) {
          check('idle', 'recoil');
          g.tick(1); g.tick(720);
        }
        check();
        assert.deepEqual(snapshots.at(-1).hp, ['66/100', '66/100']);
        assert.match(snapshots.at(-1).text[0], /ĐỘI LÁ/);
        g.id('restart').click(); g.tick(1000); check();
        assert.deepEqual(snapshots.at(-1).hp, ['100/100', '100/100']);
        assert.equal(snapshots.at(-1).effects.length, 0);
        assert.equal(g.id('skin-select').value, skin);
        return snapshots;
      } finally { g.close(); }
    }
    assert.deepEqual(local('rang-dong'), local('base'));
  });
}
