#!/usr/bin/env node
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM, ResourceLoader, VirtualConsole } = require(process.env.SKY_JSDOM || "jsdom");
const [input, source] = process.argv.slice(2);
if (!input || !source) throw new Error("usage: node verify-impact-during-charge-01h.cjs <offline.html> <prototype-dir>");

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

const { pathToFileURL } = require("node:url");
const engine = import(pathToFileURL(path.resolve(source, "engine.mjs")).href);

function run(mode, reduced, { simulateShot,WIDTH,HEIGHT }) {
  const actor = mode === "local" ? 1 : 0;
  const owner = ["la-rang-dong","may"][actor];
  let time = 0, serial = 0, frames = new Map(), timers = new Map();
  const errors = [], vc = new VirtualConsole();
  vc.on("jsdomError", (error) => errors.push(error.message));
  const dom = new JSDOM(html, {
    url: "file:///phao-dai-gio.html", resources: new Offline(), virtualConsole: vc,
    runScripts: "dangerously", pretendToBeVisual: true,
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
  const arena = el("arena"), track = el("charge-track");
  const art = (i) => arena.querySelector(`[data-player="${i}"]`);
  const fx = () => [...arena.querySelectorAll("[data-vfx]")];
  const hp = () => [...d.querySelectorAll("[data-hp]")].map(n => n.textContent);
  const projectile = () => arena.querySelector("[data-projectile-raster]");
  const nextTurn = () => el("turn-label").textContent;
  const settled = () => [el("shot-status").textContent,el("recap-detail").textContent,nextTurn(),...hp()];

  function tick(dt) {
    assert.ok(dt >= 0);
    time += dt;
    const q = frames; frames = new Map();
    for (const [id, { f, due }] of [...timers.entries()]) if (due <= time) { timers.delete(id); f(); }
    for (const f of q.values()) f(time);
  }
  function input(id,val,event="input") {
    el(id).value=String(val);
    el(id).dispatchEvent(new w.Event(event,{bubbles:true}));
  }
  function press(type,repeat=false) {
    const ev = new w.KeyboardEvent(type,{key:" ",code:"Space",bubbles:true,cancelable:true,repeat});
    Object.defineProperty(ev,"timeStamp",{ value:time });
    arena.dispatchEvent(ev);
    return ev.defaultPrevented;
  }
  function pose(player, name) {
    const skin = player===0 ? "la-rang-dong" : "may";
    const sprite = art(player);
    assert.equal(sprite.dataset.pose,name);
    assert.equal(sprite.getAttribute("src"),png(`characters/${skin}/${name}.png`));
    assert.equal(sprite.style.transform,`scaleX(${player===0?1:-1})`);
  }
  function effect(name,index) {
    const [n] = fx();
    assert.equal(fx().length,1);
    assert.equal(n.dataset.vfx,name);
    assert.equal(n.dataset.vfxFrame,String(index));
    if (index==="still") assert.equal(n.getAttribute("src"),png(`vfx/${name}-reduce-motion.png`));
    else assert.ok(n.style.backgroundImage.includes(png(`vfx/${name}.png`)));
    return n;
  }
  function poseHolding() {
    pose(actor,reduced ? "idle" : "anticipation");
    pose(1-actor,"idle");
    assert.equal(art(actor).dataset.skin,owner);
    assert.equal(track.dataset.active,"true");
    assert.equal(el("fire").disabled,true);
    assert.equal(projectile(),null);
  }
  const checks = [];
  function check(label,fn) {
    try { fn(); checks.push(true); console.log("PASS",mode,reduced?"reduced":"normal",label); }
    catch(e) { checks.push(false); console.log("FAIL",mode,reduced?"reduced":"normal",label,e.message.split("\n")[0]); }
  }

  try {
    if (mode==="local") el("mode-local").click();
    input("skin-select","rang-dong","change");
    input("angle",44);
    el("fire").click();
    if (!reduced) { tick(1);tick(720);tick(1); }
    assert.deepEqual(hp(),["100/100","66/100"]);
    assert.match(nextTurn(),mode==="local"?/LƯỢT 2 · ĐỘI MÂY/:/LẦN BẮN 2/);
    const originTime = time;
    const previous = settled();
    const oldCue = effect("dong-phach",reduced?"still":0);
    const anchor = [oldCue.style.left,oldCue.style.top];

    input("angle",15);
    arena.focus();
    assert.equal(press("keydown"),true);
    check("held charge only changes its own pose while previous hit remains visible",()=>{
      poseHolding();
      const impact = effect("dong-phach",reduced?"still":0);
      assert.deepEqual([impact.style.left,impact.style.top],anchor);
      assert.deepEqual(settled(),previous);
      assert.equal(el("power").value,"1");
    });

    const duration = reduced ? hold : aliveFor;
    tick(duration-1);
    let powerBefore = Number(el("power").value);
    check("last millisecond retains prior approved frame and a live new charge",()=>{
      poseHolding();
      const impact=effect("dong-phach",reduced?"still":durations.length-1);
      assert.deepEqual([impact.style.left,impact.style.top],anchor);
      assert.ok(powerBefore>1&&powerBefore<100);
      assert.equal(el("charge-reading").textContent,`${powerBefore}%`);
      assert.deepEqual(settled(),previous);
    });

    tick(1);
    tick(7);
    check("effect expiry never cancels, consumes or advances the held shot",()=>{
      assert.equal(time,originTime+duration+7);
      assert.equal(fx().length,0);
      poseHolding();
      assert.ok(Number(el("power").value)>=powerBefore);
      assert.equal(frames.size,1); // only the next charge owns pending work
      assert.equal(timers.size,0);
      assert.equal(press("keydown",true),true);
      assert.deepEqual(settled(),previous);
    });

    const power = Number(el("power").value);
    const next = simulateShot({ player:actor,angle:15,power,wind:mode==="local"?0:2,withColumn:true });
    assert.equal(next.outcome,"terrain");
    check("fresh release owns next projectile/pose without resurrecting the old hit",()=>{
      assert.equal(press("keyup"),true);
      assert.equal(track.dataset.active,"false");
      if (!reduced) {
        tick(1);
        pose(actor,"recoil"); pose(1-actor,"idle");
        effect("hat-gio",0);
        assert.ok(projectile());
      } else {
        pose(0,"idle"); pose(1,"idle");
        effect("hat-gio","still");
        assert.equal(projectile(),null);
      }
    });

    if (!reduced) tick(720);
    check("next terrain cue uses its own pivot and changes exactly one turn",()=>{
      const n=effect("hat-gio",reduced?"still":0);
      const [x,y]=next.impact;
      const meta=JSON.parse(asset("vfx/hat-gio.json")).meta.arcadeX;
      const near=(pct,val)=>assert.ok(Math.abs(parseFloat(pct)-val)<1e-7);
      near(n.style.left,(x-meta.pivotPx.x*1.28)/WIDTH*100);
      near(n.style.top,(y-meta.pivotPx.y*1.28)/HEIGHT*100);
      assert.deepEqual(hp(),["100/100","66/100"]);
      assert.match(nextTurn(),mode==="local"?/LƯỢT 3 · ĐỘI LÁ/:/LẦN BẮN 3/);
      assert.equal(projectile(),null);
      const result=settled();
      press("keyup"); tick(1); tick(2000);
      assert.equal(fx().length,0);
      assert.equal(frames.size+timers.size,0);
      assert.deepEqual(settled(),result);
      assert.deepEqual(errors,[]);
    });

    return checks;
  } finally { w.close(); }
}

(async () => {
  const e = await engine, all=[];
  for (const mode of ["practice","local"]) for (const reduced of [false,true]) {
    try { all.push(...run(mode,reduced,e)); }
    catch(error) { console.log("FAIL setup",mode,reduced,error.message); all.push(false,false,false,false,false); }
  }
  const passed=all.filter(Boolean).length;
  console.log("RESULT",`${passed}/${all.length}`);
  if (all.length!==20||passed!==all.length) process.exitCode=1;
})().catch(error=>{ console.error(error); process.exitCode=1; });
