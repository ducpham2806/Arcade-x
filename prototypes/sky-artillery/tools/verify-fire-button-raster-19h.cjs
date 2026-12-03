#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFileSync, readdirSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const { JSDOM, ResourceLoader, VirtualConsole } = require(process.env.SKY_JSDOM || 'jsdom');

const [htmlPath, prototype] = process.argv.slice(2);
if (!htmlPath || !prototype) throw new Error('Usage: node verify-fire-button-raster-19h.cjs <offline.html> <prototype-dir>');
const html = readFileSync(htmlPath, 'utf8');
const assetDir = join(prototype, 'pixel');
const pngs = readdirSync(assetDir, { recursive: true }).filter(path => path.endsWith('.png')).sort();
const exact = Object.fromEntries(pngs.map(path => [path, 'data:image/png;base64,' + readFileSync(join(assetDir, path)).toString('base64')]));
const art = suffix => exact['ui/button-' + suffix + '.png'];
const decodeCssUri = value => value.match(/data:image\/png;base64,[a-z0-9+/=]+/i)?.[0];
const selectors = rule => rule.selectorText?.split(',').map(selector => selector.trim()) || [];
const find = (rules, selector, cssProperty) => {
  const matching = rules.filter(rule => selectors(rule).includes(selector) && rule.style?.getPropertyValue(cssProperty));
  assert.ok(matching.length, 'missing authored selector ' + selector + ' for ' + cssProperty);
  return matching.at(-1).style.getPropertyValue(cssProperty).trim();
};
class Offline extends ResourceLoader {
  fetch(url) { throw new Error('unexpected request: ' + url); }
}
function withScene(reduced, assertions) {
  let now = 0;
  const queue = [], errors = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', e => errors.push(e.message));
  const dom = new JSDOM(html, {
    url: 'file:///phao-dai-gio.html',
    runScripts: 'dangerously',
    resources: new Offline(),
    virtualConsole,
    pretendToBeVisual: true,
    beforeParse(w) {
      w.matchMedia = () => ({ matches: reduced, addEventListener() {} });
      w.requestAnimationFrame = cb => queue.push(cb);
    },
  });
  try {
    const w = dom.window, d = w.document, id = key => d.getElementById(key);
    const tick = ms => {
      now += ms;
      for (const cb of queue.splice(0)) cb(now);
    };
    assertions({ w, d, id, tick, frames: () => queue.length });
    assert.deepEqual(errors, []);
  } finally {
    dom.window.close();
  }
}
test('packed file preserves 33 authored PNGs, including distinct frame assets', () => {
  withScene(true, ({ w }) => {
    assert.equal(pngs.length, 33);
    assert.deepEqual(Object.keys(w.SKY_RASTER_ASSETS).sort(), pngs);
    for (const name of pngs) assert.equal(w.SKY_RASTER_ASSETS[name], exact[name], name);
    const frames = ['rest', 'hover', 'pressed', 'disabled', 'focus'];
    assert.equal(new Set(frames.map(art)).size, frames.length);
    for (const name of frames) {
      const bytes = readFileSync(join(assetDir, 'ui', `button-${name}.png`));
      assert.deepEqual([...bytes.subarray(24, 26)], [8, 6], name + ' 8-bit RGBA');
    }
  });
});
test('declared button frames and focus overlay bind the authored state art', () => {
  withScene(true, ({ d, id }) => {
    const rules = [...d.styleSheets].flatMap(s => [...s.cssRules]);
    const binding = (sel, suffix) => assert.equal(decodeCssUri(find(rules, sel, '--button-art')), art(suffix), sel);
    binding('.fire', 'rest');
    binding('.fire:not(:disabled):hover', 'hover');
    binding('button:not(:disabled):active', 'pressed');
    binding('button:disabled', 'disabled');
    binding('.modes button[aria-pressed=true]', 'pressed');
    assert.match(find(rules, 'button::before', 'border-image'), /var\(--button-art\).*fill stretch/);
    assert.equal(find(rules, 'button::before', 'pointer-events'), 'none');
    const hover = rules.filter(rule => !!rule.style?.getPropertyValue('--button-art')).flatMap(selectors).filter(s => /:hover|:active/.test(s));
    assert.ok(hover.length >= 3);
    assert.ok(hover.every(s => s.includes(':not(:disabled)')), 'hover/press art must not replace disabled frame');
    assert.equal(decodeCssUri(find(rules, 'button:focus-visible::after', 'border-image')), art('focus'));
    assert.equal(find(rules, 'button:focus-visible::after', 'pointer-events'), 'none');
    assert.match(find(rules, 'button:focus-visible', 'outline'), /^3px solid var\(--amber\)$/);
    assert.equal(id('fire').type, 'button');
    assert.match(id('fire').textContent, /Bắn/);
  });
});
test('forced palette rules drop decorative frames but retain a system focus outline', () => {
  withScene(true, ({ d }) => {
    const rules = [...d.styleSheets].flatMap(s => [...s.cssRules]);
    const forced = rules.filter(rule => /^\(forced-colors:\s*active\)$/.test(rule.conditionText?.trim() || '')).flatMap(rule => [...rule.cssRules]);
    assert.ok(forced.length > 0);
    for (const sel of ['button::before', 'button::after', '.card::before']) assert.equal(find(forced, sel, 'display'), 'none');
    assert.equal(find(forced, 'button:focus-visible', 'outline-color'), 'Highlight');
  });
});

