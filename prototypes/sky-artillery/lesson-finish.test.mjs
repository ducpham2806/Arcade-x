import setTestMotion from "./tools/test-motion.cjs";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";
import {test} from "node:test";
const {JSDOM}=await import(process.env.SKY_JSDOM?pathToFileURL(process.env.SKY_JSDOM).href:"jsdom");
const offline=process.env.SKY_FINISHED_HTML;
const html=await readFile(offline||new URL("index.html",import.meta.url),"utf8");
let seq=0;

async function boot(){
 const dom=new JSDOM(html,{url:"http://localhost/offline.html",pretendToBeVisual:true,runScripts:"outside-only"});
 const w=dom.window,d=w.document;
 setTestMotion(w,true);
 const saved={document:globalThis.document,matchMedia:globalThis.matchMedia,requestAnimationFrame:globalThis.requestAnimationFrame};
 const mm=()=>({matches:true,addEventListener(){}}),raf=()=>1;
 globalThis.document=d;globalThis.matchMedia=w.matchMedia=mm;globalThis.requestAnimationFrame=w.requestAnimationFrame=raf;
 try{
  if(offline)w.eval([...d.scripts].at(-1).textContent);
  else await import(`./ui.mjs?finished=${++seq}`);
 }catch(e){w.close();Object.assign(globalThis,saved);throw e;}
 const get=id=>d.getElementById(id),txt=id=>get(id).textContent;
 const range=(id,value)=>{get(id).value=String(value);get(id).dispatchEvent(new w.Event("input",{bubbles:true}));};
 const select=value=>{get("lesson-select").value=value;get("lesson-select").dispatchEvent(new w.Event("change",{bubbles:true}));};
 const hp=()=>[...d.querySelectorAll("[data-hp]")].map(n=>n.textContent);
 return {get,txt,range,select,hp,click:id=>get(id).click(),
  close:()=>{get("restart").click();w.close();Object.assign(globalThis,saved);}};
}
function defeat(s){
 for(const [i,[angle,power]] of [[15,92],[15,92],[15,95]].entries()){
  s.range("angle",angle);s.range("power",power);s.click("fire");
  assert.deepEqual(s.hp(),["100/100",`${Math.max(0,100-(i+1)*34)}/100`]);
  assert.equal((s.get("fire").getAttribute("aria-disabled")==="true"),i===2);
 }
}
const restart=/Thử lại cùng điều kiện/;
for(const selected of ["free","aim","column"]){
 test(`finished practice ${selected} points to Restart, retains lesson and refuses a changed selector event`,async()=>{
  const s=await boot();
  try{
   s.select(selected);assert.equal(s.get("lesson-select").value,selected);assert.equal(s.get("lesson-select").disabled,false);
   defeat(s);
   const feedback=s.txt("lesson-feedback"),result=s.get("lesson-feedback").dataset.result;
   const recap=s.txt("recap-detail"),wind=s.txt("wind-label");
   const failures=[];
   const check=(fn)=>{try{fn();}catch(err){failures.push(err.message);}};
   check(()=>assert.equal(s.get("lesson-select").disabled,true));
   check(()=>assert.equal(s.get("lesson-hint").hidden,false));
   check(()=>assert.match(s.txt("lesson-hint"),restart));
   check(()=>assert.match(s.txt("recap-note"),restart));
   check(()=>assert.equal(s.get("retry-aim").disabled,true));
   s.select(selected==="aim"?"column":"aim");
   check(()=>assert.equal(s.get("lesson-select").value,selected));
   check(()=>assert.equal(s.get("lesson-feedback").dataset.result,result));
   check(()=>assert.equal(s.txt("lesson-feedback"),feedback));
   assert.equal(s.txt("recap-detail"),recap);assert.equal(s.txt("wind-label"),wind);
   assert.deepEqual(s.hp(),["100/100","0/100"]);
   s.click("restart");
   check(()=>assert.equal(s.get("lesson-select").value,selected));
   assert.equal(s.get("lesson-select").disabled,false);
   assert.equal((s.get("fire").getAttribute("aria-disabled")==="true"),false);
   assert.equal(s.get("shot-recap").hidden,true);
   assert.equal(s.get("lesson-hint").hidden,selected==="free");
   assert.doesNotMatch(s.txt("lesson-hint"),restart);
   assert.deepEqual(s.hp(),["100/100","100/100"]);
   assert.match(s.txt("wind-label"),/lặng/);
   s.select(selected==="aim"?"column":"aim");
   assert.equal(s.get("lesson-select").value,selected==="aim"?"column":"aim");
   assert.deepEqual(failures,[]);
  }finally{s.close();}
 });
}
