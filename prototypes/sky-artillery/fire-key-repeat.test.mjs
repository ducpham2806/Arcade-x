import setTestMotion from "./tools/test-motion.cjs";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";
import {test} from "node:test";

const {JSDOM}=await import(process.env.SKY_JSDOM?pathToFileURL(process.env.SKY_JSDOM).href:"jsdom");
const offline=process.env.SKY_FIRE_OFFLINE;
const html=await readFile(offline||new URL("./index.html",import.meta.url),"utf8");
let sequence=0;
async function boot(){
 const saved=Object.fromEntries(["document","matchMedia","requestAnimationFrame"].map(k=>[k,globalThis[k]]));
 const win=new JSDOM(html,{pretendToBeVisual:true,runScripts:offline?"dangerously":"outside-only",beforeParse(w){
  w.matchMedia=()=>({matches:true});setTestMotion(w,true);
 }}).window;
 const d=win.document,id=x=>d.getElementById(x);
 if(!offline){
  globalThis.document=d;globalThis.matchMedia=()=>({matches:true});
  try{await import(`./ui.mjs?fire-repeat=${++sequence}`);}
  catch(e){win.close();Object.assign(globalThis,saved);throw e;}
 }
 const fire=id("fire"),arena=id("arena"),turn=()=>id("turn-label").textContent;
 const send=(node,phase,key,code,repeat=false)=>{
  return node.dispatchEvent(new win.KeyboardEvent(phase,{key,code,repeat,bubbles:true,cancelable:true}));
 };
 // JSDOM does not synthesize a trusted button click from a synthetic keyboard event.
 // Model default activation only when the underlying DOM event was not canceled.
 const pressEnter=(code,repeat=false)=>{
  const target=d.activeElement;
  const allowed=send(target,"keydown","Enter",code,repeat);
  if(allowed&&target===fire&&!(fire.getAttribute("aria-disabled")==="true"))fire.click();
  return allowed;
 };
 const releaseEnter=code=>send(d.activeElement,"keyup","Enter",code);
 const pressSpace=()=>{
  assert.equal(send(fire,"keydown"," ","Space"),true);
  assert.equal(send(fire,"keydown"," ","Space",true),true);
  const allowed=send(fire,"keyup"," ","Space");
  if(allowed&&!(fire.getAttribute("aria-disabled")==="true"))fire.click();
 };
 const harmless=()=>{
  const power=id("power");power.value="1";
  power.dispatchEvent(new win.Event("input",{bubbles:true}));
 };
 assert.equal((fire.getAttribute("aria-disabled")==="true"),false,"game entry initialized");
 return {id,d,arena,fire,send,pressEnter,releaseEnter,pressSpace,harmless,turn,close(){win.close();Object.assign(globalThis,saved);}};
}
for(const code of ["Enter","NumpadEnter"]){
 test(`held ${code} on Bắn never takes the next local team's turn`,async()=>{
  const p=await boot();
  try{
   p.id("mode-local").click();p.harmless();p.fire.focus();
   assert.equal(p.d.activeElement,p.fire);
   assert.equal(p.pressEnter(code),true);
   assert.match(p.turn(),/LƯỢT 2 · ĐỘI MÂY/);
   p.harmless();
   p.pressEnter(code,true);p.pressEnter(code,true);
   assert.match(p.turn(),/LƯỢT 2 · ĐỘI MÂY/,"held activation must not fire for the next team");
   p.releaseEnter(code);p.fire.focus();
   assert.equal(p.pressEnter(code),true);
   assert.match(p.turn(),/LƯỢT 3 · ĐỘI LÁ/,"new deliberate press still shoots");
  }finally{p.close();}
 });
 test(`already held ${code} cannot fire when focus reaches Bắn between repeats`,async()=>{
  const p=await boot();
  try{
   p.id("mode-local").click();p.harmless();
   assert.equal(p.d.activeElement,p.arena);
   assert.equal(p.pressEnter(code),true);
   p.fire.focus();p.pressEnter(code,true);
   assert.match(p.turn(),/LƯỢT 1 · ĐỘI LÁ/,"focus transition cannot consume a turn");
   p.releaseEnter(code);
   assert.equal(p.pressEnter(code),true);
   assert.match(p.turn(),/LƯỢT 2 · ĐỘI MÂY/);
  }finally{p.close();}
 });
}
test("fresh native Space, click and arena F keep their own behavior",async()=>{
 const p=await boot();
 try{
  p.harmless();p.fire.focus();p.pressSpace();
  assert.match(p.turn(),/LẦN BẮN 2/);
  p.fire.click();assert.match(p.turn(),/LẦN BẮN 3/);
  p.arena.focus();
  assert.equal(p.send(p.arena,"keydown","f","KeyF"),false);
  assert.equal(p.send(p.arena,"keydown","f","KeyF",true),true);
  assert.match(p.turn(),/LẦN BẮN 4/);
 }finally{p.close();}
});
