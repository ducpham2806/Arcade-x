import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";
import {test} from "node:test";

const {JSDOM}=await import(process.env.SKY_JSDOM?pathToFileURL(process.env.SKY_JSDOM).href:"jsdom");
const html=await readFile(new URL("./index.html",import.meta.url),"utf8");
let seq=0;
async function boot(){
 const dom=new JSDOM(html,{url:"http://localhost/preview/",pretendToBeVisual:true});
 const w=dom.window,d=w.document,id=x=>d.getElementById(x),focuses=[];
 const arena=id("arena"),focus=arena.focus.bind(arena);
 arena.focus=options=>{focuses.push(options);focus(options);};
 const save={document:globalThis.document,matchMedia:globalThis.matchMedia,requestAnimationFrame:globalThis.requestAnimationFrame};
 globalThis.document=d;globalThis.matchMedia=()=>({matches:true});
 globalThis.requestAnimationFrame=()=>1;
 try{await import(`./ui.mjs?mode-focus=${++seq}`);}
 catch(e){w.close();Object.assign(globalThis,save);throw e;}
 const key=(type,value,time)=>{
  const e=new w.KeyboardEvent(type,{key:value,code:value===" "?"Space":value,bubbles:true,cancelable:true});
  Object.defineProperty(e,"timeStamp",{value:time});
  return d.activeElement.dispatchEvent(e);
 };
 const choose=x=>{id(x).focus();id(x).click();};
 return {d,id,choose,key,focuses,armed:()=>id("charge-track").dataset.active==="true",close:()=>{id("restart").click();w.close();Object.assign(globalThis,save);}};
}
test("mode change transfers actual focus and Space shot to arena, keeping native controls independent",async()=>{
 const s=await boot();
 try {
  s.choose("mode-local");
  if(s.d.activeElement===s.id("mode-local")){
   assert.equal(s.key("keydown"," ",1),true,"base button retains native key");
   assert.equal(s.armed(),false);
   assert.fail("Stock focus trap: after switching, Space reaches the mode button and never starts charge");
  }
  assert.equal(s.d.activeElement,s.id("arena"));
  assert.deepEqual(s.focuses,[{preventScroll:true}]);
  assert.equal(s.key("keydown","ArrowUp",10),false);
  assert.equal(s.id("angle").value,"46");
  assert.equal(s.key("keydown"," ",100),false);assert.equal(s.armed(),true);
  assert.equal(s.key("keyup"," ",850),false);assert.equal(s.armed(),false);
  assert.match(s.id("turn-label").textContent,/LƯỢT 2 · ĐỘI MÂY/);
  s.choose("mode-practice");
  assert.equal(s.d.activeElement,s.id("arena"));
  assert.equal(s.key("keydown"," ",1000),false);assert.equal(s.armed(),true);
  assert.equal(s.key("keyup"," ",1750),false);assert.equal(s.armed(),false);
  assert.match(s.id("turn-label").textContent,/LẦN BẮN 2/);
 }finally{s.close();}
});
test("same mode, native Space on an input/button, and pointer restart do not move focus or arm",async()=>{
 const s=await boot();
 try{
  s.choose("mode-practice");
  assert.equal(s.d.activeElement,s.id("mode-practice"));
  assert.deepEqual(s.focuses,[]);
  for(const id of ["mode-practice","angle","fire","restart"]){
   s.id(id).focus();
   assert.equal(s.key("keydown"," ",300),true);
   assert.equal(s.key("keyup"," ",700),true);
   assert.equal(s.armed(),false);
  }
  s.id("restart").dispatchEvent(new s.d.defaultView.MouseEvent("click",{bubbles:true,detail:1}));
  assert.equal(s.d.activeElement,s.id("restart"));
  assert.match(s.id("turn-label").textContent,/LẦN BẮN 1/);
 }finally{s.close();}
});
test("a shortcut resolves only with arena focus; page and range keys keep defaults",async()=>{
 const s=await boot();
 try{
  assert.equal(s.d.activeElement,s.d.body);
  assert.equal(s.key("keydown","ArrowDown",10),true);
  assert.equal(s.key("keydown"," ",40),true);
  assert.equal(s.key("keyup"," ",800),true);
  assert.equal(s.key("keydown","f",810),true);
  assert.equal(s.id("angle").value,"45");
  assert.match(s.id("turn-label").textContent,/LẦN BẮN 1/);
  s.id("power").focus();
  assert.equal(s.key("keydown","ArrowUp",900),true);
  s.id("arena").focus();
  assert.equal(s.key("keydown","f",950),false);
  assert.match(s.id("turn-label").textContent,/LẦN BẮN 2/);
 }finally{s.close();}
});
test("leaving arena cancels a held Space before keyup, with current aim restored",async()=>{
 const s=await boot();
 try{
  s.id("arena").focus();
  s.key("keydown"," ",100);
  assert.equal(s.armed(),true);
  assert.equal(s.id("power").value,"1");
  s.id("restart").focus();
  assert.equal(s.armed(),false);
  assert.equal(s.id("power").value,"65");
  assert.match(s.id("charge-status").textContent,/Đã hủy/);
  assert.equal(s.key("keyup"," ",900),true);
  assert.match(s.id("turn-label").textContent,/LẦN BẮN 1/);
 }finally{s.close();}
});
