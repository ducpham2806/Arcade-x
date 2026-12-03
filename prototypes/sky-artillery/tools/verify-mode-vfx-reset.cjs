#!/usr/bin/env node
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM, ResourceLoader, VirtualConsole } = require(process.env.SKY_JSDOM || "jsdom");
const [htmlFile, prototype] = process.argv.slice(2);
if (!htmlFile || !prototype) throw new Error("Usage: node verify-mode-vfx-reset.cjs <offline.html> <prototype-dir>");
const html = fs.readFileSync(htmlFile, "utf8"), pixel = path.join(prototype, "pixel");
const rafAtlas = key => "data:image/png;base64," + fs.readFileSync(path.join(pixel, key)).toString("base64");
const pngKeys = fs.readdirSync(pixel, { recursive: true }).filter(key => key.endsWith(".png"))
  .map(key => key.split(path.sep).join("/")).sort();
class Offline extends ResourceLoader {
  fetch(url) { assert.match(url, /^data:image\/png;base64,/); return null; }
}
let total = 0, passed = 0;
const check = (label, probe) => {
  ++total;
  try { probe(); ++passed; console.log("PASS", label); }
  catch (error) { console.log("FAIL", label, error.message.split("\n")[0]); }
};
function session(reduced, run) {
  let now = 0, frames = [], serial = 0;
  const timers = new Map(), errors = [], console = new VirtualConsole();
  console.on("jsdomError", error => errors.push(error.message));
  const dom = new JSDOM(html, {
    runScripts: "dangerously", resources: new Offline(), pretendToBeVisual: true,
    url: "file:///phao-dai-gio.html", virtualConsole: console,
    beforeParse(w) {
      w.matchMedia = query => ({ matches: reduced && query === "(prefers-reduced-motion: reduce)" });require("./test-motion.cjs")(w,reduced);
      w.requestAnimationFrame = callback => (frames.push(callback), frames.length);
      w.setTimeout = (callback, delay) => (timers.set(++serial, { callback, due: now + delay }), serial);
      w.clearTimeout = id => timers.delete(id);
    },
  });
  const w = dom.window, d = w.document, el = id => d.getElementById(id), q = s => el("arena").querySelector(s);
  const tick = ms => {
    now += ms;
    for (const [id, timer] of timers) if (timer.due <= now) { timers.delete(id); timer.callback(); }
    const batch = frames; frames = []; batch.forEach(frame => frame(now));
  };
  const fx = () => [...el("arena").querySelectorAll("[data-vfx]")];
  const hp = () => [...d.querySelectorAll("[data-hp]")].map(n => n.textContent);
  const click = id => el(id).click();
  const calmPracticeHit = () => {
    el("angle").value = "44"; el("angle").dispatchEvent(new w.Event("input", { bubbles: true }));
    click("fire");
    if (!reduced) { tick(1); tick(720); }
  };
  const clean = mode => {
    assert.equal(el("mode-" + mode).getAttribute("aria-pressed"), "true");
    assert.deepEqual(hp(), ["100/100", "100/100"]);
    assert.equal(fx().length, 0);
    assert.equal(q("[data-projectile-raster]"), null);
    assert.equal(q('[data-aim-path="past"]'), null);
    assert.equal(el("path-history-toggle").getAttribute("aria-pressed"), "false");
    assert.match(el("wind-label").textContent, /lặng/);
    assert.equal((el("fire").getAttribute("aria-disabled")==="true"), false);
  };
  try { run({ w, el, q, tick, fx, hp, click, calmPracticeHit, clean, errors,
    frames: () => [...frames], timers, clock: () => now }); }
  finally { w.close(); }
}
session(false, s => {
  check("embedded raster table: exact 35 approved PNG bytes from checkout", () => {
    assert.equal(pngKeys.length, 35);
    assert.deepEqual(Object.keys(s.w.SKY_RASTER_ASSETS).sort(), pngKeys);
    for (const key of pngKeys) assert.equal(s.w.SKY_RASTER_ASSETS[key], rafAtlas(key), key);
  });
  s.click("fire"); s.tick(1);
  const [oldFlight] = s.frames();
  check("practice launch: projectile, one authored Hạt Gió frame and Lá recoil", () => {
    assert.ok(oldFlight);
    assert.ok(s.q("[data-projectile-raster]"));
    const [muzzle] = s.fx();
    assert.equal(s.fx().length, 1);
    assert.equal(muzzle.dataset.vfx, "hat-gio"); assert.equal(muzzle.dataset.vfxFrame, "0");
    assert.ok(muzzle.style.backgroundImage.includes(rafAtlas("vfx/hat-gio.png")));
    assert.equal(s.q('[data-player="0"]').dataset.pose, "recoil");
  });
  s.click("mode-local");
  check("switch during flight: fresh local scoreboard, no projectile, recoil or effect", () => {
    s.clean("local");
    assert.match(s.el("turn-label").textContent, /LƯỢT 1 · ĐỘI LÁ/);
    assert.equal(s.q('[data-player="0"]').dataset.pose, "idle");
  });
  s.tick(721);
  check("queued discarded flight: old settlement cannot repopulate local HUD or animate", () => {
    s.clean("local");
    assert.match(s.el("turn-label").textContent, /LƯỢT 1 · ĐỘI LÁ/);
    assert.equal(s.frames().length, 0);
  });
  s.click("fire"); s.tick(1);
  if (oldFlight) oldFlight(s.clock());
  check("delivered stale callback cannot replace or duplicate local launch", () => {
    assert.equal(s.frames().length, 1);
    assert.ok(s.q("[data-projectile-raster]"));
    assert.equal(s.fx().length, 1);
    assert.equal(s.fx()[0].dataset.vfx, "hat-gio");
    assert.deepEqual(s.hp(), ["100/100", "100/100"]);
  });
  s.tick(720);
  check("own local settlement: one Đồng Phách and only Mây takes damage", () => {
    assert.equal(s.fx().length, 1);
    assert.equal(s.fx()[0].dataset.vfx, "dong-phach");
    assert.deepEqual(s.hp(), ["100/100", "66/100"]);
    assert.match(s.el("turn-label").textContent, /LƯỢT 2 · ĐỘI MÂY/);
  });
  s.click("mode-practice"); s.tick(800);
  check("return to practice clears the local impact with no later frame/error", () => {
    s.clean("practice");
    assert.match(s.el("turn-label").textContent, /LẦN BẮN 1/);
    assert.equal(s.frames().length, 0);
    assert.deepEqual(s.errors, []);
  });
});
session(true, s => {
  s.calmPracticeHit(); s.click("path-history-toggle");
  const [oldTimer] = s.timers.values();
  check("reduced practice: canonical still, old timer and opt-in path visible", () => {
    assert.ok(oldTimer);
    assert.equal(s.fx().length, 1);
    assert.equal(s.fx()[0].dataset.vfxFrame, "still");
    assert.equal(s.fx()[0].getAttribute("src"), rafAtlas("vfx/dong-phach-reduce-motion.png"));
    assert.ok(s.q('[data-aim-path="past"]'));
  });
  s.click("mode-local");
  check("reduced mode switch cancels old timer, still and opt-in path", () => {
    s.clean("local");
    assert.equal(s.timers.size, 0);
  });
  s.click("fire"); s.tick(159);
  if (oldTimer) oldTimer.callback();
  check("forced stale timer cannot hide the new local still before 160 ms", () => {
    assert.equal(s.fx().length, 1);
    assert.equal(s.fx()[0].getAttribute("src"), rafAtlas("vfx/dong-phach-reduce-motion.png"));
    assert.deepEqual(s.hp(), ["100/100", "66/100"]);
    assert.match(s.el("turn-label").textContent, /LƯỢT 2 · ĐỘI MÂY/);
    assert.equal(s.frames().length, 0);
    assert.equal(s.timers.size, 1);
  });
  s.tick(1);
  check("only own still expires at 160 ms, no pending frame, timer or extra damage", () => {
    assert.equal(s.fx().length, 0);
    assert.equal(s.timers.size, 0);
    assert.equal(s.frames().length, 0);
    assert.deepEqual(s.hp(), ["100/100", "66/100"]);
    assert.deepEqual(s.errors, []);
  });
});
console.log("RESULT", passed + "/" + total);
if (passed !== total || total !== 11) process.exitCode = 1;
