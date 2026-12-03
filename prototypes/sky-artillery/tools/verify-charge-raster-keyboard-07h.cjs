#!/usr/bin/env node
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM, ResourceLoader, VirtualConsole } = require(process.env.SKY_JSDOM || "jsdom");
const [input, source] = process.argv.slice(2);
if (!input || !source) throw new Error("usage: node verify-charge-raster-keyboard-07h.cjs <offline.html> <prototype-dir>");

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
const terrainLife=Object.values(terrain.frames).reduce((sum,f)=>sum+f.duration,0);
let total=0,pass=0;
function check(label,fn){
  total++;
  try{fn();pass++;console.log("PASS",label);}
  catch(e){console.log("FAIL",label,e.message.split("\n")[0]);}
}
function run(mode,reduced){
  const name=`${mode} ${reduced?"reduced":"normal"}`,actor=mode==="practice"?0:1;
  let now=0,id=0,frames=new Map(),timers=new Map();
  const errors=[],vc=new VirtualConsole();
  vc.on("jsdomError",e=>errors.push(e.message));
  const dom=new JSDOM(html,{
    url:"file:///phao-dai-gio.html",resources:new Offline(),runScripts:"dangerously",pretendToBeVisual:true,virtualConsole:vc,
    beforeParse(w){
      w.matchMedia=q=>({matches:reduced&&q==="(prefers-reduced-motion: reduce)"});
      Object.defineProperty(w.performance,"now",{value:()=>now});
      w.requestAnimationFrame=f=>(frames.set(++id,f),id);
      w.cancelAnimationFrame=k=>frames.delete(k);
      w.setTimeout=(f,ms)=>(timers.set(++id,{f,due:now+ms}),id);
      w.clearTimeout=k=>timers.delete(k);
    }
  });
  const w=dom.window,d=w.document,el=k=>d.getElementById(k),arena=el("arena"),track=el("charge-track"),fill=el("charge-fill");
  const hp=()=>[...d.querySelectorAll("[data-hp]")].map(n=>n.textContent);
  const fx=()=>[...arena.querySelectorAll("[data-vfx]")];
  const projectile=()=>arena.querySelector("[data-projectile-raster]");
  const rules=[...d.styleSheets].flatMap(sh=>[...sh.cssRules]);
  const rule=(sel,property,filter)=>rules.filter(r=>r.selectorText===sel).map(r=>r.style.getPropertyValue(property)).filter(v=>v.includes(filter));
  const baseSelector="#charge-fill",activeSelector="#charge-track[data-active=true] #charge-fill";
  const baseWindow=rule(baseSelector,"background",png("ui/power-fill.png"));
  const activeWindow=rule(activeSelector,"background",png("ui/power-threshold.png"));
  function tick(ms){
    now+=ms;const q=frames;frames=new Map();
    for(const [k,{f,due}] of [...timers])if(due<=now){timers.delete(k);f();}
    for(const f of q.values())f(now);
  }
  function key(type,key=" ",repeat=false){
    const event=new w.KeyboardEvent(type,{key,code:key===" "?"Space":"Escape",repeat,bubbles:true,cancelable:true});
    Object.defineProperty(event,"timeStamp",{value:now});arena.dispatchEvent(event);
  }
  function input(k,v,type="input"){el(k).value=String(v);el(k).dispatchEvent(new w.Event(type,{bubbles:true}));}
  function pose(i,state){
    const sprite=arena.querySelector(`[data-player="${i}"]`),skin=i===0?"la-rang-dong":"may";
    assert.equal(sprite.dataset.pose,state);
    assert.equal(sprite.getAttribute("src"),png(`characters/${skin}/${state}.png`));
  }
  function reading(power,armed){
    assert.equal(track.style.getPropertyValue("--fill"),power+"%","CSS fill synchronizes with real power");
    assert.equal(el("power").value,String(power));
    assert.equal(el("power").getAttribute("aria-valuetext"),power+" phần trăm");
    assert.equal(el("charge-reading").textContent,power+"%");
    assert.equal(el("power-value").textContent,power+"%");
    assert.equal(track.dataset.active,String(armed));
    assert.equal(fill.matches(activeSelector),armed);
  }
  function noShot(start){
    assert.deepEqual(hp(),["100/100","100/100"]);
    assert.equal(el("turn-label").textContent,start);
    assert.equal(projectile(),null);assert.equal(fx().length,0);
  }
  try{
    input("skin-select","rang-dong","change");
    if(mode==="local"){
      el("mode-local").click();input("power",1);el("fire").click();
      if(!reduced){tick(1);tick(720);tick(1);tick(terrainLife);}else tick(hold);
    }
    input("angle",45);input("power",57);arena.focus();
    const start=el("turn-label").textContent;
    assert.match(start,actor===0?/LẦN BẮN 1/:/LƯỢT 2 · ĐỘI MÂY/);
    check(name+" packed CSS uses all three canonical PNGs and fill property, label is separate",()=>{
      assert.equal(baseWindow.length,1);assert.equal(activeWindow.length,1);
      assert.equal(rule("#charge-track::before","background",png("ui/power-track.png")).length,1);
      assert.equal(rule(baseSelector,"width","var(--fill)").length,1);
      assert.equal(rule(".charge-knob","left","var(--fill)").length,1);
      assert.equal(track.getAttribute("aria-hidden"),"true");
      assert.equal(el("charge-reading").getAttribute("aria-live"),"off");
      assert.equal(el("charge-reading").closest('[aria-hidden="true"]'),null);
      reading(57,false);noShot(start);
    });

    key("keydown");
    const errorsAt=[];
    let prev=0,lastPower=0;
    for(const age of [0,119,120,361,601,903,1199,1200,1900]){
      tick(age-prev);prev=age;
      const expected=1+Math.round(99*Math.min(1200,age)/1200);
      try{
        reading(expected,true);assert.ok(expected>=lastPower);lastPower=expected;
        noShot(start);pose(actor,reduced?"idle":"anticipation");pose(1-actor,"idle");
      }catch(e){errorsAt.push(age+": "+e.message.split("\n")[0]);}
    }
    check(name+" armed power fill and native label advance together, clamp to 100 without firing",()=>{
      assert.deepEqual(errorsAt,[]);
      assert.equal(frames.size+timers.size,0);
      key("keydown"," ",true);reading(100,true);noShot(start);
    });
    key("keydown","Escape");key("keyup");
    check(name+" Esc at full charge restores stored 57% and clears threshold, pose and VFX",()=>{
      reading(57,false);noShot(start);pose(0,"idle");pose(1,"idle");
      assert.equal(el("fire").disabled,false);
      assert.match(el("charge-status").textContent,/hủy canh lực.*chưa bắn/i);
    });

    key("keydown");tick(119);key("keyup");tick(1);
    check(name+" at 119ms cancel matches stored fill; no projectile, pose or VFX",()=>{
      reading(57,false);noShot(start);pose(0,"idle");pose(1,"idle");
      assert.equal(frames.size+timers.size,0);
    });

    key("keydown");tick(120);
    check(name+" at 120ms previews 11% with the active pattern; not fired yet",()=>{
      reading(11,true);noShot(start);pose(actor,reduced?"idle":"anticipation");
    });
    key("keyup");
    check(name+" at 120ms release commits exactly one 11% terrain shot in base pattern",()=>{
      if(!reduced){
        tick(1);reading(11,false);
        assert.equal(track.dataset.blocked,"true");
        assert.equal(fx()[0]?.dataset.vfx,"hat-gio");
        assert.equal(fx()[0]?.dataset.vfxFrame,"0");
        assert.ok(projectile());tick(720);
      }else{
        assert.equal(projectile(),null);assert.equal(fx()[0]?.dataset.vfxFrame,"still");
        assert.equal(fx()[0]?.getAttribute("src"),png("vfx/hat-gio-reduce-motion.png"));
      }
      assert.match(el("turn-label").textContent,actor===0?/LẦN BẮN 2/:/LƯỢT 3 · ĐỘI LÁ/);
      assert.match(el("shot-status").textContent,/chạm sàn/i);
      if(actor===0){reading(11,false);assert.match(el("recap-detail").textContent,/Lực 11%/);}
      else reading(1,false); // Lá's untouched value after the fixture handoff.
      assert.deepEqual(hp(),["100/100","100/100"]);
      key("keyup");
      if(!reduced){tick(1);tick(terrainLife);}else tick(hold);
      assert.equal(fx().length+frames.size+timers.size,0);
      assert.deepEqual(errors,[]);
    });
  }finally{w.close();}
}
for(const mode of ["practice","local"])for(const reduced of [false,true]){
  try{run(mode,reduced);}
  catch(e){console.log("FAIL setup",mode,reduced,e.message);process.exitCode=1;}
}
console.log("RESULT",`${pass}/${total}`);
if(total!==24||pass!==total)process.exitCode=1;
