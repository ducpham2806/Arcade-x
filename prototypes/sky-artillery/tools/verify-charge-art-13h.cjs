#!/usr/bin/env node
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { JSDOM, ResourceLoader, VirtualConsole } = require(process.env.SKY_JSDOM || "jsdom");

const [htmlPath, prototypePath] = process.argv.slice(2);
if (!htmlPath || !prototypePath) throw Error("Usage: node verify-charge-art-13h.cjs <offline.html> <prototype-dir>");
const html = fs.readFileSync(htmlPath, "utf8");
const pixel = path.join(prototypePath, "pixel");
const keys = fs.readdirSync(pixel, { recursive: true }).filter(key => key.endsWith(".png"))
  .map(key => key.split(path.sep).join("/")).sort();
const raster = key => "data:image/png;base64," + fs.readFileSync(path.join(pixel, key)).toString("base64");
const hold = JSON.parse(fs.readFileSync(path.join(pixel, "vfx/dong-phach.json"), "utf8")).meta.arcadeX.reduceMotion.holdMs;
class Offline extends ResourceLoader {
  fetch(url) { assert.match(url, /^data:image\/png;base64,/); return null; }
}
let n = 0, pass = 0;
function check(label, fn) {
  ++n;
  try { fn(); ++pass; console.log("PASS", label); }
  catch (error) { console.log("FAIL", label, error.message.split("\n")[0]); }
}
function open(reduced, run) {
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
  const w = dom.window, d = w.document, el = id => d.getElementById(id), arena = el("arena"), track = el("charge-track");
  let captured = null;
  track.getBoundingClientRect = () => ({left: 100, top: 50, width: 100, height: 28});
  track.setPointerCapture = id => { captured = id; };
  track.hasPointerCapture = id => captured === id;
  track.releasePointerCapture = id => { assert.equal(captured, id); captured = null; };
  const ptr = (type, id, x, y = 60) => {
    if (type === "lostpointercapture" && captured === id) captured = null;
    const event = new w.Event(type, { bubbles: true, cancelable: true });
    for (const [key, value] of Object.entries({
      pointerId:id, pointerType:"pen", isPrimary:true, button:0,
      buttons:type === "pointerdown" || type === "pointermove" ? 1 : 0, clientX:x, clientY:y,
    })) Object.defineProperty(event, key, {value});
    track.dispatchEvent(event);
  };
  const tick = ms => {
    now += ms;
    for (const [id, timer] of timers) if (timer.due <= now) { timers.delete(id); timer.callback(); }
    const batch = frames; frames = []; batch.forEach(callback => callback(now));
  };
  const change = (id, value, kind = "input") => {
    el(id).value = value;
    el(id).dispatchEvent(new w.Event(kind, {bubbles:true}));
  };
  const hp = () => [...d.querySelectorAll("[data-hp]")].map(node => node.textContent);
  const effects = () => [...arena.querySelectorAll("[data-vfx]")];
  const pose = (side, skin, state) => {
    const sprite = arena.querySelector(`[data-player="${side}"]`);
    assert.equal(sprite.dataset.skin, skin);
    assert.equal(sprite.dataset.pose, state);
    assert.equal(sprite.getAttribute("src"), raster(`characters/${skin}/${state}.png`));
    assert.equal(sprite.style.imageRendering, "pixelated");
  };
  const noEffects = () => {
    assert.equal(effects().length, 0, "no leftover/phantom effects");
    assert.equal(arena.querySelector("[data-projectile-raster]"), null, "no projectile");
  };
  const status1 = () => {
    assert.deepEqual(hp(), ["100/100", "100/100"]);
    assert.match(el("turn-label").textContent, /LẦN BẮN 1/);
  };
  try { run({w, el, track, arena, ptr, tick, change, hp, effects, pose, noEffects, status1, errors, timers,
    captured: () => captured, frames: () => frames.length}); }
  finally { w.close(); }
}
open(false, ({w}) => check("35 PNG embedded bytes (all map/UI/character/VFX)", () => {
  assert.equal(keys.length, 35);
  assert.deepEqual(Object.keys(w.SKY_RASTER_ASSETS).sort(), keys);
  for (const key of keys) assert.equal(w.SKY_RASTER_ASSETS[key], raster(key), key);
}));
for (const reduced of [false, true]) for (const reason of ["lostpointercapture", "pointercancel"]) {
  const mode = `${reduced ? "reduced" : "normal"} ${reason}`;
  open(reduced, s => {
    s.change("skin-select", "rang-dong", "change");
    s.change("angle", "44");
    s.ptr("pointerdown", 4, 110);
    s.ptr("pointermove", 4, 180);
    check(mode + " active charge: only Lá previews pose and power; no VFX", () => {
      assert.equal(s.captured(), 4);
      assert.equal(s.track.dataset.active, "true");
      assert.equal(s.el("power").value, "80");
      s.pose(0, "la-rang-dong", reduced ? "idle" : "anticipation");
      s.pose(1, "may", "idle");
      s.noEffects();
      s.status1();
    });
    s.ptr(reason, 5, 180);
    check(mode + " different contact cannot cancel or replace pose", () => {
      assert.equal(s.captured(), 4);
      assert.equal(s.track.dataset.active, "true");
      assert.equal(s.el("power").value, "80");
      s.pose(0, "la-rang-dong", reduced ? "idle" : "anticipation");
      s.noEffects(); s.status1();
    });
    s.ptr(reason, 4, 180);
    s.ptr("pointerup", 4, 190);
    s.tick(1000);
    check(mode + " own cancellation/stale release: idle and no shot", () => {
      assert.equal(s.captured(), null);
      assert.equal(s.track.dataset.active, "false");
      assert.equal(s.el("power").value, "65");
      assert.match(s.el("charge-status").textContent, /chưa bắn/);
      assert.equal((s.el("fire").getAttribute("aria-disabled")==="true"), false);
      s.pose(0, "la-rang-dong", "idle"); s.pose(1, "may", "idle");
      s.noEffects(); s.status1();
      assert.equal(s.timers.size, 0);
      assert.equal(s.frames(), 0);
    });
    s.ptr("pointerdown", 6, 110);
    s.ptr("pointermove", 6, 140);
    s.ptr("pointerup", 4, 190);
    check(mode + " stale release cannot launch or end the next contact", () => {
      assert.equal(s.captured(), 6);
      assert.equal(s.track.dataset.active, "true");
      assert.equal(s.el("power").value, "41");
      s.pose(0, "la-rang-dong", reduced ? "idle" : "anticipation");
      s.noEffects(); s.status1();
    });
    s.ptr("pointerup", 6, 165);
    if (!reduced) s.tick(1);
    check(mode + " fresh release uses approved raster (muzzle or immediate impact still)", () => {
      assert.equal(s.captured(), null);
      assert.equal(s.track.dataset.active, "false");
      assert.equal(s.el("power").value, "65");
      const [fx] = s.effects();
      assert.equal(s.effects().length, 1);
      if (reduced) {
        s.pose(0, "la-rang-dong", "idle"); s.pose(1, "may", "idle");
        assert.equal(fx.dataset.vfx, "dong-phach");
        assert.equal(fx.dataset.vfxFrame, "still");
        assert.equal(fx.getAttribute("src"), raster("vfx/dong-phach-reduce-motion.png"));
        assert.equal(s.arena.querySelector("[data-projectile-raster]"), null);
      } else {
        s.pose(0, "la-rang-dong", "recoil"); s.pose(1, "may", "idle");
        assert.equal(fx.dataset.vfx, "hat-gio");
        assert.equal(fx.dataset.vfxFrame, "0");
        assert.ok(fx.style.backgroundImage.includes(raster("vfx/hat-gio.png")));
        assert.ok(s.arena.querySelector("[data-projectile-raster]"));
        assert.deepEqual(s.hp(), ["100/100", "100/100"]);
        assert.match(s.el("turn-label").textContent, /ĐẠN ĐANG BAY/);
      }
    });
    if (!reduced) { s.tick(720); s.tick(1); }
    else s.tick(hold - 1);
    check(mode + " own impact may render once; same 34 damage and one settled shot", () => {
      const [fx] = s.effects();
      assert.equal(s.effects().length, 1);
      assert.equal(fx.dataset.vfx, "dong-phach");
      assert.equal(fx.dataset.vfxFrame, reduced ? "still" : "0");
      assert.equal(s.arena.querySelector("[data-projectile-raster]"), null);
      s.pose(0, "la-rang-dong", "idle"); s.pose(1, "may", "idle");
      assert.deepEqual(s.hp(), ["100/100", "66/100"]);
      assert.match(s.el("turn-label").textContent, /LẦN BẮN 2/);
    });
    s.tick(reduced ? 1 : 1250);
    check(mode + " cleanup: no frame/timer residue, HP and turn stay settled", () => {
      s.noEffects();
      assert.equal(s.frames(), 0);
      assert.equal(s.timers.size, 0);
      assert.deepEqual(s.hp(), ["100/100", "66/100"]);
      assert.match(s.el("turn-label").textContent, /LẦN BẮN 2/);
      assert.deepEqual(s.errors, []);
    });
  });
}
console.log("RESULT", pass + "/" + n, "HTML SHA-256", crypto.createHash("sha256").update(html).digest("hex"));
if (pass !== n || n !== 29) process.exitCode = 1;
