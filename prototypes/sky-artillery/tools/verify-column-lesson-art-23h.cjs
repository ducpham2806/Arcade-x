#!/usr/bin/env node
"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { JSDOM, ResourceLoader, VirtualConsole } = require(process.env.SKY_JSDOM || "jsdom");
const [input, source] = process.argv.slice(2);
if (!input || !source) throw new Error("usage: node verify-column-lesson-art-23h.cjs <offline.html> <prototype-dir>");
const html = fs.readFileSync(input, "utf8");

const pixelPath = path.resolve(source, "pixel");
const png = (name) => "data:image/png;base64," + fs.readFileSync(path.join(pixelPath, name)).toString("base64");
const embedded = html.match(/^globalThis\.SKY_RASTER_ASSETS=Object\.freeze\(([^\n]+)\);$/m);
assert.ok(embedded, "missing packed raster manifest");
const packed = JSON.parse(embedded[1]);
const canonical = fs.readdirSync(pixelPath, { recursive: true }).filter((name) => name.endsWith(".png")).sort();
assert.equal(canonical.length, 33);
assert.deepEqual(Object.keys(packed).sort(), canonical);
for (const name of canonical) assert.equal(packed[name], png(name), "authored PNG: " + name);
const hat = JSON.parse(fs.readFileSync(path.join(pixelPath, "vfx/hat-gio.json"), "utf8"));
class Offline extends ResourceLoader {
  fetch(url) {
    assert.match(url, /^data:image\/png;base64,/, "no external resources");
    return null;
  }
}

