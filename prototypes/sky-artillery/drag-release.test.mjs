import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";
import {test} from "node:test";

const {JSDOM}=await import(process.env.SKY_JSDOM?pathToFileURL(process.env.SKY_JSDOM).href:"jsdom");
const offline=process.env.SKY_DRAG_RELEASE_OFFLINE;
const html=await readFile(offline||new URL("./index.html",import.meta.url),"utf8");
let sequence=0;
async function boot(){
 const dom=new JSDOM(html,{url:"http://localhost/preview/index.html",pretendToBeVisual:true,runScripts:"outside-only"});
 const w=dom.window,d=w.document,p=id=>d.getElementById(id),track=p("charge-track");
 const first={left:100,top:20,width:400,height:42};
 let rect={...first},cap=null;
 track.getBoundingClientRect=()=>({...rect});
 track.setPointerCapture=id=>{cap=id;};
 track.hasPointerCapture=id=>cap===id;
 track.releasePointerCapture=id=>{assert.equal(id,cap);cap=null;pointer("lostpointercapture",id,100);};
 function pointer(type,pointerId,clientX,extra={}){
  const e=new w.Event(type,{bubbles:true,cancelable:true});
  const defaults={pointerId,clientX,clientY:40,button:0,buttons:type==="pointerup"?0:1,isPrimary:true,pointerType:"mouse"};
  for(const [key,value] of Object.entries({...defaults,...extra}))Object.defineProperty(e,key,{value});
  return track.dispatchEvent(e);
 }
 const reduced=()=>({matches:true,addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}});
 const raf=()=>1;
 const orig=new Map();
 if(offline){
  w.matchMedia=reduced;w.requestAnimationFrame=raf;
  assert.equal(d.scripts.length,1);
  assert.equal(d.scripts[0].hasAttribute("src"),false);
  w.eval(d.scripts[0].textContent);
 }else{
  for(const [name,value] of Object.entries({document:d,window:w,matchMedia:reduced,requestAnimationFrame:raf})){
   orig.set(name,Object.getOwnPropertyDescriptor(globalThis,name));
   Object.defineProperty(globalThis,name,{configurable:true,writable:true,value});
  }
  await import(`./ui.mjs?drag-release=${++sequence}`);
 }
 return {w,d,p,pointer,track,captures:()=>cap,moveTrack:other=>{rect={...first,...other};},
  turn:()=>p("turn-label").textContent,power:()=>p("power-value").textContent,
  close:()=>{
   w.close();
   for(const [name,desc] of orig){if(desc)Object.defineProperty(globalThis,name,desc);else delete globalThis[name];}
  }};
}
const ready=/LẦN BẮN 1/;
const fired=/LẦN BẮN 2/;
const touch=(clientY=40)=>({pointerType:"touch",clientY});
const scenario=(name,fn)=>test(name,async()=>{
 const s=await boot();try{fn(s);}finally{s.close();}
});

scenario("same-owner release-only horizontal samples at both 8px boundaries commit once",s=>{
 s.pointer("pointerdown",1,150);
 assert.equal(s.captures(),1);assert.match(s.turn(),ready);
 s.pointer("pointerup",2,420);assert.match(s.turn(),ready);assert.equal(s.captures(),1);
 s.pointer("pointerup",1,158);assert.match(s.turn(),fired);assert.equal(s.power(),"15%");
 s.pointer("pointerup",1,500);s.track.click();assert.match(s.turn(),fired);assert.equal(s.captures(),null);
 s.p("restart").click();
 s.pointer("pointerdown",3,300,touch());s.pointer("pointerup",3,292,touch(47));
 assert.match(s.turn(),fired);assert.equal(s.power(),"49%");
});
scenario("a subthreshold move does not replace the real final power or steal another turn",s=>{
 s.p("mode-local").click();
 s.pointer("pointerdown",4,150,touch());s.pointer("pointermove",4,155,touch());
 assert.match(s.turn(),/LƯỢT 1 · ĐỘI LÁ/);assert.equal(s.power(),"65%");
 s.pointer("pointerup",4,440,touch());assert.match(s.turn(),/LƯỢT 2 · ĐỘI MÂY/);
 s.pointer("pointerup",4,480,touch());assert.match(s.turn(),/LƯỢT 2 · ĐỘI MÂY/);
});
scenario("tap, vertical-first or diagonal touch, non-primary release and invalid coordinates do not shoot",s=>{
 for(const [i,x,extra] of [[5,150,{}],[6,157,{}],[7,180,touch(72)],[8,160,touch(50)],
  [9,420,{button:2}],[10,NaN,{}],[11,420,touch(NaN)]]){
  s.pointer("pointerdown",i,150,extra.pointerType?touch():{});
  s.pointer("pointerup",i,x,extra);
  assert.match(s.turn(),ready);assert.equal(s.captures(),null);assert.equal(s.power(),"65%");
 }
 s.pointer("pointerdown",12,150,touch());s.pointer("pointermove",12,160,touch(65));
 s.pointer("pointerup",12,420,touch());assert.match(s.turn(),ready);assert.equal(s.captures(),null);
});
scenario("hidden, relocated track and canceled capture invalidate release-only shot",s=>{
 for(const [i,invalidate,extra] of [
  [13,()=>s.moveTrack({left:105}),{}],[14,()=>s.moveTrack({top:30}),touch()],
  [15,()=>Object.defineProperty(s.d,"hidden",{configurable:true,value:true}),{}],
  [16,()=>s.pointer("pointercancel",16,420),{}],[17,()=>s.pointer("lostpointercapture",17,420),{}],
  [18,()=>s.p("restart").click(),{}]
 ]){
  s.pointer("pointerdown",i,150,extra);assert.equal(s.captures(),i);
  invalidate();s.pointer("pointerup",i,420,extra);
  assert.match(s.turn(),ready);assert.equal(s.captures(),null);
  s.moveTrack({});if(Object.hasOwn(s.d,"hidden"))delete s.d.hidden;
 }
 s.track.setPointerCapture=undefined;
 s.pointer("pointerdown",19,150);s.pointer("pointerup",19,420);assert.match(s.turn(),ready);
 s.p("fire").click();assert.match(s.turn(),fired);
});

scenario("secondary-only mouse or pen chord cancels before a later fresh primary release",s=>{
 for(const [id,pointerType] of [[20,"mouse"],[21,"pen"]]){
  s.pointer("pointerdown",id,150,{pointerType});
  s.pointer("pointermove",id,180,{buttons:2,pointerType});
  assert.equal(s.captures(),null);
  s.pointer("pointermove",id,400,{buttons:1,pointerType});
  s.pointer("pointerup",id,420,{pointerType});
  assert.match(s.turn(),ready);
 }
});
scenario("already-qualified drag uses final power inside the dead zone and fires only once",s=>{
 s.pointer("pointerdown",22,150);s.pointer("pointermove",22,420);
 assert.equal(s.captures(),22);assert.equal(s.power(),"80%");assert.match(s.turn(),ready);
 s.pointer("pointerup",23,151);assert.equal(s.captures(),22);assert.match(s.turn(),ready);
 s.pointer("pointerup",22,151);assert.match(s.turn(),fired);assert.equal(s.power(),"14%");
 assert.equal(s.captures(),null);
 s.pointer("pointerup",22,420);s.track.click();
 assert.match(s.turn(),fired);assert.equal(s.power(),"14%");
});
