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
const tmp=mkdtempSync(join(tmpdir(),'sky-charge-input-owner-'));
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
  await import(`./ui.mjs?inputOwner=${++serial}`);
 }
 const text=k=>id(k).textContent;
 const active=()=>id('charge-track').dataset.active==='true';
 const hp=()=>[...d.querySelectorAll('#teams [data-hp]')].map(el=>el.textContent);
 function space(type,stamp,repeat=false){
  assert.equal(d.activeElement,arena);
  const e=new w.KeyboardEvent(type,{key:' ',code:'Space',bubbles:true,cancelable:true,repeat});
  Object.defineProperty(e,'timeStamp',{value:stamp});
  arena.dispatchEvent(e);
  return e.defaultPrevented;
 }
 const tick=time=>{for(const cb of queue.splice(0))cb(time);};
 return {w,d,id,arena,text,active,hp,space,tick,queue};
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
function opening(p){
 p.id('mode-local').click();
 assert.equal(p.d.activeElement,p.arena);
 assert.match(p.text('turn-label'),/LƯỢT 1.*LÁ/);
 const before={hp:p.hp(),wind:p.text('wind-label'),shot:p.text('shot-status')};
 assert.deepEqual(before.hp,['100/100','100/100']);
 return ()=>{
  assert.match(p.text('turn-label'),/LƯỢT 1.*LÁ/);
  assert.deepEqual({hp:p.hp(),wind:p.text('wind-label'),shot:p.text('shot-status')},before);
 };
}
function shootOnce(p,reduce,time){
 assert.equal(p.space('keyup',time),true);
 assert.equal(p.active(),false);
 assert.equal(p.text('charge-status'),'');
 if(!reduce){
  assert.match(p.text('turn-label'),/ĐẠN ĐANG BAY/);
  assert.equal(p.id('fire').disabled,true);
  p.tick(time+100);p.tick(time+820);
 }
 assert.match(p.text('turn-label'),/LƯỢT 2.*MÂY/);
 assert.equal(p.id('fire').disabled,false);
 const settled={hp:p.hp(),wind:p.text('wind-label'),shot:p.text('shot-status')};
 assert.equal(p.space('keyup',time+850),false);
 p.tick(time+1050);p.tick(time+2000);
 assert.match(p.text('turn-label'),/LƯỢT 2.*MÂY/);
 assert.deepEqual({hp:p.hp(),wind:p.text('wind-label'),shot:p.text('shot-status')},settled);
}

for(const entry of ['source','offline'])for(const reduce of [false,true]){
 const motion=reduce?'reduced':'animated';
 test(`${entry} · ${motion} · locked keyboard owner excludes pointer capture`,async t=>{
  const p=await boot(t,entry,reduce),unchanged=opening(p);
  const {captured,calls,pointer}=pointers(p);
  assert.equal(p.space('keydown',100),true);
  p.tick(100);p.tick(400);
  const power=p.text('power-value'),status=p.text('charge-status');
  assert.equal(p.active(),true);assert.match(status,/Đang canh lực/);
  for(const [id,type] of [[7,'touch'],[11,'pen']]){
   assert.equal(pointer('pointerdown',id,{pointerType:type}),false,'competing pointer may not reserve capture');
   pointer('pointermove',id,{x:168,pointerType:type});pointer('pointerup',id,{x:168,pointerType:type});
   pointer('pointercancel',id,{pointerType:type});
   assert.equal(p.text('power-value'),power);
   assert.equal(p.text('charge-status'),status);
   assert.equal(p.active(),true);
   unchanged();
  }
  assert.deepEqual([...captured],[]);assert.deepEqual(calls,[]);
  p.tick(700);assert.equal(p.text('power-value'),'51%');
  shootOnce(p,reduce,720);
 });

 test(`${entry} · ${motion} · captured touch survives wrong pointer then cancels without arming held Space`,async t=>{
  const p=await boot(t,entry,reduce),unchanged=opening(p);
  const {captured,calls,pointer}=pointers(p);
  assert.equal(pointer('pointerdown',7),true);
  pointer('pointermove',7,{x:150});
  assert.deepEqual([...captured],[7]);
  const power=p.text('power-value'),status=p.text('charge-status');
  assert.equal(power,'75%');assert.match(status,/Kéo để canh lực/);
  assert.equal(p.space('keydown',180),true);
  for(const [id,type,primary] of [[13,'pen',true],[19,'touch',false]]){
   assert.equal(pointer('pointerdown',id,{pointerType:type,primary}),false);
   for(const e of ['pointermove','pointerup','pointercancel','lostpointercapture']){
    pointer(e,id,{x:192,pointerType:type,primary});
    assert.equal(p.active(),true,'foreign pointer may not cancel owner');
    assert.equal(p.text('power-value'),power);
    assert.equal(p.text('charge-status'),status);
    assert.deepEqual([...captured],[7]);
   }
  }
  unchanged();
  pointer('pointercancel',7);pointer('pointerup',7,{x:170});
  assert.equal(p.active(),false);
  assert.equal(p.text('power-value'),'65%');
  assert.equal(p.text('charge-status'),'Đã hủy canh lực, chưa bắn.');
  assert.deepEqual([...captured],[]);assert.deepEqual(calls,[['capture',7],['release',7]]);
  assert.equal(p.space('keydown',500,true),true);
  assert.equal(p.space('keyup',750),false,'Space that started during a drag never commits a shot');
  p.tick(900);unchanged();
  assert.equal(p.space('keydown',1000),true);
  assert.equal(p.active(),true);
  p.tick(1000);p.tick(1600);
  assert.equal(p.text('power-value'),'51%');
  shootOnce(p,reduce,1620);
  assert.deepEqual(calls,[['capture',7],['release',7]]);
 });
}
