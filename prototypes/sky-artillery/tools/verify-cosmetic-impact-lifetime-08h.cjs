#!/usr/bin/env node
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM, ResourceLoader, VirtualConsole } = require(process.env.SKY_JSDOM || "jsdom");
const [input, source] = process.argv.slice(2);
if (!input || !source) throw new Error("usage: node verify-cosmetic-impact-lifetime-08h.cjs <offline.html> <prototype-dir>");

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
const {pathToFileURL}=require("node:url");
const timing=n=>JSON.parse(asset(`vfx/${n}.json`));
class Offline extends ResourceLoader{
  fetch(url){assert.match(url,/^data:image\/png;base64,/);return null;}
}
let total=0, pass=0;
function check(label,fn){
  total++;
  try{fn();pass++;console.log("PASS",label);}
  catch(e){console.log("FAIL",label,e.message.split("\n")[0]);}
}
function run(E,reduced){
  const name=reduced?"reduced":"normal";
  const initial=E.createMatch("local");
  const hit=E.fire(initial,{angle:44,power:65,turnNumber:1});
  const land=E.fire(hit,{angle:35,power:55,turnNumber:2});
  assert.equal(hit.lastShot.outcome,"hit");assert.equal(land.lastShot.outcome,"terrain");
  let time=0,id=0,frames=new Map(),timers=new Map();
  const vc=new VirtualConsole(),errors=[];
  vc.on("jsdomError",e=>errors.push(e.message));
  const dom=new JSDOM(html,{
    url:"file:///phao-dai-gio.html",resources:new Offline(),virtualConsole:vc,pretendToBeVisual:true,runScripts:"dangerously",
    beforeParse(w){
      w.matchMedia=q=>({matches:reduced&&q==="(prefers-reduced-motion: reduce)"});
      Object.defineProperty(w.performance,"now",{value:()=>time});
      w.requestAnimationFrame=f=>(frames.set(++id,f),id);
      w.cancelAnimationFrame=k=>frames.delete(k);
      w.setTimeout=(f,ms)=>(timers.set(++id,{f,due:time+ms}),id);
      w.clearTimeout=k=>timers.delete(k);
    }
  });
  const {window:w}=dom,d=w.document,el=k=>d.getElementById(k),arena=el("arena");
  const hp=()=>[...d.querySelectorAll("[data-hp]")].map(n=>n.textContent);
  const fx=()=>[...arena.querySelectorAll("[data-vfx]")];
  const current=()=>[el("turn-label").textContent,el("wind-label").textContent,el("shot-status").textContent,...hp()];
  const scheduled=()=>[...frames.values(),...[...timers.values()].map(t=>t.f)];
  function tick(ms){
    time+=ms;const q=frames;frames=new Map();
    for(const [k,{f,due}] of [...timers.entries()])if(due<=time){timers.delete(k);f();}
    for(const f of q.values())f(time);
  }
  function input(k,v,type="input"){el(k).value=String(v);el(k).dispatchEvent(new w.Event(type,{bubbles:true}));}
  function shot(angle,power){
    assert.equal(el("fire").disabled,false);
    input("angle",angle);input("power",power);el("fire").click();
    if(!reduced){tick(1);tick(720);tick(1);}
    assert.equal(arena.querySelector("[data-projectile-raster]"),null);
  }
  function portraits(skin){
    for(const [actor,dir] of [skin,"may"].entries()){
      const n=arena.querySelector(`[data-player="${actor}"]`);
      assert.equal(n.dataset.skin,dir);
      assert.equal(n.dataset.pose,"idle");
      assert.equal(n.getAttribute("src"),png(`characters/${dir}/idle.png`));
      assert.equal(n.style.transform,`scaleX(${actor===0?1:-1})`);
    }
  }
  function spec(assetName){
    const m=timing(assetName),cells=Object.values(m.frames);
    let at=0;const end=cells.map(f=>at+=f.duration),{reduceMotion}=m.meta.arcadeX;
    return {assetName,end,deadline:reduced?reduceMotion.holdMs:at,pivot:m.meta.arcadeX.pivotPx,still:reduceMotion.image};
  }
  function impact(s,age,[x,y]){
    assert.equal(fx().length,1,"one impact node at expected age");
    const [n]=fx();
    assert.equal(n.dataset.vfx,s.assetName);
    const index=reduced?"still":s.end.findIndex(deadline=>deadline>age);
    assert.equal(n.dataset.vfxFrame,String(index));
    if(reduced)assert.equal(n.getAttribute("src"),png(`vfx/${s.still}`));
    else assert.ok(n.style.backgroundImage.includes(png(`vfx/${s.assetName}.png`)));
    assert.ok(Math.abs(parseFloat(n.style.left)-(x-s.pivot.x*1.28)/E.WIDTH*100)<1e-7);
    assert.ok(Math.abs(parseFloat(n.style.top)-(y-s.pivot.y*1.28)/E.HEIGHT*100)<1e-7);
    return n;
  }

  try{
    el("mode-local").click();portraits("la");
    const a=spec("dong-phach"),b=spec("hat-gio");
    shot(44,65);
    const aState=current();
    check(name+" A’s first hit attaches Đồng Phách to Mây and passes the turn",()=>{
      impact(a,0,hit.lastShot.impact);portraits("la");
      assert.match(aState[0],/LƯỢT 2 · ĐỘI MÂY/);
      assert.deepEqual(hp(),["100/100","66/100"]);
      assert.ok(hit.lastShot.impact[0]>E.WIDTH/2);
    });

    const aAge=reduced?87:467;
    tick(aAge);
    const aWork=scheduled();
    input("skin-select","rang-dong","change");
    check(name+" changing Lá under live A-hit leaves frame, impact pivot and queued work intact",()=>{
      impact(a,aAge,hit.lastShot.impact);portraits("la-rang-dong");
      assert.deepEqual(current(),aState);assert.equal(aWork.length,1);
      assert.deepEqual(scheduled(),aWork);
    });
    tick(a.deadline-aAge-1);
    check(name+" A hit expires at its originally authored deadline despite new skin",()=>{
      impact(a,a.deadline-1,hit.lastShot.impact);
      tick(1);assert.equal(fx().length+frames.size+timers.size,0);
      assert.deepEqual(current(),aState);
    });

    shot(35,55);
    const bState=current(),bAge=reduced?111:569;
    tick(bAge);
    const bWork=scheduled();
    input("skin-select","base","change");
    check(name+" B’s terrain cue is independent of Lá’s cosmetic in the opposite half",()=>{
      impact(b,bAge,land.lastShot.impact);portraits("la");
      assert.ok(land.lastShot.impact[0]<E.WIDTH/2);
      assert.match(bState[0],/LƯỢT 3 · ĐỘI LÁ/);
      assert.deepEqual(hp(),["100/100","66/100"]);
      assert.deepEqual(current(),bState);assert.equal(bWork.length,1);
      assert.deepEqual(scheduled(),bWork);
    });
    input("skin-select","rang-dong","change");
    check(name+" second cosmetic input in the same frame does not replay B terrain VFX",()=>{
      impact(b,bAge,land.lastShot.impact);portraits("la-rang-dong");
      assert.deepEqual(current(),bState);assert.deepEqual(scheduled(),bWork);
    });

    el("restart").click();
    check(name+" rematch before B cue ends clears the raster but preserves selected cosmetic",()=>{
      assert.equal(fx().length,0);
      assert.match(el("turn-label").textContent,/LƯỢT 1 · ĐỘI LÁ/);
      portraits("la-rang-dong");
      assert.equal(el("skin-select").value,"rang-dong");
      assert.deepEqual(hp(),["100/100","100/100"]);
    });

    tick(1);shot(44,65);
    check(name+" stale B callback cannot affect new A hit or its own timing",()=>{
      const own=impact(a,0,hit.lastShot.impact);
      const state=current(),work=scheduled();
      assert.equal(typeof bWork[0],"function");
      bWork[0](time+200);
      assert.deepEqual(current(),state);assert.equal(fx()[0],own);
      assert.deepEqual(scheduled(),work);assert.equal(work.length,1);
      portraits("la-rang-dong");assert.deepEqual(hp(),["100/100","66/100"]);
      tick(a.deadline-1);impact(a,a.deadline-1,hit.lastShot.impact);
      tick(1);assert.equal(fx().length+frames.size+timers.size,0);
      assert.deepEqual(errors,[]);assert.deepEqual(current(),state);
    });
  }finally{w.close();}
}

(async()=>{
  const E=await import(pathToFileURL(path.resolve(source,"engine.mjs")).href);
  for(const reduced of [false,true])run(E,reduced);
  console.log("RESULT",`${pass}/${total}`);
  if(pass!==total||total!==14)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
