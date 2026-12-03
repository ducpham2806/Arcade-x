#!/usr/bin/env node
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const crypto = require("node:crypto");
const { JSDOM, ResourceLoader, VirtualConsole } = require(process.env.SKY_JSDOM || "jsdom");

const [htmlPath, prototypePath] = process.argv.slice(2);
if (!htmlPath || !prototypePath) throw Error("Usage: node verify-motion-flight-17h.cjs <offline.html> <prototype-dir>");
const html = fs.readFileSync(htmlPath, "utf8");
const pixel = path.join(prototypePath, "pixel");
const keys = fs.readdirSync(pixel, { recursive: true }).filter(key => key.endsWith(".png"))
  .map(key => key.split(path.sep).join("/")).sort();
const raster = key => "data:image/png;base64," + fs.readFileSync(path.join(pixel, key)).toString("base64");
const motionPref = "(prefers-reduced-motion: reduce)";
const hold = 160;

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
  const fire = (angle, power) => {
    for (const [id, value] of [["angle", angle], ["power", power]]) {
      el(id).value = String(value);
      el(id).dispatchEvent(new w.Event("input", { bubbles: true }));
    }
    el("fire").dispatchEvent(new w.MouseEvent("click", { bubbles: true, detail: 1 }));
  };
  const fx = () => [...arena.querySelectorAll("[data-vfx]")];
  const hp = () => [...d.querySelectorAll("[data-hp]")].map(node => node.textContent);
  const projectile = () => arena.querySelector("[data-projectile-raster]");
  try {
    run({ w, tick, fire, fx, hp, projectile, el, arena, scheduled, timers, errors, frames: () => frames.length });
  } finally { w.close(); }
}

