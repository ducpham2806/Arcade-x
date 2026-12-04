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
const tmp=mkdtempSync(join(tmpdir(),'sky-terminal-arena-description-'));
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
  await import(`./ui.mjs?terminalArenaDescription=${++serial}`);
 }
 const text=k=>id(k).textContent;
 const hp=()=>[...d.querySelectorAll('#teams [data-hp]')].map(el=>el.textContent);
 const tick=time=>{for(const cb of queue.splice(0))cb(time);};
 return {w,d,id,arena,text,hp,tick,queue};
}

import {simulateShot} from './engine.mjs';
const context=['turn-label','wind-label','charge-help'];
function describe(p,forecast){
 const ids=p.arena.getAttribute('aria-describedby').split(/\s+/);
 assert.deepEqual(ids,forecast?[...context,'forecast-reader']:context,'terminal arena description must not point to an unavailable forecast');
 assert.equal(new Set(ids).size,ids.length);
 return ids.map(id=>{
  const nodes=p.d.querySelectorAll(`[id="${id}"]`);
  assert.equal(nodes.length,1);assert.equal(nodes[0].hidden,false);
  return nodes[0].textContent.trim();
 }).join(' ');
}
function aim(p,name,n){
 const range=p.id(name);range.value=String(n);
 range.dispatchEvent(new p.w.Event('input',{bubbles:true}));
}
function press(p,type,key,time){
 const e=new p.w.KeyboardEvent(type,{key,bubbles:true,cancelable:true,code:key===' '?'Space':key});
 Object.defineProperty(e,'timeStamp',{value:time});p.arena.dispatchEvent(e);return e.defaultPrevented;
}
function launch(p,side,shouldHit,reduce,at){
 const windText=p.text('wind-label');
 const wind=/phải/.test(windText)?2:/trái/.test(windText)?-2:0;
 const samples=Array.from({length:100},(_,i)=>i+1);
 const power=shouldHit?samples.find(power=>simulateShot({player:side,angle:45,power,wind}).outcome==='hit'):1;
 assert.ok(power,'fixture must be able to reach the game target');
 aim(p,'angle',45);aim(p,'power',power);
 p.id('fire').click();
 if(!reduce){p.tick(at);p.tick(at+720);}
}

for(const entry of ['source','offline'])for(const mode of ['practice','local'])for(const reduce of [false,true]){
 test(`${entry} · ${mode} · ${reduce?'reduced':'animated'}: terminal keyboard focus has readable outcome, not stale forecast`,async t=>{
  const p=await boot(t,entry,reduce);
  if(mode==='local')p.id('mode-local').click();
  assert.match(describe(p,mode==='practice'),mode==='practice'?/LẦN BẮN 1/:/LƯỢT 1 · ĐỘI LÁ/);
  for(let n=1;n<=3;n++){
   launch(p,0,true,reduce,n*3000);
   if(mode==='local'&&n<3)launch(p,1,false,reduce,n*3000+1500);
  }
  const terminal=mode==='practice'?'ĐÃ HẠ BIA':'ĐỘI LÁ THẮNG';
  assert.equal(p.text('turn-label'),terminal);
  assert.deepEqual(p.hp(),['100/100','0/100']);
  assert.equal(p.arena.dataset.forecast,'none');
  assert.equal(p.id('forecast-reader').hidden,true);
  assert.equal(p.text('forecast-reader'),'');
  assert.equal(p.id('retry-aim').disabled,true);
  assert.equal(p.id('path-history').hidden,mode==='local');
  if(mode==='practice'){
   const history=p.id('path-history-toggle');
   assert.equal(history.disabled,false);
   history.focus();history.dispatchEvent(new p.w.MouseEvent('click',{bubbles:true,cancelable:true,detail:0}));
   assert.equal(p.d.activeElement,history);
   assert.equal(history.getAttribute('aria-pressed'),'true');
   assert.ok(p.d.querySelector('[data-aim-path="past"]'));
  }

  p.arena.focus();assert.equal(p.d.activeElement,p.arena);
  assert.ok(describe(p,false).startsWith(terminal+' Gió ngang: '));
  assert.equal(p.id('angle').disabled,true);assert.equal(p.id('power').disabled,true);
  const old={angle:p.text('angle-value'),power:p.text('power-value'),shot:p.text('shot-status'),wind:p.text('wind-label'),recap:p.text('recap-detail')};
  press(p,'keydown','f',10500);press(p,'keydown','ArrowUp',10600);
  press(p,'keydown',' ',10700);press(p,'keyup',' ',11450);
  p.tick(12000);p.tick(13000);
  assert.equal(p.text('turn-label'),terminal);
  assert.deepEqual(p.hp(),['100/100','0/100']);
  assert.deepEqual({angle:p.text('angle-value'),power:p.text('power-value'),shot:p.text('shot-status'),wind:p.text('wind-label'),recap:p.text('recap-detail')},old);

  const restart=p.id('restart');
  restart.focus();
  restart.dispatchEvent(new p.w.MouseEvent('click',{bubbles:true,cancelable:true,detail:0}));
  assert.equal(p.d.activeElement,p.arena);
  assert.equal(p.id('fire').disabled,false);
  assert.deepEqual(p.hp(),['100/100','100/100']);
  assert.equal(p.id('path-history').hidden,true);
  assert.equal(p.id('path-history-toggle').getAttribute('aria-pressed'),'false');
  assert.equal(p.id('shot-recap').hidden,true);
  assert.equal(p.id('forecast-reader').hidden,mode==='local');
  assert.equal(p.arena.dataset.forecast,mode==='practice'?'full':'lead');
  const opening=describe(p,mode==='practice');
  assert.match(opening,mode==='practice'?/LẦN BẮN 1 · LUYỆN Gió ngang: lặng.*Dự kiến phát tiếp/:/LƯỢT 1 · ĐỘI LÁ Gió ngang: lặng/);
  assert.ok(!opening.includes(terminal));
 });
}
