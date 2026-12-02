import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";
import {test} from "node:test";

const {JSDOM}=await import(process.env.SKY_JSDOM?pathToFileURL(process.env.SKY_JSDOM).href:"jsdom");
const html=await readFile(new URL("./index.html",import.meta.url),"utf8");
let roll=0;
async function boot(){
 const dom=new JSDOM(html,{url:"http://localhost/preview/index.html",pretendToBeVisual:true});
 const w=dom.window,d=w.document,pending=[],calls=[];
 const p=id=>d.getElementById(id),track=p("charge-track");
 let captured=null;
 track.getBoundingClientRect=()=>({left:100,width:400,right:500});
 track.setPointerCapture=id=>{calls.push(["capture",id]);captured=id;};
 track.hasPointerCapture=id=>captured===id;
 track.releasePointerCapture=id=>{
  assert.equal(id,captured);captured=null;calls.push(["release",id]);
  pointer("lostpointercapture",id,0,0);
 };
 const save={document:globalThis.document,matchMedia:globalThis.matchMedia,requestAnimationFrame:globalThis.requestAnimationFrame};
 globalThis.document=d;globalThis.matchMedia=()=>({matches:true});
 globalThis.requestAnimationFrame=fn=>(pending.push(fn),pending.length);
 function key(type,key,stamp,{target=p("arena"),repeat=false,...extra}={}){
  const e=new w.KeyboardEvent(type,{code:key===" "?"Space":key,key,repeat,bubbles:true,cancelable:true,...extra});
  Object.defineProperty(e,"timeStamp",{value:stamp});
  return target.dispatchEvent(e);
 }
 function pointer(type,pointerId,clientX,button=0,isPrimary=true){
  const e=new w.Event(type,{bubbles:true,cancelable:true});
  for(const [k,v] of Object.entries({pointerId,clientX,button,isPrimary}))Object.defineProperty(e,k,{value:v});
  return track.dispatchEvent(e);
 }
 try{await import(`./ui.mjs?controls=${++roll}`);}
 catch(e){w.close();Object.assign(globalThis,save);throw e;}
 return {p,w,d,track,calls,captured:()=>captured,
  key,down:(k,t,o)=>key("keydown",k,t,o),up:(k,t,o)=>key("keyup",k,t,o),
  pointer,tick:t=>{for(const fn of pending.splice(0))fn(t);},
  text:id=>p(id).textContent,turn:()=>p("turn-label").textContent,
  active:()=>track.dataset.active==="true",close:()=>{w.close();Object.assign(globalThis,save);}
 };
}

