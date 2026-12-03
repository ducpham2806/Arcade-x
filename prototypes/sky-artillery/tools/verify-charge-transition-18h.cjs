#!/usr/bin/env node
"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { JSDOM, ResourceLoader, VirtualConsole } = require(process.env.SKY_JSDOM || "jsdom");

const [htmlPath, prototypePath] = process.argv.slice(2);
if (!htmlPath || !prototypePath) throw Error("Usage: node verify-charge-transition-18h.cjs <offline.html> <prototype-dir>");
const html = fs.readFileSync(htmlPath, "utf8");
const pixel = path.join(prototypePath, "pixel");
const raster = key => "data:image/png;base64," + fs.readFileSync(path.join(pixel, key)).toString("base64");

class Offline extends ResourceLoader {
  fetch(url) { throw Error("Unexpected external resource: " + url); }
}

let passed = 0, total = 0;
function check(label, fn) {
  ++total;
  try { fn(); ++passed; console.log("PASS", label); }
  catch (error) { console.log("FAIL", label, error.message); }
}

function session(reduced, run) {
  let now = 0, frames = [], nextTimer = 0, captured = null;
  const timers = new Map(), errors = [], vc = new VirtualConsole();
  vc.on("jsdomError", err => errors.push(err.message));
  const dom = new JSDOM(html, {
    runScripts: "dangerously", resources: new Offline(), pretendToBeVisual: true,
    url: "file:///phao-dai-gio.html", virtualConsole: vc,
    beforeParse(w) {
      w.matchMedia = query => ({ matches: reduced && query === "(prefers-reduced-motion: reduce)" });
      w.requestAnimationFrame = fn => (frames.push(fn), frames.length);
      w.setTimeout = (fn, delay) => (timers.set(++nextTimer, { fn, due: now + delay }), nextTimer);
      w.clearTimeout = id => timers.delete(id);
    },
  });
  const w = dom.window, d = w.document, el = id => d.getElementById(id);
  const arena = el("arena"), track = el("charge-track"), q = selector => arena.querySelector(selector);
  const fx = () => [...arena.querySelectorAll("[data-vfx]")];
  track.getBoundingClientRect = () => ({ left: 100, top: 50, width: 100, height: 28 });
  track.setPointerCapture = id => { captured = id; };
  track.hasPointerCapture = id => captured === id;
  track.releasePointerCapture = id => {
    assert.equal(captured, id);
    captured = null;
  };
  const ptr = (kind, id, clientX) => {
    const event = new w.Event(kind, { bubbles: true, cancelable: true });
    for (const [key, value] of Object.entries({
      pointerId: id, pointerType: "touch", isPrimary: true,
      clientX, clientY: 60, button: 0, buttons: kind === "pointerup" ? 0 : 1,
    })) Object.defineProperty(event, key, { value });
    track.dispatchEvent(event);
  };
  const space = (kind, repeat = false) => {
    const event = new w.KeyboardEvent(kind, { key: " ", code: "Space", bubbles: true, cancelable: true, repeat });
    Object.defineProperty(event, "timeStamp", { value: now });
    arena.dispatchEvent(event);
  };
  const tick = ms => {
    now += ms;
    for (const [id, timer] of timers) if (timer.due <= now) {
      timers.delete(id); timer.fn();
    }
    const pending = frames; frames = [];
    for (const callback of pending) callback(now);
  };
  const hp = () => [...d.querySelectorAll("[data-hp]")].map(node => node.textContent);
  const noFx = () => {
    assert.equal(fx().length, 0);
    assert.equal(q("[data-projectile-raster]"), null);
  };
  const pose = (player, skin, value) => {
    const node = q(`[data-player="${player}"]`);
    assert.ok(node);
    assert.equal(node.dataset.pose, value);
    assert.equal(node.dataset.skin, skin);
    assert.equal(node.getAttribute("src"), raster(`characters/${skin}/${value}.png`));
    assert.equal(node.style.imageRendering, "pixelated");
    assert.equal(node.style.transform, player === 0 ? "scaleX(1)" : "scaleX(-1)");
    assert.equal(node.style.pointerEvents, "none");
  };
  const choose = (id, value, event = "input") => {
    el(id).value = value;
    el(id).dispatchEvent(new w.Event(event, { bubbles: true }));
  };
  const openLocal = skin => {
    assert.equal(el("mode-local").getAttribute("aria-pressed"), "true");
    assert.match(el("turn-label").textContent, /LƯỢT 1 · ĐỘI LÁ/);
    assert.deepEqual(hp(), ["100/100", "100/100"]);
    assert.equal(el("power").value, "65");
    assert.equal(el("angle").value, "45");
    assert.equal(el("fire").disabled, false);
    assert.equal(track.dataset.active, "false");
    assert.equal(el("shot-recap").hidden, true);
    pose(0, skin, "idle"); pose(1, "may", "idle"); noFx();
  };
  const ownMuzzleOrStill = (skin) => {
    assert.equal(track.dataset.active, "false");
    if (!reduced) {
      tick(1);
      const [muzzle] = fx();
      assert.equal(fx().length, 1);
      assert.equal(muzzle.dataset.vfx, "hat-gio");
      assert.equal(muzzle.dataset.vfxFrame, "0");
      assert.ok(muzzle.style.backgroundImage.includes(raster("vfx/hat-gio.png")));
      assert.ok(q("[data-projectile-raster]"));
      pose(0, skin, "recoil"); pose(1, "may", "idle");
      assert.deepEqual(hp(), ["100/100", "100/100"]);
      tick(720);
    }
    const [impact] = fx();
    assert.equal(fx().length, 1);
    assert.equal(impact.dataset.vfx, "dong-phach");
    if (reduced) {
      assert.equal(impact.dataset.vfxFrame, "still");
      assert.equal(impact.getAttribute("src"), raster("vfx/dong-phach-reduce-motion.png"));
      assert.equal(timers.size, 1);
    }
    pose(0, skin, "idle"); pose(1, "may", "idle");
    assert.match(el("turn-label").textContent, /LƯỢT 2 · ĐỘI MÂY/);
    assert.equal(q("[data-projectile-raster]"), null);
    assert.match(el("shot-status").textContent, /Trúng Đội Mây/);
    // Local 1v1 hides the Practice-only numerical recap.
    assert.equal(el("shot-recap").hidden, true);
    assert.deepEqual(hp(), ["100/100", "66/100"]);
    assert.equal(el("angle").value, "45");
  };
  try {
    run({ w, el, track, arena, ptr, space, tick, hp, pose, choose, openLocal, ownMuzzleOrStill, noFx,
      captured: () => captured, frameCount: () => frames.length, errors, timers });
  } finally { w.close(); }
}

