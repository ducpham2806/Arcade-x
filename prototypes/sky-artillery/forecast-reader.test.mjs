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
 try{await import(`./ui.mjs?forecastQA=${++roll}`);}
 catch(e){w.close();Object.assign(globalThis,saved);throw e;}
 return {get,key,click:id=>get(id).click(),inject:id=>get(id).dispatchEvent(new w.MouseEvent("click",{bubbles:true})),
  text:id=>get(id).textContent, hp:()=>[...d.querySelectorAll("[data-hp]")].map(n=>n.textContent),
  tick:time=>{const next=q.shift();assert.ok(next);next(time);},queued:()=>q.length,
  range:(id,v)=>{get(id).value=String(v);get(id).dispatchEvent(new w.Event("input",{bubbles:true}));},
  close:()=>{get("restart").click();w.close();Object.assign(globalThis,saved);}};
}
const trace=(s,kind)=>s.get("arena").querySelector(`[data-aim-path="${kind}"]`);
const points=shot=>shot.points.map(pair=>pair.map(n=>Math.round(n*100)/100).join(",")).join(" ");
const desc=s=>s.get("arena").getAttribute("aria-describedby").split(" ");
test("open practice forecast has an accessible textual outcome without claiming a committed shot",async()=>{
 const s=await boot();
 try{
  const expected=simulateShot({player:0,angle:45,power:65,wind:0});
  assert.equal(expected.outcome,"hit");
  assert.equal(trace(s,"practice").getAttribute("points"),points(expected));
  assert.equal(trace(s,"practice").closest("[aria-hidden]").getAttribute("aria-hidden"),"true");
  const readout=s.get("forecast-reader");
  if(!readout){
   assert.equal(s.get("arena").getAttribute("aria-describedby"),"charge-help");
   assert.fail("Stock visual forecast is aria-hidden and arena description includes only charge instructions");
  }
  assert.equal(readout.hidden,false);
  assert.deepEqual(desc(s),["turn-label","wind-label","charge-help","forecast-reader"]);
  assert.equal(readout.getAttribute("aria-live"),null);
  const calm=simulateShot({player:0,angle:45,power:65,wind:0,withColumn:false});
  assert.equal(calm.outcome,"terrain");
  assert.equal(trace(s,"calm").getAttribute("points"),points(calm));
  assert.equal(s.text("forecast-reader"),"Dự kiến phát tiếp: Trúng bia. Bỏ cả gió ngang và cột khí: Đạn chạm sàn.");
  s.range("power",41);
  assert.match(s.text("forecast-reader"),/Dự kiến phát tiếp: Đạn chạm gò giữa/);
  assert.match(s.text("turn-label"),/LẦN BẮN 1/);
  assert.equal(s.get("shot-recap").hidden,true);
  assert.deepEqual(s.hp(),["100/100","100/100"]);
 }finally{s.close();}
});
test("column lesson describes the very same wind-and-geometry comparison as the drawn traces",async()=>{
 const s=await boot();
 try{
  s.range("angle",44);s.click("fire");
  const lesson=s.get("lesson-select");lesson.value="column";
  lesson.dispatchEvent(new lesson.ownerDocument.defaultView.Event("change",{bubbles:true}));
  const now={player:0,angle:44,power:65,wind:2};
  const raw=simulateShot(now),noColumn=simulateShot({...now,withColumn:false});
  assert.equal(raw.outcome,"offboard");
  assert.equal(noColumn.outcome,"hit");
  assert.notEqual(simulateShot({...now,withColumn:false,wind:0}).outcome,noColumn.outcome);
  assert.equal(trace(s,"practice").getAttribute("points"),points(raw));
  assert.equal(trace(s,"no-column").getAttribute("points"),points(noColumn));
  assert.equal(s.text("forecast-reader"),"Dự kiến phát tiếp: Đạn ra ngoài sân. Bỏ riêng cột khí, cùng gió ngang: Trúng bia.");
  assert.match(s.text("recap-detail"),/gió lúc bắn: lặng.*Trúng bia/i);
  assert.equal(s.text("lesson-feedback"),"");
  assert.deepEqual(s.hp(),["100/100","66/100"]);
 }finally{s.close();}
});
test("forecast clears in flight and in 1v1 instead of revealing a complete trajectory",async()=>{
 const s=await boot(false),readout=s.get("forecast-reader");
 try{
  s.click("fire");
  assert.equal(readout.hidden,true);assert.equal(readout.textContent,"");assert.deepEqual(desc(s),["turn-label","wind-label","charge-help"]);
  s.tick(0);s.tick(720);
  assert.equal(readout.hidden,false);assert.match(s.text("forecast-reader"),/Dự kiến phát tiếp/);
  s.click("mode-local");
  assert.equal(s.get("arena").ownerDocument.activeElement,s.get("arena"));
  assert.equal(readout.hidden,true);assert.equal(readout.textContent,"");
  assert.deepEqual(desc(s),["turn-label","wind-label","wind-forecast","charge-help"]);
  assert.equal(s.text("wind-forecast"),"Gió vòng sau: → phải 2");
  assert.equal(trace(s,"local").getAttribute("points").split(" ").length,13);
  assert.equal(trace(s,"practice"),null);
  s.click("mode-practice");assert.equal(readout.hidden,false);
 }finally{s.close();}
});
