import setTestMotion from "./tools/test-motion.cjs";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {mkdtempSync,readFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import {test} from "node:test";
import {simulateShot} from "./engine.mjs";

const {JSDOM,VirtualConsole}=await import(process.env.SKY_JSDOM?pathToFileURL(process.env.SKY_JSDOM).href:"jsdom");
const prebuilt=process.env.SKY_PRACTICE_OUTCOME_HTML;
const temp=prebuilt?null:mkdtempSync(join(tmpdir(),"sky-outcome-"));
const file=prebuilt??join(temp,"phao-dai-gio.html");
let html;
try{
 if(temp)execFileSync(process.execPath,[fileURLToPath(new URL("./tools/build-pixel-offline.mjs",import.meta.url)),fileURLToPath(new URL(".",import.meta.url)),file]);
 html=readFileSync(file,"utf8");
}finally{if(temp)rmSync(temp,{recursive:true,force:true});}
const practiceEnd="Đã hạ bia. Chọn Thử lại cùng điều kiện để tiếp tục luyện bắn.";
const names=["Đội Lá","Đội Mây"];
function play(t,motion){
 const errors=[], vc=new VirtualConsole();vc.on("jsdomError",e=>errors.push(e.message));
 let callbacks=[],time=0;
 const dom=new JSDOM(html,{url:pathToFileURL(file).href,runScripts:"dangerously",virtualConsole:vc,beforeParse(w){
  w.matchMedia=()=>({matches:motion==="reduced"});setTestMotion(w,motion==="reduced");
  if(motion!=="no-raf")w.requestAnimationFrame=cb=>(callbacks.push(cb),callbacks.length);
 }});
 const w=dom.window,d=w.document,node=id=>d.getElementById(id);
 t.after(()=>{w.close();assert.deepEqual(errors,[]);});
 const text=id=>node(id).textContent;
 const wind=()=>Number(text("wind-label").match(/\d+$/)?.[0]??0)*(text("wind-label").includes("trái")?-1:1);
 const aim=(angle,power)=>{
  for(const [id,v] of [["angle",angle],["power",power]]){
   node(id).value=String(v);node(id).dispatchEvent(new w.Event("input",{bubbles:true}));
  }
 };
 const frame=delta=>{time+=delta;const old=callbacks;callbacks=[];for(const cb of old)cb(time);};
 const fire=()=>node("fire").click();
 const hit=(side=0)=>{const power=Array.from({length:100},(_,i)=>i+1).find(power=>simulateShot({player:side,angle:45,power,wind:wind()}).outcome==="hit");assert.ok(power);aim(45,power);};
 const flush=()=>{if(motion==="animated"){frame(10);frame(730);}};
 const shot=(side)=>{hit(side);fire();flush();};
 const hp=()=>[...d.querySelectorAll("[data-hp]")].map(n=>n.textContent);
 return {node,text,aim,fire,hit,frame,shot,flush,hp};
}
for(const mode of ["reduced","no-raf","animated"]){
 test(`Luyện bắn announces hạ bia and a usable replay only after resolution (${mode})`,t=>{
  const p=play(t,mode);
  assert.equal(p.node("shot-status").getAttribute("role"),"status");
  assert.equal(p.node("shot-status").getAttribute("aria-live"),"polite");
  p.shot(0);
  assert.match(p.text("shot-status"),/Trúng bia\. Chỉnh và bắn thử tiếp\./);
  assert.deepEqual(p.hp(),["100/100","66/100"]);
  p.shot(0);
  assert.deepEqual(p.hp(),["100/100","32/100"]);
  p.hit(0);p.fire();
  if(mode==="animated"){
   assert.match(p.text("turn-label"),/ĐẠN ĐANG BAY/);
   p.frame(10);p.frame(300);
   assert.equal(p.text("shot-status"),"Đạn đang bay…");
   assert.deepEqual(p.hp(),["100/100","32/100"]);
   p.frame(420);
  }
  assert.deepEqual(p.hp(),["100/100","0/100"]);
  assert.equal(p.text("turn-label"),"ĐÃ HẠ BIA");
  assert.equal(p.text("shot-status"),practiceEnd);
  assert.equal((p.node("fire").getAttribute("aria-disabled")==="true"),true);
  p.fire();assert.equal(p.text("shot-status"),practiceEnd);
  p.node("restart").click();
  assert.match(p.text("turn-label"),/LẦN BẮN 1 · LUYỆN/);
  assert.equal(p.text("shot-status"),"Đã về lượt đầu với cùng điều kiện.");
  assert.deepEqual(p.hp(),["100/100","100/100"]);
  assert.equal((p.node("fire").getAttribute("aria-disabled")==="true"),false);
 });
}
for(const team of [0,1]){
 test(`1v1 retains the named winner for ${names[team]}`,t=>{
  const p=play(t,"reduced");
  p.node("mode-local").click();
  let shots=0;
  for(;shots<6&&!(p.node("fire").getAttribute("aria-disabled")==="true");shots++){
   if(shots%2===team)p.shot(team);
   else {p.aim(15,1);p.fire();}
  }
  assert.equal(shots,team===0?5:6);
  assert.equal(p.text("turn-label"),names[team].toUpperCase()+" THẮNG");
  assert.match(p.text("shot-status"),new RegExp(names[team]+" thắng trận\\.$"));
  assert.deepEqual(p.hp(),team===0?["100/100","0/100"]:["0/100","100/100"]);
  p.node("restart").click();
  assert.match(p.text("turn-label"),/LƯỢT 1 · ĐỘI LÁ/);
  assert.deepEqual(p.hp(),["100/100","100/100"]);
 });
}