for (const reduced of [false, true]) {
  const label = reduced ? "reduced" : "normal";
  session(reduced, s => {
    s.choose("skin-select", "rang-dong", "change");
    s.ptr("pointerdown", 3, 110); s.ptr("pointermove", 3, 180);
    check(label + " Practice: held charge selects the correct Lá Rạng Đông pose", () => {
      assert.equal(s.captured(), 3);
      assert.equal(s.track.dataset.active, "true");
      assert.equal(s.el("power").value, "80");
      s.pose(0, "la-rang-dong", reduced ? "idle" : "anticipation");
      s.pose(1, "may", "idle"); s.noFx();
    });
    s.el("mode-local").click();
    check(label + " switching Practice to Local releases old capture and resets both poses", () => {
      assert.equal(s.captured(), null);
      assert.equal(s.w.document.activeElement, s.arena);
      s.openLocal("la-rang-dong");
      assert.equal(s.el("charge-status").textContent, "");
    });
    s.ptr("pointerup", 3, 190); s.tick(800);
    check(label + " stale touch release cannot launch after mode switch", () => {
      s.openLocal("la-rang-dong");
      assert.equal(s.frameCount(), 0);
      assert.equal(s.timers.size, 0);
      assert.deepEqual(s.errors, []);
    });
    s.choose("angle", "44");
    s.ptr("pointerdown", 9, 110); s.ptr("pointermove", 9, 150);
    s.ptr("pointerup", 3, 180);
    check(label + " old contact cannot replace the new charge pose before its own release", () => {
      assert.equal(s.captured(), 9);
      assert.equal(s.track.dataset.active, "true");
      assert.equal(s.el("power").value, "51");
      s.pose(0, "la-rang-dong", reduced ? "idle" : "anticipation");
      s.pose(1, "may", "idle"); s.noFx();
    });
    s.ptr("pointerup", 9, 165);
    check(label + " fresh Local touch launches once and settles on Mây", () => {
      assert.equal(s.captured(), null);
      s.ownMuzzleOrStill("la-rang-dong");
    });
  });

  session(reduced, s => {
    s.el("mode-local").click();
    s.el("fire").click(); // default 45°/65% hits Mây and passes control to Mây
    if (!reduced) { s.tick(1); s.tick(720); s.tick(1); s.tick(1200); }
    else s.tick(160);
    s.arena.focus();
    s.space("keydown"); s.tick(450);
    check(label + " Local Mây: mirrored Mây uses correct held-charge pose for the motion profile", () => {
      assert.match(s.el("turn-label").textContent, /LƯỢT 2 · ĐỘI MÂY/);
      assert.deepEqual(s.hp(), ["100/100", "66/100"]);
      assert.equal(s.track.dataset.active, "true");
      assert.notEqual(s.el("power").value, "65");
      s.pose(0, "la", "idle"); s.pose(1, "may", reduced ? "idle" : "anticipation"); s.noFx();
      assert.equal(s.frameCount(), 1, "old charge frame really queued before reset");
    });
    s.el("restart").click();
    check(label + " same-mode retry clears active Mây immediately and restores full health", () => {
      s.openLocal("la");
      assert.equal(s.el("charge-status").textContent, "");
    });
    s.space("keydown", true); s.tick(900); s.space("keyup"); s.tick(100);
    check(label + " stale charge frame, held repeat and original keyup cannot shoot after retry", () => {
      s.openLocal("la");
      assert.equal(s.frameCount(), 0);
      assert.equal(s.timers.size, 0);
      assert.deepEqual(s.errors, []);
    });
    s.space("keydown"); s.tick(780); s.space("keyup");
    check(label + " fresh Space on the retried opener fires exactly once with the approved cue", () => {
      s.ownMuzzleOrStill("la");
    });
  });
}
console.log("RESULT", passed + "/" + total, "HTML SHA-256", createHash("sha256").update(html).digest("hex"));
if (passed !== total || total !== 18) process.exitCode = 1;
