#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const { readFileSync, readdirSync } = require('node:fs');
const { join, sep } = require('node:path');
const { JSDOM, ResourceLoader, VirtualConsole } = require(process.env.SKY_JSDOM || 'jsdom');
const [htmlPath, prototype] = process.argv.slice(2);
if (!htmlPath || !prototype || process.argv.length !== 4) {
  throw new Error('Usage: node verify-team-hp-21h.cjs <offline.html> <prototype-dir>');
}
const html = readFileSync(htmlPath, 'utf8');
const pixels = join(prototype, 'pixel');
const names = readdirSync(pixels, { recursive: true })
  .map(name => name.split(sep).join('/')).filter(name => name.endsWith('.png')).sort();
const asset = name => 'data:image/png;base64,' + readFileSync(join(pixels, name)).toString('base64');
const labels = ['Đội Lá · A', 'Đội Mây · B'];
const badge = ['A', 'B'];
const aim = [
  [[44, 65], [35, 61], [35, 73]],
  [[44, 65], [35, 73], [35, 61]],
];
const loaded = {
  0: { idle: 'characters/la-rang-dong/idle.png', recoil: 'characters/la-rang-dong/recoil.png' },
  1: { idle: 'characters/may/idle.png', recoil: 'characters/may/recoil.png' },
};

class Offline extends ResourceLoader {
  fetch(url) { assert.match(url, /^data:image\/png;base64,/); return null; }
}

function game(reduced, run) {
  let now = 0, queue = [];
  const errors = [], vc = new VirtualConsole();
  vc.on('jsdomError', e => errors.push(e.message));
  const dom = new JSDOM(html, {
    runScripts: 'dangerously', pretendToBeVisual: true,
    url: 'file:///phao-dai-gio.html', virtualConsole: vc, resources: new Offline(),
    beforeParse(w) {
      w.matchMedia = () => ({ matches: reduced });
      w.requestAnimationFrame = f => (queue.push(f), queue.length);
    },
  });
  try {
    const w = dom.window, d = w.document, id = name => d.getElementById(name);
    const tick = delta => { now += delta; const ready = queue; queue = []; for (const f of ready) f(now); };
    function change(name, value, type = 'input') {
      const control = id(name);
      assert.equal(control.disabled, false, name);
      control.value = String(value);
      control.dispatchEvent(new w.Event(type, { bubbles: true }));
    }
    function cards({ hp, active, local = true, recoil = -1 }) {
      const team = [...id('teams').querySelectorAll('.team')];
      assert.equal(team.length, 2);
      for (let i = 0; i < 2; i++) {
        const label = team[i].querySelector('.team-label');
        const visibleHp = team[i].querySelector('[data-hp]');
        const bar = team[i].querySelector('.tank-hp');
        assert.equal(label.textContent, local ? labels[i] : i === 0 ? 'Đội Lá' : 'Bia tập');
        assert.equal(visibleHp.textContent, hp[i] + '/100');
        assert.equal(visibleHp.closest('[aria-hidden="true"]'), null, 'HP text not hidden');
        assert.equal(bar.getAttribute('aria-hidden'), 'true', 'decorative bar separate from text');
        assert.equal(bar.firstElementChild.style.width, hp[i] + '%', 'same actor owns HP number and fill');
        assert.equal(team[i].classList.contains('team-b'), i === 1);
        assert.equal(team[i].classList.contains('active'), i === active, 'only the next ready team is emphasized');
        const body = d.querySelector(`[data-player="${i}"]`);
        const pose = recoil === i ? 'recoil' : 'idle';
        assert.equal(body.dataset.pose, pose);
        assert.equal(body.getAttribute('src'), asset(loaded[i][pose]), 'exact approved pose for this actor');
        assert.equal(body.nextElementSibling.textContent, local ? badge[i] : (i === 1 ? 'BIA' : 'A'));
        assert.equal(body.style.opacity, hp[i] === 0 ? '0.42' : '1');
      }
    }
    function shot(a, p) {
      change('angle', a); change('power', p);
      assert.equal(id('fire').disabled, false);
      id('fire').click();
    }
    function settle() { tick(1); tick(720); }
    change('skin-select', 'rang-dong', 'change');
    run({ w, d, id, tick, cards, shot, settle });
    assert.deepEqual(errors, [], 'packed app has no JSDOM errors');
  } finally { dom.window.close(); }
}

test('offline has 33 original PNGs and separate team fill rules', () => {
  assert.equal(names.length, 33);
  game(true, ({ w, d, cards }) => {
    assert.deepEqual(Object.keys(w.SKY_RASTER_ASSETS).sort(), names);
    for (const name of names) assert.equal(w.SKY_RASTER_ASSETS[name], asset(name), name);
    const rules = [...d.styleSheets].flatMap(sheet => [...sheet.cssRules]);
    for (const [selector, token] of [
      ['.tank-hp>span', 'var(--mint)'], ['.team-b .tank-hp>span', 'var(--amber)'],
    ]) {
      const rule = rules.find(r => r.selectorText === selector);
      assert.ok(rule);
      assert.equal(rule.style.getPropertyValue('background').trim(), token);
    }
    cards({ hp: [100, 100], active: 0, local: false });
  });
});

for (const reduced of [false, true]) for (const winner of [0, 1]) {
  test(`${reduced ? 'reduced' : 'animated'} local winner ${winner}: HP, labels, pose and ready marker match through handoff`, () => {
    game(reduced, ({ id, cards, shot, tick, settle }) => {
      id('mode-local').click();
      const hp = [100, 100];
      const loser = 1 - winner;
      cards({ hp, active: 0 });
      const take = (actor, control, damage) => {
        cards({ hp, active: actor });
        shot(...control);
        if (!reduced) {
          assert.equal(id('fire').disabled, true);
          cards({ hp, active: -1, recoil: actor });
          id('fire').click(); // no second damage or active label during the same flight
          tick(1);
          cards({ hp, active: -1, recoil: actor });
          tick(720);
        }
        hp[1 - actor] = Math.max(0, hp[1 - actor] - damage);
        cards({ hp, active: hp[loser] > 0 ? 1 - actor : -1 });
      };
      for (let round = 0; round < 3; round++) {
        if (winner === 1) take(0, [45, 1], 0);
        take(winner, aim[winner][round], 34);
        if (winner === 0 && round < 2) take(1, [45, 1], 0);
      }
      assert.equal(id('fire').disabled, true);
      id('fire').click();
      cards({ hp, active: -1 });
      id('restart').click();
      cards({ hp: [100, 100], active: 0 });
      settle(); // late queued effect frames cannot restyle the new board
      cards({ hp: [100, 100], active: 0 });
    });
  });
}

test('switching mode during a damaging local shot restores Practice labels and ignores the old frame', () => {
  game(false, ({ id, cards, shot, tick, settle }) => {
    id('mode-local').click();
    shot(44, 65);
    tick(1);
    cards({ hp: [100, 100], active: -1, recoil: 0 });
    id('mode-practice').click();
    cards({ hp: [100, 100], active: 0, local: false });
    settle();
    cards({ hp: [100, 100], active: 0, local: false });
    assert.equal(id('fire').disabled, false);
    shot(44, 65);
    settle();
    cards({ hp: [100, 66], active: 0, local: false });
  });
});
