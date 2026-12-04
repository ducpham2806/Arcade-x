#!/usr/bin/env node
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM, ResourceLoader, VirtualConsole } = require(process.env.SKY_JSDOM || "jsdom");
const [input, source] = process.argv.slice(2);
if (!input || !source) throw new Error("usage: node verify-terrain-impact-registration-11h.cjs <offline.html> <prototype-dir>");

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
const {spawnSync}=require("node:child_process");
const terrain="map/04-copper-bamboo-terrain.png";
const art=JSON.parse(asset("vfx/hat-gio.json"));
const cells=Object.values(art.frames),{pivotPx,reduceMotion}=art.meta.arcadeX;
let life=0;const ends=cells.map(f=>life+=f.duration);
const decode=spawnSync(process.env.SKY_PYTHON||"python3",["-c",`import io,sys,json
from PIL import Image
i=Image.open(io.BytesIO(sys.stdin.buffer.read()))
assert i.format=='PNG' and i.size==(240,120) and i.mode=='RGBA'
a=i.getchannel('A')
out=[]
for x in range(i.width):
    out.append(next(y for y in range(i.height) if a.getpixel((x,y)) > 0))
print(json.dumps(out))
`],{input:asset(terrain),encoding:"utf8"});
assert.equal(decode.status,0,decode.stderr||decode.error?.message);
const skyEdge=JSON.parse(decode.stdout);
class Offline extends ResourceLoader{
  fetch(url){assert.match(url,/^data:image\/png;base64,/);return null;}
}
let total=0,passed=0,maxRasterGap=0;
function check(label,fn){
  total++;
  try{fn();passed++;console.log("PASS",label);}
  catch(e){console.log("FAIL",label,e.message.split("\n")[0]);}
}
function run(E,reduced,fixture){
  const [kind,angle,power]=fixture;
  let now=0,id=0,frames=new Map(),timers=new Map();
  const errors=[],vc=new VirtualConsole();
  vc.on("jsdomError",e=>errors.push(e.message));
  const dom=new JSDOM(html,{
    url:"file:///phao-dai-gio.html",resources:new Offline(),virtualConsole:vc,pretendToBeVisual:true,runScripts:"dangerously",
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
  const layer=arena.querySelector('[data-map-raster="04-copper-bamboo-terrain"]');
  const active=arena.querySelector("[data-arena-dynamics]");
  const cue=()=>[...active.querySelectorAll("[data-vfx]")];
  const hp=()=>[...d.querySelectorAll("[data-hp]")].map(n=>n.textContent);
  const capture=()=>[el("turn-label").textContent,el("shot-status").textContent,...hp()];
  const near=(a,b,msg)=>assert.ok(Math.abs(a-b)<1e-7,`${msg} ${a} != ${b}`);
  function tick(ms){
    assert.ok(ms>=0);now+=ms;const q=frames;frames=new Map();
    for(const [k,{f,due}] of [...timers.entries()])if(due<=now){timers.delete(k);f();}
    for(const f of q.values())f(now);
  }
  function input(key,value){
    el(key).value=String(value);el(key).dispatchEvent(new w.Event("input",{bubbles:true}));
  }
  function inspect(age,point){
    assert.equal(cue().length,1,"one actual contact cue");
    const n=cue()[0], f=reduced?"still":ends.findIndex(end=>end>age);
    assert.equal(n.dataset.vfx,"hat-gio");
    assert.equal(n.dataset.vfxFrame,String(f));
    assert.equal(n.style.pointerEvents,"none");
    if(reduced)assert.equal(n.getAttribute("src"),png(`vfx/${reduceMotion.image}`));
    else assert.ok(n.style.backgroundImage.includes(png("vfx/hat-gio.png")));
    const scale=1.28;
    const x=parseFloat(n.style.left)*E.WIDTH/100+pivotPx.x*scale;
    const y=parseFloat(n.style.top)*E.HEIGHT/100+pivotPx.y*scale;
    near(x,point[0],"world pivot x");near(y,point[1],"world pivot y");
    near(parseFloat(n.style.width)*E.WIDTH/100,80*scale,"footprint width");
    near(parseFloat(n.style.height)*E.HEIGHT/100,80*scale,"footprint height");
    const artHeight=4*skyEdge[Math.floor(x/4)];
    const gap=Math.abs(artHeight-y);maxRasterGap=Math.max(maxRasterGap,gap);
    assert.ok(gap<=4,`visual surface ${artHeight} versus VFX pivot ${y}`);
    assert.ok(Math.abs(E.groundYAt(x)-y)<=3.1,"impact surface simulation fixture");
    return y;
  }
  try{
    assert.equal(layer.getAttribute("src"),png(terrain));
    assert.equal(layer.style.left,"0%");assert.equal(layer.style.top,"0%");
    assert.equal(layer.style.width,"100%");assert.equal(layer.style.height,"100%");
    assert.equal(active.getAttribute("aria-hidden"),"true");
    assert.ok(layer.compareDocumentPosition(active)&w.Node.DOCUMENT_POSITION_FOLLOWING);
    el("mode-local").click();
    let game=E.createMatch("local");
    for(const actor of [0,1]){
      const next=E.fire(game,{angle,power,turnNumber:game.turnNumber});
      const s=next.lastShot,[x,y]=s.impact,label=`${kind} ${reduced?"reduced":"normal"} actor ${actor}`;
      assert.equal(game.turn,actor);assert.equal(game.wind,0);assert.equal(s.outcome,"terrain");
      const expectedX=actor===0?{floor:203.479,slope:435.698,top:478.48}:{floor:756.521,slope:524.302,top:481.52};
      near(x,expectedX[kind],"correct side/surface fixture");
      assert.ok(kind==="floor"?y>400:kind==="slope"?y>350&&y<390:y<345);
      input("angle",angle);input("power",power);assert.equal(el("fire").disabled,false);el("fire").click();
      if(!reduced){tick(1);tick(720);tick(1);}
      const done=capture();
      check(label+" authored terrain silhouette and runtime pivot agree at settlement",()=>{
        assert.equal(arena.querySelector("[data-projectile-raster]"),null);
        inspect(0,s.impact);
        assert.match(done[1],kind==="floor"?/chạm sàn/i:/chạm gò giữa/i);
        assert.match(done[0],actor===0?/LƯỢT 2 · ĐỘI MÂY/:/LƯỢT 3 · ĐỘI LÁ/);
        assert.deepEqual(hp(),["100/100","100/100"]);
      });
      const deadline=reduced?reduceMotion.holdMs:life;
      let before=0;const errorsAt=[];
      for(const age of reduced?[81,deadline-1]:[66,401,deadline-1]){
        tick(age-before);before=age;
        try{inspect(age,s.impact);assert.deepEqual(capture(),done);}
        catch(e){errorsAt.push(age+": "+e.message.split("\n")[0]);}
      }
      tick(1);
      check(label+" sampled cells stay on that contact until their original expiry",()=>{
        assert.deepEqual(errorsAt,[]);
        assert.equal(cue().length+frames.size+timers.size,0);
        assert.deepEqual(capture(),done);
        assert.deepEqual(errors,[]);
      });
      game=next;
    }
  }finally{w.close();}
}
(async()=>{
  const E=await import(pathToFileURL(path.resolve(source,"engine.mjs")).href);
  for(const fixture of [["floor",45,1],["slope",30,47],["top",30,56]])for(const reduced of [false,true])run(E,reduced,fixture);
  console.log("INFO maximum authored silhouette distance",maxRasterGap.toFixed(3),"world units");
  console.log("RESULT",`${passed}/${total}`);
  if(passed!==total||total!==24)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
