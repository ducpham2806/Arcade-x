#!/usr/bin/env node
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { createHash } = require("node:crypto");
const { spawnSync } = require("node:child_process");
const { JSDOM, ResourceLoader, VirtualConsole } = require(process.env.SKY_JSDOM || "jsdom");

const [htmlPath, proto] = process.argv.slice(2);
if (!htmlPath || !proto) throw Error("Usage: node verify-map-registration-15h.cjs <offline.html> <prototype-dir>");
const html = fs.readFileSync(htmlPath, "utf8");
const layers = ["01-copper-dawn-sky", "02-kite-rooftops", "03-draft-column",
  "04-copper-bamboo-terrain", "05-in-floor-inlay"];
const bytes = layers.map(name => fs.readFileSync(path.join(proto, "pixel", "map", name + ".png")));
const uri = data => "data:image/png;base64," + data.toString("base64");

function alphaMap() {
  const script = `import base64, io, json, sys
from PIL import Image
def read(encoded):
    with Image.open(io.BytesIO(base64.b64decode(encoded))) as image:
        return [image.format, list(image.size), base64.b64encode(image.convert("RGBA").getchannel("A").tobytes()).decode("ascii")]
print(json.dumps([read(data) for data in json.load(sys.stdin)]))`;
  const result = spawnSync(process.env.SKY_PYTHON || "python3", ["-c", script], {
    input: JSON.stringify(bytes.map(data => data.toString("base64"))),
    encoding: "utf8", maxBuffer: 512 * 1024,
  });
  if (result.status !== 0) throw Error("Pillow PNG read failed: " + (result.stderr || result.error?.message || result.status));
  const info = JSON.parse(result.stdout);
  return info.map(([format, dimensions, data]) => ({ format, dimensions, alpha: Buffer.from(data, "base64") }));
}

class Offline extends ResourceLoader {
  fetch(url) { throw Error("Unexpected resource fetch: " + url); }
}
const errors = [], vc = new VirtualConsole();
vc.on("jsdomError", error => errors.push(error.message));
let frames = [];
const dom = new JSDOM(html, {
  url: "file:///phao-dai-gio.html", runScripts: "dangerously", resources: new Offline(),
  pretendToBeVisual: true, virtualConsole: vc, beforeParse(w) {
    w.matchMedia = () => ({ matches: false });
    w.requestAnimationFrame = cb => (frames.push(cb), frames.length);
  },
});
const w = dom.window, d = w.document, el = id => d.getElementById(id);
const arena = el("arena");
let count = 0, passed = 0;
function check(label, test) {
  count++;
  try { test(); passed++; console.log("PASS", label); }
  catch (error) { console.error("FAIL", label, error.message.split("\n")[0]); }
}
function tick(now) { const batch = frames; frames = []; batch.forEach(cb => cb(now)); }

