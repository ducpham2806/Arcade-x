'use strict';
// Cô lập chính bản HTML mang đi. Chỉ mô phỏng chuyển tiếp PointerEvent/RAF,
// không thay trình duyệt cảm ứng, thiết bị thật hoặc nghiệm thu Mốc A.
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const { JSDOM, ResourceLoader, VirtualConsole } = require(process.env.SKY_JSDOM || 'jsdom');

if (process.argv.length !== 3) throw Error('Usage: node verify-touch-owner.cjs path/to/offline.html');
const html = readFileSync(process.argv[2]);
class Offline extends ResourceLoader {
  fetch(url) {
    assert.match(url, /^data:image\/png;base64,/, 'unexpected external resource');
    return null;
  }
}

function run(scenario) {
  const frames = [], captureCalls = [], errors = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', e => errors.push(e.message));
  let now = 0;
  const dom = new JSDOM(html.toString('utf8'), {
    url: 'file:///phao-dai-gio-touch-owner.html', runScripts: 'dangerously',
    resources: new Offline(), virtualConsole, pretendToBeVisual: true,
    beforeParse(w) {
      w.matchMedia = () => ({ matches: false });
      w.requestAnimationFrame = cb => frames.push(cb);
    },
  });
  try {
    const w = dom.window, d = w.document;
    const id = key => d.getElementById(key);
    const text = key => id(key).textContent.trim();
    const track = id('charge-track');
    const active = () => track.dataset.active === 'true';
    const phase = () => text('turn-label');
    const power = () => text('power-value');
    let capture = null;
    function touch(type, pointerId, clientX, clientY, isPrimary = true) {
      const Props = w.PointerEvent || w.MouseEvent;
      const event = new Props(type, {
        bubbles: true, cancelable: true, pointerId, clientX, clientY, isPrimary,
        pointerType: 'touch', button: type === 'pointermove' ? -1 : 0,
        buttons: /up|cancel|lost/.test(type) ? 0 : 1,
      });
      if (!w.PointerEvent) for (const [name, value] of Object.entries({pointerId, isPrimary, pointerType: 'touch'})) {
        Object.defineProperty(event, name, {value});
      }
      track.dispatchEvent(event);
    }
    track.getBoundingClientRect = () => ({left: 100, top: 20, right: 500, bottom: 62, width: 400, height: 42});
    track.setPointerCapture = pointerId => {
      assert.equal(capture, null, 'a second contact must not acquire capture');
      capture = pointerId;
      captureCalls.push(['set', pointerId]);
    };
    track.hasPointerCapture = pointerId => capture === pointerId;
    track.releasePointerCapture = pointerId => {
      assert.equal(pointerId, capture);
      captureCalls.push(['release', pointerId]);
      capture = null;
      touch('lostpointercapture', pointerId, 0, 0);
    };
    const settle = () => {
      assert.ok(frames.length > 0, 'real flight scheduled');
      for (const frame of frames.splice(0)) frame(now += 16);
      for (const frame of frames.splice(0)) frame(now + 720);
      now += 720;
      assert.equal(id('fire').disabled, false);
    };
    scenario({id,text,track,active,phase,power,touch,settle,capture:()=>capture,captureCalls});
    assert.deepEqual(errors, [], 'offline window errors');
  } finally { dom.window.close(); }
}

test('Luyện: second contact cannot take over or end a captured primary drag', () => run(p => {
  assert.match(p.phase(), /LẦN BẮN 1/);
  p.touch('pointerdown', 101, 150, 40);
  assert.equal(p.capture(), 101);
  assert.equal(p.active(), true);
  assert.equal(p.power(), '65%');

  p.touch('pointerdown', 102, 190, 40, false);
  p.touch('pointermove', 102, 430, 40, false);
  assert.equal(p.power(), '65%', 'foreign contact cannot change live power');
  p.touch('pointerup', 102, 430, 40, false);
  assert.match(p.phase(), /LẦN BẮN 1/, 'foreign contact cannot commit');
  p.touch('pointercancel', 102, 430, 40, false);
  p.touch('lostpointercapture', 102, 430, 40, false);
  assert.equal(p.capture(), 101, 'foreign cancellations must leave owner intact');
  assert.equal(p.active(), true);

  p.touch('pointermove', 101, 420, 42);
  assert.equal(p.power(), '80%');
  p.touch('pointermove', 101, 440, 340);
  assert.equal(p.power(), '85%', 'horizontal qualification survives later vertical drift while captured');
  p.touch('pointerup', 101, 440, 341);
  assert.equal(p.capture(), null);
  assert.equal(p.active(), false);
  assert.equal(p.phase(), 'ĐẠN ĐANG BAY');
  p.touch('pointerup', 101, 490, 40);
  p.touch('pointerup', 102, 480, 40, false);
  assert.equal(p.phase(), 'ĐẠN ĐANG BAY');

  p.settle();
  assert.match(p.phase(), /LẦN BẮN 2/);
  assert.match(p.text('recap-detail'), /Góc 45° · Lực 85% · Gió lúc bắn: lặng/);
  assert.deepEqual(p.captureCalls, [['set', 101], ['release', 101]]);
}));

test('1v1: owner cancel rolls back; stale events cannot steal the next fresh gesture', () => run(p => {
  p.id('mode-local').click();
  assert.match(p.phase(), /LƯỢT 1 · ĐỘI LÁ/);
  p.touch('pointerdown', 201, 150, 40);
  p.touch('pointermove', 201, 460, 42);
  assert.equal(p.power(), '90%');
  p.touch('pointercancel', 201, 460, 42);
  assert.equal(p.capture(), null);
  assert.equal(p.active(), false);
  assert.equal(p.power(), '65%');
  assert.match(p.text('charge-status'), /chưa bắn/);
  assert.equal(p.id('fire').disabled, false);
  assert.match(p.phase(), /LƯỢT 1 · ĐỘI LÁ/);

  p.touch('pointerdown', 202, 160, 40);
  p.touch('lostpointercapture', 201, 460, 42);
  p.touch('pointerup', 201, 460, 42);
  assert.equal(p.capture(), 202);
  assert.equal(p.active(), true);
  assert.match(p.phase(), /LƯỢT 1 · ĐỘI LÁ/);

  p.touch('pointermove', 202, 310, 42);
  assert.equal(p.power(), '53%');
  p.touch('pointerup', 202, 320, 42);
  assert.equal(p.phase(), 'ĐẠN ĐANG BAY');
  p.touch('pointerup', 202, 480, 40);
  p.settle();
  assert.match(p.phase(), /LƯỢT 2 · ĐỘI MÂY/);
  assert.equal(p.power(), '65%', 'next team keeps its own aim');
  assert.equal(p.id('shot-recap').hidden, true, 'Practice recap stays hidden in 1v1');
  assert.deepEqual(p.captureCalls, [['set', 201], ['release', 201], ['set', 202], ['release', 202]]);
}));

console.log('HTML SHA256 ' + createHash('sha256').update(html).digest('hex'));
