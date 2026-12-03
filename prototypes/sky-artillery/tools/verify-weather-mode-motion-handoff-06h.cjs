#!/usr/bin/env node
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM, ResourceLoader, VirtualConsole } = require(process.env.SKY_JSDOM || "jsdom");
const [input, source] = process.argv.slice(2);
if (!input || !source) throw new Error("usage: node verify-weather-mode-motion-handoff-06h.cjs <offline.html> <prototype-dir>");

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

const terrain=JSON.parse(asset("vfx/hat-gio.json"));
const terrainLife=Object.values(terrain.frames).reduce((a,f)=>a+f.duration,0);
let pass=0,total=0;
function check(label,fn){
  total++;
  try{fn();pass++;console.log("PASS",label);}
  catch(e){console.log("FAIL",label,e.message.split("\n")[0]);}
}
function run(origin,flip){
  const target=origin==="practice"?"local":"practice";
  const warm=origin==="practice"?1:4;
  const priorWind=origin==="practice"?2:-2;
  const name=`${origin}→${target} ${flip?"flip-to-reduced":"normal"}`;
  let reduced=false,now=0,id=0,frames=new Map(),timers=new Map();
  const errors=[],vc=new VirtualConsole();
  vc.on("jsdomError",e=>errors.push(e.message));
  const dom=new JSDOM(html,{
    url:"file:///phao-dai-gio.html",resources:new Offline(),virtualConsole:vc,pretendToBeVisual:true,runScripts:"dangerously",
    beforeParse(w){
      w.matchMedia=q=>({get matches(){return reduced&&q==="(prefers-reduced-motion: reduce)";}});
      Object.defineProperty(w.performance,"now",{value:()=>now});
      w.requestAnimationFrame=f=>(frames.set(++id,f),id);
      w.cancelAnimationFrame=k=>frames.delete(k);
      w.setTimeout=(f,ms)=>(timers.set(++id,{f,due:now+ms}),id);
      w.clearTimeout=k=>timers.delete(k);
    }
  });
  const w=dom.window,d=w.document,el=key=>d.getElementById(key),arena=el("arena");
  const cue=()=>[...arena.querySelectorAll("[data-vfx]")];
  const projectile=()=>arena.querySelector("[data-projectile-raster]");
  const hp=()=>[...d.querySelectorAll("[data-hp]")].map(n=>n.textContent);
  const hud=()=>[el("turn-label").textContent,el("wind-label").textContent,el("shot-status").textContent,...hp()];
  function tick(ms){
    now+=ms;const pending=frames;frames=new Map();
    for(const [id,{f,due}] of [...timers.entries()])if(due<=now){timers.delete(id);f();}
    for(const f of pending.values())f(now);
  }
  function aim(angle,power){
    for(const [key,v] of Object.entries({angle,power})){
      el(key).value=String(v);el(key).dispatchEvent(new w.Event("input",{bubbles:true}));
    }
  }
  function mode(m){el("mode-"+m).click();}
  function placards(side,wind,turn){
    const art=wind===0?"calm":wind>0?"right":"left";
    const text=wind===0?"lặng":wind>0?`→ phải ${wind}`:`← trái ${-wind}`;
    assert.equal(el("turn-glyph").getAttribute("src"),png(`ui/turn-${side}.png`));
    assert.equal(el("wind-glyph").getAttribute("src"),png(`ui/wind-${art}.png`));
    assert.equal(el("turn-label").textContent,turn);
    assert.equal(el("wind-label").textContent,"Gió ngang: "+text);
    for(const kind of ["turn","wind"]){
      const node=el(kind+"-glyph"), label=el(kind+"-label");
      assert.equal(node.alt,"");
      assert.equal(node.nextElementSibling,label);
      assert.equal(label.hidden,false);
      assert.equal(label.closest('[aria-hidden="true"]'),null);
    }
  }
  function clean(m){
    assert.equal(el("mode-"+m).getAttribute("aria-pressed"),"true");
    assert.equal(cue().length,0);assert.equal(projectile(),null);
    assert.deepEqual(hp(),["100/100","100/100"]);
    assert.equal(el("fire").disabled,false);
    assert.equal(arena.querySelector('[data-aim-path="past"]'),null);
  }

  try {
    if(origin==="local")mode(origin);
    for(let i=0;i<warm;i++){
      aim(45,1);el("fire").click();tick(1);tick(720);tick(1);tick(terrainLife);
    }
    assert.deepEqual(hp(),["100/100","100/100"]);
    aim(44,65);el("fire").click();tick(1);tick(320);
    const previous = hud(), running=projectile();
    const [stale] = frames.values();
    assert.equal(typeof stale,"function");
    check(name+" signed wind remains literal and canonical while flight waits",()=>{
      placards("wait",priorWind,"ĐẠN ĐANG BAY");
      assert.ok(running);assert.equal(el("fire").disabled,true);
      assert.equal(cue().length,0);
    });

    reduced=flip;
    mode(origin);
    check(name+" same-mode click leaves busy artwork and pending flight intact",()=>{
      assert.equal(el("mode-"+origin).getAttribute("aria-pressed"),"true");
      placards("wait",priorWind,"ĐẠN ĐANG BAY");
      assert.equal(projectile(),running);
      assert.deepEqual([...frames.values()],[stale]);
      assert.deepEqual(hud(),previous);
    });

    mode(target);
    check(name+" opposite mode replaces old wait/wind with canonical calm and ready immediately",()=>{
      clean(target);
      placards("a",0,target==="local"?"LƯỢT 1 · ĐỘI LÁ":"LẦN BẮN 1 · LUYỆN");
      assert.equal(d.activeElement,arena);
      assert.deepEqual(hp(),["100/100","100/100"]);
    });
    tick(900); // Allow ordinary delivery of the already queued outgoing flight.
    check(name+" outgoing frame cannot revive old weather or settle into the new ready state",()=>{
      clean(target);
      placards("a",0,target==="local"?"LƯỢT 1 · ĐỘI LÁ":"LẦN BẮN 1 · LUYỆN");
      assert.equal(frames.size+timers.size,0);
    });

    aim(44,65);el("fire").click();
    if(!reduced){
      tick(1);
      placards("wait",0,"ĐẠN ĐANG BAY");
      tick(720);
    }
    const [n]=cue();
    const after = hud();
    check(name+" new hit owns its placards, impact and old callback is harmless",()=>{
      assert.equal(cue().length,1);assert.equal(n.dataset.vfx,"dong-phach");
      assert.equal(n.dataset.vfxFrame,reduced?"still":"0");
      if(reduced)assert.equal(n.getAttribute("src"),png("vfx/dong-phach-reduce-motion.png"));
      else assert.ok(n.style.backgroundImage.includes(png("vfx/dong-phach.png")));
      const expect=target==="practice"?["a",2,"LẦN BẮN 2 · LUYỆN"]:["b",0,"LƯỢT 2 · ĐỘI MÂY"];
      placards(...expect);
      assert.deepEqual(hp(),["100/100","66/100"]);
      stale(now+2000); // Explicit redelivery while the new cue still owns the display.
      assert.deepEqual(hud(),after);
      assert.equal(cue()[0],n);
      assert.equal(frames.size+timers.size,1);
      if(!reduced){tick(1);tick(aliveFor);}else tick(hold);
      assert.equal(cue().length+frames.size+timers.size,0);
      assert.deepEqual(hud(),after);
      assert.deepEqual(errors,[]);
    });
  }finally{w.close();}
}
for(const origin of ["practice","local"])for(const flip of [false,true]){
  try{run(origin,flip);}
  catch(e){console.log("FAIL setup",origin,flip,e.message);process.exitCode=1;}
}
console.log("RESULT",`${pass}/${total}`);
if(total!==20||pass!==total)process.exitCode=1;
