"use strict";
const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { test } = require("node:test");
const { JSDOM, ResourceLoader, VirtualConsole } = require(process.env.SKY_JSDOM || "jsdom");
const [htmlPath, proto] = process.argv.slice(2);
if (!htmlPath || !proto) throw Error("Usage: node verify-history-layer-20h.cjs <offline.html> <prototype-directory>");
const html = fs.readFileSync(htmlPath, "utf8");
const pngRoot = path.join(proto, "pixel");
const uri = key => "data:image/png;base64," + fs.readFileSync(path.join(pngRoot, key)).toString("base64");
const engine = import(pathToFileURL(path.resolve(proto, "engine.mjs")).href);

class Offline extends ResourceLoader {
  fetch(url) { assert.match(url, /^data:image\/png;base64,/); return null; }
}

function scene(reduced, run) {
  let frames = [], clock = 0, serial = 0;
  const timers = new Map(), errors = [], vc = new VirtualConsole();
  vc.on("jsdomError", e => errors.push(e.message));
  const dom = new JSDOM(html, {
    url: "file:///phao-dai-gio.html", runScripts: "dangerously", pretendToBeVisual: true,
    resources: new Offline(), virtualConsole: vc,
    beforeParse(w) {
      w.matchMedia = query => ({ matches: reduced && query === "(prefers-reduced-motion: reduce)" });
      w.requestAnimationFrame = cb => (frames.push(cb), frames.length);
      w.setTimeout = (cb, delay) => (timers.set(++serial, { cb, due: clock + delay }), serial);
      w.clearTimeout = key => timers.delete(key);
    },
  });
  try {
    const w = dom.window, d = w.document, id = s => d.getElementById(s), arena = id("arena");
    const q = s => arena.querySelector(s);
    const trace = n => q('[data-aim-path="' + n + '"]');
    const tick = delta => {
      clock += delta;
      for (const [key, timer] of timers) if (timer.due <= clock) { timers.delete(key); timer.cb(); }
      const batch = frames; frames = []; batch.forEach(cb => cb(clock));
    };
    const aim = angle => {
      const input = id("angle");
      input.value = String(angle);
      input.dispatchEvent(new w.Event("input", { bubbles: true }));
      assert.equal(id("angle-value").textContent, angle + "°");
    };
    const fire = () => {
      assert.equal(id("fire").disabled, false);
      id("fire").click();
      if (!reduced) { tick(1); tick(720); }
    };
    const map = () => [...arena.querySelectorAll("[data-map-raster]")];
    const hp = () => [...d.querySelectorAll("[data-hp]")].map(el => el.textContent);
    const s = { w, d, id, arena, q, trace, tick, aim, fire, map, hp };
    run(s);
    assert.deepEqual(errors, [], "offline JSDOM errors");
  } finally { dom.window.close(); }
}

const round = n => Math.round(n * 100) / 100;
const encoded = list => list.map(([x, y]) => [round(x), round(y)].join(",")).join(" ");
const shot = (E, angle, wind, withColumn = true) =>
  E.simulateShot({ player: 0, angle, power: 65, wind, withColumn });
