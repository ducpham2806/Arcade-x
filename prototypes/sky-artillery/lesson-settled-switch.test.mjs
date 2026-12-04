import assert from 'node:assert/strict';
import {after, test} from 'node:test';
import {execFileSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const {JSDOM, VirtualConsole}=await import(process.env.SKY_JSDOM?pathToFileURL(process.env.SKY_JSDOM).href:'jsdom');
const sourceEntry=new URL('./index.html',import.meta.url);
const source=readFileSync(sourceEntry,'utf8');
const tmp=mkdtempSync(join(tmpdir(),'sky-lesson-settled-switch-'));
after(()=>rmSync(tmp,{recursive:true,force:true}));
const offlineEntry=join(tmp,'phao-dai-gio.html');
execFileSync(process.execPath,[
 fileURLToPath(new URL('./tools/build-pixel-offline.mjs',import.meta.url)),
 fileURLToPath(new URL('.',import.meta.url)),offlineEntry,
],{stdio:'pipe'});
const offline=readFileSync(offlineEntry,'utf8');
let serial=0;

async function boot(t,entry,reduce){
 const queue=[],errors=[],vc=new VirtualConsole();
 vc.on('jsdomError',e=>errors.push(e.message));
 const harness={matchMedia:()=>({matches:reduce}),requestAnimationFrame:fn=>(queue.push(fn),queue.length)};
 const usingSource=entry==='source';
 const dom=new JSDOM(usingSource?source:offline,{
  url:usingSource?sourceEntry.href:pathToFileURL(offlineEntry).href,
  pretendToBeVisual:true,virtualConsole:vc,runScripts:usingSource?undefined:'dangerously',
  beforeParse(w){Object.assign(w,harness);}
 });
 const w=dom.window,d=w.document,id=k=>d.getElementById(k),arena=id('arena');
 const keys=['document','matchMedia','requestAnimationFrame'];
 const old=Object.fromEntries(keys.map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
 t.after(()=>{
  w.close();
  if(usingSource)for(const k of keys){
   if(old[k])Object.defineProperty(globalThis,k,old[k]);
   else delete globalThis[k];
  }
  assert.deepEqual(errors,[]);
 });
 if(usingSource){
  Object.assign(globalThis,{document:d,...harness});
  await import(`./ui.mjs?lessonSettledSwitch=${++serial}`);
 }
 const text=k=>id(k).textContent;
 const hp=()=>[...d.querySelectorAll('#teams [data-hp]')].map(el=>el.textContent);
 const tick=time=>{for(const cb of queue.splice(0))cb(time);};
 return {w,d,id,text,hp,tick};
}

function set(p,id,value,type){
 const node=p.id(id);
 node.value=String(value);
 node.dispatchEvent(new p.w.Event(type,{bubbles:true}));
}
function trace(p,kind){return p.d.querySelector(`[data-aim-path="${kind}"]`)?.getAttribute('points');}
function committed(p){
 return {
  wind:p.text('wind-label'),turn:p.text('turn-label'),hp:p.hp(),recap:p.text('recap-detail'),
  oldWind:p.text('path-history-wind'),past:trace(p,'past'),shot:p.text('shot-status'),
  shown:p.id('path-history-toggle').getAttribute('aria-pressed'),
 };
}
function idle(p){
 const node=p.id('lesson-feedback');
 assert.equal(node.dataset.result,'idle','switch must clear earlier lesson result');
 assert.equal(node.textContent,'');
}
for(const entry of ['source','offline'])for(const first of ['aim','column'])for(const reduce of [false,true]){
 test(`${entry} · ${first} · ${reduce?'reduced':'animated'}: in-place lesson switch cannot regrade the previous shot`,async t=>{
  const p=await boot(t,entry,reduce),next=first==='aim'?'column':'aim';
  const select=p.id('lesson-select'),feedback=p.id('lesson-feedback');
  set(p,'lesson-select',first,'change');
  set(p,'angle',first==='aim'?44:45,'input');
  p.id('fire').click();
  if(!reduce){p.tick(1000);p.tick(1720);}
  assert.equal(feedback.dataset.result,'pass');
  assert.notEqual(feedback.textContent,'');
  p.id('path-history-toggle').click();
  const before=committed(p),originalHint=p.text('lesson-hint');
  assert.ok(before.past);
  assert.equal(before.shown,'true');
  assert.deepEqual(before.hp,['100/100','66/100']);
  assert.match(before.turn,/LẦN BẮN 2/);
  assert.match(before.oldWind,/Gió lúc bắn: lặng/);
  assert.equal(before.wind,'Gió ngang: → phải 2');

  select.focus();
  set(p,'lesson-select',next,'change');
  assert.equal(p.d.activeElement,select);
  assert.equal(select.value,next);
  assert.equal(select.disabled,false);
  assert.notEqual(p.text('lesson-hint'),originalHint);
  assert.equal(p.id('lesson-hint').hidden,false);
  idle(p);
  assert.deepEqual(committed(p),before);
  assert.ok(trace(p,next==='column'?'no-column':'calm'));
  assert.equal(trace(p,next==='column'?'calm':'no-column'),undefined);
  set(p,'angle',45,'input');
  idle(p);
  assert.deepEqual(committed(p),before);

  p.id('fire').click();
  if(!reduce){
   assert.match(p.text('turn-label'),/ĐẠN ĐANG BAY/);
   assert.equal(select.disabled,true);
   idle(p);assert.equal(p.text('recap-detail'),before.recap);
   p.tick(2000);p.tick(2720);
  }
  assert.equal(select.disabled,false);
  assert.equal(select.value,next);
  assert.equal(feedback.dataset.result,next==='column'?'pass':'miss');
  assert.match(feedback.textContent,next==='column'?/Bỏ riêng cột khí.*Trúng bia/:/chưa trúng bia/);
  const after=committed(p);
  assert.match(after.turn,/LẦN BẮN 3/);
  assert.match(after.recap,/Góc 45° · Lực 65% · Gió lúc bắn: → phải 2/);
  assert.equal(after.shown,'true');
  assert.notEqual(after.past,before.past);
  assert.deepEqual(after.hp,before.hp);
  p.tick(3500);p.tick(5000);
  assert.deepEqual(committed(p),after);
 });
}
