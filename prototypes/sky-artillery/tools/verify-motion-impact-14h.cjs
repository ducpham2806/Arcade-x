#!/usr/bin/env node
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { JSDOM, ResourceLoader, VirtualConsole } = require(process.env.SKY_JSDOM || "jsdom");

const [htmlPath, prototypePath] = process.argv.slice(2);
if (!htmlPath || !prototypePath) throw Error("Usage: node verify-motion-impact-14h.cjs <offline.html> <prototype-dir>");
const html = fs.readFileSync(htmlPath, "utf8");
const pixel = path.join(prototypePath, "pixel");
const keys = fs.readdirSync(pixel, { recursive: true }).filter(key => key.endsWith(".png"))
  .map(key => key.split(path.sep).join("/")).sort();
const raster = key => "data:image/png;base64," + fs.readFileSync(path.join(pixel, key)).toString("base64");
const name = "dong-phach";
const still = raster("vfx/dong-phach-reduce-motion.png");
const atlas = raster("vfx/dong-phach.png");
const motionPref = "(prefers-reduced-motion: reduce)";
const metadata = JSON.parse(fs.readFileSync(path.join(pixel, "vfx/dong-phach.json"), "utf8"));
const hold = metadata.meta.arcadeX.reduceMotion.holdMs;
const advance = Object.values(metadata.frames).slice(0, 2).reduce((ms, item) => ms + item.duration, 0);

class Offline extends ResourceLoader {
  fetch(url) { throw Error("Unexpected fetch: " + url); }
}
let count = 0, passed = 0;
function check(label, fn) {
  count++;
  try { fn(); passed++; console.log("PASS", label); }
  catch (e) { console.log("FAIL", label, e.message.split("\n")[0]); }
}

function open(reduced, run) {
  let now = 0, serial = 0, frames = [];
  const timers = new Map(), scheduled = [], errors = [], vc = new VirtualConsole();
  vc.on("jsdomError", error => errors.push(error.message));
  const dom = new JSDOM(html, {
    runScripts: "dangerously", resources: new Offline(), pretendToBeVisual: true,
    url: "file:///phao-dai-gio.html", virtualConsole: vc,
    beforeParse(w) {
      const query = new w.EventTarget();
      Object.defineProperties(query, {
        matches: { get: () => reduced }, media: { value: motionPref },
      });
      query.addListener = listener => query.addEventListener("change", listener);
      query.removeListener = listener => query.removeEventListener("change", listener);
      w.matchMedia = key => key === motionPref ? query : { matches: false, media: key };
      w.changeMotion = value => {
        if (reduced === value) return;
        reduced = value;
        const event = new w.Event("change");
        Object.defineProperties(event, { matches: { value }, media: { value: motionPref } });
        query.dispatchEvent(event);
      };
      w.requestAnimationFrame = callback => (frames.push(callback), frames.length);
      w.setTimeout = (callback, delay) => {
        scheduled.push(delay);
        timers.set(++serial, { callback, due: now + delay });
        return serial;
      };
      w.clearTimeout = id => timers.delete(id);
    },
  });
  const w = dom.window, d = w.document, el = id => d.getElementById(id), arena = el("arena");
  const tick = ms => {
    now += ms;
    for (const [id, timer] of timers) if (timer.due <= now) { timers.delete(id); timer.callback(); }
    const batch = frames; frames = []; batch.forEach(callback => callback(now));
  };
  const fire = () => {
    el("angle").value = "44";
    el("angle").dispatchEvent(new w.Event("input", { bubbles: true }));
    el("fire").dispatchEvent(new w.MouseEvent("click", { bubbles: true, detail: 1 }));
  };
  const fx = () => [...arena.querySelectorAll("[data-vfx]")];
  const impact = () => {
    const nodes = fx();
    assert.equal(nodes.length, 1);
    assert.equal(nodes[0].dataset.vfx, name);
    return nodes[0];
  };
  const marker = () => {
    const sprite = impact();
    return ["left", "top", "width", "height"].map(k => sprite.style[k]);
  };
  const settled = () => {
    assert.deepEqual([...d.querySelectorAll("[data-hp]")].map(node => node.textContent), ["100/100", "66/100"]);
    assert.match(el("turn-label").textContent, /LẦN BẮN 2/);
    assert.equal(el("shot-recap").hidden, false);
    assert.match(el("recap-detail").textContent, /44°.*65%/);
    assert.equal(arena.querySelector("[data-projectile-raster]"), null);
    assert.deepEqual([...arena.querySelectorAll("[data-pose]")].map(node => node.dataset.pose), ["idle", "idle"]);
  };
  const staticApproved = () => {
    const sprite = impact();
    assert.equal(sprite.dataset.vfxFrame, "still");
    assert.equal(sprite.getAttribute("src"), still);
    assert.equal(sprite.style.imageRendering, "pixelated");
  };
  const cleaned = () => {
    assert.equal(fx().length, 0);
    assert.equal(frames.length, 0);
    assert.equal(timers.size, 0);
    assert.deepEqual(errors, []);
    settled();
  };
  try {
    run({w, tick, fire, fx, impact, marker, settled, staticApproved, cleaned, scheduled, timers, frames: () => frames.length});
  } finally { w.close(); }
}

