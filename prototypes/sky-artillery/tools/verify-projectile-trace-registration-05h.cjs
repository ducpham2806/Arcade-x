#!/usr/bin/env node
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM, ResourceLoader, VirtualConsole } = require(process.env.SKY_JSDOM || "jsdom");
const [input, source] = process.argv.slice(2);
if (!input || !source) throw new Error("usage: node verify-projectile-trace-registration-05h.cjs <offline.html> <prototype-dir>");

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
const metadata=n=>JSON.parse(asset(`vfx/${n}.json`));
const duration=n=>Object.values(metadata(n).frames).reduce((a,f)=>a+f.duration,0);
class Offline extends ResourceLoader{
  fetch(url){assert.match(url,/^data:image\/png;base64,/);return null;}
}
let pass=0,total=0;
function check(label,fn){
  total++;
  try{fn();pass++;console.log("PASS",label);}
  catch(e){console.log("FAIL",label,e.message.split("\n")[0]);}
}
function run(E,outcome,reduced) {
  const sampleAt=[0,31,145,289,507,719];
  let now=0,id=0,frames=new Map(),timers=new Map();
  const errors=[],vc=new VirtualConsole();
  vc.on("jsdomError",e=>errors.push(e.message));
  const dom=new JSDOM(html,{
    url:"file:///phao-dai-gio.html",resources:new Offline(),virtualConsole:vc,runScripts:"dangerously",pretendToBeVisual:true,
    beforeParse(w){
      w.matchMedia=q=>({matches:reduced&&q==="(prefers-reduced-motion: reduce)"});
      Object.defineProperty(w.performance,"now",{value:()=>now});
      w.requestAnimationFrame=f=>(frames.set(++id,f),id);
      w.cancelAnimationFrame=k=>frames.delete(k);
      w.setTimeout=(f,ms)=>(timers.set(++id,{f,due:now+ms}),id);
      w.clearTimeout=k=>timers.delete(k);
    }
  });
  const w=dom.window,d=w.document,el=id=>d.getElementById(id),arena=el("arena");
  const projectile=()=>arena.querySelector("[data-projectile-raster]");
  const trace=n=>arena.querySelector(`[data-aim-path="${n}"]`);
  const cue=()=>[...arena.querySelectorAll("[data-vfx]")];
  const hp=()=>[...d.querySelectorAll("[data-hp]")].map(n=>n.textContent);
  const close=(a,b,label)=>assert.ok(Math.abs(a-b)<1e-7,`${label}: ${a} != ${b}`);
  const encode=points=>points.map(([x,y])=>[x,y].map(n=>Math.round(n*100)/100).join(",")).join(" ");
  const name=`${outcome} ${reduced?"reduced":"normal"}`;
  function tick(delta){
    assert.ok(delta>=0);now+=delta;
    const batch=frames;frames=new Map();
    for(const [k,{f,due}] of [...timers])if(due<=now){timers.delete(k);f();}
    for(const f of batch.values())f(now);
  }
  function aim(angle,power){
    for(const [k,v] of Object.entries({angle,power})){
      el(k).value=String(v);el(k).dispatchEvent(new w.Event("input",{bubbles:true}));
    }
  }
  function center(node,size){
    return [parseFloat(node.style.left)*E.WIDTH/100+size/2,parseFloat(node.style.top)*E.HEIGHT/100+size/2];
  }
  function nearPoint(node,point,size,label){
    const [x,y]=center(node,size);
    close(x,point[0],label+" x");close(y,point[1],label+" y");
    assert.equal(node.style.pointerEvents,"none");
  }
  try{
    const seed=E.createMatch("practice");
    const first=E.fire(seed,{angle:44,power:65,turnNumber:seed.turnNumber});
    assert.equal(first.lastShot.outcome,"hit");
    aim(44,65);el("fire").click();
    if(!reduced){tick(1);tick(720);tick(1);tick(duration("dong-phach"));}
    else tick(metadata("dong-phach").meta.arcadeX.reduceMotion.holdMs);
    const toggle=el("path-history-toggle");
    toggle.click();
    const prior=el("recap-detail").textContent;
    const [angle,power]=outcome==="offboard"?[44,65]:[35,68];
    const second=E.fire(first,{angle,power,turnNumber:first.turnNumber});
    const points=second.lastShot.points;
    assert.equal(first.wind,2);assert.equal(second.lastShot.outcome,outcome);
    aim(angle,power);
    check(name+" first shot is visible as history while new aim is only a forecast",()=>{
      assert.equal(trace("past")?.getAttribute("points"),encode(first.lastShot.points));
      assert.equal(trace("practice")?.getAttribute("points"),encode(points));
      assert.notEqual(trace("past")?.getAttribute("points"),trace("practice")?.getAttribute("points"));
      assert.equal(toggle.getAttribute("aria-pressed"),"true");
      assert.equal(projectile(),null);
      assert.equal(arena.style.overflow,"hidden");
      assert.equal(cue().length,0);
      assert.deepEqual(hp(),["100/100","66/100"]);
    });
    el("fire").click();
    if(!reduced){
      tick(1);
      let before=0;
      for(const sample of sampleAt){
        tick(sample-before);before=sample;
        const length=Math.max(1,Math.ceil(points.length*sample/720));
        const live=points.slice(0,length),tail=live.at(-1);
        check(name+" RAF "+sample+"ms: canonical projectile center, path endpoint, and no other paths",()=>{
          const element=projectile();
          assert.ok(element,"one projectile");
          assert.equal(arena.querySelectorAll("[data-projectile-raster]").length,1);
          nearPoint(element,tail,12,"flight endpoint");
          if(length===1) assert.equal(trace("flight"),null);
          else {
            const flight=trace("flight");
            assert.equal(flight?.getAttribute("points"),encode(live));
            const dot=flight.lastElementChild;
            nearPoint(dot,tail,4,"visible current trail dot");
            const [tx,ty]=center(dot,4),[cx,cy]=center(element,12);
            close(cx,tx,"both centers x");close(cy,ty,"both centers y");
          }
          if(outcome==="offboard"&&sample===719){
            assert.ok(tail[0]>E.WIDTH,"endpoint crossed right boundary");
            assert.equal(arena.style.overflow,"hidden");
          }
          for(const kind of ["past","practice","calm","no-column"])assert.equal(trace(kind),null,kind);
          assert.equal(toggle.disabled,true);
          assert.equal(toggle.getAttribute("aria-pressed"),"true");
          assert.equal(el("forecast-reader").hidden,true);
          assert.equal(el("recap-detail").textContent,prior);
          assert.deepEqual(hp(),["100/100","66/100"]);
          if(sample>=289) assert.equal(cue().length,0,"no pre-impact cue");
        });
      }
      tick(720-before);
    }else{
      check(name+" no projectile, in-flight trace or callback is created",()=>{
        assert.equal(projectile(),null);
        assert.equal(trace("flight"),null);
        assert.equal(frames.size,0);
        assert.notEqual(el("recap-detail").textContent,prior);
      });
    }
    check(name+" settlement restores latest history and next forecast with true impact ownership",()=>{
      assert.equal(projectile(),null);
      assert.equal(trace("flight"),null);
      assert.equal(toggle.disabled,false);
      assert.equal(toggle.getAttribute("aria-pressed"),"true");
      assert.equal(trace("past")?.getAttribute("points"),encode(points));
      const forecast=E.simulateShot({player:0,angle,power,wind:second.wind,withColumn:true});
      assert.equal(trace("practice")?.getAttribute("points"),encode(forecast.points));
      assert.match(el("recap-detail").textContent,/Gió lúc bắn: → phải 2/);
      assert.match(el("turn-label").textContent,/LẦN BẮN 3/);
      assert.deepEqual(hp(),["100/100","66/100"]);
      if(outcome==="offboard"){
        assert.equal(cue().length,0);
        assert.equal(frames.size+timers.size,0);
        assert.match(el("shot-status").textContent,/ra ngoài sân/i);
      }else{
        const [fx]=cue(),m=metadata("hat-gio").meta.arcadeX;
        assert.equal(cue().length,1);
        assert.equal(fx.dataset.vfx,"hat-gio");
        assert.equal(fx.dataset.vfxFrame,reduced?"still":"0");
        if(reduced)assert.equal(fx.getAttribute("src"),png(`vfx/${m.reduceMotion.image}`));
        else assert.ok(fx.style.backgroundImage.includes(png("vfx/hat-gio.png")));
        const [x,y]=second.lastShot.impact;
        close(parseFloat(fx.style.left),(x-m.pivotPx.x*1.28)/E.WIDTH*100,"impact x");
        close(parseFloat(fx.style.top),(y-m.pivotPx.y*1.28)/E.HEIGHT*100,"impact y");
      }
      assert.deepEqual(errors,[]);
    });
  }finally{w.close();}
}
(async()=>{
  const E=await import(pathToFileURL(path.resolve(source,"engine.mjs")).href);
  for(const outcome of ["offboard","terrain"])for(const reduced of [false,true])run(E,outcome,reduced);
  console.log("RESULT",`${pass}/${total}`);
  if(pass!==total||total!==22)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
