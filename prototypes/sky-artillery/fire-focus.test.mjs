import setTestMotion from "./tools/test-motion.cjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const require=createRequire(import.meta.url);
const { JSDOM,VirtualConsole }=require(process.env.SKY_JSDOM||"jsdom");
const built=process.env.SKY_FIRE_FOCUS_OFFLINE;

function fixture({ reduced=false, raf=true }={}){
 const frames=[],errors=[],vc=new VirtualConsole();
 vc.on("jsdomError",error=>errors.push(error));
 const dom=new JSDOM(readFileSync(built,"utf8"),{runScripts:"dangerously",virtualConsole:vc,pretendToBeVisual:true,beforeParse(w){
  w.matchMedia=()=>({matches:reduced});setTestMotion(w,reduced);
  w.requestAnimationFrame=raf?cb=>(frames.push(cb),frames.length):undefined;
  w.cancelAnimationFrame=()=>{};
 }});
 const w=dom.window,d=w.document,id=x=>d.getElementById(x),arena=id("arena"),button=id("fire"),calls=[];
 const nativeFocus=arena.focus.bind(arena);
 arena.focus=options=>{calls.push([options?.preventScroll,button.disabled]);nativeFocus(options);};
 const click=(detail=0)=>button.dispatchEvent(new w.MouseEvent("click",{bubbles:true,cancelable:true,detail}));
 const key=(name)=>d.activeElement.dispatchEvent(new w.KeyboardEvent("keydown",{key:name,bubbles:true,cancelable:true}));
 const tick=t=>frames.splice(0).forEach(fn=>fn(t));
 return {d,id,button,arena,calls,click,key,tick,end:()=>{tick(100);tick(900);},focus:()=>button.focus(),close:()=>{try{assert.deepEqual(errors,[]);}finally{w.close();}}};
}
const run=(name,fn,options)=>test(name,{skip:!built&&"Set SKY_FIRE_FOCUS_OFFLINE to a built HTML candidate"},()=>{
 const g=fixture(options);
 try{fn(g);}finally{g.close();}
});
run("animated keyboard activation retains fire focus; arena keys work after focusing the arena",s=>{
 s.focus();s.click();
 assert.equal(s.d.activeElement,s.button);
 assert.deepEqual(s.calls,[]);
 assert.equal((s.button.getAttribute("aria-disabled")==="true"),true);
 assert.match(s.id("turn-label").textContent,/ĐẠN ĐANG BAY/);
 s.end();
 assert.match(s.id("turn-label").textContent,/LẦN BẮN 2/);
 s.arena.focus();
 assert.equal(s.key("ArrowUp"),false);
 assert.equal(s.id("angle").value,"46");
 assert.equal(s.key("f"),false);
 assert.match(s.id("turn-label").textContent,/ĐẠN ĐANG BAY/);
});
run("accepted animated keyboard activation retains focus during 1v1 without extra turns or completion stealing focus",s=>{
 s.id("mode-local").click();s.calls.length=0;
 s.focus();s.click();assert.equal(s.d.activeElement,s.button);
 s.id("restart").focus();s.end();
 assert.match(s.id("turn-label").textContent,/LƯỢT 2 · ĐỘI MÂY/);
 assert.equal(s.d.activeElement,s.id("restart"));
 assert.equal(s.calls.length,0);
});
run("pointer activation on focused fire button does not move focus",s=>{
 s.focus();s.click(1);s.end();assert.deepEqual(s.calls,[]);
 assert.match(s.id("turn-label").textContent,/LẦN BẮN 2/);
});
run("synthetic click not owning button focus and a rejected in-flight click do not move focus",s=>{
 s.id("restart").focus();s.click();s.click();
 assert.equal(s.d.activeElement,s.id("restart"));assert.deepEqual(s.calls,[]);
 s.end();assert.match(s.id("turn-label").textContent,/LẦN BẮN 2/);
});
for(const [name,options] of [["reduced motion",{reduced:true}],["no RAF",{raf:false}]]){
 run(name+" keeps still-enabled fire focus",s=>{
  s.focus();s.click();assert.equal(s.d.activeElement,s.button);
  assert.equal((s.button.getAttribute("aria-disabled")==="true"),false);assert.deepEqual(s.calls,[]);
  assert.match(s.id("turn-label").textContent,/LẦN BẮN 2/);
 },options);
}
run("arena shortcut already has focus and does not redundantly move it",s=>{
 s.arena.focus();s.calls.length=0;s.key("f");s.end();
 assert.equal(s.d.activeElement,s.arena);assert.deepEqual(s.calls,[]);
 assert.match(s.id("turn-label").textContent,/LẦN BẮN 2/);
});