test("Up/Down aims; Space charges visibly and releases exactly once; no repeat or spontaneous shot",async()=>{
 const p=await boot();
 try {
  p.p("mode-local").click();
  p.down("ArrowUp",20);assert.equal(p.text("angle-value"),"46°");
  p.down("ArrowDown",40);assert.equal(p.text("angle-value"),"45°");
  assert.equal(p.text("power-value"),"65%");
  p.down(" ",100);assert.equal(p.active(),true);
  assert.equal(p.text("charge-reading"),"1%");
  assert.equal(p.p("fire").getAttribute("aria-disabled"),"true");
  p.tick(100);p.tick(700);
  assert.equal(p.text("charge-reading"),"51%");
  assert.equal(p.text("power-value"),"51%");
  p.down(" ",710,{repeat:true});p.down("f",710);p.p("fire").click();
  assert.match(p.turn(),/LƯỢT 1/);
  p.up(" ",700);
  assert.match(p.turn(),/LƯỢT 2 · ĐỘI MÂY/);
  p.up(" ",720);p.tick(2000);
  assert.match(p.turn(),/LƯỢT 2/);
  assert.equal(p.active(),false);
 }finally{p.close();}
});
test("Space taps do not fire, cap holds at 100% and native/editable Space is preserved",async()=>{
 const p=await boot();
 try{
  p.down(" ",100);p.tick(100);p.up(" ",205);
  assert.match(p.turn(),/LẦN BẮN 1/);assert.equal(p.text("charge-reading"),"65%");
  for(const target of [p.p("angle"),p.p("fire"),p.p("restart")]){
   assert.equal(p.down(" ",400,{target}),true);
   assert.equal(p.up(" ",900,{target}),true);
   assert.equal(p.active(),false);
  }
  const edit=p.d.createElement("div");edit.setAttribute("contenteditable","true");p.d.body.append(edit);
  assert.equal(p.down(" ",1100,{target:edit}),true);assert.equal(p.up(" ",1500,{target:edit}),true);
  p.down(" ",2000);p.tick(2000);p.tick(3500);
  assert.equal(p.text("charge-reading"),"100%");
  assert.match(p.turn(),/LẦN BẮN 1/);
  p.tick(5000);assert.equal(p.text("charge-reading"),"100%");
  p.up(" ",5000);assert.match(p.turn(),/LẦN BẮN 2/);
 }finally{p.close();}
});
test("pointer capture requires a real horizontal drag; only the matching up commits",async()=>{
 const p=await boot();
 try{
  p.pointer("pointerdown",3,150);p.pointer("pointermove",3,157);p.pointer("pointerup",3,157);
  assert.match(p.turn(),/LẦN BẮN 1/);
  assert.equal(p.text("charge-reading"),"65%");
  p.pointer("pointerdown",4,150,2);assert.equal(p.active(),false);
  p.pointer("pointerdown",4,150,0,false);assert.equal(p.active(),false);
  p.pointer("pointerdown",4,150);assert.equal(p.captured(),4);
  p.pointer("pointermove",4,420);
  assert.equal(p.text("charge-reading"),"80%");
  p.pointer("pointerup",5,440);p.down(" ",350);p.down("f",420);
  assert.match(p.turn(),/LẦN BẮN 1/);
  p.pointer("pointerup",4,440);
  assert.equal(p.captured(),null);assert.match(p.turn(),/LẦN BẮN 2/);
  assert.equal(p.text("power-value"),"85%");
  p.pointer("pointerup",4,440);p.up(" ",600);p.track.click();
  assert.match(p.turn(),/LẦN BẮN 2/);
  assert.deepEqual(p.calls,[["capture",3],["release",3],["capture",4],["release",4]]);
 }finally{p.close();}
});
test("pointer cancel, lost capture, Escape, blur, reset and mode changes cannot shoot",async()=>{
 const p=await boot();
 try{
  const cancelers=[
   id=>p.pointer("pointercancel",id,300),id=>p.pointer("lostpointercapture",id,300),
   ()=>p.down("Escape",800),()=>p.w.dispatchEvent(new p.w.Event("blur")),
   ()=>p.p("restart").click(),()=>p.p("mode-practice").click(),()=>p.p("mode-local").click(),
  ];
  for(const [i,cancel] of cancelers.entries()){
   const id=10+i;
   p.pointer("pointerdown",id,145);p.pointer("pointermove",id,380);
   assert.equal(p.active(),true);cancel(id);
   assert.equal(p.active(),false);
   p.pointer("pointerup",id,380);
   assert.match(p.turn(),/LẦN BẮN 1|LƯỢT 1/);
   assert.equal(p.p("fire").getAttribute("aria-disabled"),"false");
  }
 }finally{p.close();}
});
test("pending Space is canceled by blur, hidden, Escape, reset or a matching input focus, with no stale release",async()=>{
 const p=await boot();
 try{
  p.down(" ",100);p.tick(400);p.down("Escape",450);
  p.down(" ",480);p.tick(700);p.up(" ",800);
  assert.equal(p.active(),false);assert.match(p.turn(),/LẦN BẮN 1/);
  const cancelers=[()=>p.w.dispatchEvent(new p.w.Event("blur")),
   ()=>{Object.defineProperty(p.d,"hidden",{configurable:true,value:true});p.d.dispatchEvent(new p.w.Event("visibilitychange"));},
   ()=>p.p("restart").click(),
   ()=>p.up(" ",6500,{target:p.p("power")}),
   ()=>p.p("mode-local").click()];
  for(const [i,cancel] of cancelers.entries()){
   const t=1000*(i+1);
   p.down(" ",t);p.tick(t+300);
   assert.equal(p.active(),true);cancel();
   assert.equal(p.active(),false);p.up(" ",t+990);p.tick(t+999);
   assert.match(p.turn(),/LẦN BẮN 1|LƯỢT 1/);
   if(p.d.hidden)delete p.d.hidden;
  }
 }finally{p.close();}
});
test("without real pointer capture, the track does not arm and direct accessible fallback still works",async()=>{
 const p=await boot();
 try{
  p.track.setPointerCapture=undefined;
  p.pointer("pointerdown",7,180);p.pointer("pointermove",7,380);p.pointer("pointerup",7,380);
  assert.equal(p.active(),false);assert.match(p.turn(),/LẦN BẮN 1/);
  p.p("fire").click();assert.match(p.turn(),/LẦN BẮN 2/);
 }finally{p.close();}
});