check("approved Đồng Phách hold is 160 ms", () => assert.equal(hold, 160));
open(false, s => {
  check("all 33 embedded PNG bytes match built inputs", () => {
    assert.equal(keys.length, 33);
    assert.deepEqual(Object.keys(s.w.SKY_RASTER_ASSETS).sort(), keys);
    for (const key of keys) assert.equal(s.w.SKY_RASTER_ASSETS[key], raster(key), key);
  });
  s.fire(); s.tick(1); s.tick(720); s.tick(1); s.tick(advance);
  check("normal: settled hit shows frame 2 of approved moving atlas before change", () => {
    const sprite = s.impact();
    assert.equal(sprite.dataset.vfxFrame, "2");
    assert.ok(sprite.style.backgroundImage.includes(atlas));
    assert.equal(s.frames(), 1);
    assert.equal(s.timers.size, 0);
    assert.deepEqual(s.scheduled, []);
    s.settled();
  });
  let anchor;
  check("normal impact anchor is a numeric position and size", () => {
    anchor = s.marker();
    for (const css of anchor) assert.match(css, /^-?\d+(?:\.\d+)?%$/);
  });
  s.w.changeMotion(true); s.tick(1);
  check("mid-impact reducing motion: same anchor, one approved still, no animation RAF", () => {
    s.staticApproved();
    assert.deepEqual(s.marker(), anchor);
    assert.equal(s.frames(), 0);
    assert.equal(s.timers.size, 1);
    assert.deepEqual(s.scheduled, [hold]);
    s.settled();
  });
  s.tick(60); s.w.changeMotion(false); s.tick(hold - 61);
  check("reenabling normal motion before the original timer ends does not replay", () => {
    s.staticApproved();
    assert.deepEqual(s.marker(), anchor);
    assert.equal(s.frames(), 0);
    assert.equal(s.timers.size, 1);
    assert.deepEqual(s.scheduled, [hold]);
    s.settled();
  });
  s.tick(1);
  check("converted still cleans at 160ms, HP/turn unchanged", s.cleaned);
  s.tick(1200); s.w.changeMotion(true); s.tick(1200);
  check("expired converted effect cannot be resurrected by later preference flips", () => {
    assert.deepEqual(s.scheduled, [hold]);
    s.cleaned();
  });
});
open(true, s => {
  s.fire();
  let anchor;
  check("reduced-first starts with approved still and single timer, no RAF", () => {
    s.staticApproved(); anchor = s.marker();
    assert.equal(s.frames(), 0);
    assert.equal(s.timers.size, 1);
    assert.deepEqual(s.scheduled, [hold]);
    s.settled();
  });
  s.tick(79); s.w.changeMotion(false); s.tick(80);
  check("reduced-first toggled normal at 79ms keeps original still and expiry", () => {
    s.staticApproved();
    assert.deepEqual(s.marker(), anchor);
    assert.equal(s.frames(), 0);
    assert.equal(s.timers.size, 1);
    assert.deepEqual(s.scheduled, [hold]);
    s.settled();
  });
  s.tick(1);
  check("reduced-first expires at its original 160ms interval", s.cleaned);
});
console.log("RESULT", passed + "/" + count, "HTML SHA-256", crypto.createHash("sha256").update(html).digest("hex"));
if (passed !== count || count !== 11) process.exitCode = 1;
