#!/usr/bin/env node
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { JSDOM, ResourceLoader, VirtualConsole } = require(process.env.SKY_JSDOM || "jsdom");
const [htmlPath, proto] = process.argv.slice(2);
const html = fs.readFileSync(htmlPath, "utf8");

class Offline extends ResourceLoader {
  fetch(url) {
    assert.match(url, /^data:image\/png;base64,/);
    return null;
  }
}
const image = name => fs.readFileSync(path.join(proto, "pixel", "vfx", name));
const digest = n => typeof n === "number" && Number.isFinite(n);
const near = (actual, expected) => {
  assert.ok(digest(actual) && Math.abs(actual - expected) < 1e-6,
    `expected ${expected} ±1e-6, received ${actual}`);
};

async function run() {
  const engine = await import(pathToFileURL(path.resolve(proto, "engine.mjs")));
  let passed = 0;
  const scenarios = [
    { name: "hat-gio", mode: "practice", power: 1, outcome: "terrain", hp: ["100/100", "100/100"] },
    { name: "dong-phach", mode: "local", power: 65, outcome: "hit", hp: ["100/100", "66/100"] },
  ];
  for (const spec of scenarios) for (const strategy of ["complete", "catch-up"]) {
    let queue = [], now = 0;
    const errors = [], vc = new VirtualConsole();
    vc.on("jsdomError", e => errors.push(e.message));
    const dom = new JSDOM(html, {
      url: "file:///sky-artillery.html", runScripts: "dangerously", resources: new Offline(),
      pretendToBeVisual: true, virtualConsole: vc, beforeParse(w) {
        w.matchMedia = () => ({ matches: false });require("./test-motion.cjs")(w,false);
        w.requestAnimationFrame = cb => (queue.push(cb), queue.length);
      },
    });
    const { window: w } = dom, d = w.document, id = key => d.getElementById(key);
    const tick = at => {
      assert.ok(at >= now, "RAF clock advances monotonically");
      now = at;
      const ready = queue;
      queue = [];
      ready.forEach(f => f(at));
    };
    const state = () => ({
      hp: [...d.querySelectorAll("[data-hp]")].map(n => n.textContent),
      turn: id("turn-label").textContent,
      recap: id("recap-detail").textContent,
      shot: id("shot-status").textContent,
      targetHidden: id("shot-recap").hidden,
      fireLocked: (id("fire").getAttribute("aria-disabled")==="true"),
    });
    const metadata = JSON.parse(image(`${spec.name}.json`));
    const durations = Object.entries(metadata.frames).sort(([a], [b]) => a.localeCompare(b));
    try {
      assert.equal(durations.length, 14);
      assert.equal(metadata.meta.arcadeX.columns, 7);
      assert.equal(metadata.meta.arcadeX.loop, false);
      const expected = engine.simulateShot({ player: 0, angle: 45, power: spec.power, wind: 0 });
      assert.equal(expected.outcome, spec.outcome);
      if (spec.mode === "local") id("mode-local").click();
      id("power").value = String(spec.power);
      id("power").dispatchEvent(new w.Event("input", { bubbles: true }));
      id("fire").click();
      tick(10); tick(731);
      const settled = state();
      assert.deepEqual(settled.hp, spec.hp);
      assert.equal(settled.fireLocked, false);
      assert.match(settled.turn, spec.mode === "local" ? /LƯỢT 2 · ĐỘI MÂY/ : /LẦN BẮN 2/);
      assert.equal(d.querySelector("[data-projectile-raster]"), null);
      assert.equal(d.querySelector("[data-arena-dynamics]").getAttribute("aria-hidden"), "true");
      const raster = w.SKY_RASTER_ASSETS[`vfx/${metadata.meta.image}`];
      assert.ok(image(metadata.meta.image).equals(Buffer.from(raster.split(",")[1], "base64")));
      const pivot = metadata.meta.arcadeX.pivotPx;
      const scale = 1.28;
      const inspect = index => {
        const nodes = [...d.querySelectorAll("[data-vfx]")];
        assert.equal(nodes.length, 1, `frame ${index}, elapsed ${now - 750} has exactly one effect`);
        const n = nodes[0];
        assert.equal(n.dataset.vfx, spec.name);
        assert.equal(Number(n.dataset.vfxFrame), index,
          `${spec.name} incorrect frame at elapsed=${now - 750} ms`);
        assert.ok(n.style.backgroundImage.includes(raster));
        assert.equal(n.style.imageRendering, "pixelated");
        assert.equal(n.style.backgroundRepeat, "no-repeat");
        assert.equal(n.style.backgroundSize, "700% 200%");
        const [u, v] = n.style.backgroundPosition.split(/\s+/).map(parseFloat);
        const region = durations[index][1].frame;
        near(u, 100 * region.x / (metadata.meta.size.w - region.w));
        near(v, 100 * region.y / (metadata.meta.size.h - region.h));
        near(parseFloat(n.style.width), 100 * region.w * scale / engine.WIDTH);
        near(parseFloat(n.style.height), 100 * region.h * scale / engine.HEIGHT);
        near(parseFloat(n.style.left), 100 * (expected.impact[0] - pivot.x * scale) / engine.WIDTH);
        near(parseFloat(n.style.top), 100 * (expected.impact[1] - pivot.y * scale) / engine.HEIGHT);
        assert.deepEqual(state(), settled, "presentation never replays a hit or changes recap");
      };
      tick(750); inspect(0);
      let elapsed = 0;
      durations.forEach(([, value], index) => {
        if (strategy === "complete" || [7, 13].includes(index)) {
          if (elapsed > 0) tick(750 + elapsed);
          inspect(index);
          tick(750 + elapsed + value.duration - 1); inspect(index);
        }
        elapsed += value.duration;
      });
      tick(750 + elapsed);
      assert.equal(d.querySelector("[data-vfx]"), null, "expires exactly at the approved total");
      assert.equal(queue.length, 0, "does not loop or queue extra draws");
      assert.deepEqual(state(), settled);
      assert.deepEqual(errors, []);
      passed++;
      console.log("PASS", spec.name, strategy, `${elapsed} ms`);
    } catch (err) {
      console.log("FAIL", spec.name, strategy, err.message.split("\n")[0]);
    } finally { w.close(); }
  }
  console.log("RESULT", `${passed}/4`);
  if (passed !== 4) process.exitCode = 1;
}

run().catch(e => { console.error(e.message); process.exitCode = 1; });
