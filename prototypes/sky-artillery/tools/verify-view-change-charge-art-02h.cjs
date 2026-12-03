#!/usr/bin/env node
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM, ResourceLoader, VirtualConsole } = require(process.env.SKY_JSDOM || "jsdom");
const [input, source] = process.argv.slice(2);
if (!input || !source) throw new Error("usage: node verify-view-change-charge-art-02h.cjs <offline.html> <prototype-dir>");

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

function run(detect, reduced, { simulateShot,WIDTH,HEIGHT }) {
  let time = 0, serial = 0, frames = new Map(), timers = new Map();
  const errors = [], vc = new VirtualConsole();
  vc.on("jsdomError", error => errors.push(error.message));
  const dom = new JSDOM(html, {
    url:"file:///phao-dai-gio.html",runScripts:"dangerously",pretendToBeVisual:true,resources:new Offline(),virtualConsole:vc,
    beforeParse(w) {
      w.matchMedia=query=>({matches:reduced&&query==="(prefers-reduced-motion: reduce)"});
      Object.defineProperty(w.performance,"now",{value:()=>time});
      w.requestAnimationFrame=f=>(frames.set(++serial,f),serial);
      w.cancelAnimationFrame=id=>frames.delete(id);
      w.setTimeout=(f,ms)=>(timers.set(++serial,{f,at:time+ms}),serial);
      w.clearTimeout=id=>timers.delete(id);
    }
  });
  const w=dom.window,d=w.document,el=id=>d.getElementById(id),arena=el("arena"),track=el("charge-track");
  const art=i=>arena.querySelector(`[data-player="${i}"]`),fx=()=>[...arena.querySelectorAll("[data-vfx]")];
  const hp=()=>[...d.querySelectorAll("[data-hp]")].map(n=>n.textContent),turn=()=>el("turn-label").textContent;
  const projectile=()=>arena.querySelector("[data-projectile-raster]");
  let rect={left:100,top:30,width:200,height:32},captured=null;
  const captures=[];
  track.getBoundingClientRect=()=>({...rect});
  track.setPointerCapture=id=>{assert.equal(captured,null);captured=id;captures.push(["set",id]);};
  track.hasPointerCapture=id=>captured===id;
  track.releasePointerCapture=id=>{assert.equal(captured,id);captured=null;captures.push(["release",id]);};

  function step(dt) {
    time+=dt;
    const q=frames;frames=new Map();
    for(const [id,{f,at}] of [...timers.entries()]) if(at<=time){timers.delete(id);f();}
    for(const f of q.values()) f(time);
  }
  function touch(kind,id,x) {
    const e=new w.Event(kind,{bubbles:true,cancelable:true});
    for(const [k,v] of Object.entries({pointerId:id,pointerType:"touch",isPrimary:true,clientX:x,clientY:46,button:0,buttons:kind==="pointerup"?0:1}))
      Object.defineProperty(e,k,{value:v});
    track.dispatchEvent(e);
  }
  function input(id,value,type="input"){
    el(id).value=String(value);
    el(id).dispatchEvent(new w.Event(type,{bubbles:true}));
  }
  function pose(i,name) {
    const skin=i===0?"la-rang-dong":"may";
    const n=art(i);
    assert.equal(n.dataset.pose,name);
    assert.equal(n.dataset.skin,skin);
    assert.equal(n.style.transform,`scaleX(${i===0?1:-1})`);
    assert.equal(n.getAttribute("src"),png(`characters/${skin}/${name}.png`));
  }
  function cue(name,index) {
    assert.equal(fx().length,1);
    const [n]=fx();
    assert.equal(n.dataset.vfx,name, "the effect belongs to the actual result");
    assert.equal(n.dataset.vfxFrame,String(index));
    if(index==="still") assert.equal(n.getAttribute("src"),png(`vfx/${name}-reduce-motion.png`));
    else assert.ok(n.style.backgroundImage.includes(png(`vfx/${name}.png`)));
    return n;
  }
  function anchor(n,[x,y],scale) {
    const near=(value,expected)=>assert.ok(Math.abs(parseFloat(value)-expected)<1e-7,`${value} != ${expected}%`);
    const {x:px,y:py}=sheet.meta.arcadeX.pivotPx;
    near(n.style.left,(x-px*scale)/WIDTH*100);near(n.style.top,(y-py*scale)/HEIGHT*100);
  }
  function noFx() {
    assert.equal(fx().length,0);assert.equal(projectile(),null);
    assert.equal(frames.size+timers.size,0);
  }
  const checks=[];
  function check(label,fn) {
    try{fn();checks.push(true);console.log("PASS",detect,reduced?"reduced":"normal",label);}
    catch(e){checks.push(false);console.log("FAIL",detect,reduced?"reduced":"normal",label,e.message.split("\n")[0]);}
  }
  try {
    el("mode-local").click();input("skin-select","rang-dong","change");input("angle",44);
    el("fire").click();
    if(!reduced){step(1);step(720);step(1);step(aliveFor);}else step(hold);
    assert.deepEqual(hp(),["100/100","66/100"]);
    assert.match(turn(),/LƯỢT 2 · ĐỘI MÂY/);
    noFx();
    input("angle",44);
    touch("pointerdown",7,120);touch("pointermove",7,264);
    check("old track geometry arms only the mirrored Mây pose and previews force",()=>{
      assert.equal(captured,7);assert.equal(track.dataset.active,"true");
      assert.equal(el("power").value,"82");
      assert.deepEqual(hp(),["100/100","66/100"]);
      pose(0,"idle");pose(1,reduced?"idle":"anticipation");noFx();
    });

    rect={left:80,top:30,width:160,height:32};
    if(detect==="move") touch("pointermove",7,184);
    else touch("pointerup",7,184);
    check("geometry mismatch immediately clears Mây hold without launch or damage",()=>{
      assert.equal(captured,null);assert.equal(track.dataset.active,"false");
      assert.equal(el("power").value,"65");
      assert.match(el("charge-status").textContent,/hủy canh lực.*chưa bắn/i);
      assert.equal(el("fire").disabled,false);
      pose(0,"idle");pose(1,"idle");noFx();
      assert.deepEqual(hp(),["100/100","66/100"]);
      assert.match(turn(),/LƯỢT 2 · ĐỘI MÂY/);
    });

    touch("pointerup",7,184);
    step(1000);
    check("late release on old contact cannot spawn a new effect",()=>{
      assert.equal(captured,null);assert.deepEqual(captures,[["set",7],["release",7]]);
      pose(0,"idle");pose(1,"idle");noFx();
      assert.deepEqual(hp(),["100/100","66/100"]);
      assert.match(turn(),/LƯỢT 2 · ĐỘI MÂY/);
    });

    touch("pointerdown",11,110);touch("pointermove",11,183);touch("pointerup",7,184);
    check("a new contact owns resized track and old contact cannot steal its cue",()=>{
      assert.equal(captured,11);
      assert.equal(el("power").value,"65");
      assert.equal(track.dataset.active,"true");
      pose(0,"idle");pose(1,reduced?"idle":"anticipation");noFx();
      assert.deepEqual(hp(),["100/100","66/100"]);
    });

    const expected=simulateShot({player:1,angle:44,power:65,wind:0,withColumn:true});
    assert.equal(expected.outcome,"hit");
    touch("pointerup",11,183);
    check("fresh release uses correct mirrored Mây pose and settles one effect on Lá",()=>{
      assert.equal(captured,null);assert.equal(track.dataset.active,"false");
      assert.deepEqual(captures,[["set",7],["release",7],["set",11],["release",11]]);
      if(!reduced){
        step(1);pose(0,"idle");pose(1,"recoil");assert.ok(projectile());
        anchor(cue("hat-gio",0),expected.points[0],.62);
        assert.deepEqual(hp(),["100/100","66/100"]);
        step(720);
      }
      pose(0,"idle");pose(1,"idle");
      assert.equal(projectile(),null);
      anchor(cue("dong-phach",reduced?"still":0),expected.impact,1.28);
      assert.deepEqual(hp(),["66/100","66/100"]);
      assert.match(turn(),/LƯỢT 3 · ĐỘI LÁ/);
      const current=turn();
      touch("pointerup",11,183);
      step(reduced?hold-1:1);
      cue("dong-phach",reduced?"still":0);
      step(reduced?1:aliveFor);
      noFx();
      assert.deepEqual(hp(),["66/100","66/100"]);
      assert.equal(turn(),current);
      assert.deepEqual(errors,[]);
    });
    return checks;
  } finally {w.close();}
}

(async()=>{
  const e=await engine, all=[];
  for (const detect of ["move","release"]) for(const reduced of [false,true]) {
    try{all.push(...run(detect,reduced,e));}
    catch(error){console.log("FAIL setup",detect,reduced,error.message);all.push(false,false,false,false,false);}
  }
  const passed=all.filter(Boolean).length;
  console.log("RESULT",`${passed}/${all.length}`);
  if(all.length!==20||passed!==all.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
