import setTestMotion from "./tools/test-motion.cjs";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {mkdtempSync, readFileSync, rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath, pathToFileURL} from "node:url";
import {test} from "node:test";

const {JSDOM, VirtualConsole}=await import(process.env.SKY_JSDOM?pathToFileURL(process.env.SKY_JSDOM).href:"jsdom");
const prebuilt=process.env.SKY_FORECAST_LEGEND_HTML;
const temp=prebuilt?null:mkdtempSync(join(tmpdir(),"sky-legend-"));
const file=prebuilt??join(temp,"phao-dai-gio.html");
let html;
try {
 if(temp)execFileSync(process.execPath,[fileURLToPath(new URL("./tools/build-pixel-offline.mjs",import.meta.url)),fileURLToPath(new URL(".",import.meta.url)),file]);
 html=readFileSync(file,"utf8");
} finally {if(temp)rmSync(temp,{recursive:true,force:true});}

const copy={
 ready:"Quỹ đạo dự kiến",
 calm:"Đường nhạt: bỏ gió ngang và cột khí",
 column:"Đường nhạt: bỏ cột khí, giữ gió ngang",
 local:"Đoạn đầu đường ngắm",
 flight:"Đường ngắm tạm ẩn: đạn đang bay",
 practiceEnd:"Đường ngắm ẩn: đã hạ bia",
 localEnd:"Đường ngắm ẩn: trận đã kết thúc",
};
function boot(t,motion="animated"){
 let frames=[], time=0;
 const errors=[], vc=new VirtualConsole();
 vc.on("jsdomError",e=>errors.push(e.message));
 const dom=new JSDOM(html,{url:pathToFileURL(file).href,runScripts:"dangerously",virtualConsole:vc,beforeParse(w){
  w.matchMedia=()=>({matches:motion==="reduced"});setTestMotion(w,motion==="reduced");
  if(motion!=="no-raf")w.requestAnimationFrame=f=>(frames.push(f),frames.length);
 }});
 const w=dom.window,d=w.document,node=id=>d.getElementById(id),arena=node("arena");
 t.after(()=>{w.close();assert.deepEqual(errors,[]);});
 const click=id=>node(id).click();
 const change=(id,value,type="input")=>{node(id).value=String(value);node(id).dispatchEvent(new w.Event(type,{bubbles:true}));};
 const frame=delta=>{time+=delta;const current=frames;frames=[];for(const cb of current)cb(time);};
 const hp=()=>[...d.querySelectorAll("[data-hp]")].map(n=>n.textContent);
 const path=kind=>Boolean(arena.querySelector('[data-aim-path="'+kind+'"]'));
 const legend=()=>node("legend-path").textContent;
 const fire=(angle,power)=>{change("angle",angle);change("power",power);click("fire");};
 return {node,arena,click,change,fire,legend,frame,hp,path};
}

test("ready Practice legend follows the comparison actually displayed",t=>{
 const s=boot(t);
 assert.equal(s.path("practice"),true);
 assert.equal(s.path("calm"),true);
 assert.equal(s.legend(),copy.calm);
 s.change("power",1);
 assert.equal(s.path("calm"),false);
 assert.equal(s.legend(),copy.ready);
 s.change("lesson-select","column","change");
 assert.equal(s.path("no-column"),true);
 assert.equal(s.legend(),copy.column);
 s.change("lesson-select","aim","change");
 assert.equal(s.path("no-column"),false);
 assert.equal(s.legend(),copy.ready);
});
test("Practice flight suppresses aim legend then restores the active column lesson after settle",t=>{
 const s=boot(t);
 s.change("lesson-select","column","change");
 s.click("fire");
 assert.equal(s.arena.dataset.forecast,"none");
 assert.equal(s.path("no-column"),false);
 assert.equal(s.legend(),copy.flight);
 const observer=new (s.node("arena").ownerDocument.defaultView.MutationObserver)(()=>{});
 observer.observe(s.node("legend-path"),{childList:true});
 s.frame(10);s.frame(250);
 assert.equal(s.legend(),copy.flight);
 assert.equal(observer.takeRecords().length,0,"frames do not rewrite unchanged legend");
 observer.disconnect();
 assert.match(s.node("turn-label").textContent,/ĐẠN ĐANG BAY/);
 s.frame(470);
 assert.deepEqual(s.hp(),["100/100","66/100"]);
 assert.equal(s.path("no-column"),true);
 assert.equal(s.legend(),copy.column);
 assert.equal(s.node("shot-recap").hidden,false);
 s.click("path-history-toggle");
 assert.equal(s.path("past"),true);
 assert.equal(s.legend(),copy.column);
});
test("Practice finished copy does not mention flight or revive preview when showing past path",t=>{
 const s=boot(t,"reduced");
 s.change("lesson-select","column","change");
 for(const power of [92,92,95])s.fire(15,power);
 assert.deepEqual(s.hp(),["100/100","0/100"]);
 assert.equal(s.arena.dataset.forecast,"none");
 assert.equal(s.legend(),copy.practiceEnd);
 assert.equal((s.node("fire").getAttribute("aria-disabled")==="true"),true);
 s.click("path-history-toggle");
 assert.equal(s.path("past"),true);
 assert.equal(s.legend(),copy.practiceEnd);
 s.click("restart");
 assert.deepEqual(s.hp(),["100/100","100/100"]);
 assert.equal(s.path("no-column"),true);
 assert.equal(s.legend(),copy.column);
 assert.equal(s.node("shot-recap").hidden,true);
});
test("local lead is present only when aimable; no stale flight caption after settle or mode change",t=>{
 const s=boot(t);
 s.click("mode-local");
 assert.equal(s.legend(),copy.local);
 assert.equal(s.path("local"),true);
 s.click("fire");
 assert.equal(s.path("local"),false);
 assert.equal(s.legend(),copy.flight);
 s.frame(12);s.frame(720);
 assert.equal(s.path("local"),true);
 assert.equal(s.legend(),copy.local);
 assert.match(s.node("turn-label").textContent,/LƯỢT 2.*MÂY/);
 s.click("fire");
 s.frame(8);
 s.click("mode-practice");
 assert.equal(s.legend(),copy.calm);
 s.frame(720);
 assert.equal(s.legend(),copy.calm);
 assert.match(s.node("turn-label").textContent,/LẦN BẮN 1/);
});
test("local victory with no RAF reports ended, not a visible lead or temporary flight",t=>{
 const s=boot(t,"no-raf");
 s.click("mode-local");
 for(const power of [92,1,92,1,95])s.fire(15,power);
 assert.deepEqual(s.hp(),["100/100","0/100"]);
 assert.equal(s.legend(),copy.localEnd);
 assert.equal(s.path("local"),false);
 assert.equal((s.node("fire").getAttribute("aria-disabled")==="true"),true);
 s.click("restart");
 assert.equal(s.legend(),copy.local);
 assert.equal(s.path("local"),true);
});
