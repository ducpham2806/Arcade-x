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
  Object.defineProperty(e,"timeStamp",{value:time});get("arena").dispatchEvent(e);
 };
 try{await import(`./ui.mjs?recapQA=${++roll}`);}
 catch(e){w.close();Object.assign(globalThis,saved);throw e;}
 return {get,key,click:id=>get(id).click(),inject:id=>get(id).dispatchEvent(new w.MouseEvent("click",{bubbles:true})),
  text:id=>get(id).textContent, hp:()=>[...d.querySelectorAll("[data-hp]")].map(n=>n.textContent),
  tick:time=>{const next=q.shift();assert.ok(next);next(time);},queued:()=>q.length,
  range:(id,v)=>{get(id).value=String(v);get(id).dispatchEvent(new w.Event("input",{bubbles:true}));},
  close:()=>{get("restart").click();w.close();Object.assign(globalThis,saved);}};
}
test("recap reveals only the last resolved practice shot and records its historical wind",async()=>{
 const s=await boot(false);
 try{
  assert.equal(s.get("shot-recap").hidden,true);
  s.range("angle",44);s.click("fire");
  assert.equal(s.get("shot-recap").hidden,true);
  assert.equal(s.get("retry-aim").disabled,true);
  s.inject("retry-aim");
  assert.deepEqual(s.hp(),["100/100","100/100"]);
  assert.equal(s.queued(),1);
  s.tick(100);s.tick(820);
  assert.equal(s.get("shot-recap").hidden,false);
  assert.match(s.text("recap-detail"),/Góc 44° · Lực 65% · Gió lúc bắn: lặng.*Trúng bia/);
  assert.match(s.text("wind-label"),/phải.*2/);
  assert.match(s.text("turn-label"),/LẦN BẮN 2/);
  assert.deepEqual(s.hp(),["100/100","66/100"]);
  s.range("angle",12);s.click("fire");
  assert.equal(s.get("retry-aim").disabled,true);
  assert.match(s.text("recap-detail"),/Góc 44°/);
 }finally{s.close();}
});
test("recall applies angle/force to the live wind, projects without firing, and preserves the lesson result",async()=>{
 const s=await boot();
 try{
  const lesson=s.get("lesson-select");
  lesson.value="aim";lesson.dispatchEvent(new lesson.ownerDocument.defaultView.Event("change",{bubbles:true}));
  s.range("angle",44);s.click("fire");
  const lessonResult=s.text("lesson-feedback"),shotText=s.text("shot-status");
  s.range("angle",70);s.range("power",20);
  s.click("retry-aim");
  assert.equal(s.text("angle-value"),"44°");assert.equal(s.text("power-value"),"65%");
  assert.match(s.text("recap-message"),/Hiện tại|hiện tại: .*phải.*Chưa bắn/);
  assert.equal(s.text("shot-status"),shotText);
  assert.equal(s.text("lesson-feedback"),lessonResult);
  assert.match(s.text("turn-label"),/LẦN BẮN 2/);
  assert.deepEqual(s.hp(),["100/100","66/100"]);
  const round=n=>Math.round(n*100)/100;
  const pts=simulateShot({player:0,angle:44,power:65,wind:2,withColumn:true}).points.map(([x,y])=>`${round(x)},${round(y)}`).join(" ");
  assert.equal(s.get("arena").querySelector('[data-aim-path="practice"]').getAttribute("points"),pts);
  s.click("fire");
  assert.match(s.text("recap-detail"),/Gió lúc bắn:.*phải.*2.*ngoài sân/);
  assert.equal(s.text("recap-message"),"");
 }finally{s.close();}
});
test("recall during charge is guarded; cancellation, restart and local 1v1 expose no accidental shot",async()=>{
 const s=await boot();
 try{
  s.click("fire");
  s.range("angle",52);s.range("power",42);
  s.key(" ","keydown",100);assert.equal(s.get("retry-aim").disabled,true);
  s.inject("retry-aim");s.key("Escape");s.key(" ","keyup",450);
  assert.equal(s.text("angle-value"),"52°");assert.equal(s.text("power-value"),"42%");
  assert.match(s.text("turn-label"),/LẦN BẮN 2/);
  s.click("restart");assert.equal(s.get("shot-recap").hidden,true);
  s.click("mode-local");s.click("fire");
  assert.equal(s.get("shot-recap").hidden,true);
  s.range("angle",60);
  s.inject("retry-aim");assert.equal(s.text("angle-value"),"60°");assert.match(s.text("turn-label"),/LƯỢT 2 · ĐỘI MÂY/);
  assert.deepEqual(s.hp(),["100/100","66/100"]);
  s.click("mode-practice");assert.equal(s.get("shot-recap").hidden,true);
 }finally{s.close();}
});
test("settled miss location is derived from impact and does not follow subsequent aim or wind",async()=>{
 const s=await boot();
 try{
  const expected=simulateShot({player:0,angle:45,power:50,wind:0});
  assert.equal(expected.outcome,"terrain");assert.ok(expected.impact[0]<816);
  s.range("power",50);s.click("fire");
  const settled=s.text("recap-detail");
  assert.match(settled,/Đạn chạm sàn.*trái tâm bia/);
  assert.match(s.text("wind-label"),/phải.*2/);
  s.range("power",95);
  assert.equal(s.text("recap-detail"),settled);
  s.click("restart");
  const long=simulateShot({player:0,angle:45,power:68,wind:0});
  assert.equal(long.outcome,"terrain");assert.ok(long.impact[0]>816);
  s.range("power",68);s.click("fire");
  assert.match(s.text("recap-detail"),/Đạn chạm sàn.*phải tâm bia/);
 }finally{s.close();}
});
test("confirmed offboard right explains exit in practice only, never rewrites hit or match status",async()=>{
 const s=await boot();
 try{
  const past=simulateShot({player:0,angle:45,power:75,wind:0});
  assert.equal(past.outcome,"offboard");assert.ok(past.impact[0]>960);
  s.range("power",75);s.click("fire");
  assert.match(s.text("recap-detail"),/ra ngoài sân.*mép phải/);
  assert.doesNotMatch(s.text("shot-status"),/mép/);
  s.click("restart");s.range("angle",44);s.click("fire");
  assert.match(s.text("recap-detail"),/Trúng bia/);
  assert.doesNotMatch(s.text("recap-detail"),/tâm bia|mép/);
  s.click("mode-local");s.range("power",75);s.click("fire");
  assert.equal(s.get("shot-recap").hidden,true);
  assert.equal(s.text("recap-detail"),"");
  assert.match(s.text("turn-label"),/LƯỢT 2 · ĐỘI MÂY/);
 }finally{s.close();}
});
