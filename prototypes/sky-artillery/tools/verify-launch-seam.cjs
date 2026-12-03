#!/usr/bin/env node
"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { JSDOM, ResourceLoader, VirtualConsole } = require(process.env.SKY_JSDOM || "jsdom");
const [htmlPath, proto] = process.argv.slice(2);
const html = fs.readFileSync(htmlPath, "utf8");
const openPixel = name => fs.readFileSync(path.join(proto, "pixel", name));
const near = (n, target) => assert.ok(Math.abs(n - target) < 1e-6, `${n} ≠ ${target}`);

class OfflineImages extends ResourceLoader {
  fetch(url) {
    assert.match(url, /^data:image\/png;base64,/);
    return null;
  }
}

function verifyEmbeddedPixels() {
  const root = path.join(proto, "pixel");
  const keys = fs.readdirSync(root, { recursive: true }).map(p => p.split(path.sep).join("/"))
    .filter(p => p.endsWith(".png")).sort();
  const data = /SKY_RASTER_ASSETS=Object\.freeze\((\{[^\n]+\})\);/.exec(html);
  assert.ok(data, "actual offline raster table");
  const pixels = JSON.parse(data[1]);
  assert.equal(keys.length, 35);
  assert.deepEqual(Object.keys(pixels).sort(), keys);
  for (const key of keys) {
    assert.match(pixels[key], /^data:image\/png;base64,/);
    assert.ok(openPixel(key).equals(Buffer.from(pixels[key].split(",")[1], "base64")), key);
  }
  console.log("PASS 35 embedded PNG bytes");
}

