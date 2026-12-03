#!/usr/bin/env node
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM, ResourceLoader, VirtualConsole } = require(process.env.SKY_JSDOM || "jsdom");
const [input, source] = process.argv.slice(2);
if (!input || !source) throw new Error("usage: node verify-terminal-mode-vfx-00h.cjs <offline.html> <prototype-dir>");

const html = fs.readFileSync(input, "utf8");
const asset = (key) => fs.readFileSync(path.resolve(source, "pixel", key));
const png = (key) => "data:image/png;base64," + asset(key).toString("base64");
const manifest = html.match(/^globalThis\.SKY_RASTER_ASSETS=Object\.freeze\(([^\n]+)\);$/m);
assert.ok(manifest, "packed PNG manifest");
const packed = JSON.parse(manifest[1]);
const keys = fs.readdirSync(path.resolve(source, "pixel"), { recursive: true }).filter((p) => p.endsWith(".png")).sort();
assert.equal(keys.length, 33);
assert.deepEqual(Object.keys(packed).sort(), keys);
for (const key of keys) assert.equal(packed[key], png(key), key);
const sheet = JSON.parse(asset("vfx/dong-phach.json"));
const hold = sheet.meta.arcadeX.reduceMotion.holdMs;
const durations = Object.values(sheet.frames).map(({ duration }) => duration);
const aliveFor = durations.reduce((a,b) => a+b, 0);
assert.equal(hold, 160);

class Offline extends ResourceLoader {
  fetch(url) { assert.match(url, /^data:image\/png;base64,/, "offline resources only"); return null; }
}