(async () => {
  const E = await import(pathToFileURL(path.resolve(proto, "engine.mjs")).href);
  const images = alphaMap();
  const [sw, sh] = [240, 120], px = (x, y) => y * sw + x;
  const [sky, roofs, column, ground, inlay] = images.map(image => image.alpha);
  const top = x => { for (let y = 0; y < sh; y++) if (ground[px(x, y)] !== 0) return y; return sh; };
  const bounds = [...arena.children].slice(0, -1);

  check("approved five PNGs are 240×120, exact embedded bytes", () => {
    assert.ok(images.every(image => image.format === "PNG" &&
      image.dimensions[0] === sw && image.dimensions[1] === sh && image.alpha.length === sw * sh));
    layers.forEach((layer, i) => assert.equal(w.SKY_RASTER_ASSETS["map/" + layer + ".png"], uri(bytes[i])));
    assert.equal(sky.every(a => a === 255), true, "sky has no transparent gaps");
    assert.ok(roofs.some(a => a === 0) && roofs.some(a => a !== 0), "rooftops are an overlay");
  });
  check("exact art stack below gameplay; no duplicate or interactive image", () => {
    assert.deepEqual(bounds.map(node => node.dataset.mapRaster), layers);
    assert.equal(arena.children.length, 6);
    assert.equal(arena.lastElementChild.hasAttribute("data-arena-dynamics"), true);
    for (const [i, image] of bounds.entries()) {
      assert.equal(image.tagName, "IMG");
      assert.equal(image.getAttribute("src"), uri(bytes[i]));
      assert.equal(image.getAttribute("alt"), "");
      assert.equal(image.getAttribute("aria-hidden"), "true");
      assert.equal(image.getAttribute("draggable"), "false");
      assert.equal(image.style.pointerEvents, "none");
    }
  });
  check("all layers register to the same 960×480 world and use crisp scaling", () => {
    assert.deepEqual([E.WIDTH, E.HEIGHT], [sw * 4, sh * 4]);
    assert.equal(arena.dataset.world, "0 0 " + E.WIDTH + " " + E.HEIGHT);
    assert.equal(arena.style.overflow, "hidden");
    for (const image of bounds) {
      const s = image.style;
      assert.deepEqual([s.position, s.left, s.top, s.width, s.height, s.imageRendering],
        ["absolute", "0%", "0%", "100%", "100%", "pixelated"]);
    }
  });
  check("cột khí raster matches engine footprint on each 4×4 source cell", () => {
    for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
      const { x: left, y: top, w: width, h: height } = E.COLUMN;
      const cx = 4 * x + 2, cy = 4 * y + 2;
      const inside = cx >= left && cx < left + width && cy >= top && cy < top + height;
      assert.equal(column[px(x, y)] > 0, inside, "column mismatch at source " + x + "," + y);
      assert.ok(column[px(x, y)] < 255, "the translucent cue must not hide everything behind it");
    }
  });
  check("solid drawn berm and floor match all 240 collision cross-sections", () => {
    let maxDeviation = 0;
    for (let x = 0; x < sw; x++) {
      const y = top(x);
      assert.ok(y < sh, "missing terrain column at " + x);
      assert.equal(y, top(sw - 1 - x), "asymmetric left/right banks at " + x);
      maxDeviation = Math.max(maxDeviation, Math.abs(4 * y - E.groundYAt(4 * x + 2)));
      for (let deeper = y; deeper < sh; deeper++)
        assert.equal(ground[px(x, deeper)], 255, "hole below surface at " + x + "," + deeper);
    }
    assert.ok(maxDeviation <= 2 + 1e-9, "mound registration error " + maxDeviation + " world units");
    console.log("INFO", "maximum visual/collision deviation", maxDeviation);
  });
  check("inlay stays below the floor; both spawn foot markers touch drawn deck", () => {
    assert.ok(inlay.some(a => a !== 0));
    for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) if (inlay[px(x, y)]) {
      assert.ok(y > top(x), "floating foreground decoration at " + x + "," + y);
      assert.equal(ground[px(x, y)], 255);
    }
    const players = [...arena.querySelectorAll("[data-world-x][data-feet-y]")];
    assert.equal(players.length, 2);
    for (const [i, node] of players.entries()) {
      const x = Number(node.dataset.worldX), feet = Number(node.dataset.feetY);
      assert.equal(x, E.SPAWNS[i].x);
      assert.equal(feet, E.GROUND_Y);
      assert.equal(4 * top(Math.floor(x / 4)), feet);
    }
  });
  check("same live layer nodes during real short practice shot and terrain impact", () => {
    el("power").value = "1";
    el("power").dispatchEvent(new w.Event("input", { bubbles: true }));
    el("fire").click();
    tick(10);
    assert.ok(arena.querySelector("[data-projectile-raster]"), "shot is in flight");
    const unchangedStack = () => bounds.forEach((node, i) => assert.equal(node, arena.children[i]));
    unchangedStack();
    tick(731);
    unchangedStack();
    assert.equal(arena.querySelector("[data-projectile-raster]"), null);
    const fx = [...arena.querySelectorAll('[data-arena-dynamics] [data-vfx]')];
    assert.equal(fx.length, 1);
    assert.equal(fx[0].dataset.vfx, "hat-gio");
    assert.deepEqual([...d.querySelectorAll("[data-hp]")].map(node => node.textContent), ["100/100", "100/100"]);
    assert.match(el("turn-label").textContent, /LẦN BẮN 2/);
    assert.deepEqual(errors, []);
  });
  console.log("RESULT", passed + "/" + count, "HTML SHA-256", createHash("sha256").update(html).digest("hex"));
  if (passed !== count || count !== 7) process.exitCode = 1;
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => w.close());
