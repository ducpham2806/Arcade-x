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
const tmp=mkdtempSync(join(tmpdir(),'sky-touch-axis-hysteresis-'));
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
  await import(`./ui.mjs?touchAxisHysteresis=${++serial}`);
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
const force=x=>`${1+Math.round(99*x/200)}%`;

for(const entry of ['source','offline'])for(const direction of [1,-1])for(const reduce of [false,true]){
 test(`${entry} · ${direction===1?'right/down':'left/up'} · ${reduce?'reduced':'animated'}: first qualified touch direction owns the gesture`,async t=>{
  const p=await boot(t,entry,reduce),{captured,calls,pointer}=pointers(p);
  const turn=()=>p.text('turn-label');
  const history=p.id('shot-recap');
  const opening={turn:turn(),hp:p.hp(),wind:p.text('wind-label'),shot:p.text('shot-status')};
  const assertOpening=()=>{
   assert.deepEqual({turn:turn(),hp:p.hp(),wind:p.text('wind-label'),shot:p.text('shot-status')},opening);
   assert.equal(history.hidden,true);
  };
  assert.equal(opening.turn,'LẦN BẮN 1 · LUYỆN');
  assert.deepEqual(opening.hp,['100/100','100/100']);
  const pos=(dx,dy)=>({x:100+direction*dx,y:12+direction*dy});

  assert.equal(pointer('pointerdown',7,pos(0,0)),true);
  pointer('pointermove',7,pos(7,7));
  assert.equal(p.active(),true);
  assert.deepEqual([...captured],[7]);
  assert.equal(p.text('power-value'),'65%');
  pointer('pointermove',7,pos(8,8));
  assert.equal(p.active(),false,'equal 8px diagonal must prefer vertical pan');
  assert.deepEqual([...captured],[]);
  assert.equal(p.text('charge-status'),'Đã hủy canh lực, chưa bắn.');
  assert.equal(p.text('power-value'),'65%');
  pointer('pointermove',7,pos(37,0));
  pointer('pointerup',7,pos(38,0));
  assert.deepEqual(calls,[['capture',7],['release',7]]);
  assertOpening();

  assert.equal(pointer('pointerdown',13,pos(0,0)),true);
  pointer('pointermove',13,pos(7,7));
  assert.equal(p.text('power-value'),'65%');
  pointer('pointermove',13,pos(8,7));
  assert.equal(p.active(),true);
  assert.equal(p.text('power-value'),force(pos(8,7).x));
  pointer('pointermove',13,pos(4,30));
  assert.equal(p.active(),true,'qualified horizontal drag must survive vertical drift');
  assert.deepEqual([...captured],[13]);
  assert.equal(p.text('power-value'),force(pos(4,30).x));
  assertOpening();

  pointer('pointerup',13,{x:40,y:12+direction*31});
  assert.equal(p.active(),false);
  assert.deepEqual([...captured],[]);
  assert.equal(p.text('power-value'),'21%');
  assert.deepEqual(calls,[['capture',7],['release',7],['capture',13],['release',13]]);
  if(!reduce){
   assert.equal(turn(),'ĐẠN ĐANG BAY');
   p.tick(1000);p.tick(1720);
  }
  assert.equal(turn(),'LẦN BẮN 2 · LUYỆN');
  assert.equal(p.text('charge-status'),'');
  assert.match(p.text('recap-detail'),/Góc 45° · Lực 21%/);
  const final={hp:p.hp(),wind:p.text('wind-label'),shot:p.text('shot-status')};
  pointer('pointerup',13,pos(45,4));p.tick(2500);p.tick(4000);
  assert.equal(turn(),'LẦN BẮN 2 · LUYỆN');
  assert.deepEqual({hp:p.hp(),wind:p.text('wind-label'),shot:p.text('shot-status')},final);
 });
}
