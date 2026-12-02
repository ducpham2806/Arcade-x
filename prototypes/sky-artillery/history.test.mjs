import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";
import {test} from "node:test";
import {simulateShot} from "./engine.mjs";
const {JSDOM}=await import(process.env.SKY_JSDOM?pathToFileURL(process.env.SKY_JSDOM).href:"jsdom");
const html=await readFile(new URL("./index.html",import.meta.url),"utf8");
let roll=0;
async function boot(reduced=true){
 const dom=new JSDOM(html,{url:"http://localhost/preview/index.html",pretendToBeVisual:true});
 const w=dom.window,d=w.document,q=[];
 const saved={document:globalThis.document,requestAnimationFrame:globalThis.requestAnimationFrame};
 globalThis.document=d;
 if(reduced)w.localStorage.setItem("arcadex.sky-artillery.reduce-motion","true");
 globalThis.requestAnimationFrame=f=>(q.push(f),q.length);
 const get=id=>d.getElementById(id);
 const key=(value,type="keydown",time=0)=>{
  const e=new w.KeyboardEvent(type,{key:value,code:value===" "?"Space":value,bubbles:true,cancelable:true});
  Object.defineProperty(e,"timeStamp",{value:time});d.body.dispatchEvent(e);
 };
 try{await import(`./ui.mjs?historyQA=${++roll}`);}
 catch(e){w.close();Object.assign(globalThis,saved);throw e;}
 return {get,key,click:id=>get(id).click(),inject:id=>get(id).dispatchEvent(new w.MouseEvent("click",{bubbles:true})),
  text:id=>get(id).textContent, hp:()=>[...d.querySelectorAll("[data-hp]")].map(n=>n.textContent),
  tick:time=>{const next=q.shift();assert.ok(next);next(time);},queued:()=>q.length,
  range:(id,v)=>{get(id).value=String(v);get(id).dispatchEvent(new w.Event("input",{bubbles:true}));},
  close:()=>{get("restart").click();w.close();Object.assign(globalThis,saved);}};
}
const trace=(s,kind)=>s.get("arena").querySelector(`[data-aim-path="${kind}"]`);
const rounded=n=>Math.round(n*100)/100;
const points=shot=>shot.points.map(([x,y])=>`${rounded(x)},${rounded(y)}`).join(" ");
const path=(w,col=true,p=0,a=44)=>points(simulateShot({player:p,angle:a,power:65,wind:w,withColumn:col}));
test("practice defaults to no stale trace and can reveal exact historical marks without changing forecast or result",async()=>{
 const s=await boot();
 try {
  const row=s.get("path-history"), toggle=s.get("path-history-toggle");
  if(!row) {
   // Executable stock reproduction: a completed calm shot remains labeled just "flight",
   // including next to the new exactly engine-matched wind-right prediction.
   s.range("angle",44);s.click("fire");
   assert.equal(trace(s,"flight").getAttribute("points"),path(0));
   assert.equal(trace(s,"practice").getAttribute("points"),path(2));
   assert.notEqual(trace(s,"flight").getAttribute("points"),trace(s,"practice").getAttribute("points"));
   assert.fail("Stock: full previous calm shot auto-rendered without a historical label or switch");
  }
  assert.equal(row.hidden,true);assert.equal(toggle.disabled,true);
  const lessons=s.get("lesson-select");lessons.value="column";
  lessons.dispatchEvent(new lessons.ownerDocument.defaultView.Event("change",{bubbles:true}));
  s.range("angle",44);s.click("fire");
  assert.equal(row.hidden,false);assert.equal(toggle.getAttribute("aria-pressed"),"false");
  assert.equal(trace(s,"past"),null);assert.equal(trace(s,"flight"),null);
  assert.equal(trace(s,"practice").getAttribute("points"),path(2));
  assert.equal(trace(s,"no-column").getAttribute("points"),path(2,false));
  const state=["turn-label","wind-label","angle-value","power-value","shot-status","lesson-feedback"].map(s.text);
  const hp=s.hp();
  s.click("path-history-toggle");
  assert.equal(toggle.getAttribute("aria-pressed"),"true");
  assert.equal(trace(s,"past").getAttribute("points"),path(0));
  assert.ok(trace(s,"past").firstElementChild.matches(".past-path-mark"));
  assert.match(s.text("path-history-wind"),/Ô vuông rỗng.*Gió lúc bắn: lặng/);
  assert.deepEqual(["turn-label","wind-label","angle-value","power-value","shot-status","lesson-feedback"].map(s.text),state);
  assert.deepEqual(s.hp(),hp);
  s.click("path-history-toggle");assert.equal(trace(s,"past"),null);
  assert.equal(toggle.getAttribute("aria-pressed"),"false");
 }finally{s.close();}
});
test("live projectile remains active, overlay updates to the next committed shot, reset clears preference",async()=>{
 const s=await boot(false);
 try {
  s.range("angle",44);s.click("fire");s.tick(0);s.tick(720);s.click("path-history-toggle");
  assert.equal(trace(s,"past").getAttribute("points"),path(0));
  s.click("fire");s.tick(721);s.tick(722);s.tick(1000);
  assert.equal(trace(s,"past"),null);assert.ok(trace(s,"flight"));
  assert.equal(s.get("path-history-toggle").disabled,true);
  s.inject("path-history-toggle");
  assert.equal(s.get("path-history-toggle").getAttribute("aria-pressed"),"true");
  s.tick(1442);
  assert.equal(trace(s,"past").getAttribute("points"),path(2));
  assert.match(s.text("path-history-wind"),/phải 2/);
  s.click("restart");
  assert.equal(s.get("path-history").hidden,true);
  assert.equal(s.get("path-history-toggle").getAttribute("aria-pressed"),"false");
  assert.equal(trace(s,"past"),null);
 }finally{s.close();}
});
test("1v1 has no switch, retains exact prior flight and 13-point next-turn lead",async()=>{
 const s=await boot();
 try{
  s.click("fire");s.click("path-history-toggle");s.click("mode-local");
  assert.equal(s.get("path-history").hidden,true);s.inject("path-history-toggle");
  s.click("fire");
  assert.equal(trace(s,"flight").getAttribute("points"),path(0,true,0,45));
  assert.equal(trace(s,"local").getAttribute("points").split(" ").length,13);
  assert.equal(trace(s,"past"),null);assert.deepEqual(s.hp(),["100/100","66/100"]);
  s.click("mode-practice");assert.equal(s.get("path-history").hidden,true);
 }finally{s.close();}
});