async function main() {
  const { createMatch, fire } = await import(pathToFileURL(path.resolve(prototypePath, "engine.mjs")));
  let assetCheck = false;
  for (const fixture of [
    { angle: 44, power: 65, outcome: "hit", name: "dong-phach", hp: [100, 66], status: /trúng/i, liveMs: 24 },
    { angle: 45, power: 1, outcome: "terrain", name: "hat-gio", hp: [100, 100], status: /Đạn chạm sàn/, liveMs: 24 },
    { angle: 45, power: 100, outcome: "offboard", hp: [100, 100], status: /Đạn ra ngoài sân/, liveMs: 300 },
  ]) {
    const { angle, power, outcome, name, hp, status, liveMs } = fixture;
    const reference = fire(createMatch("practice"), { angle, power });
    check(outcome + ": fixed launch and engine outcome", () => {
      assert.equal(reference.lastShot.outcome, outcome);
      assert.deepEqual(reference.players.map(node => node.hp), hp);
      assert.equal(reference.turnNumber, 2);
    });
    open(false, s => {
      if (!assetCheck) {
        check("all 33 embedded PNGs match approved build inputs", () => {
          assert.equal(keys.length, 33);
          assert.deepEqual(Object.keys(s.w.SKY_RASTER_ASSETS).sort(), keys);
          for (const key of keys) assert.equal(s.w.SKY_RASTER_ASSETS[key], raster(key), key);
        });
        assetCheck = true;
      }
      const settled = () => {
        assert.deepEqual(s.hp(), hp.map(n => n + "/100"));
        assert.match(s.el("turn-label").textContent, /LẦN BẮN 2/);
        assert.equal(s.el("shot-recap").hidden, false);
        assert.match(s.el("recap-detail").textContent, new RegExp(angle + "°.*" + power + "%"));
        assert.match(s.el("shot-status").textContent, status);
        assert.equal(s.el("fire").disabled, false);
        assert.equal(s.projectile(), null);
        assert.deepEqual([...s.arena.querySelectorAll("[data-pose]")].map(node => node.dataset.pose), ["idle", "idle"]);
        assert.equal(s.frames(), 0);
        assert.deepEqual(s.errors, []);
      };
      const staticApproved = () => {
        const nodes = s.fx();
        assert.equal(nodes.length, name ? 1 : 0);
        if (!name) return null;
        const sprite = nodes[0];
        assert.equal(sprite.dataset.vfx, name);
        assert.equal(sprite.dataset.vfxFrame, "still");
        assert.equal(sprite.getAttribute("src"), raster("vfx/" + name + "-reduce-motion.png"));
        assert.equal(sprite.style.imageRendering, "pixelated");
        const [x, y] = reference.lastShot.impact, k = 1.28;
        const expected = [(x - 40 * k) / 960 * 100, (y - 42 * k) / 480 * 100, 80 * k / 960 * 100, 80 * k / 480 * 100];
        const marker = ["left", "top", "width", "height"].map(key => {
          assert.match(sprite.style[key], /^-?\d+(?:\.\d+)?%$/);
          return parseFloat(sprite.style[key]);
        });
        marker.forEach((value, i) => assert.ok(Math.abs(value - expected[i]) < 0.01, `impact pivot axis ${i}: ${value}, expected ${expected[i]}`));
        return marker;
      };
      s.fire(angle, power); s.tick(1);
      check(outcome + ": normal launch starts with projectile and approved muzzle; no settlement", () => {
        assert.ok(s.projectile());
        assert.equal(s.fx().length, 1);
        assert.match(s.fx()[0].style.backgroundImage, /data:image\/png;base64/);
        assert.ok(s.fx()[0].style.backgroundImage.includes(raster("vfx/hat-gio.png")));
        assert.equal(s.el("fire").disabled, true);
        assert.equal(s.el("shot-recap").hidden, true);
        assert.deepEqual(s.hp(), ["100/100", "100/100"]);
        assert.match(s.el("turn-label").textContent, /ĐẠN ĐANG BAY/i);
        assert.equal(s.frames(), 1);
      });
      s.tick(liveMs);
      check(outcome + ": pre-flip still flying with original HP and turn", () => {
        assert.ok(s.projectile());
        assert.equal(s.el("fire").disabled, true);
        assert.equal(s.el("shot-recap").hidden, true);
        assert.deepEqual(s.hp(), ["100/100", "100/100"]);
        assert.match(s.el("turn-label").textContent, /ĐẠN ĐANG BAY/i);
        assert.equal(s.frames(), 1);
        assert.equal(s.timers.size, 0);
      });
      s.w.changeMotion(true); s.tick(1);
      let marker;
      check(outcome + ": first RAF after live preference flip settles once with correct effect/timer", () => {
        settled();
        marker = staticApproved();
        assert.deepEqual(s.scheduled, name ? [hold] : []);
        assert.equal(s.timers.size, name ? 1 : 0);
      });
      s.tick(79); s.w.changeMotion(false); s.tick(80);
      check(outcome + ": normal motion re-enabled; same approved still through 159 ms or no offboard VFX", () => {
        settled();
        assert.deepEqual(staticApproved(), marker);
        assert.deepEqual(s.scheduled, name ? [hold] : []);
        assert.equal(s.timers.size, name ? 1 : 0);
      });
      s.tick(1);
      check(outcome + ": clean at 160 ms from settlement; no paint/shot restart", () => {
        settled();
        assert.equal(s.fx().length, 0);
        assert.equal(s.timers.size, 0);
      });
      s.w.changeMotion(true); s.tick(2000); s.w.changeMotion(false); s.tick(2000);
      check(outcome + ": later flips do not resurrect effects or change settled HP/turn", () => {
        settled();
        assert.equal(s.fx().length, 0);
        assert.equal(s.timers.size, 0);
        assert.deepEqual(s.scheduled, name ? [hold] : []);
      });
    });
  }
  console.log("RESULT", passed + "/" + count, "HTML SHA-256", crypto.createHash("sha256").update(html).digest("hex"));
  if (passed !== count || count !== 22) process.exitCode = 1;
}
main().catch(error => { console.error(error); process.exitCode = 1; });
