#!/usr/bin/env node
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM, ResourceLoader, VirtualConsole } = require(process.env.SKY_JSDOM || "jsdom");
const [input, source] = process.argv.slice(2);
if (!input || !source) throw new Error("usage: node verify-expired-impact-motion-flip-03h.cjs <offline.html> <prototype-dir>");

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

const { spawnSync } = require("node:child_process");
const kinds = [["hat-gio", 1, "Chạm sàn", "100/100"], ["dong-phach", 65, "Trúng bia", "66/100"]];
class Offline extends ResourceLoader {
  fetch(url) { assert.match(url, /^data:image\/png;base64,/, "offline resources only"); return null; }
}
function assets(name) {
  const meta = JSON.parse(asset(`vfx/${name}.json`));
  const frames = Object.values(meta.frames);
  const still = meta.meta.arcadeX.reduceMotion;
  assert.equal(still.holdMs,160);
  assert.equal(frames.length,14);
  return { meta, frames, still, life:frames.reduce((total,f)=>total+f.duration,0) };
}
function alphaContract(name) {
  const {meta,frames,still}=assets(name);
  const script=`import json,io,sys,base64
from PIL import Image
data=json.load(sys.stdin)
def image(payload):
    i=Image.open(io.BytesIO(base64.b64decode(payload)))
    assert i.format == 'PNG' and i.mode == 'RGBA'
    return i
atlas,still=map(image,data['png'])
assert atlas.size == tuple(data['size'])
for i, f in enumerate(data['cells']):
    x,y,w,h=[f[k] for k in ('x','y','w','h')]
    assert [w,h] == [80,80] and x+w<=atlas.width and y+h<=atlas.height
    cell=atlas.crop((x,y,x+w,y+h))
    alpha=cell.getchannel('A')
    bounds=alpha.getbbox()
    if i==len(data['cells'])-1:
        assert bounds is None, 'final cell must be fully transparent'
    else:
        assert bounds and 0<bounds[0]<bounds[2]<w and 0<bounds[1]<bounds[3]<h, 'ink reaches cell edge'
    if i==data['index']:
        assert still.size == cell.size and still.tobytes()==cell.tobytes(), 'still differs from approved atlas cell'
print('PNG alpha and still contract verified')
`;
  const out=spawnSync(process.env.SKY_PYTHON||"python3",["-c",script], {
    input:JSON.stringify({png:[asset(`vfx/${name}.png`).toString("base64"),asset(`vfx/${still.image}`).toString("base64")],
      cells:frames.map(f=>f.frame),size:[meta.meta.size.w,meta.meta.size.h],index:still.frame}),
    encoding:"utf8"
  });
  assert.equal(out.status,0,out.stderr||out.error?.message);
}

function scenario([name,power,result,targetHp], edge) {
  const {frames:cells,still,life}=assets(name);
  let reduced=edge==="initial-reduced", now=0, id=0, timers=new Map(), frames=new Map();
  const errors=[],vc=new VirtualConsole();
  vc.on("jsdomError",e=>errors.push(e.message));
  const dom=new JSDOM(html,{
    url:"file:///phao-dai-gio.html",resources:new Offline(),virtualConsole:vc,pretendToBeVisual:true,runScripts:"dangerously",
    beforeParse(w) {
      w.matchMedia=q=>({get matches(){return reduced&&q==="(prefers-reduced-motion: reduce)";}});
      Object.defineProperty(w.performance,"now",{value:()=>now});
      w.requestAnimationFrame=f=>(frames.set(++id,f),id);
      w.cancelAnimationFrame=k=>frames.delete(k);
      w.setTimeout=(f,ms)=>(timers.set(++id,{f,due:now+ms}),id);
      w.clearTimeout=k=>timers.delete(k);
    }
  });
  const w=dom.window,d=w.document,el=key=>d.getElementById(key);
  const cue=()=>[...el("arena").querySelectorAll("[data-vfx]")];
  const state=()=>[el("shot-status").textContent,el("turn-label").textContent,el("recap-detail").textContent,...[...d.querySelectorAll("[data-hp]")].map(n=>n.textContent)];
  function tick(delta){
    assert.ok(delta>=0);now+=delta;
    const q=frames;frames=new Map();
    for(const [key,{f,due}] of [...timers.entries()]) if(due<=now){timers.delete(key);f();}
    for(const f of q.values())f(now);
  }
  function impact(index){
    assert.equal(cue().length,1);
    const [n]=cue();
    assert.equal(n.dataset.vfx,name);
    assert.equal(n.dataset.vfxFrame,String(index));
    assert.equal(n.style.pointerEvents,"none");
    if(index==="still") assert.equal(n.getAttribute("src"),png(`vfx/${still.image}`));
    else assert.ok(n.style.backgroundImage.includes(png(`vfx/${name}.png`)));
    return n;
  }
  function noCue(){
    assert.equal(cue().length,0,"an expired atlas must never resurrect as a reduced-motion still");
    assert.equal(frames.size+timers.size,0,"expired effect cannot queue new frames or timers");
  }
  try {
    el("power").value=String(power);
    el("power").dispatchEvent(new w.Event("input",{bubbles:true}));
    assert.equal(el("fire").disabled,false);
    el("fire").click();
    if(!reduced){tick(1);tick(720);tick(1);}
    assert.match(el("turn-label").textContent,/LẦN BẮN 2/);
    const done=state();
    assert.match(done[0],new RegExp(result,"i"));
    assert.deepEqual(done.slice(-2),["100/100",targetHp]);

    if(edge==="expired-flip"||edge==="expired-normal"){
      impact(0);
      tick(life-cells.at(-1).duration);
      const blank=impact(13);
      assert.equal(blank.style.backgroundPosition,"100% 100%","DOM selects the fully transparent original cell");
      // Simulate a deferred RAF after the transparent tail has passed its contract lifetime.
      reduced=edge==="expired-flip";
      tick(cells.at(-1).duration+23);
      noCue();
      tick(still.holdMs+11);
      noCue();
    } else if(edge==="exact-flip"){
      impact(0);
      tick(life-1);
      impact(13);
      reduced=true;
      tick(1);
      noCue();
    } else {
      if(edge==="visible-flip"){
        impact(0);
        tick(cells[0].duration);
        impact(1);
        reduced=true;
        tick(1);
      }
      impact("still");
      assert.deepEqual([...timers.values()].map(({due})=>due-now),[160]);
      tick(159);
      impact("still");
      tick(1);
      noCue();
    }
    assert.equal(d.querySelector("[data-projectile-raster]"),null);
    assert.deepEqual(state(),done);
    assert.deepEqual(errors,[]);
  } finally {w.close();}
}
let pass=0,total=0;
function check(name,test){
  total++;
  try{test();pass++;console.log("PASS",name);}
  catch(e){console.log("FAIL",name,e.message.split("\n")[0]);}
}
for(const pair of kinds){
  check(pair[0]+" alpha: transparent tail, exact reduced crop and no edge bleed",()=>alphaContract(pair[0]));
  for(const edge of ["expired-normal","expired-flip","exact-flip","visible-flip","initial-reduced"])
    check(pair[0]+" "+edge,()=>scenario(pair,edge));
}
console.log("RESULT",`${pass}/${total}`);
if(pass!==total||total!==12)process.exitCode=1;
