import setTestMotion from "./tools/test-motion.cjs";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
import {test} from "node:test";
const {JSDOM,VirtualConsole}=await import(process.env.SKY_JSDOM?pathToFileURL(process.env.SKY_JSDOM).href:"jsdom");
const file=process.env.SKY_GUIDE_OFFLINE;
if(!file) throw Error("Set SKY_GUIDE_OFFLINE to the built Sky Artillery HTML");
const html=readFileSync(file,"utf8");
function boot(reduced=true){
 const frames=[], errors=[];
 const console=new VirtualConsole();
 console.on("jsdomError",error=>errors.push(error.message));
 const dom=new JSDOM(html,{url:pathToFileURL(file).href,runScripts:"dangerously",virtualConsole:console,beforeParse(w){
  w.matchMedia=()=>({matches:reduced});setTestMotion(w,reduced);
  w.requestAnimationFrame=fn=>(frames.push(fn),frames.length);
 }});
 const w=dom.window,d=w.document;
 const get=id=>d.getElementById(id);
 const value=(id,v,type="input")=>{get(id).value=String(v);get(id).dispatchEvent(new w.Event(type,{bubbles:true}));};
 const guide=()=>get("mode-tip").textContent;
 const path=kind=>get("arena").querySelector(`[data-aim-path="${kind}"]`);
 const shoot=()=>get("fire").click();
 const step=t=>{const f=frames.shift();assert.ok(f,"RAF pending");f(t);};
 const close=()=>{dom.window.close();assert.deepEqual(errors,[]);};
 return {get,value,guide,path,shoot,step,close};
}
test("one dark line: idle calm no-column aim never promises a light line",()=>{
 const s=boot();
 try {
  s.value("power",1);
  assert.ok(s.path("practice"));assert.equal(s.path("calm"),null);assert.equal(s.path("no-column"),null);
  assert.match(s.guide(),/Chỉ có đường đậm/);assert.doesNotMatch(s.guide(),/đường nhạt/i);
  s.value("lesson-select","aim","change");
  assert.equal(s.path("calm"),null);assert.match(s.guide(),/Chỉ có đường đậm/);
 }finally{s.close();}
});
test("two lines: free and column lessons describe their distinct actual comparisons",()=>{
 const s=boot();
 try {
  assert.ok(s.path("calm"));assert.equal(s.path("no-column"),null);
  assert.match(s.guide(),/Đường nhạt.*bỏ gió và cột khí/);
  s.value("power",1);s.value("lesson-select","column","change");
  assert.ok(s.path("no-column"));assert.equal(s.path("calm"),null);
  assert.match(s.guide(),/Đường nhạt bỏ cột khí, giữ nguyên gió ngang/);
  s.value("lesson-select","free","change");
  assert.equal(s.path("no-column"),null);assert.match(s.guide(),/Chỉ có đường đậm/);
 }finally{s.close();}
});
test("in-flight guidance describes hidden preview and restores after settling",()=>{
 const s=boot(false);
 try {
  s.value("lesson-select","column","change");
  s.shoot();
  assert.equal(s.path("practice"),null);assert.equal(s.path("no-column"),null);
  assert.match(s.guide(),/Đạn đang bay.*trở lại/);
  s.step(0);s.step(720);
  assert.ok(s.path("practice"));assert.ok(s.path("no-column"));
  assert.match(s.guide(),/Đường nhạt bỏ cột khí, giữ nguyên gió ngang/);
 }finally{s.close();}
});
test("1v1 keeps only the existing short lead and Practice guide does not leak",()=>{
 const s=boot();
 try {
  s.get("mode-local").click();
  assert.match(s.guide(),/Chuyền máy khi đổi lượt/);
  assert.equal(s.path("local").getAttribute("points").split(" ").length,13);
  assert.equal(s.path("practice"),null);assert.equal(s.path("no-column"),null);
 }finally{s.close();}
});