const percent = (value, dimension) => value / dimension * 100;
const near = (actual, value, name) => {
  assert.match(actual, /%$/, name + " uses world-relative percent");
  assert.ok(Math.abs(parseFloat(actual) - value) < 1e-7, name + " coordinate");
};
function marks(E, node, kind, points, stride, size, w) {
  assert.ok(node, "missing " + kind + " trace");
  assert.equal(node.getAttribute("points"), encoded(points), kind + " trace points");
  const expected = points.filter((_, i) => i % stride === 0 || i === points.length - 1);
  assert.ok(expected.length >= 2);
  assert.equal(node.children.length, expected.length, kind + " marker count");
  const historic = kind === "past";
  expected.forEach(([x, y], i) => {
    const marker = node.children[i], name = kind + " marker " + i;
    assert.equal(marker.classList.contains("past-path-mark"), historic, name + " shape class");
    assert.equal(marker.style.position, "absolute", name);
    assert.equal(marker.style.pointerEvents, "none", name);
    near(marker.style.left, percent(x - size / 2, E.WIDTH), name + " left");
    near(marker.style.top, percent(y - size / 2, E.HEIGHT), name + " top");
    near(marker.style.width, percent(size, E.WIDTH), name + " width");
    near(marker.style.height, percent(size, E.HEIGHT), name + " height");
    const style = w.getComputedStyle(marker);
    assert.equal(style.boxSizing, "border-box", name + " sizing");
    if (historic) {
      assert.equal(style.backgroundColor, "rgba(0, 0, 0, 0)", name + " empty interior");
      assert.equal(style.borderTopStyle, "solid", name + " border style");
      assert.equal(style.borderTopWidth, "1px", name + " border width");
      assert.equal(style.borderTopColor, "rgb(255, 246, 212)", name + " border color");
      assert.match(style.boxShadow, /#3d3033/i, name + " dark outline");
    } else {
      const color = kind === "practice" ? "rgb(87, 57, 42)" : "rgb(53, 96, 107)";
      assert.equal(style.backgroundColor, color, name + " solid fill");
    }
  });
}

function sameMap(s, retained) {
  const current = s.map();
  assert.equal(current.length, retained.length);
  current.forEach((image, i) => assert.equal(image, retained[i], "static map node " + i));
}
function pin(scene) {
  const keys = fs.readdirSync(pngRoot, { recursive: true })
    .filter(x => x.endsWith(".png")).map(x => x.split(path.sep).join("/")).sort();
  assert.equal(keys.length, 33);
  assert.deepEqual(Object.keys(scene.w.SKY_RASTER_ASSETS).sort(), keys);
  for (const k of keys) assert.equal(scene.w.SKY_RASTER_ASSETS[k], uri(k), k);
  const stack = scene.map();
  assert.equal(stack.length, 5);
  for (const img of stack) {
    assert.equal(img.getAttribute("src"), uri("map/" + img.dataset.mapRaster + ".png"));
    assert.equal(img.getAttribute("aria-hidden"), "true");
  }
  return stack;
}

test("33 authored PNGs and explicit forced-colors outline are packed offline", () => {
  scene(true, s => {
    pin(s);
    const rules = [...s.d.styleSheets].flatMap(sheet => [...sheet.cssRules]);
    assert.ok(rules.some(r => r.conditionText?.replace(/\s/g, "") === "(forced-colors:active)" &&
      [...r.cssRules].some(rule => rule.selectorText === ".past-path-mark" &&
        rule.style.getPropertyValue("border-color").toLowerCase() === "canvastext")),
    "system color outline declaration");
  });
});

for (const reduced of [false, true]) {
  const mode = reduced ? "reduced" : "animated";
  test(mode + " · approved hollow marks preserve the settled path while the next two paths move", async () => {
    const E = await engine;
    scene(reduced, s => {
      const stack = pin(s);
      s.aim(44);
      const old = shot(E, 44, 0);
      assert.equal(old.outcome, "hit");
      assert.ok(old.usedColumn);
      s.fire();
      assert.deepEqual(s.hp(), ["100/100", "66/100"]);
      assert.equal(s.trace("past"), null);
      s.id("path-history-toggle").click();
      const checkPast = () => marks(E, s.trace("past"), "past", old.points, 4, 10, s.w);
      checkPast();
      s.aim(45);
      const lesson = s.id("lesson-select");
      lesson.value = "column";
      lesson.dispatchEvent(new s.w.Event("change", { bubbles: true }));
      const live = shot(E, 45, 2), alternate = shot(E, 45, 2, false);
      assert.notEqual(encoded(old.points), encoded(live.points));
      assert.notEqual(encoded(live.points), encoded(alternate.points));
      checkPast();
      marks(E, s.trace("practice"), "practice", live.points, 3, 5, s.w);
      marks(E, s.trace("no-column"), "no-column", alternate.points, 4, 5, s.w);
      assert.equal(s.id("path-history-toggle").getAttribute("aria-pressed"), "true");
      sameMap(s, stack);
    });
  });

  test(mode + " · layer order and exact mark replacement match actual new shot", async () => {
    const E = await engine;
    scene(reduced, s => {
      const stack = s.map();
      s.aim(44); s.fire();
      const toggle = s.id("path-history-toggle");
      toggle.click();
      assert.equal(toggle.getAttribute("aria-pressed"), "true");
      const dynamic = s.q("[data-arena-dynamics]");
      const order = () => [...dynamic.children].map(n => n.dataset.aimPath || (n.dataset.player === undefined ? "" : "actor"));
      const layerOrder = expected => {
        assert.equal(s.arena.lastElementChild, dynamic);
        assert.equal(dynamic.getAttribute("aria-hidden"), "true");
        assert.deepEqual(order().filter(Boolean), expected);
      };
      layerOrder(["past", "calm", "practice", "actor", "actor"]);
      const next = shot(E, 44, 2);
      assert.equal(next.outcome, "offboard");
      assert.ok(next.impact[0] > E.WIDTH);
      assert.equal(s.arena.style.overflow, "hidden");
      s.id("fire").click();
      if (!reduced) {
        s.tick(1); s.tick(360);
        assert.equal(s.id("fire").disabled, true);
        assert.equal(toggle.disabled, true);
        assert.equal(toggle.getAttribute("aria-pressed"), "true");
        assert.equal(s.trace("past"), null);
        assert.ok(s.q("[data-projectile-raster]"));
        layerOrder(["actor", "actor", "flight"]);
        s.tick(360);
      }
      assert.equal(toggle.disabled, false);
      assert.equal(toggle.getAttribute("aria-pressed"), "true");
      assert.equal(s.trace("flight"), null);
      assert.equal(s.q("[data-vfx]"), null);
      layerOrder(["past", "calm", "practice", "actor", "actor"]);
      marks(E, s.trace("past"), "past", next.points, 4, 10, s.w);
      assert.deepEqual(s.hp(), ["100/100", "66/100"]);
      sameMap(s, stack);
      s.id("restart").click();
      s.tick(1000);
      assert.equal(s.trace("past"), null);
      assert.equal(toggle.getAttribute("aria-pressed"), "false");
      sameMap(s, stack);
    });
  });
}
console.log("HTML SHA-256", createHash("sha256").update(html).digest("hex"));