async function main() {
  verifyEmbeddedPixels();
  const engine = await import(pathToFileURL(path.resolve(proto, "engine.mjs")));
  const timing = name => JSON.parse(openPixel(`vfx/${name}.json`));
  const shotAtlas = timing("hat-gio");
  const bounds = Object.entries(shotAtlas.frames).sort(([a], [b]) => a.localeCompare(b))
    .slice(0, 4).map(([, v]) => v.duration);
  assert.equal(bounds.reduce((a, b) => a + b), 225);
  const initial = engine.createMatch("local");
  const fire = (state, power) => engine.fire(state, { turnNumber: state.turnNumber, angle: 45, power });
  const targets = [fire(initial, 65)];
  targets.push(fire(targets[0], 1));
  assert.deepEqual(targets.map(x => x.lastShot.outcome), ["hit", "terrain"]);
  let passed = 0;

  for (const actor of [0, 1]) for (const phase of ["muzzle boundary", "impact handoff"]) {
    let queue = [], now = 0;
    const errors = [], vc = new VirtualConsole();
    vc.on("jsdomError", err => errors.push(err.message));
    const dom = new JSDOM(html, {
      url: "file:///sky-artillery.html", runScripts: "dangerously", pretendToBeVisual: true,
      resources: new OfflineImages(), virtualConsole: vc,
      beforeParse(w) {
        w.matchMedia = () => ({ matches: false });require("./test-motion.cjs")(w,false);
        w.requestAnimationFrame = cb => (queue.push(cb), queue.length);
      }
    });
    const { window: w } = dom, d = w.document;
    const id = key => d.getElementById(key);
    const el = selector => d.querySelector(selector);
    const effects = () => [...d.querySelectorAll("[data-vfx]")];
    const hp = () => [...d.querySelectorAll("[data-hp]")].map(n => +n.textContent.split("/")[0]);
    const poses = () => [...d.querySelectorAll("[data-player]")].map(n => n.dataset.pose);
    const play = power => {
      id("power").value = String(power);
      id("power").dispatchEvent(new w.Event("input", { bubbles: true }));
      id("fire").click();
    };
    const tick = at => {
      assert.ok(at >= now, "virtual clock must be monotonic");
      now = at;
      const ready = queue;
      queue = [];
      ready.forEach(cb => cb(now));
    };
    const effect = (name, frame, [x, y], scale) => {
      assert.equal(effects().length, 1, "one rendered cue, no overlap");
      const [n] = effects();
      assert.equal(n.dataset.vfx, name);
      assert.equal(+n.dataset.vfxFrame, frame);
      const meta = timing(name).meta;
      const src = w.SKY_RASTER_ASSETS[`vfx/${meta.image}`];
      assert.ok(openPixel(`vfx/${meta.image}`).equals(Buffer.from(src.split(",")[1], "base64")));
      assert.ok(n.style.backgroundImage.includes(src));
      const pivot = meta.arcadeX.pivotPx;
      near(parseFloat(n.style.left), 100 * (x - pivot.x * scale) / engine.WIDTH);
      near(parseFloat(n.style.top), 100 * (y - pivot.y * scale) / engine.HEIGHT);
      near(parseFloat(n.style.width), 100 * 80 * scale / engine.WIDTH);
    };
    const verifyLive = before => {
      assert.ok(el("[data-projectile-raster]"), "projectile still in flight");
      assert.deepEqual(hp(), before.players.map(p => p.hp));
      assert.equal((id("fire").getAttribute("aria-disabled")==="true"), true);
    };

    try {
      id("mode-local").click();
      let t = 10;
      if (actor === 1) {
        play(65); tick(t); tick(t + 720); tick(t + 730);
        effect("dong-phach", 0, targets[0].lastShot.impact, 1.28);
        assert.deepEqual(hp(), [100, 66]);
        t += 750; // first impact still active at the next launch
      }
      const inputState = actor ? targets[0] : initial;
      const s = targets[actor].lastShot;
      play(actor ? 1 : 65);
      assert.equal(effects().length, 0, "accepted new shot discards previous impact before next RAF");
      tick(t);
      const expectedCue = actor ? ["idle", "recoil"] : ["recoil", "idle"];
      assert.deepEqual(poses(), expectedCue);
      const shooter = el(`[data-player="${actor}"]`);
      assert.equal(shooter.style.transform, `scaleX(${inputState.players[actor].facing})`);
      effect("hat-gio", 0, s.points[0], .62);
      verifyLive(inputState);
      if (phase === "muzzle boundary") {
        let at = 0;
        for (const [frame, duration] of bounds.entries()) {
          if (at) tick(t + at);
          effect("hat-gio", frame, s.points[0], .62);
          tick(t + at + duration - 1);
          effect("hat-gio", frame, s.points[0], .62);
          at += duration;
        }
        tick(t + at);
        assert.equal(effects().length, 0, "frame 4 is impact-only, not a muzzle frame");
        verifyLive(inputState);
      } else {
        tick(t + 719);
        assert.equal(effects().length, 0);
        verifyLive(inputState);
        tick(t + 720);
        assert.equal(el("[data-projectile-raster]"), null);
        assert.deepEqual(poses(), ["idle", "idle"]);
        assert.equal((id("fire").getAttribute("aria-disabled")==="true"), false);
        assert.deepEqual(hp(), targets[actor].players.map(p => p.hp));
        assert.match(id("turn-label").textContent, actor ? /LƯỢT 3 · ĐỘI LÁ/ : /LƯỢT 2 · ĐỘI MÂY/);
        effect(actor ? "hat-gio" : "dong-phach", 0, s.impact, 1.28);
        const status = id("shot-status").textContent;
        tick(t + 721);
        assert.equal(id("shot-status").textContent, status, "impact redraw does not resettle gameplay");
        assert.deepEqual(hp(), targets[actor].players.map(p => p.hp));
      }
      assert.deepEqual(errors, []);
      passed++;
      console.log("PASS", actor ? "B" : "A", phase);
    } catch (err) {
      console.log("FAIL", actor ? "B" : "A", phase, err.message.split("\n")[0]);
    } finally { w.close(); }
  }
  console.log("RESULT", `${passed}/4`);
  if (passed !== 4) process.exitCode = 1;
}
main().catch(err => { console.error(err.message); process.exitCode = 1; });
