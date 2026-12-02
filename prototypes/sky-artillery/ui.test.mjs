import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";
import {test} from "node:test";
import {simulateShot} from "./engine.mjs";

// Supply a local JSDOM installation if Node cannot resolve it normally:
// SKY_JSDOM=/absolute/path/node_modules/jsdom/lib/api.js node --test ui.test.mjs
const {JSDOM}=await import(process.env.SKY_JSDOM?pathToFileURL(process.env.SKY_JSDOM).href:"jsdom");
const html=await readFile(new URL("./index.html",import.meta.url),"utf8");
const css=await readFile(new URL("./style.css",import.meta.url),"utf8");
let caseId=0;
async function load(reduced=true,fakeTimers=false){
 const dom=new JSDOM(html,{url:"http://localhost/preview/index.html"});
 const host=dom.window,doc=host.document,raf=[];
 const motion={matches:reduced};
 const style=doc.createElement("style");style.textContent=css;doc.head.append(style);
 const save={document:globalThis.document,matchMedia:globalThis.matchMedia,requestAnimationFrame:globalThis.requestAnimationFrame,setTimeout:globalThis.setTimeout,clearTimeout:globalThis.clearTimeout};
 let ms=0,timerKey=0;
 const timers=new Map();
 if(fakeTimers){
  globalThis.setTimeout=(fn,delay)=>(timers.set(++timerKey,{fn,time:ms+delay}),timerKey);
  globalThis.clearTimeout=key=>timers.delete(key);
 }
 const advance=elapsed=>{
  ms+=elapsed;
  for(const [key,t] of timers)if(t.time<=ms){timers.delete(key);t.fn();}
 };
 globalThis.document=doc;globalThis.matchMedia=()=>motion;
 globalThis.requestAnimationFrame=fn=>(raf.push(fn),raf.length);
 const at=id=>doc.getElementById(id);
 const tick=(now)=>{const fn=raf.shift();assert.ok(fn);fn(now);};
 try{await import(`./ui.mjs?test=${++caseId}`);}
 catch(e){host.close();Object.assign(globalThis,save);throw e;}
 return {
  at,doc,host,raf,tick,motion,advance,timers,
  hp:()=>[...doc.querySelectorAll("[data-hp]")].map(n=>n.textContent),
  text:id=>at(id).textContent,
  click:id=>at(id).click(),
  range:(id,value)=>{
   const n=at(id);n.value=String(value);
   for(const type of ["input","change","pointerup"])n.dispatchEvent(new host.Event(type,{bubbles:true}));
  },
  key:(key,opts={})=>(opts.target??at("arena")).dispatchEvent(new host.KeyboardEvent("keydown",{key,bubbles:true,cancelable:true,...opts})),
  close:()=>{host.close();Object.assign(globalThis,save);}
 };
}
test("practice is explicit, slider and touch adjustments do not fire, wind lesson uses the real shot",async()=>{
 const p=await load();
 try{
  assert.equal(p.at("arena").dataset.forecast,"full");
  assert.ok(p.doc.querySelector('[data-aim-path="practice"]').getAttribute("points").split(" ").length>13);
  assert.deepEqual(p.hp(),["100/100","100/100"]);
  assert.match(p.text("turn-label"),/LẦN BẮN 1/);
  p.range("angle",48);p.range("power",56);
  assert.equal(p.text("angle-value"),"48°");assert.equal(p.text("power-value"),"56%");
  p.doc.querySelector('[data-adjust="power"][data-step="1"]').click();
  p.key("ArrowLeft");assert.equal(p.text("angle-value"),"47°");assert.equal(p.text("power-value"),"57%");
  p.key("f",{target:p.at("angle")});
  assert.match(p.text("turn-label"),/LẦN BẮN 1/);
  assert.deepEqual(p.hp(),["100/100","100/100"]);
  p.range("angle",45);p.range("power",65);p.click("fire");
  assert.match(p.text("shot-status"),/Trúng bia/);
  assert.match(p.text("wind-explain"),/được đẩy lên/);
  assert.match(p.text("wind-explain"),/kết quả đổi/);
  assert.match(p.text("wind-label"),/phải 2/);
  assert.deepEqual(p.hp(),["100/100","66/100"]);
  assert.equal(p.raf.length,0);
 }finally{p.close();}
});
test("local two-player handoff shares round wind, shortens the aim forecast, and resets the same launch",async()=>{
 const p=await load();
 try{
  p.click("mode-local");
  assert.equal(p.at("arena").dataset.forecast,"lead");
  assert.equal(p.doc.querySelector('[data-aim-path="local"]').getAttribute("points").split(" ").length,13);
  assert.match(p.text("turn-label"),/LƯỢT 1 · ĐỘI LÁ/);
  p.key("f",{repeat:true});
  assert.match(p.text("turn-label"),/LƯỢT 1 · ĐỘI LÁ/);
  p.key("f");
  assert.match(p.text("turn-label"),/LƯỢT 2 · ĐỘI MÂY/);
  assert.match(p.text("wind-label"),/lặng/);
  assert.match(p.text("shot-status"),/Chuyền máy cho Đội Mây/);
  p.click("fire");
  assert.match(p.text("turn-label"),/LƯỢT 3 · ĐỘI LÁ/);
  assert.match(p.text("wind-label"),/phải 2/);
  assert.deepEqual(p.hp(),["66/100","66/100"]);
  p.click("restart");
  assert.match(p.text("turn-label"),/LƯỢT 1 · ĐỘI LÁ/);
  assert.match(p.text("wind-label"),/lặng/);
  assert.deepEqual(p.hp(),["100/100","100/100"]);
 }finally{p.close();}
});
test("wind and HP stay with the shot in flight, double fire is blocked, restart discards pending RAF",async()=>{
 const p=await load(false);
 try{
  p.click("fire");
  assert.equal(p.raf.length,1);
  assert.equal(p.at("fire").getAttribute("aria-disabled"),"true");
  assert.match(p.text("wind-label"),/lặng/);
  assert.match(p.text("turn-label"),/ĐẠN ĐANG BAY/);
  assert.deepEqual(p.hp(),["100/100","100/100"]);
  p.key("f");assert.equal(p.raf.length,1);
  p.tick(100);p.tick(900);
  assert.match(p.text("wind-label"),/phải 2/);
  assert.deepEqual(p.hp(),["100/100","66/100"]);
  assert.equal(p.at("fire").getAttribute("aria-disabled"),"false");
  p.click("fire");p.tick(1000);p.click("restart");p.tick(2000);
  assert.match(p.text("turn-label"),/LẦN BẮN 1/);
  assert.deepEqual(p.hp(),["100/100","100/100"]);
  assert.equal(p.at("fire").getAttribute("aria-disabled"),"false");
 }finally{p.close();}
});
test("a resolved winner stops firing and a restart restores the local sandbox",async()=>{
 const p=await load();
 try{
  for(const wind of [0,2,-2]){
   const a=Array.from({length:100},(_,i)=>i+1).find(power=>simulateShot({player:0,angle:45,power,wind}).outcome==="hit");
   assert.ok(a);
   p.range("power",a);p.key("f");
  }
  assert.equal(p.at("fire").getAttribute("aria-disabled"),"true");
  assert.match(p.text("turn-label"),/ĐỘI LÁ THẮNG/);
  assert.equal(p.at("arena").dataset.forecast,"none");
  p.click("restart");
  assert.equal(p.at("fire").getAttribute("aria-disabled"),"false");
  assert.match(p.text("turn-label"),/LẦN BẮN 1/);
 }finally{p.close();}
});
test("tap controls use authored minimum sizes; the actual arena uses approved map and pose PNGs",async()=>{
 const p=await load(false);
 try{
  for(const node of [...p.doc.querySelectorAll("[data-adjust]"),p.at("fire"),p.at("restart"),p.at("mode-local")]){
   assert.ok(Number.parseFloat(p.host.getComputedStyle(node).minHeight)>=44,node.id||node.getAttribute("aria-label"));
  }
  const a=p.at("arena"),select=p.at("skin-select");
  assert.equal(a.dataset.world,"0 0 960 480");
  assert.equal(a.tagName,"DIV");
  assert.equal(p.doc.querySelectorAll("svg").length,0);
  assert.equal(a.querySelectorAll("[data-map-raster]").length,5);
  assert.match(a.querySelector('[data-map-raster="03-draft-column"]').src,/03-draft-column\.png$/);
  const actor=id=>a.querySelector(`[data-player="${id}"]`);
  const assets=[...a.querySelectorAll("[data-map-raster]")];
  assert.match(actor(0).src,/characters\/la\/idle\.png$/);
  assert.match(actor(1).src,/characters\/may\/idle\.png$/);
  assert.equal(actor(0).dataset.feetY,"400");
  assert.equal(actor(1).dataset.feetY,"400");
  assert.equal(actor(0).dataset.worldX,"144");
  assert.equal(actor(1).dataset.worldX,"816");
  select.value="rang-dong";select.dispatchEvent(new p.host.Event("change",{bubbles:true}));
  assert.match(actor(0).src,/characters\/la-rang-dong\/idle\.png$/);
  assert.match(actor(1).src,/characters\/may\/idle\.png$/);
  p.click("fire");p.tick(80);p.tick(180);
  assert.equal(actor(0).dataset.pose,"recoil");
  assert.ok(a.querySelector("[data-projectile-raster]"));
  assert.ok(a.querySelector("[data-vfx=hat-gio]"));
  assert.deepEqual([...a.querySelectorAll("[data-map-raster]")],assets);
  assert.deepEqual(p.hp(),["100/100","100/100"]);
  p.tick(900); // gameplay settles without waiting for impact FX
  assert.deepEqual(p.hp(),["100/100","66/100"]);
  assert.equal(a.querySelector("[data-vfx=dong-phach]").dataset.vfxFrame,"0");
  assert.match(p.at("turn-glyph").getAttribute("src"),/turn-a\.png$/);
  assert.match(p.at("wind-glyph").getAttribute("src"),/wind-right\.png$/);
  p.tick(910);p.tick(1110);
  assert.equal(a.querySelector("[data-vfx=dong-phach]").dataset.vfxFrame,"3");
  p.tick(1950);
  assert.equal(a.querySelector("[data-vfx=dong-phach]"),null);
  p.click("restart");
  assert.equal(actor(0).dataset.pose,"idle");
  assert.deepEqual(p.hp(),["100/100","100/100"]);
 }finally{p.close();}
});
test("reduced motion holds the approved static impact exactly 160ms with cancellable timeout and no VFX or flight RAF",async()=>{
 const p=await load(true,true);
 try{
  p.click("mode-local");
  // Flush JSDOM's zero-delay selectionchange from the native mode focus transfer.
  p.advance(0);
  assert.equal(p.timers.size,0);
  const a=p.at("arena");
  p.click("fire");
  const still=a.querySelector('[data-vfx-frame="still"]');
  assert.match(still.src,/dong-phach-reduce-motion\.png$/);
  assert.equal(a.querySelector("[data-projectile-raster]"),null);
  assert.equal(p.raf.length,0);
  assert.match(p.text("turn-label"),/LƯỢT 2 · ĐỘI MÂY/);
  assert.match(p.at("turn-glyph").getAttribute("src"),/turn-b\.png$/);
  assert.deepEqual(p.hp(),["100/100","66/100"]);
  assert.equal(p.timers.size,1);
  p.advance(159);assert.equal(a.querySelector("[data-vfx]").dataset.vfxFrame,"still");
  p.advance(1);assert.equal(a.querySelector("[data-vfx]"),null);
  assert.deepEqual(p.hp(),["100/100","66/100"]);
  p.click("fire");assert.equal(p.timers.size,1);
  p.click("restart");assert.equal(p.timers.size,0);
  assert.equal(a.querySelector("[data-vfx]"),null);
  p.advance(300);assert.equal(a.querySelector("[data-vfx]"),null);
 }finally{p.close();}
});