const aim = [
  { '0': [44, 65], '2': [35, 61], '-2': [35, 73] },
  { '0': [44, 65], '2': [35, 73], '-2': [35, 61] },
];

for (const reduced of [false, true]) {
  for (const winner of [0, 1]) {
    test(`1v1 winner ${winner} · ${reduced ? 'reduced motion' : 'animated'}: Bắn keeps enabled and disabled frames with its actual DOM state`, () => {
      withScene(reduced, ({ w, d, id, tick, frames }) => {
        const fire = id('fire');
        const hp = () => [...d.querySelectorAll('[data-hp]')].map(node => Number(node.textContent.split('/')[0]));
        const phase = (disabled, label) => {
          assert.equal(fire.disabled, disabled, label + ': native disabled property');
          assert.equal(fire.matches(':disabled'), disabled, label + ': CSS disabled match');
          assert.equal(decodeCssUri(w.getComputedStyle(fire).getPropertyValue('--button-art')), art(disabled ? 'disabled' : 'rest'), label + ': computed authored frame');
        };
        const set = (name, n) => {
          id(name).value = String(n);
          id(name).dispatchEvent(new w.Event('input', { bubbles: true }));
        };
        const fireAim = ([angle, power]) => {
          phase(false, 'ready before launch');
          set('angle', angle); set('power', power);
          const before = hp();
          fire.click();
          if (!reduced) {
            phase(true, 'launch pending');
            assert.deepEqual(hp(), before);
            const pending = frames();
            fire.click(); // Native click on a disabled button must be inert.
            assert.equal(frames(), pending);
            phase(true, 'second click blocked');
            tick(16);
            phase(true, 'in flight');
            tick(721);
          }
        };
        id('mode-local').click();
        phase(false, 'idle on entry');
        let scores = [100, 100];
        for (const [i, wind] of [0, 2, -2].entries()) {
          if (winner === 1) fireAim([45, 1]);
          fireAim(aim[winner][wind]);
          scores[1 - winner] = [66, 32, 0][i];
          assert.deepEqual(hp(), scores, 'accepted hit commits once');
          phase(i === 2, i === 2 ? 'finished round' : 'next turn ready');
          if (winner === 0 && i < 2) fireAim([45, 1]);
        }
        const label = id('turn-label').textContent;
        assert.equal(label, winner === 0 ? 'ĐỘI LÁ THẮNG' : 'ĐỘI MÂY THẮNG');
        fire.click();
        assert.deepEqual(hp(), scores, 'finished click cannot change HP');
        assert.equal(id('turn-label').textContent, label);
        phase(true, 'terminal click remains disabled');
        id('restart').click();
        phase(false, 'same-condition restart restores enabled art');
        assert.deepEqual(hp(), [100, 100]);
        assert.match(id('turn-label').textContent, /^LƯỢT 1 · ĐỘI LÁ$/);
      });
    });
  }
}
console.log('HTML SHA-256', createHash('sha256').update(html).digest('hex'));
