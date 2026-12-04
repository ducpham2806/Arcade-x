#!/usr/bin/env node
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM, ResourceLoader, VirtualConsole } = require(process.env.SKY_JSDOM || "jsdom");
const [input, source] = process.argv.slice(2);
if (!input || !source) throw new Error("usage: node verify-hud-raster-media-states-10h.cjs <offline.html> <prototype-dir>");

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
class Offline extends ResourceLoader{
  fetch(url){assert.match(url,/^data:image\/png;base64,/);return null;}
}
let total=0,pass=0;
function check(label,fn){
  total++;
  try{fn();pass++;console.log("PASS",label);}
  catch(e){console.log("FAIL",label,e.message.split("\n")[0]);}
}
function run(winner,reduced) {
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
  const w=dom.window,d=w.document,el=k=>d.getElementById(k);
  const sourceRules=[...d.styleSheets].flatMap(sh=>[...sh.cssRules]);
  const key=r=>r.conditionText?.replaceAll(/\s/g,"");
  const color=sourceRules.find(r=>key(r)==="(forced-colors:active)");
  const narrow=sourceRules.find(r=>key(r)==="(max-width:450px)"&&[...r.cssRules].some(rule=>rule.selectorText==="#turn-glyph"));
  const term=`${reduced?"reduced":"normal"} winning=${winner===0?"Lá":"Mây"}`;
  const icons=()=>["turn","wind"].map(k=>el(k+"-glyph"));
  const labels=()=>["turn","wind"].map(k=>el(k+"-label").textContent);
  const hp=()=>[...d.querySelectorAll("[data-hp]")].map(n=>n.textContent);
  function tick(ms){
    now+=ms;const old=frames;frames=new Map();
    for(const [k,{f,due}] of [...timers.entries()])if(due<=now){timers.delete(k);f();}
    for(const f of old.values())f(now);
  }
  function aim(angle,power){
    for(const [k,v] of Object.entries({angle,power})){
      el(k).value=String(v);el(k).dispatchEvent(new w.Event("input",{bubbles:true}));
    }
  }
  function projectMedia(width,forced,fn){
    // JSDOM does not evaluate media queries. Activate the selected rules in isolation
    // to test their effect on actual DOM elements, not layout or OS forced color.
    const narrowOn=narrow&&width<=Number(key(narrow).match(/(\d+)px/)[1]);
    const active=[narrowOn?narrow:null,forced?color:null].filter(Boolean);
    const projection=d.createElement("style");
    projection.textContent=active.flatMap(media=>[...media.cssRules].map(r=>r.cssText)).join("\n");
    d.head.append(projection);
    try{fn();}finally{projection.remove();}
  }
  function sprite(style,localWidth,localHeight){
    assert.equal(style.width,localWidth+"px");
    assert.equal(style.height,localHeight+"px");
    assert.equal(style.objectFit,"contain");
    assert.equal(style.pointerEvents,"none");
  }
  function read(wind,turnArt,headline){
    const expectWind=wind===0?"lặng":wind===2?"→ phải 2":"← trái 2";
    assert.deepEqual(labels(),[headline,"Gió ngang: "+expectWind]);
    const [turn,weather]=icons();
    assert.equal(turn.getAttribute("src"),png(`ui/turn-${turnArt}.png`));
    assert.equal(weather.getAttribute("src"),png(`ui/wind-${wind===0?"calm":wind===2?"right":"left"}.png`));
    for(const icon of [turn,weather]){
      assert.equal(icon.alt,"");
      const caption=icon.nextElementSibling;
      assert.ok(caption.textContent);
      assert.equal(caption.hidden,false);
      assert.equal(caption.closest('[aria-hidden="true"]'),null);
    }
    const described=el("arena").getAttribute("aria-describedby").split(/\s+/);
    assert.ok(described.includes("turn-label")&&described.includes("wind-label"));
  }
  function assertProjection(width,force){
    const captured=[...labels(),...hp()];
    projectMedia(width,force,()=>{
      const [turn,wind]=icons();
      if(force){
        assert.equal(w.getComputedStyle(turn).display,"none");
        assert.equal(w.getComputedStyle(wind).display,"none");
        for(const k of ["turn-label","wind-label"]){
          assert.notEqual(w.getComputedStyle(el(k)).display,"none");
          assert.equal(el(k).closest('[aria-hidden="true"]'),null);
        }
      }else{
        assert.notEqual(w.getComputedStyle(turn).display,"none");
        const compact=width<=450;
        sprite(w.getComputedStyle(turn),compact?22:28,compact?22:28);
        sprite(w.getComputedStyle(wind),compact?29:35,compact?20:24);
      }
      assert.deepEqual([...labels(),...hp()],captured);
    });
  }

  const finalists=[[[44,65],[35,61],[35,73]],[[44,65],[35,73],[35,61]]];
  function shot(a,p,beforeSettle){
    aim(a,p);assert.equal(el("fire").disabled,false);el("fire").click();
    if(!reduced){tick(1);if(beforeSettle)beforeSettle();tick(720);}
  }
  try {
    el("mode-local").click();
    check(term+" authored 450/451px media boundary keeps glyph proportions and literal labels",()=>{
      assert.ok(narrow,"approved narrow rule");
      read(0,"a","LƯỢT 1 · ĐỘI LÁ");
      for(const width of [320,450,451,960])assertProjection(width,false);
    });
    for(const [round,wind] of [0,2,-2].entries()){
      if(winner===1)shot(45,1);
      const [angle,power]=finalists[winner][round];
      shot(angle,power,round===2?()=>check(term+" live final shot keeps signed left wind even under hidden glyph projection",()=>{
        read(wind,"wait","ĐẠN ĐANG BAY");
        assertProjection(450,false);assertProjection(450,true);
        assert.equal(el("fire").disabled,true);
      }):null);
      if(winner===0&&round<2)shot(45,1);
    }
    if(reduced)check(term+" no waiting projectile after direct reduced settlement",()=>{
      assert.equal(el("arena").querySelector("[data-projectile-raster]"),null);
      assert.equal(frames.size,0);
      assert.notEqual(el("turn-label").textContent,"ĐẠN ĐANG BAY");
    });
    check(term+" terminal signed weather, winner and HP are readable without decorative pixels",()=>{
      const winnerLabel=`ĐỘI ${winner===0?"LÁ":"MÂY"} THẮNG`;
      read(-2,"wait",winnerLabel);
      assertProjection(320,true);assertProjection(960,true);assertProjection(450,false);
      assert.deepEqual(hp(),winner===0?["100/100","0/100"]:["0/100","100/100"]);
      assert.equal(el("fire").disabled,true);
    });
    el("restart").click();tick(2_000);
    check(term+" after replay the hidden or compact glyphs do not preserve stale signed status",()=>{
      read(0,"a","LƯỢT 1 · ĐỘI LÁ");
      assertProjection(451,false);assertProjection(450,true);
      assert.equal(el("fire").disabled,false);
      assert.deepEqual(hp(),["100/100","100/100"]);
      assert.equal(frames.size+timers.size,0);
      assert.deepEqual(errors,[]);
    });
  }finally{w.close();}
}
for(const reduced of [false,true])for(const winner of [0,1]){
  try{run(winner,reduced);}
  catch(e){console.error("FAIL setup",winner,reduced,e.message);process.exitCode=1;}
}
console.log("RESULT",`${pass}/${total}`);
if(pass!==total||total!==16)process.exitCode=1;
