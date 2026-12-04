import setTestMotion from "./tools/test-motion.cjs";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {mkdtempSync,readFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import {test} from "node:test";
const {JSDOM,VirtualConsole}=await import(process.env.SKY_JSDOM?pathToFileURL(process.env.SKY_JSDOM).href:"jsdom");
const prebuilt=process.env.SKY_COMPARISON_OFFLINE;
const temporary=prebuilt?null:mkdtempSync(join(tmpdir(),"sky-forecast-"));
const file=prebuilt??join(temporary,"phao-dai-gio.html");
let html;
try{
 if(temporary)execFileSync(process.execPath,[fileURLToPath(new URL("./tools/build-pixel-offline.mjs",import.meta.url)),fileURLToPath(new URL(".",import.meta.url)),file],{stdio:"pipe"});
 html=readFileSync(file,"utf8");
}finally{
 if(temporary)rmSync(temporary,{recursive:true,force:true});
}
function boot(reduced=true){
 const frames=[], errors=[], vc=new VirtualConsole();
 vc.on("jsdomError",error=>errors.push(error.message));
 const dom=new JSDOM(html,{url:pathToFileURL(file).href,runScripts:"dangerously",virtualConsole:vc,beforeParse(w){
  w.matchMedia=()=>({matches:reduced});setTestMotion(w,reduced);
  w.requestAnimationFrame=fn=>(frames.push(fn),frames.length);
 }});
 const w=dom.window,d=w.document;
 const get=id=>d.getElementById(id);
 const input=(id,v,type="input")=>{get(id).value=String(v);get(id).dispatchEvent(new w.Event(type,{bubbles:true}));};
 const path=kind=>get("arena").querySelector('[data-aim-path="'+kind+'"]');
 const step=t=>{const f=frames.shift();assert.ok(f,"RAF pending");f(t);};
 const close=()=>{w.close();assert.deepEqual(errors,[]);};
 return {get,input,path,step,close,read:()=>get("forecast-reader").textContent,desc:()=>get("arena").getAttribute("aria-describedby")};
}
test("free or aim reveals the differently resolved calm trace without announcing a committed shot",()=>{
 const s=boot();
 try{
  assert.ok(s.path("calm"));assert.ok(s.path("practice"));
  assert.equal(s.get("forecast-reader").getAttribute("aria-live"),null);
  assert.equal(s.desc(),"turn-label wind-label charge-help forecast-reader");
  assert.equal(s.read(),"Dự kiến phát tiếp: Trúng bia. Bỏ cả gió ngang và cột khí: Đạn chạm sàn.");
  s.input("lesson-select","aim","change");
  assert.ok(s.path("calm"));assert.match(s.read(),/Bỏ cả gió ngang và cột khí: Đạn chạm sàn\./);
  assert.equal(s.get("shot-recap").hidden,true);
 }finally{s.close();}
});
test("idle one-line forecast does not report a hidden comparison; dedicated column has its own wording",()=>{
 const s=boot();
 try{
  s.input("power",1);
  assert.ok(s.path("practice"));assert.equal(s.path("calm"),null);
  assert.match(s.read(),/^Dự kiến phát tiếp:/);assert.doesNotMatch(s.read(),/Bỏ/);
  s.input("lesson-select","column","change");assert.ok(s.path("no-column"));assert.equal(s.path("calm"),null);
  assert.match(s.read(),/Bỏ riêng cột khí, cùng gió ngang:/);assert.doesNotMatch(s.read(),/Bỏ cả gió/);
 }finally{s.close();}
});
test("same aim with nonzero wind reads both effects in free play but only the column in column lesson",()=>{
 const s=boot();
 try{
  s.input("angle",44);s.get("fire").click();
  assert.ok(s.path("calm"));assert.equal(s.read(),"Dự kiến phát tiếp: Đạn ra ngoài sân. Bỏ cả gió ngang và cột khí: Đạn chạm sàn.");
  s.input("lesson-select","column","change");
  assert.ok(s.path("no-column"));assert.equal(s.read(),"Dự kiến phát tiếp: Đạn ra ngoài sân. Bỏ riêng cột khí, cùng gió ngang: Trúng bia.");
 }finally{s.close();}
});
test("clear readout in flight and local 1v1, restore on re-entering practice",()=>{
 const s=boot(false);
 try{
  s.get("fire").click();
  assert.equal(s.get("forecast-reader").hidden,true);assert.equal(s.read(),"");assert.equal(s.desc(),"turn-label wind-label charge-help");
  s.step(0);s.step(720);assert.ok(s.path("calm"));assert.equal(s.get("forecast-reader").hidden,false);
  s.get("mode-local").click();assert.ok(s.path("local"));assert.equal(s.read(),"");assert.equal(s.desc(),"turn-label wind-label wind-forecast charge-help");
  s.get("mode-practice").click();assert.match(s.read(),/Dự kiến phát tiếp:/);
 }finally{s.close();}
});
