#!/usr/bin/env node
"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM, ResourceLoader, VirtualConsole } = require(process.env.SKY_JSDOM || "jsdom");
const [htmlPath, prototype] = process.argv.slice(2);
if (!htmlPath || !prototype) throw new Error("Usage: node verify-defeat-sprite.cjs <offline.html> <prototype-dir>");
const html = fs.readFileSync(htmlPath, "utf8");
const openPixel = filename => fs.readFileSync(path.join(prototype, "pixel", filename));
const assets = JSON.parse(/SKY_RASTER_ASSETS=Object\.freeze\((\{[^\n]+\})\);/.exec(html)[1]);
const pixels = fs.readdirSync(path.join(prototype, "pixel"), { recursive: true })
  .map(p => p.split(path.sep).join("/")).filter(p => p.endsWith(".png")).sort();
assert.equal(pixels.length, 35);
assert.deepEqual(Object.keys(assets).sort(), pixels);
for (const filename of pixels) {
  assert.equal(assets[filename], "data:image/png;base64," + openPixel(filename).toString("base64"));
}
console.log("PASS 35 embedded canonical PNG bytes");

class OfflineImages extends ResourceLoader {
  fetch(url) { assert.match(url, /^data:image\/png;base64,/); return null; }
}

const scenarios = [
  { mode: "practice", reduce: false, winner: 0, alt: false },
  { mode: "practice", reduce: true, winner: 0, alt: true },
  { mode: "local", reduce: false, winner: 0, alt: true },
  { mode: "local", reduce: true, winner: 1, alt: false },
];
const aim = [
  { "-2": [35, 73], 0: [44, 65], 2: [35, 61] },
  { "-2": [35, 61], 0: [44, 65], 2: [35, 73] },
];

function run(config) {
  const { mode, reduce, winner, alt } = config;
  const loser = 1 - winner;
  let queue = [], now = 0;
  const errors = [], virtualConsole = new VirtualConsole();
  virtualConsole.on("jsdomError", error => errors.push(error.message));
  const dom = new JSDOM(html, {
    url: "file:///phao-dai-gio.html", runScripts: "dangerously", pretendToBeVisual: true,
    resources: new OfflineImages(), virtualConsole,
    beforeParse(w) {
      w.matchMedia = () => ({ matches: reduce });require("./test-motion.cjs")(w,reduce);
      w.requestAnimationFrame = callback => (queue.push(callback), queue.length);
    }
  });
  try {
    const { window: w } = dom, d = w.document;
    const id = key => d.getElementById(key);
    const hp = () => Array.from(d.querySelectorAll("[data-hp]"), n => Number(n.textContent.split("/")[0]));
    const tick = delta => { now += delta; const ready = queue; queue = []; ready.forEach(f => f(now)); };
    const input = (key, value, eventName = "input") => {
      id(key).value = String(value);
      id(key).dispatchEvent(new w.Event(eventName, { bubbles: true }));
    };
    function art(expected, phase) {
      assert.deepEqual(hp(), expected, phase + " canonical HP");
      for (const [actor, x, facing] of [[0, 144, 1], [1, 816, -1]]) {
        const body = d.querySelector(`[data-player="${actor}"]`);
        const directory = actor === 1 ? "may" : alt ? "la-rang-dong" : "la";
        assert.equal(body.dataset.pose, "idle", phase);
        assert.equal(body.dataset.skin, directory, phase);
        assert.equal(body.getAttribute("src"), assets[`characters/${directory}/idle.png`], phase);
        assert.equal(body.style.opacity, expected[actor] === 0 ? "0.42" : "1", phase + " body opacity");
        assert.equal(body.style.transform, `scaleX(${facing})`, phase + " facing");
        assert.equal(Number(body.dataset.worldX), x, phase + " world X");
        assert.equal(Number(body.dataset.feetY), 400, phase + " feet Y");
        assert.equal(parseFloat(body.style.left) * 9.6 + 48, x, phase + " anchor left");
        assert.ok(Math.abs(parseFloat(body.style.top) * 4.8 + 84 - 400) < 1e-6, phase + " anchor top");
        assert.equal(body.getAttribute("aria-hidden"), "true");
      }
      assert.deepEqual(errors, []);
    }
    function shot(angle, power) {
      input("angle", angle); input("power", power);
      assert.equal((id("fire").getAttribute("aria-disabled")==="true"), false);
      id("fire").click();
      if (!reduce) { assert.equal((id("fire").getAttribute("aria-disabled")==="true"), true); tick(100); tick(720); }
    }
    if (mode === "local") id("mode-local").click();
    if (alt) input("skin-select", "rang-dong", "change");
    let expected = [100, 100];
    art(expected, "initial");
    for (const [index, wind] of [0, 2, -2].entries()) {
      if (mode === "local" && winner === 1) shot(45, 1);
      shot(...aim[winner][wind]);
      expected[loser] = [66, 32, 0][index];
      art(expected, `after accepted hit ${index + 1}`);
      if (mode === "local" && winner === 0 && index < 2) {
        shot(45, 1);
        art(expected, "opponent miss");
      }
    }
    assert.equal((id("fire").getAttribute("aria-disabled")==="true"), true);
    id("fire").click();
    art(expected, "terminal rejects further launch");
    id("restart").click();
    art([100, 100], "same-condition restart");
    tick(1000);
    art([100, 100], "late old-effect callback cannot dim revived sprites");
    assert.equal((id("fire").getAttribute("aria-disabled")==="true"), false);
  } finally { dom.window.close(); }
}

let pass = 0;
for (const config of scenarios) {
  const label = `${config.mode}, winner ${config.winner}, reduce=${config.reduce}, alt=${config.alt}`;
  try { run(config); console.log("PASS " + label); pass++; }
  catch (error) { console.log("FAIL " + label + ": " + error.message.replaceAll("\n", " ")); }
}
console.log(`RESULT ${pass}/${scenarios.length}`);
if (pass !== scenarios.length) process.exitCode = 1;