function run(origin, reduced) {
  const target = origin === "practice" ? "local" : "practice";
  const winner = origin === "practice" ? 0 : 1;
  const loser = 1-winner;
  let time = 0, serial = 0, frames = new Map(), timers = new Map();
  const errors = [], vc = new VirtualConsole();
  vc.on("jsdomError", (error) => errors.push(error.message));
  const dom = new JSDOM(html, {
    url: "file:///phao-dai-gio.html",
    runScripts: "dangerously", pretendToBeVisual: true, resources: new Offline(), virtualConsole: vc,
    beforeParse(w) {
      w.matchMedia = (query) => ({ matches: reduced && query === "(prefers-reduced-motion: reduce)" });
      Object.defineProperty(w.performance, "now", { value: () => time });
      w.requestAnimationFrame = (f) => (frames.set(++serial, f), serial);
      w.cancelAnimationFrame = (id) => frames.delete(id);
      w.setTimeout = (f, delay) => (timers.set(++serial, { f, due: time+delay }), serial);
      w.clearTimeout = (id) => timers.delete(id);
    },
  });

  const w = dom.window, d = w.document, el = (id) => d.getElementById(id);
  const arena = el("arena"), art = (i) => arena.querySelector(`[data-player="${i}"]`);
  const fx = () => [...arena.querySelectorAll("[data-vfx]")];
  const hp = () => [...d.querySelectorAll("[data-hp]")].map((n) => Number(n.textContent.split("/")[0]));
  const ui = () => [el("turn-label").textContent, el("shot-status").textContent, el("wind-label").textContent, ...hp()];
  const focus = () => d.activeElement;
  const switchTo = (mode) => el("mode-"+mode).click();

  function step(dt) {
    assert.ok(dt >= 0);
    time += dt;
    const q = frames; frames = new Map();
    for (const [id, { f, due }] of [...timers.entries()]) if (due <= time) { timers.delete(id); f(); }
    for (const f of q.values()) f(time);
  }
  function shot(angle, power) {
    for (const [key, val] of Object.entries({ angle, power })) {
      el(key).value = val; el(key).dispatchEvent(new w.Event("input", { bubbles: true }));
      assert.equal(el(key).value, String(val));
    }
    assert.equal(el("fire").disabled, false);
    el("fire").click();
    if (!reduced) { step(1); step(720); }
  }
  function impact() {
    assert.equal(fx().length, 1);
    const [n] = fx();
    assert.equal(n.dataset.vfx, "dong-phach");
    assert.equal(n.dataset.vfxFrame, reduced ? "still" : "0");
    if (reduced) {
      assert.equal(n.getAttribute("src"), png(`vfx/${sheet.meta.arcadeX.reduceMotion.image}`));
      assert.deepEqual([...timers.values()].map(({ due }) => due-time), [hold]);
      assert.equal(frames.size, 0);
    } else {
      assert.ok(n.style.backgroundImage.includes(png("vfx/dong-phach.png")));
      assert.equal(n.style.backgroundPosition, "0% 0%");
      assert.equal(frames.size, 1);
      assert.equal(timers.size, 0);
    }
    assert.equal(arena.querySelector("[data-projectile-raster]"), null);
    return n;
  }
  const checks = [];
  function check(label, fn) {
    try { fn(); checks.push(true); console.log("PASS", origin, reduced ? "reduced" : "normal", label); }
    catch(error) { checks.push(false); console.log("FAIL", origin, reduced ? "reduced" : "normal", label, error.message.split("\n")[0]); }
  }

  try {
    if (origin === "local") switchTo("local");
    const hits = winner === 0 ? [[44,65],[35,61],[35,73]] : [[44,65],[35,73],[35,61]];
    for (const [round, aim] of hits.entries()) {
      if (origin === "local") shot(45,1); // leave Mây's next launch available without damaging its opponent
      shot(...aim);
      const expected = [100,100];
      expected[loser] = [66,32,0][round];
      assert.deepEqual(hp(), expected, "genuine final hit through the actual button");
    }

    check("terminal hit dims only the defeated sprite with the approved impact", () => {
      impact();
      assert.equal(art(loser).style.opacity, "0.42");
      assert.equal(art(winner).style.opacity, "1");
      assert.equal(el("turn-glyph").getAttribute("src"), png("ui/turn-wait.png"));
      assert.match(el("turn-label").textContent, origin === "practice" ? /ĐÃ HẠ BIA/ : /ĐỘI MÂY THẮNG/);
      assert.equal(el("fire").disabled, true);
    });

    if (!reduced) step(1); // let the outgoing impact set its own RAF origin
    const oldCallbacks = reduced ? [...timers.values()].map(({f}) => f) : [...frames.values()];
    assert.equal(oldCallbacks.length, 1, "retained terminal effect callback");
    switchTo(target);
    check("opposite-mode switch immediately drops terminal cue and restores both idle rasters", () => {
      assert.equal(el("mode-"+target).getAttribute("aria-pressed"), "true");
      assert.deepEqual(hp(), [100,100]);
      assert.equal(fx().length, 0);
      assert.equal(arena.querySelector("[data-projectile-raster]"), null);
      assert.deepEqual([art(0).style.opacity,art(1).style.opacity], ["1","1"]);
      assert.equal(art(0).getAttribute("src"), png("characters/la/idle.png"));
      assert.equal(art(1).getAttribute("src"), png("characters/may/idle.png"));
      assert.equal(el("turn-glyph").getAttribute("src"), png("ui/turn-a.png"));
      assert.equal(el("fire").disabled, false);
      assert.equal(timers.size, 0);
      assert.equal(focus(), arena);
    });

    step(reduced ? 5 : 100); // old callbacks must not corrupt even if delivered later than their first render
    const freshStart = ui();
    check("naturally queued terminal work cannot alter ready new board", () => {
      assert.equal(fx().length, 0);
      assert.deepEqual(hp(), [100,100]);
      assert.equal(frames.size+timers.size, 0);
      assert.match(el("turn-label").textContent, target === "practice" ? /LẦN BẮN 1/ : /LƯỢT 1 · ĐỘI LÁ/);
    });

    shot(44,65);
    check("new-board hit owns its cue, even when the previous final-hit callback arrives", () => {
      const node = impact();
      const newState = ui();
      assert.notDeepEqual(newState, freshStart);
      assert.deepEqual(hp(), [100,66]);
      assert.match(el("turn-label").textContent, target === "practice" ? /LẦN BẮN 2/ : /LƯỢT 2 · ĐỘI MÂY/);
      const marker = art(0);
      oldCallbacks[0](time);
      assert.equal(fx()[0], node, "old terminal callback repainted or erased the new impact");
      assert.equal(art(0), marker, "old terminal callback rerendered the new sprites");
      assert.equal(frames.size+timers.size, 1);
      assert.deepEqual(ui(), newState);
    });

    check("new impact has its own full lifetime; no residual terminal celebration or damage", () => {
      const newState = ui(), lifetime = reduced ? hold : aliveFor;
      if (!reduced) step(1); // current effect starts its animation clock now
      step(lifetime-1);
      assert.equal(fx().length, 1);
      assert.equal(fx()[0].dataset.vfxFrame, reduced ? "still" : String(durations.length-1));
      step(1);
      assert.equal(fx().length, 0);
      assert.equal(frames.size+timers.size, 0);
      assert.deepEqual(ui(), newState);
      assert.deepEqual(hp(), [100,66]);
      assert.deepEqual(errors, []);
    });
    return checks;
  } finally { w.close(); }
}

const all = [];
for (const mode of ["practice","local"]) for (const reduced of [false,true]) {
  try { all.push(...run(mode,reduced)); }
  catch(error) { console.log("FAIL setup", mode, reduced, error.message); all.push(false,false,false,false,false); }
}
const passed = all.filter(Boolean).length;
console.log("RESULT", `${passed}/${all.length}`);
if (all.length !== 20 || passed !== all.length) process.exitCode = 1;
