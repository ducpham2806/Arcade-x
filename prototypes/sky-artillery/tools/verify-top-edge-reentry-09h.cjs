#!/usr/bin/env node
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM, ResourceLoader, VirtualConsole } = require(process.env.SKY_JSDOM || "jsdom");
const [input, source] = process.argv.slice(2);
if (!input || !source) throw new Error("usage: node verify-top-edge-reentry-09h.cjs <offline.html> <prototype-dir>");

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
const metadata=JSON.parse(asset("vfx/hat-gio.json"));
const life=Object.values(metadata.frames).reduce((n,f)=>n+f.duration,0);
const {pivotPx,reduceMotion}=metadata.meta.arcadeX;
class Offline extends ResourceLoader{
  fetch(url){assert.match(url,/^data:image\/png;base64,/);return null;}
}
let total=0,pass=0;
function check(label,fn){
  total++;
  try{fn();pass++;console.log("PASS",label);}
  catch(e){console.log("FAIL",label,e.message.split("\n")[0]);}
}
function run(E,reduced){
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
  const w=dom.window,d=w.document,el=k=>d.getElementById(k),arena=el("arena");
  const q=s=>arena.querySelector(s),cue=()=>[...arena.querySelectorAll("[data-vfx]")];
  const hp=()=>[...d.querySelectorAll("[data-hp]")].map(n=>n.textContent);
  const center=(n,size)=>[parseFloat(n.style.left)*E.WIDTH/100+size/2,parseFloat(n.style.top)*E.HEIGHT/100+size/2];
  const near=(a,b,msg)=>assert.ok(Math.abs(a-b)<1e-7,msg+`: ${a} != ${b}`);
  const encode=p=>p.map(([x,y])=>[x,y].map(v=>Math.round(v*100)/100).join(",")).join(" ");
  function tick(ms){
    assert.ok(ms>=0);now+=ms;const old=frames;frames=new Map();
    for(const [k,{f,due}] of [...timers.entries()])if(due<=now){timers.delete(k);f();}
    for(const f of old.values())f(now);
  }
  function aim(angle,power){
    for(const [k,v] of Object.entries({angle,power})){
      el(k).value=String(v);el(k).dispatchEvent(new w.Event("input",{bubbles:true}));
    }
  }
  function clean(){
    assert.equal(q("[data-projectile-raster]"),null);
    assert.equal(cue().length+frames.size+timers.size,0);
    assert.deepEqual(errors,[]);
  }
  try{
    el("mode-local").click();
    let game=E.createMatch("local");
    for(const actor of [0,1]){
      const label=`${reduced?"reduced":"normal"} actor ${actor}`;
      assert.equal(game.turn,actor);assert.equal(game.wind,0);
      const next=E.fire(game,{angle:75,power:100,turnNumber:game.turnNumber});
      assert.equal(next.lastShot.outcome,"terrain");
      const points=next.lastShot.points;
      const outside=points.findIndex(([,y])=>y< -12);
      const deepest=points.reduce((i,point,j)=>point[1]<points[i][1]?j:i,0);
      const insideAgain=points.findIndex(([,y],i)=>i>deepest&&y>12);
      assert.ok(outside>2&&deepest>outside&&insideAgain>deepest);
      assert.equal(points[deepest][1],-151.966);
      assert.ok(points[deepest][1]>-E.HEIGHT, "within engine's buffer above visible arena");
      assert.ok(next.lastShot.impact[0]*(actor?-1:1)>(E.WIDTH/2)*(actor?-1:1));
      aim(75,100);
      assert.equal(el("fire").disabled,false);
      el("fire").click();
      if(!reduced){
        tick(1);
        let last=0;
        for(const [phase,pointIndex] of [["approach",outside-3],["above",outside],["apex",deepest],["re-entry",insideAgain],["before landing",points.length-2]]){
          const age=Math.floor(pointIndex*720/points.length)+1;
          assert.equal(Math.ceil(points.length*age/720)-1,pointIndex);
          tick(age-last);last=age;
          check(label+" "+phase+" continues the same motion without impact or turn advance",()=>{
            const p=q("[data-projectile-raster]"), trail=q('[data-aim-path="flight"]');
            assert.ok(p&&trail);
            assert.equal(arena.style.overflow,"hidden");
            assert.equal(p.style.pointerEvents,"none");
            assert.equal(trail.getAttribute("points"),encode(points.slice(0,pointIndex+1)));
            assert.deepEqual(hp(),["100/100","100/100"]);
            assert.equal(el("turn-label").textContent,"ĐẠN ĐANG BAY");
            assert.equal(el("fire").disabled,true);
            const launchFrames=Object.values(metadata.frames).slice(0,4);
            let edge=0;
            const launch=launchFrames.findIndex(({duration})=>age<(edge+=duration));
            if(launch<0)assert.equal(cue().length,0);
            else {
              assert.equal(cue().length,1,"only the authored small muzzle cue, no impact");
              const [n]=cue(),[x,y]=points[0];
              assert.equal(n.dataset.vfx,"hat-gio");
              assert.equal(n.dataset.vfxFrame,String(launch));
              near(parseFloat(n.style.left),(x-pivotPx.x*.62)/E.WIDTH*100,"muzzle x");
              near(parseFloat(n.style.top),(y-pivotPx.y*.62)/E.HEIGHT*100,"muzzle y");
            }
            const [x,y]=center(p,12),[ex,ey]=points[pointIndex];
            near(x,ex,"projectile x");near(y,ey,"projectile y");
            if(phase==="above"||phase==="apex")assert.ok(y+6<0,"render declaration clips the entire marker above board");
            if(phase==="re-entry")assert.ok(y-6>0,"marker geometry fully within board after return");
            const [tx,ty]=center(trail.lastElementChild,4);
            near(tx,x,"last trail dot x");near(ty,y,"last trail dot y");
          });
        }
        tick(720-last);
      }else{
        check(label+" bypasses flight but uses same settled trajectory and one timer",()=>{
          assert.equal(q("[data-projectile-raster]"),null);
          assert.equal(q('[data-aim-path="flight"]')?.getAttribute("points"),encode(points));
          assert.equal(frames.size,0);
          assert.deepEqual([...timers.values()].map(t=>t.due-now),[reduceMotion.holdMs]);
        });
      }
      check(label+" only terrain at the real landing produces an authored cue and changes turn once",()=>{
        assert.equal(q("[data-projectile-raster]"),null);
        assert.equal(cue().length,1);
        const [n]=cue();
        assert.equal(n.dataset.vfx,"hat-gio");
        assert.equal(n.dataset.vfxFrame,reduced?"still":"0");
        if(reduced)assert.equal(n.getAttribute("src"),png(`vfx/${reduceMotion.image}`));
        else assert.ok(n.style.backgroundImage.includes(png("vfx/hat-gio.png")));
        const [x,y]=next.lastShot.impact;
        near(parseFloat(n.style.left),(x-pivotPx.x*1.28)/E.WIDTH*100,"landing x");
        near(parseFloat(n.style.top),(y-pivotPx.y*1.28)/E.HEIGHT*100,"landing y");
        assert.deepEqual(hp(),["100/100","100/100"]);
        assert.match(el("shot-status").textContent,/chạm sàn/i);
        assert.match(el("turn-label").textContent,actor===0?/LƯỢT 2 · ĐỘI MÂY/:/LƯỢT 3 · ĐỘI LÁ/);
        if(!reduced){tick(1);tick(life);}else tick(reduceMotion.holdMs);
        clean();
      });
      game=next;
    }
  }finally{w.close();}
}
(async()=>{
  const E=await import(pathToFileURL(path.resolve(source,"engine.mjs")).href);
  for(const reduced of [false,true])run(E,reduced);
  console.log("RESULT",`${pass}/${total}`);
  if(pass!==total||total!==16)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
