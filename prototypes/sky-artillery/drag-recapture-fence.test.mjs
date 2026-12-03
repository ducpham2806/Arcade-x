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
const tmp=mkdtempSync(join(tmpdir(),'sky-drag-recapture-fence-'));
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
  await import(`./ui.mjs?dragRecaptureFence=${++serial}`);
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
for(const entry of ['source','offline'])for(const loss of ['cancel','lost'])for(const reduce of [false,true]){
 test(`${entry} · ${loss} · ${reduce?'reduced':'animated'}: stale events cannot move or release a newly captured drag`,async t=>{
  const p=await boot(t,entry,reduce),{captured,calls,pointer}=pointers(p);
  p.id('mode-local').click();
  const read=()=>({turn:p.text('turn-label'),wind:p.text('wind-label'),hp:p.hp(),shot:p.text('shot-status')});
  const opening=read();
  assert.equal(opening.turn,'LƯỢT 1 · ĐỘI LÁ');
  assert.deepEqual(opening.hp,['100/100','100/100']);
  assert.equal(pointer('pointerdown',7),true);
  pointer('pointermove',7,{x:146});
  assert.equal(p.text('power-value'),'73%');
  assert.deepEqual([...captured],[7]);

  if(loss==='cancel')pointer('pointercancel',7);
  else{
   assert.equal(captured.delete(7),true); // native capture has already been released
   calls.push(['browser-loss',7]);
   pointer('lostpointercapture',7);
  }
  assert.equal(p.active(),false);
  assert.equal(p.text('charge-status'),'Đã hủy canh lực, chưa bắn.');
  assert.equal(p.text('power-value'),'65%');
  assert.deepEqual([...captured],[]);
  assert.deepEqual(read(),opening);

  assert.equal(pointer('pointerdown',13,{pointerType:'pen'}),true);
  pointer('pointermove',13,{x:48,pointerType:'pen'});
  assert.equal(p.text('power-value'),'25%');
  assert.equal(p.id('power').getAttribute('aria-valuetext'),'25 phần trăm');
  const notice=p.text('charge-status');
  for(const phase of ['pointermove','pointerup','pointercancel','lostpointercapture']){
   pointer(phase,7,{x:192});
   assert.equal(p.active(),true,`old ${phase} must leave new pointer in charge`);
   assert.deepEqual([...captured],[13]);
   assert.equal(p.text('power-value'),'25%',`old ${phase} must not change fresh power`);
   assert.equal(p.text('charge-status'),notice);
   assert.deepEqual(read(),opening);
  }

  pointer('pointerup',13,{x:49,pointerType:'pen'});
  assert.equal(p.active(),false);
  assert.deepEqual([...captured],[]);
  assert.deepEqual(calls,[['capture',7],[loss==='cancel'?'release':'browser-loss',7],['capture',13],['release',13]]);
  if(!reduce){
   assert.match(p.text('turn-label'),/ĐẠN ĐANG BAY/);
   p.tick(1000);p.tick(1720);
  }
  assert.equal(p.text('turn-label'),'LƯỢT 2 · ĐỘI MÂY');
  assert.equal(p.text('charge-status'),'');
  assert.equal(p.id('fire').disabled,false);
  assert.deepEqual(p.hp(),opening.hp);
  const settled=read();
  pointer('pointerup',7,{x:192});
  pointer('pointerup',13,{x:66,pointerType:'pen'});
  p.tick(2600);p.tick(4000);
  assert.deepEqual(read(),settled);
 });
}
