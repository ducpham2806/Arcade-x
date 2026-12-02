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
 const dispatch=(id,type,value)=>{
  get(id).value=String(value);get(id).dispatchEvent(new w.Event(type,{bubbles:true}));
 };
 try{await import(`./ui.mjs?lessonQA=${++roll}`);}
 catch(e){w.close();Object.assign(globalThis,saved);throw e;}
 return {
  get,
  click:id=>get(id).click(),
  choose:value=>dispatch("lesson-select","change",value),
  range:(id,value)=>dispatch(id,"input",value),
  key:(key,type="keydown",stamp=0)=>{
   const e=new w.KeyboardEvent(type,{code:key===" "?"Space":key,key,bubbles:true,cancelable:true});
   Object.defineProperty(e,"timeStamp",{value:stamp});get("arena").dispatchEvent(e);
  },
  result:()=>get("lesson-feedback").dataset.result,
  text:id=>get(id).textContent,
  hp:()=>[...d.querySelectorAll("[data-hp]")].map(n=>n.textContent),
  tick:now=>{const next=q.shift();assert.ok(next);next(now);},
  close:()=>{get("restart").click();w.close();Object.assign(globalThis,saved)}
 };
}
test("free default and native selector; neither choice nor preview nor a cancelled charge resolves a lesson",async()=>{
 const s=await boot();
 try{
  assert.equal(s.get("lesson-select").value,"free");
  assert.equal(s.get("lesson-hint").hidden,true);
  assert.equal(s.get("lesson-feedback").getAttribute("role"),"status");
  s.choose("aim");s.range("angle",44);
  assert.match(s.text("lesson-hint"),/44° \/ 65%/);
  assert.equal(s.result(),"idle");
  assert.deepEqual(s.hp(),["100/100","100/100"]);
  s.key(" ","keydown",100);assert.equal(s.get("lesson-select").disabled,true);
  s.choose("column");assert.equal(s.get("lesson-select").value,"aim");
  s.key("Escape");s.key(" ","keyup",600);
  assert.equal(s.result(),"idle");
  assert.equal(s.get("lesson-select").disabled,false);
  assert.deepEqual(s.hp(),["100/100","100/100"]);
 }finally{s.close();}
});
test("aim requires a changed committed hit; defaults and deliberate miss do not satisfy it",async()=>{
 const s=await boot();
 try{
  s.choose("aim");s.click("fire");
  assert.equal(s.result(),"miss");assert.match(s.text("lesson-feedback"),/vẫn dùng 45°/);
  assert.deepEqual(s.hp(),["100/100","66/100"]);
  s.click("restart");assert.equal(s.result(),"idle");assert.equal(s.get("lesson-select").value,"aim");
  s.range("angle",15);s.range("power",15);s.click("fire");
  assert.equal(s.result(),"miss");assert.match(s.text("lesson-feedback"),/chưa trúng/);
  assert.deepEqual(s.hp(),["100/100","100/100"]);
  s.click("restart");s.range("angle",44);s.click("fire");
  assert.equal(s.result(),"pass");assert.match(s.text("lesson-feedback"),/bắn trúng bia/);
  assert.deepEqual(s.hp(),["100/100","66/100"]);
 }finally{s.close();}
});
test("column requires traversal and changed same-wind outcome; it does not merely require hit",async()=>{
 const s=await boot();
 try{
  s.choose("column");s.range("angle",15);s.range("power",15);s.click("fire");
  assert.equal(s.result(),"miss");assert.match(s.text("lesson-feedback"),/chưa qua cột/);
  s.click("restart");s.click("fire");
  assert.equal(s.result(),"pass");assert.match(s.text("lesson-feedback"),/Trúng bia.*Bỏ riêng cột khí.*chạm sàn/);
  assert.match(s.text("wind-label"),/phải.*2/);
  assert.match(s.text("legend-path"),/bỏ cột khí, giữ gió ngang/);
  const round=n=>Math.round(n*100)/100;
  const points=simulateShot({player:0,angle:45,power:65,wind:2,withColumn:false}).points.map(([x,y])=>`${round(x)},${round(y)}`).join(" ");
  assert.equal(s.get("arena").querySelector('[data-aim-path="no-column"]').getAttribute("points"),points);
  assert.equal(s.get("arena").querySelector('[data-aim-path="calm"]'),null);
  s.click("fire");
  // Right wind +2: true falls to terrain, replay same wind without column hits the target.
  assert.equal(s.result(),"pass");assert.match(s.text("lesson-feedback"),/chạm sàn.*Bỏ riêng cột khí.*Trúng bia/);
  s.click("fire");
  // Left wind -2: actual passes the column, both outcomes are terrain; the old calm comparator would hide the distinction.
  assert.equal(s.result(),"miss");assert.match(s.text("lesson-feedback"),/qua cột nhưng kết quả không đổi/);
  s.click("restart");s.range("angle",17);s.range("power",98);s.click("fire");
  assert.equal(s.result(),"pass");assert.match(s.text("lesson-feedback"),/ra ngoài sân.*Trúng bia/);
 }finally{s.close();}
});
test("wind lesson isolates horizontal wind from the column and judges the conditions at launch",async()=>{
 const s=await boot();
 try{
  const arena=s.get("arena");
  const calmTrace=()=>arena.querySelector('[data-aim-path="no-wind"]');
  s.choose("wind");
  assert.match(s.text("forecast-reader"),/hai quỹ đạo trùng nhau/);
  assert.equal(calmTrace(),null);
  s.click("fire");
  assert.equal(s.result(),"miss");
  assert.match(s.text("lesson-feedback"),/Phát này dùng gió lặng/);
  assert.match(s.text("wind-label"),/phải.*2/);
  const calm=simulateShot({player:0,angle:45,power:65,wind:0,withColumn:true});
  const points=calm.points.map(pair=>pair.map(n=>Math.round(n*100)/100).join(",")).join(" ");
  assert.equal(calmTrace().getAttribute("points"),points);
  assert.equal(calm.outcome,"hit");
  assert.equal(simulateShot({player:0,angle:45,power:65,wind:0,withColumn:false}).outcome,"terrain");
  assert.equal(s.text("forecast-reader"),"Dự kiến phát tiếp: Đạn chạm sàn. Gió ngang lặng, giữ cột khí: Trúng bia.");
  assert.equal(s.result(),"miss");
  s.click("fire");
  assert.equal(s.result(),"pass");
  assert.match(s.text("lesson-feedback"),/phải 2.*chạm sàn.*gió ngang lặng.*Trúng bia/);
  assert.match(s.text("wind-label"),/trái.*2/);
  assert.match(s.text("wind-explain"),/giữ nguyên cột khí.*Trúng bia/);
  assert.deepEqual(s.hp(),["100/100","66/100"]);

  s.range("power",10);
  s.click("fire");
  assert.equal(s.result(),"miss");
  assert.match(s.text("lesson-feedback"),/tìm một phát mà gió làm đổi giữa trúng và trượt/);
  s.click("mode-local");
  assert.equal(s.get("lesson-panel").hidden,true);
  assert.equal(calmTrace(),null);
  assert.equal(s.get("forecast-reader").hidden,true);
 }finally{s.close();}
});
test("normal flight settles once; selector is inert during flight and reset invalidates queued completion",async()=>{
 const s=await boot(false);
 try{
  s.choose("aim");s.range("angle",44);s.click("fire");
  assert.equal(s.get("lesson-select").disabled,true);
  assert.equal(s.result(),"idle");assert.deepEqual(s.hp(),["100/100","100/100"]);
  s.choose("column");assert.equal(s.get("lesson-select").value,"aim");
  s.tick(100);s.tick(820);
  assert.equal(s.result(),"pass");assert.equal(s.get("lesson-select").value,"aim");
  s.click("restart");s.range("angle",44);s.click("fire");s.click("restart");
  // Stale impact RAF and stale shot RAF, both from invalidated animation IDs.
  s.tick(900);s.tick(910);
  assert.equal(s.result(),"idle");assert.deepEqual(s.hp(),["100/100","100/100"]);
 }finally{s.close();}
});
test("1v1 clears and hides lesson, ignores synthetic changes, still scores and changes turn",async()=>{
 const s=await boot();
 try{
  s.choose("column");s.click("fire");assert.equal(s.result(),"pass");
  s.click("mode-local");
  assert.equal(s.get("lesson-panel").hidden,true);
  assert.equal(s.get("lesson-select").value,"free");
  assert.equal(s.get("lesson-select").disabled,true);
  s.choose("aim");assert.equal(s.get("lesson-select").value,"free");
  s.click("fire");assert.deepEqual(s.hp(),["100/100","66/100"]);
  assert.match(s.text("turn-label"),/LƯỢT 2 · ĐỘI MÂY/);
  assert.equal(s.result(),"idle");
  s.click("mode-practice");
  assert.equal(s.get("lesson-panel").hidden,false);assert.equal(s.result(),"idle");
  assert.equal(s.get("lesson-select").value,"free");
 }finally{s.close();}
});
