#!/usr/bin/env node
"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM, ResourceLoader, VirtualConsole } = require(process.env.SKY_JSDOM || "jsdom");
const [htmlPath, prototype] = process.argv.slice(2);
if (!htmlPath || !prototype) {
  throw new Error("Usage: node verify-wind-raster.cjs <offline.html> <prototype-dir>");
}
const html = fs.readFileSync(htmlPath, "utf8");
const assets = JSON.parse(/SKY_RASTER_ASSETS=Object\.freeze\((\{[^\n]+\})\);/.exec(html)[1]);
const canonical = name => "data:image/png;base64," +
  fs.readFileSync(path.join(prototype, "pixel", name)).toString("base64");

class OfflineImages extends ResourceLoader {
  fetch(url) { assert.match(url, /^data:image\/png;base64,/); return null; }
}

function run(reduce) {
  let queue = [], now = 0, checks = 0;
  const errors = [], virtualConsole = new VirtualConsole();
  virtualConsole.on("jsdomError", error => errors.push(error.message));
  const dom = new JSDOM(html, {
    url: "file:///phao-dai-gio.html",
    runScripts: "dangerously", pretendToBeVisual: true,
    resources: new OfflineImages(), virtualConsole,
    beforeParse(window) {
      window.matchMedia = query => ({ matches: reduce && query === "(prefers-reduced-motion: reduce)" });require("./test-motion.cjs")(window,reduce);
      window.requestAnimationFrame = callback => (queue.push(callback), queue.length);
    },
  });
  try {
    const w = dom.window, d = w.document, id = key => d.getElementById(key);
    const $ = selector => id("arena").querySelector(selector);
    const tick = delta => { now += delta; const ready = queue; queue = []; ready.forEach(f => f(now)); };
    const message = key => id(key).textContent;
    const lastPath = () => $('[data-aim-path="past"]')?.getAttribute("points");
    const mode = reduce ? "reduced" : "motion";
    function verify(label, fn) {
      try { fn(); checks++; console.log("PASS " + mode + " " + label); }
      catch (error) { console.log("FAIL " + mode + " " + label + ": " + error.message.split("\n")[0]); }
    }
    function setAngle() {
      id("angle").value = "44";
      id("angle").dispatchEvent(new w.Event("input", { bubbles: true }));
    }
    function verifyWind(name, text) {
      const icon = id("wind-glyph");
      const raster = "ui/wind-" + name + ".png";
      assert.ok(icon.getAttribute("src") === canonical(raster), "wrong " + name + " raster");
      assert.equal(icon.getAttribute("alt"), "");
      assert.equal(message("wind-label"), text);
      assert.match(id("arena").getAttribute("aria-describedby"), /\bwind-label\b/);
    }
    const layer = $('[data-map-raster="03-draft-column"]');
    function verifyColumn() {
      assert.ok(layer, "missing draft-column raster");
      assert.equal($('[data-map-raster="03-draft-column"]'), layer, "replaced column raster during replay");
      assert.ok(layer.getAttribute("src") === canonical("map/03-draft-column.png"), "wrong column raster");
      assert.equal(layer.getAttribute("aria-hidden"), "true");
      assert.equal(layer.style.width, "100%");
      assert.equal(layer.style.height, "100%");
      assert.ok(id("arena").textContent.includes("CỘT KHÍ ↑"), "missing in-arena column label");
      assert.equal(d.querySelector(".legend-gust").parentElement.textContent, "Cột khí nâng đạn");
    }
    function fire() {
      assert.equal((id("fire").getAttribute("aria-disabled")==="true"), false);
      id("fire").click();
      if (!reduce) {
        assert.equal((id("fire").getAttribute("aria-disabled")==="true"), true);
        tick(1); tick(720);
        assert.equal((id("fire").getAttribute("aria-disabled")==="true"), false);
      }
    }
    verify("ready: unchanged glyph and semantic column cue", () => {
      verifyWind("calm", "Gió: lặng");
      verifyColumn();
    });
    setAngle(); fire();
    verify("calm hit: canonical outcome art and historical launch cue", () => {
      verifyWind("right", "Gió: → phải 2");
      verifyColumn();
      assert.match(message("recap-detail"), /Góc 44° · Lực 65% · Gió lúc bắn: lặng\. Trúng bia\./);
      assert.match(message("wind-explain"), /đi qua vùng sọc.*gió ngang lặng/);
      const impact = $('[data-vfx="dong-phach"]');
      assert.ok(impact, "absent hit effect");
      if (reduce) {
        assert.equal(impact.dataset.vfxFrame, "still");
        assert.ok(impact.getAttribute("src") === canonical("vfx/dong-phach-reduce-motion.png"));
      } else {
        assert.equal(impact.dataset.vfxFrame, "0");
        assert.ok(impact.style.backgroundImage.includes(canonical("vfx/dong-phach.png")), "wrong hit atlas");
      }
    });
    id("path-history-toggle").click();
    const firstPath = lastPath();
    fire();
    verify("right-wind miss: persistent column and no phantom impact", () => {
      verifyColumn();
      assert.match(message("recap-detail"), /Góc 44° · Lực 65% · Gió lúc bắn: → phải 2\. Đạn ra ngoài sân\./);
      assert.match(message("wind-explain"), /đi qua vùng sọc.*gió đẩy sang phải/);
      assert.match(message("path-history-wind"), /Gió lúc bắn: → phải 2\./);
      assert.ok(firstPath && lastPath() && firstPath !== lastPath(), "settled path reused or absent");
      assert.equal($("[data-vfx]"), null, "phantom impact");
      assert.deepEqual(errors, []);
    });
    return checks;
  } finally {
    dom.window.close();
  }
}

const files = fs.readdirSync(path.join(prototype, "pixel"), { recursive: true })
  .filter(file => file.endsWith(".png")).map(file => file.split(path.sep).join("/")).sort();
assert.equal(files.length, 35);
assert.deepEqual(Object.keys(assets).sort(), files);
for (const file of files) assert.ok(assets[file] === canonical(file), "embedded PNG differs: " + file);
console.log("PASS 35 embedded PNGs match canonical exact bytes");
const passed = run(false) + run(true);
console.log("RESULT " + passed + "/6 runtime stages");
if (passed !== 6) process.exitCode = 1;
