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
const tmp=mkdtempSync(join(tmpdir(),'sky-drag-focus-handoff-'));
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
  await import(`./ui.mjs?dragFocusHandoff=${++serial}`);
 }
 const text=k=>id(k).textContent;
 const active=()=>id('charge-track').dataset.active==='true';
 const hp=()=>[...d.querySelectorAll('#teams [data-hp]')].map(el=>el.textContent);
 const tick=time=>{for(const cb of queue.splice(0))cb(time);};
 return {w,d,id,arena,text,active,hp,tick};
}

function pointers(p){
 const track=p.id('charge-track'),captured=new Set(),calls=[];
 track.getBoundingClientRect=()=>({left:0,top:0,width:200,height:24});
 track.setPointerCapture=id=>{
  if(captured.has(id))throw new Error('duplicate capture');
  captured.add(id);calls.push(['capture',id]);
 };
 track.hasPointerCapture=id=>captured.has(id);
 track.releasePointerCapture=id=>{
  if(!captured.delete(id))throw new Error('release without capture');
  calls.push(['release',id]);
  pointer('lostpointercapture',id);
 };
 function pointer(type,id,{x=30,y=10,pointerType='touch',primary=true}={}){
  const e=new p.w.MouseEvent(type,{button:0,buttons:type==='pointerup'?0:1,clientX:x,clientY:y,bubbles:true,cancelable:true});
  Object.defineProperties(e,{pointerId:{value:id},pointerType:{value:pointerType},isPrimary:{value:primary}});
  track.dispatchEvent(e);
  return e.defaultPrevented;
 }
 return {captured,calls,pointer};
}
for(const entry of ['source','offline'])for(const mode of ['practice','local'])for(const reduce of [false,true]){
 test(`${entry} · ${mode} · ${reduce?'reduced':'animated'}: captured drag survives focus transfer without stealing focus`,async t=>{
  const p=await boot(t,entry,reduce),{captured,calls,pointer}=pointers(p);
  if(mode==='local')p.id('mode-local').click();
  p.arena.focus();
  const start={turn:p.text('turn-label'),wind:p.text('wind-label'),hp:p.hp(),shot:p.text('shot-status')};
  assert.deepEqual(start.hp,['100/100','100/100']);
  assert.equal(pointer('pointerdown',7),true);
  pointer('pointermove',7,{x:112});
  const held={power:p.text('power-value'),status:p.text('charge-status')};
  assert.equal(held.power,'56%');
  assert.match(held.status,/Kéo để canh lực/);
  assert.equal(p.active(),true);
  assert.equal(p.id('fire').disabled,true);
  assert.deepEqual([...captured],[7]);

  const nextFocus=p.id(mode==='practice'?'restart':'mode-practice');
  assert.notEqual(nextFocus,p.arena);
  nextFocus.focus();
  assert.equal(p.d.activeElement,nextFocus);
  assert.equal(p.active(),true,'arena focusout must not cancel captured pointer');
  assert.deepEqual([...captured],[7]);
  assert.deepEqual({power:p.text('power-value'),status:p.text('charge-status')},held);
  assert.deepEqual({turn:p.text('turn-label'),wind:p.text('wind-label'),hp:p.hp(),shot:p.text('shot-status')},start);

  pointer('pointermove',7,{x:48});
  assert.equal(p.text('power-value'),'25%');
  pointer('pointerup',7,{x:48});
  assert.equal(p.active(),false);
  assert.equal(p.d.activeElement,nextFocus);
  assert.deepEqual(calls,[['capture',7],['release',7]]);
  if(!reduce){
   assert.match(p.text('turn-label'),/ĐẠN ĐANG BAY/);
   p.tick(1000);p.tick(1720);
  }
  const nextTurn=mode==='local'?'LƯỢT 2 · ĐỘI MÂY':'LẦN BẮN 2 · LUYỆN';
  assert.equal(p.text('turn-label'),nextTurn);
  assert.equal(p.id('fire').disabled,false);
  assert.equal(p.text('charge-status'),'');
  assert.equal(p.d.activeElement,nextFocus);
  const settled={hp:p.hp(),wind:p.text('wind-label'),shot:p.text('shot-status')};
  if(mode==='practice')assert.match(p.text('recap-detail'),/Góc 45° · Lực 25%/);
  pointer('pointerup',7,{x:185});p.tick(2200);p.tick(3000);
  assert.equal(p.text('turn-label'),nextTurn);
  assert.equal(p.d.activeElement,nextFocus);
  assert.deepEqual({hp:p.hp(),wind:p.text('wind-label'),shot:p.text('shot-status')},settled);
  assert.deepEqual(calls,[['capture',7],['release',7]]);
 });
}
