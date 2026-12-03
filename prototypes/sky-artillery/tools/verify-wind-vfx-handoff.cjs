#!/usr/bin/env node
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM, ResourceLoader, VirtualConsole } = require(process.env.SKY_JSDOM || "jsdom");
const [htmlPath, proto] = process.argv.slice(2);
if (!htmlPath || !proto) {
  throw new Error("Usage: node verify-wind-vfx-handoff.cjs <offline.html> <prototype-dir>");
}
const html = fs.readFileSync(htmlPath, "utf8");
const canonical = key => "data:image/png;base64," +
  fs.readFileSync(path.join(proto, "pixel", key)).toString("base64");

class Offline extends ResourceLoader {
  fetch(url) { assert.match(url, /^data:image\/png;base64,/); return null; }
}
function verify(scenario) {
  let reduce = scenario === "always-reduced", now = 0, queue = [], serial = 0;
  const timers = new Map(), errors = [], log = new VirtualConsole();
  log.on("jsdomError", error => errors.push(error.message));
  const dom = new JSDOM(html, {
    url: "file:///phao-dai-gio.html", runScripts: "dangerously", pretendToBeVisual: true,
    virtualConsole: log, resources: new Offline(),
    beforeParse(w) {
      w.matchMedia = query => ({
        get matches() { return reduce && query === "(prefers-reduced-motion: reduce)"; },
      });
      require("./test-motion.cjs")(w,reduce);
      w.requestAnimationFrame = callback => (queue.push(callback), queue.length);
      w.setTimeout = (callback, delay) => (timers.set(++serial, { callback, due: now + delay }), serial);
      w.clearTimeout = id => timers.delete(id);
    },
  });
  const w = dom.window, d = w.document, el = key => d.getElementById(key);
  const tick = delta => {
    now += delta;
    for (const [id, timer] of timers) if (timer.due <= now) {
      timers.delete(id); timer.callback();
    }
    const ready = queue; queue = []; ready.forEach(callback => callback(now));
  };
  const query = selector => el("arena").querySelector(selector);
  const allFx = () => [...el("arena").querySelectorAll("[data-vfx]")];
  const hp = () => [...d.querySelectorAll("[data-hp]")].map(node => node.textContent);
  const checks = [];
  const test = (label, fn) => {
    try { fn(); checks.push(true); console.log("PASS", scenario, label); }
    catch (error) {
      checks.push(false);
      console.log("FAIL", scenario, label, error.message.split("\n")[0]);
    }
  };
  try {
    const launch = el("fire"), angle = el("angle"), recap = el("recap-detail");
    const replay = el("path-history-toggle");
    angle.value = "44";
    angle.dispatchEvent(new w.Event("input", { bubbles: true }));
    assert.equal(el("power").value, "65");
    launch.click();
    if (!reduce) { tick(1); tick(720); }
    const firstRecap = recap.textContent;
    const firstFx = query('[data-vfx="dong-phach"]');
    test("first hit: scoped impact, target and recorded wind", () => {
      assert.match(firstRecap, /Góc 44° · Lực 65% · Gió lúc bắn: lặng\. Trúng bia\./);
      assert.deepEqual(hp(), ["100/100", "66/100"]);
      assert.equal(allFx().length, 1);
      assert.ok(firstFx, "missing first hit VFX");
      assert.equal(firstFx.dataset.vfxFrame, reduce ? "still" : "0");
      if (reduce) {
        assert.equal(firstFx.getAttribute("src"), canonical("vfx/dong-phach-reduce-motion.png"));
      } else {
        assert.ok(firstFx.style.backgroundImage.includes(canonical("vfx/dong-phach.png")));
      }
      assert.match(el("wind-label").textContent, /→ phải 2$/);
    });
    replay.click();
    const firstPath = query('[data-aim-path="past"]')?.getAttribute("points");
    assert.ok(firstPath, "first settled history absent");
    launch.click();
    if (!reduce) {
      test("second launch: old impact cleared before the new flight", () => {
        assert.equal(allFx().length, 0, "previous hit leaked to second flight");
        assert.equal(recap.textContent, firstRecap);
        assert.equal((launch.getAttribute("aria-disabled")==="true"), true);
        assert.equal(el("retry-aim").disabled, true);
        assert.equal(replay.disabled, true);
        assert.equal(replay.getAttribute("aria-pressed"), "true");
        assert.equal(query('[data-aim-path="past"]'), null);
        assert.match(el("recap-note").textContent, /phần trên vẫn là phát trước/);
      });
      tick(1);
      test("new flight: a single authored muzzle frame, no old impact", () => {
        const effects = allFx();
        assert.equal(effects.length, 1);
        assert.equal(effects[0].dataset.vfx, "hat-gio");
        assert.equal(effects[0].dataset.vfxFrame, "0");
        assert.ok(effects[0].style.backgroundImage.includes(canonical("vfx/hat-gio.png")));
        assert.ok(query("[data-projectile-raster]"));
        assert.equal(recap.textContent, firstRecap);
        assert.deepEqual(hp(), ["100/100", "66/100"]);
      });
      if (scenario === "motion-to-reduced") {
        reduce = true; el("reduce-motion").checked = true;
        el("reduce-motion").dispatchEvent(new w.Event("change", { bubbles: true })); tick(16);
      } else {
        tick(250);
        test("flight after muzzle: no impact and no early recap", () => {
          assert.equal(allFx().length, 0);
          assert.ok(query("[data-projectile-raster]"));
          assert.equal(recap.textContent, firstRecap);
        });
        tick(470);
      }
    }
    const secondRecap = recap.textContent;
    test("offboard settlement: new route, no phantom impact", () => {
      assert.match(secondRecap, /Góc 44° · Lực 65% · Gió lúc bắn: → phải 2\. Đạn ra ngoài sân\./);
      assert.deepEqual(hp(), ["100/100", "66/100"]);
      assert.equal((launch.getAttribute("aria-disabled")==="true"), false);
      assert.equal(el("retry-aim").disabled, false);
      assert.equal(replay.disabled, false);
      assert.equal(replay.getAttribute("aria-pressed"), "true");
      const path = query('[data-aim-path="past"]')?.getAttribute("points");
      assert.ok(path && path !== firstPath, "settled path absent or not updated");
      assert.equal(query("[data-projectile-raster]"), null);
      assert.equal(allFx().length, 0, "offboard impact must be absent");
    });
    tick(2_000); tick(16);
    test("stale callbacks: no repeat hit, impact, or queue", () => {
      assert.equal(allFx().length, 0);
      assert.equal(queue.length, 0);
      assert.equal(timers.size, 0);
      assert.equal(recap.textContent, secondRecap);
      assert.deepEqual(hp(), ["100/100", "66/100"]);
      assert.deepEqual(errors, []);
    });
    return checks;
  } finally { w.close(); }
}

const results = ["motion", "motion-to-reduced", "always-reduced"].flatMap(verify);
const passed = results.filter(Boolean).length;
console.log("RESULT", passed + "/" + results.length);
if (passed !== results.length || results.length !== 14) process.exitCode = 1;
