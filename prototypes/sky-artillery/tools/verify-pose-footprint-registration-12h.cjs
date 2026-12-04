#!/usr/bin/env node
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM, ResourceLoader, VirtualConsole } = require(process.env.SKY_JSDOM || "jsdom");
const [input, source] = process.argv.slice(2);
if (!input || !source) throw new Error("usage: node verify-pose-footprint-registration-12h.cjs <offline.html> <prototype-dir>");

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

const {spawnSync}=require("node:child_process");
const track="map/04-copper-bamboo-terrain.png";
const files=["la","la-rang-dong","may"].flatMap(s=>["idle","anticipation","recoil"].map(p=>`characters/${s}/${p}.png`));
const alpha=spawnSync(process.env.SKY_PYTHON||"python3",["-c",`import sys,io,json,base64
from PIL import Image
m=json.load(sys.stdin)
out={}
for key,b64 in m.items():
    i=Image.open(io.BytesIO(base64.b64decode(b64)))
    assert i.mode=='RGBA' and i.format=='PNG'
    a=i.getchannel('A')
    if key.startswith('map/'):
        assert i.size==(240,120)
        out[key]=[next(y for y in range(i.height) if a.getpixel((x,y))>0) for x in range(i.width)]
    else:
        assert i.size==(64,64)
        x0,y0,x1,y1=a.getbbox()
        out[key]={'edge':y1,'feet':[x for x in range(i.width) if a.getpixel((x,y1-1))>0]}
print(json.dumps(out))
`],{input:JSON.stringify(Object.fromEntries([track,...files].map(k=>[k,asset(k).toString("base64")]))),encoding:"utf8"});
assert.equal(alpha.status,0,alpha.stderr||alpha.error?.message);
const sourcePixels=JSON.parse(alpha.stdout);
const feetMask=[...Array.from({length:11},(_,i)=>i+21),...Array.from({length:11},(_,i)=>i+34)];
let total=0,pass=0;
function check(label,fn){
  total++;
  try{fn();pass++;console.log("PASS",label);}
  catch(e){console.log("FAIL",label,e.message.split("\n")[0]);}
}
for(const f of files)check(f+" canonical opaque feet and transparent bottom margin",()=>{
  assert.equal(sourcePixels[f].edge,56);
  assert.deepEqual(sourcePixels[f].feet,feetMask);
});
function run(alt,reduced){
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
  const stamp=`${alt?"Rạng Đông":"Lá gốc"} ${reduced?"reduced":"normal"}`;
  const hp=()=>[...d.querySelectorAll("[data-hp]")].map(n=>n.textContent);
  const at=i=>arena.querySelector(`[data-player="${i}"]`);
  const near=(a,b,msg)=>assert.ok(Math.abs(a-b)<1e-7,`${msg} ${a} != ${b}`);
  function tick(ms){
    assert.ok(ms>=0);now+=ms;const q=frames;frames=new Map();
    for(const [k,{f,due}] of [...timers.entries()])if(due<=now){timers.delete(k);f();}
    for(const f of q.values())f(now);
  }
  function input(k,v,type="input"){
    el(k).value=String(v);el(k).dispatchEvent(new w.Event(type,{bubbles:true}));
  }
  function key(type){
    const e=new w.KeyboardEvent(type,{key:" ",code:"Space",bubbles:true,cancelable:true});
    Object.defineProperty(e,"timeStamp",{value:now});arena.dispatchEvent(e);
    assert.equal(e.defaultPrevented,true);
  }
  function register(actor,pose){
    const image=at(actor),skin=actor===1?"may":alt?"la-rang-dong":"la",filename=`characters/${skin}/${pose}.png`;
    const feet=sourcePixels[filename];
    const face=actor===0?1:-1;
    assert.equal(image.dataset.pose,pose);assert.equal(image.dataset.skin,skin);
    assert.equal(image.getAttribute("src"),png(filename));
    assert.equal(image.style.transform,`scaleX(${face})`);
    assert.equal(image.style.imageRendering,"pixelated");
    assert.equal(image.style.pointerEvents,"none");
    const width=parseFloat(image.style.width)*9.6, height=parseFloat(image.style.height)*4.8;
    near(width,96,"sprite footprint width");near(height,96,"sprite footprint height");
    const x=parseFloat(image.style.left)*9.6+width/2;
    const y=parseFloat(image.style.top)*4.8+feet.edge*height/64;
    near(x,actor===0?144:816,"live sprite center");
    assert.equal(feet.feet.length,22);
    const contacts=feet.feet.map(sourceX=>x+face*(sourceX+.5-32)*width/64).sort((a,b)=>a-b);
    for(const worldX of contacts){
      const ground=4*sourcePixels[track][Math.floor(worldX/4)];
      near(ground,400,"authored support row");
      near(y,ground,"actual decoded opaque foot edge");
    }
    assert.equal(image.dataset.feetY,"400");
    return contacts;
  }
  try{
    assert.equal(layer.getAttribute("src"),png(track));
    assert.equal(layer.style.width,"100%");assert.equal(layer.style.height,"100%");
    el("mode-local").click();
    if(alt)input("skin-select","rang-dong","change");
    for(const actor of [0,1]){
      const label=stamp+" actor "+actor;
      const ground=[];let before=hp();
      check(label+" idle pose and actual deck contact rows agree",()=>{
        ground[0]=register(0,"idle");ground[1]=register(1,"idle");
        assert.equal(frames.size+timers.size,0);
      });
      input("angle",44);arena.focus();key("keydown");tick(776);
      assert.equal(el("power").value,"65");
      check(label+" taking aim does not shift either boot contact mask",()=>{
        assert.deepEqual(register(actor,reduced?"idle":"anticipation"),ground[actor]);
        assert.deepEqual(register(1-actor,"idle"),ground[1-actor]);
        assert.deepEqual(hp(),before);
        assert.equal(arena.querySelector("[data-projectile-raster]"),null);
      });
      key("keyup");
      if(!reduced)tick(1);else tick(0);
      check(label+" both feet remain registered as the shot releases / recoil draws",()=>{
        assert.deepEqual(register(actor,reduced?"idle":"recoil"),ground[actor]);
        assert.deepEqual(register(1-actor,"idle"),ground[1-actor]);
        assert.equal(Boolean(arena.querySelector("[data-projectile-raster]")),!reduced);
        if(!reduced)assert.deepEqual(hp(),before);
      });
      if(!reduced){tick(720);tick(1);}
      check(label+" settled shot hands off round with same contact and canonical hit",()=>{
        assert.deepEqual(register(0,"idle"),ground[0]);assert.deepEqual(register(1,"idle"),ground[1]);
        assert.deepEqual(hp(),actor===0?["100/100","66/100"]:["66/100","66/100"]);
        assert.match(el("turn-label").textContent,actor===0?/LƯỢT 2 · ĐỘI MÂY/:/LƯỢT 3 · ĐỘI LÁ/);
        const fx=arena.querySelector("[data-vfx]");
        assert.equal(fx?.dataset.vfx,"dong-phach");
        if(reduced)assert.equal(fx.getAttribute("src"),png("vfx/dong-phach-reduce-motion.png"));
        else assert.ok(fx.style.backgroundImage.includes(png("vfx/dong-phach.png")));
      });
      tick(reduced?hold:aliveFor);assert.deepEqual(errors,[]);
    }
  }finally{w.close();}
}
for(const alt of [false,true])for(const reduced of [false,true]){
  try{run(alt,reduced);}
  catch(e){console.error("FAIL setup",alt,reduced,e.message);process.exitCode=1;}
}
console.log("RESULT",`${pass}/${total}`);
if(pass!==total||total!==41)process.exitCode=1;
