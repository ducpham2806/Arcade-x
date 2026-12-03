#!/usr/bin/env node
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM, ResourceLoader, VirtualConsole } = require(process.env.SKY_JSDOM || "jsdom");
const [input, source] = process.argv.slice(2);
if (!input || !source) throw new Error("usage: node verify-recoil-muzzle-independent-04h.cjs <offline.html> <prototype-dir>");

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
const { pathToFileURL } = require("node:url");
const timing = (name) => JSON.parse(asset(`vfx/${name}.json`));
const atlas = timing("hat-gio");
const tags = atlas.meta.frameTags.find(x => x.name==="draw-in");
assert.deepEqual([tags.from,tags.to],[0,3]);
const mframes = Object.values(atlas.frames).slice(tags.from,tags.to+1);
let muzzleEnd = 0;
const limits = mframes.map(x=>muzzleEnd+=x.duration);
assert.equal(muzzleEnd,225);
class Offline extends ResourceLoader {
  fetch(url) { assert.match(url,/^data:image\/png;base64,/);return null;}
}
let total=0, passed=0;
function check(label,fn){
  total++;
  try{fn();passed++;console.log("PASS",label);}
  catch(error){console.log("FAIL",label,error.message.split("\n")[0]);}
}
function run(E,reduced){
  let now=0,id=0,frames=new Map(),timers=new Map();
  const errors=[],vc=new VirtualConsole();
  vc.on("jsdomError",e=>errors.push(e.message));
  const dom=new JSDOM(html,{
    url:"file:///phao-dai-gio.html",pretendToBeVisual:true,runScripts:"dangerously",resources:new Offline(),virtualConsole:vc,
    beforeParse(w){
      w.matchMedia=q=>({matches:reduced&&q==="(prefers-reduced-motion: reduce)"});
      Object.defineProperty(w.performance,"now",{value:()=>now});
      w.requestAnimationFrame=f=>(frames.set(++id,f),id);
      w.cancelAnimationFrame=k=>frames.delete(k);
      w.setTimeout=(f,ms)=>(timers.set(++id,{f,due:now+ms}),id);
      w.clearTimeout=k=>timers.delete(k);
    }
  });
  const w=dom.window,d=w.document,el=k=>d.getElementById(k),arena=el("arena");
  const player=k=>arena.querySelector(`[data-player="${k}"]`);
  const effects=()=>[...arena.querySelectorAll("[data-vfx]")];
  const hp=()=>[...d.querySelectorAll("[data-hp]")].map(e=>Number(e.textContent.split("/")[0]));
  function tick(ms) {
    assert.ok(ms>=0);now+=ms;const f=frames;frames=new Map();
    for(const [key,{f,due}] of [...timers.entries()]) if(due<=now){timers.delete(key);f();}
    for(const fn of f.values())fn(now);
  }
  function input(key,val,type="input"){el(key).value=String(val);el(key).dispatchEvent(new w.Event(type,{bubbles:true}));}
  function key(type){
    const e=new w.KeyboardEvent(type,{key:" ",code:"Space",bubbles:true,cancelable:true});
    Object.defineProperty(e,"timeStamp",{value:now});arena.dispatchEvent(e);
    assert.equal(e.defaultPrevented,true);
  }
  function pose(p,state){
    const box=player(p),skin=p===0?"la-rang-dong":"may";
    assert.equal(box.dataset.pose,state,`actor ${p} pose at ${now}`);
    assert.equal(box.getAttribute("src"),png(`characters/${skin}/${state}.png`));
    assert.equal(box.style.transform,`scaleX(${p===0?1:-1})`);
  }
  function cue(name,index,[x,y],scale){
    assert.equal(effects().length,1);
    const [n]=effects(),m=timing(name),{x:px,y:py}=m.meta.arcadeX.pivotPx;
    assert.equal(n.dataset.vfx,name);
    assert.equal(n.dataset.vfxFrame,String(index));
    assert.equal(n.style.pointerEvents,"none");
    if(index==="still") assert.equal(n.getAttribute("src"),png(`vfx/${m.meta.arcadeX.reduceMotion.image}`));
    else {
      assert.ok(n.style.backgroundImage.includes(png(`vfx/${m.meta.image}`)));
      const f=Object.values(m.frames)[index].frame;
      const [u,v]=n.style.backgroundPosition.split(" ").map(parseFloat);
      assert.ok(Math.abs(u-f.x/(m.meta.size.w-f.w)*100)<1e-7);
      assert.ok(Math.abs(v-f.y/(m.meta.size.h-f.h)*100)<1e-7);
    }
    assert.ok(Math.abs(parseFloat(n.style.left)-(x-px*scale)/E.WIDTH*100)<1e-7);
    assert.ok(Math.abs(parseFloat(n.style.top)-(y-py*scale)/E.HEIGHT*100)<1e-7);
  }

  try{
    el("mode-local").click();input("skin-select","rang-dong","change");
    let game=E.createMatch("local");
    for(const [actor,angle,power] of [[0,44,65],[1,15,30]]){
      const prefix=`${reduced?"reduced":"normal"} actor ${actor}`;
      const next=E.fire(game,{angle,power,turnNumber:game.turnNumber});
      const shot=next.lastShot,cueName=shot.outcome==="hit"?"dong-phach":"hat-gio";
      const recoilEnd=Math.floor(19*720/shot.points.length)+1;
      assert.equal(recoilEnd,actor===0?133:428);
      assert.equal(shot.outcome,actor===0?"hit":"terrain");
      input("angle",angle);arena.focus();key("keydown");
      tick(Math.round((power-1)*1200/99));
      check(prefix+" own hold binds canonical anticipation, no effects or damage",()=>{
        pose(actor,reduced?"idle":"anticipation");pose(1-actor,"idle");
        assert.equal(el("power").value,String(power));assert.equal(el("charge-track").dataset.active,"true");
        assert.deepEqual(hp(),game.players.map(p=>p.hp));
        assert.equal(effects().length,0);
      });
      key("keyup");
      if(!reduced){
        tick(1);
        const points=new Set([0,recoilEnd-1,recoilEnd,719,...limits.flatMap(t=>[t-1,t])]);
        let last=0;
        const poseErrors=[],effectErrors=[];
        for(const at of [...points].sort((a,b)=>a-b)){
          tick(at-last);last=at;
          try{
            pose(actor,at<recoilEnd?"recoil":"idle");pose(1-actor,"idle");
            assert.ok(arena.querySelector("[data-projectile-raster]"));
            assert.deepEqual(hp(),game.players.map(p=>p.hp));
          }catch(e){poseErrors.push(at+": "+e.message.split("\n")[0]);}
          try{
            const index=limits.findIndex(end=>end>at);
            if(index<0)assert.equal(effects().length,0,"muzzle cannot outlive its authored window");
            else cue("hat-gio",index,shot.points[0],.62);
          }catch(e){effectErrors.push(at+": "+e.message.split("\n")[0]);}
        }
        check(prefix+" exact recoil boundary independently follows projectile progress",()=>assert.deepEqual(poseErrors,[]));
        check(prefix+" all four muzzle cells match authored timing, position and owner",()=>assert.deepEqual(effectErrors,[]));
        tick(720-last);
      } else {
        check(prefix+" original still uses no projectile motion or recoil",()=>{
          tick(0); // Drain the previously queued key-hold callback; it must not requeue.
          pose(0,"idle");pose(1,"idle");
          assert.equal(arena.querySelector("[data-projectile-raster]"),null);
          assert.equal(frames.size,0);
          cue(cueName,"still",shot.impact,1.28);
        });
        check(prefix+" reduced raster lasts 160 ms with no animation callbacks",()=>{
          const hold=timing(cueName).meta.arcadeX.reduceMotion.holdMs;
          assert.equal(hold,160);
          assert.deepEqual([...timers.values()].map(({due})=>due-now),[hold]);
          tick(hold-1);cue(cueName,"still",shot.impact,1.28);
        });
      }
      check(prefix+" settle and expiry retain one hit or terrain and pass the correct turn",()=>{
        cue(cueName,reduced?"still":0,shot.impact,1.28);
        pose(0,"idle");pose(1,"idle");
        assert.deepEqual(hp(),next.players.map(p=>p.hp));
        assert.match(el("turn-label").textContent,actor===0?/LƯỢT 2 · ĐỘI MÂY/:/LƯỢT 3 · ĐỘI LÁ/);
        if(!reduced){tick(1);tick(Object.values(timing(cueName).frames).reduce((sum,f)=>sum+f.duration,0));}
        else tick(1);
        assert.equal(effects().length + frames.size + timers.size,0);
        assert.deepEqual(hp(),next.players.map(p=>p.hp));
        assert.deepEqual(errors,[]);
      });
      game=next;
    }
  }finally{w.close();}
}
(async()=>{
  const E=await import(pathToFileURL(path.resolve(source,"engine.mjs")).href);
  for(const reduced of [false,true])run(E,reduced);
  console.log("RESULT",`${passed}/${total}`);
  if(total!==16||passed!==total)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