function verify(mode, engine) {
  const { simulateShot, createMatch, fire, WIDTH, HEIGHT, COLUMN } = engine;
  const reduced = mode === "reduced";
  let now = 0, serial = 0, frames = new Map(), timers = new Map();
  const errors = [], vc = new VirtualConsole();
  vc.on("jsdomError", (error) => errors.push(error.message));
  const dom = new JSDOM(html, {
    url: pathToFileURL(path.resolve(input)).href,
    resources: new Offline(), runScripts: "dangerously", virtualConsole: vc,
    pretendToBeVisual: true,
    beforeParse(w) {
      w.matchMedia = (query) => ({ matches: reduced && query === "(prefers-reduced-motion: reduce)" });
      Object.defineProperty(w.performance, "now", { value: () => now });
      w.requestAnimationFrame = (fn) => (frames.set(++serial, fn), serial);
      w.cancelAnimationFrame = (id) => frames.delete(id);
      w.setTimeout = (fn, ms) => (timers.set(++serial, { fn, due: now + ms }), serial);
      w.clearTimeout = (id) => timers.delete(id);
    },
  });

  const { window: w } = dom, d = w.document, el = (id) => d.getElementById(id), arena = el("arena");
  const cue = () => [...arena.querySelectorAll("[data-vfx]")];
  const trace = (kind) => arena.querySelector(`[data-aim-path="${kind}"]`);
  const projectile = () => arena.querySelector("[data-projectile-raster]");
  const hp = () => [...d.querySelectorAll("[data-hp]")].map((n) => n.textContent);
  const poses = () => [...arena.querySelectorAll("[data-player]")].map((n) => n.dataset.pose);
  const format = (coords) => coords.map(([x, y]) => `${Math.round(x*100)/100},${Math.round(y*100)/100}`).join(" ");
  const near = (value, reference) => assert.ok(Math.abs(parseFloat(value) - reference) < 1e-7, `${value} != ${reference}%`);
  const stats = () => [el("shot-status").textContent, el("turn-label").textContent, el("wind-label").textContent, el("recap-detail").textContent, ...hp()];
  function step(distance) {
    now += distance;
    const pending = frames; frames = new Map();
    for (const [id, { fn, due }] of [...timers]) if (due <= now) { timers.delete(id); fn(); }
    for (const fn of pending.values()) fn(now);
  }
  function aim(angle, power) {
    for (const [id, value] of Object.entries({ angle, power })) {
      el(id).value = value;
      el(id).dispatchEvent(new w.Event("input", { bubbles: true }));
    }
    assert.equal(el("angle").value, String(angle));
    assert.equal(el("power").value, String(power));
  }
  function map() {
    const n = arena.querySelector('[data-map-raster="03-draft-column"]'), overlay = arena.querySelector("[data-arena-dynamics]");
    assert.ok(n, "authored wind column layer missing");
    assert.equal(n.getAttribute("src"), png("map/03-draft-column.png"));
    assert.equal(n.style.pointerEvents, "none");
    assert.ok(n.compareDocumentPosition(overlay) & w.Node.DOCUMENT_POSITION_FOLLOWING);
    assert.match(overlay.textContent, /CỘT KHÍ ↑/);
  }
  function settle() { if (!reduced) { step(1); step(720); } }

  const checks = [];
  const check = (label, fn) => {
    try { fn(); checks.push(true); console.log("PASS", mode, label); }
    catch (error) { checks.push(false); console.log("FAIL", mode, label, error.message.split("\n")[0]); }
  };

  try {
    check("original column PNG is behind dynamic state", map);
    aim(30, 40);
    el("fire").click();
    settle();
    assert.deepEqual(hp(), ["100/100", "100/100"]);
    assert.equal(cue().length, 1, "warm-up must leave a cue for the test shot to replace");
    assert.match(el("wind-label").textContent, /→ phải 2$/);
    assert.equal(el("wind-glyph").getAttribute("src"), png("ui/wind-right.png"));

    el("lesson-select").value = "column";
    el("lesson-select").dispatchEvent(new w.Event("change", { bubbles: true }));
    assert.equal(el("lesson-select").value, "column");
    aim(35, 68);
    const game = createMatch("practice");
    const warm = fire(game, { angle: 30, power: 40, turnNumber: game.turnNumber });
    assert.equal(warm.wind, 2);
    const spec = { player: 0, angle: 35, power: 68, wind: warm.wind };
    const actual = simulateShot({ ...spec, withColumn: true });
    const noColumn = simulateShot({ ...spec, withColumn: false });
    const noEither = simulateShot({ ...spec, wind: 0, withColumn: false });
    assert.deepEqual([actual.outcome, actual.usedColumn, noColumn.outcome, noEither.outcome], ["terrain", true, "hit", "terrain"]);
    const index = actual.points.findIndex(([x,y]) => x >= COLUMN.x && x <= COLUMN.x+COLUMN.w && y >= COLUMN.y && y <= COLUMN.y+COLUMN.h);
    assert.ok(index > 0);

    check("forecast alone shows hit when only the column is removed", () => {
      assert.equal(trace("practice")?.getAttribute("points"), format(actual.points));
      assert.equal(trace("no-column")?.getAttribute("points"), format(noColumn.points));
      assert.equal(trace("calm"), null);
      assert.match(el("legend-path").textContent, /bỏ cột khí, giữ gió ngang/i);
      assert.match(el("forecast-reader").textContent, /Dự kiến phát tiếp: Đạn chạm sàn.*Bỏ riêng cột khí, cùng gió ngang: Trúng bia\./);
      assert.equal(el("forecast-reader").hidden, false);
    });

    el("fire").click();
    if (!reduced) {
      check("live projectile crosses the authored column, without old or preview effects", () => {
        assert.equal(trace("practice"), null);
        assert.equal(trace("no-column"), null);
        assert.equal(el("forecast-reader").hidden, true);
        assert.equal(cue().length, 0, "warm-up cue survives shot acceptance");
        step(1);
        const widthClock = 720;
        const sampleAt = Math.floor((index+0.5)/actual.points.length * widthClock);
        assert.ok(sampleAt > 225 && sampleAt < 720, "sample must follow the muzzle and precede settlement");
        step(sampleAt);
        const p = projectile();
        assert.ok(p, "missing live projectile");
        const x = parseFloat(p.style.left)*WIDTH/100 + 6, y = parseFloat(p.style.top)*HEIGHT/100 + 6;
        assert.ok(x>=COLUMN.x&&x<=COLUMN.x+COLUMN.w&&y>=COLUMN.y&&y<=COLUMN.y+COLUMN.h);
        assert.equal(cue().length, 0);
        assert.deepEqual(hp(), ["100/100", "100/100"]);
        map();
      });
      step(720);
    } else {
      check("reduced mode settles directly without a live projectile or provisional path", () => {
        assert.equal(projectile(), null);
        assert.equal(trace("flight"), null);
        assert.equal(frames.size, 0);
        assert.deepEqual(poses(), ["idle", "idle"]);
        map();
      });
    }

    check("real landing uses approved Hạt Gió at terrain and leaves HP intact", () => {
      assert.equal(cue().length, 1);
      const [n] = cue(), meta = hat.meta.arcadeX, frame = Object.values(hat.frames)[0].frame;
      assert.equal(n.dataset.vfx, "hat-gio", "counterfactual hit must not create Đồng Phách");
      assert.equal(n.dataset.vfxFrame, reduced ? "still" : "0");
      if (reduced) {
        assert.equal(n.getAttribute("src"), png(`vfx/${meta.reduceMotion.image}`));
        assert.deepEqual([...timers.values()].map(({ due }) => due-now), [meta.reduceMotion.holdMs]);
      } else {
        assert.ok(n.style.backgroundImage.includes(png("vfx/hat-gio.png")));
      }
      const [x,y] = actual.impact, scale = 1.28;
      near(n.style.left,(x-meta.pivotPx.x*scale)/WIDTH*100);
      near(n.style.top,(y-meta.pivotPx.y*scale)/HEIGHT*100);
      near(n.style.width,frame.w*scale/WIDTH*100);
      near(n.style.height,frame.h*scale/HEIGHT*100);
      assert.deepEqual(poses(), ["idle", "idle"]);
      assert.deepEqual(hp(), ["100/100", "100/100"]);
      assert.match(el("turn-label").textContent, /LẦN BẮN 3/);
      assert.match(el("recap-detail").textContent, /Gió lúc bắn: → phải 2\. Đạn chạm sàn\./);
      assert.equal(el("lesson-feedback").dataset.result, "pass");
      assert.match(el("lesson-feedback").textContent, /Đạn chạm sàn.*Bỏ riêng cột khí.*Trúng bia\./);
    });

    check("history uses only the real settled path and previous wind", () => {
      el("path-history-toggle").click();
      assert.equal(trace("past")?.getAttribute("points"), format(actual.points));
      assert.notEqual(trace("past")?.getAttribute("points"), format(noColumn.points));
      assert.match(el("path-history-wind").textContent, /→ phải 2/);
    });

    const stale = reduced ? [...timers.values()][0]?.fn : [...frames.values()][0];
    check("same-condition retry clears history and VFX while retaining the column lesson", () => {
      el("restart").click();
      assert.deepEqual(hp(), ["100/100", "100/100"]);
      assert.match(el("turn-label").textContent, /LẦN BẮN 1/);
      assert.match(el("wind-label").textContent, /lặng$/);
      assert.equal(el("wind-glyph").getAttribute("src"), png("ui/wind-calm.png"));
      assert.equal(el("lesson-select").value, "column");
      assert.equal(el("lesson-feedback").dataset.result, "idle");
      assert.equal(trace("past"), null);
      assert.equal(cue().length, 0);
      map();
    });

    check("old callback does not repaint arena or duplicate a settlement after retry", () => {
      assert.equal(typeof stale, "function", "timed cue callback is missing");
      const overlay = arena.querySelector("[data-arena-dynamics]");
      const marker = overlay.querySelector("[data-player]");
      const reset = stats();
      stale(now+2000);
      step(3000);
      assert.equal(cue().length, 0);
      assert.equal(projectile(), null);
      assert.equal(overlay.querySelector("[data-player]"), marker, "stale callback redrew reset game");
      assert.deepEqual(stats(), reset);
      assert.equal(frames.size+timers.size, 0);
      assert.deepEqual(errors, []);
    });
    return checks;
  } finally { w.close(); }
}

(async () => {
  const engine = await import(pathToFileURL(path.join(path.resolve(source), "engine.mjs")));
  const results = ["normal", "reduced"].flatMap((mode) => verify(mode, engine));
  const passed = results.filter(Boolean).length;
  console.log("RESULT", `${passed}/${results.length}`);
  if (passed !== results.length || results.length !== 14) process.exitCode = 1;
})().catch((error) => { console.error(error); process.exitCode = 1; });
