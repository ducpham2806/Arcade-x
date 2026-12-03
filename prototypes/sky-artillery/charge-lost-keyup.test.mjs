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
const tmp=mkdtempSync(join(tmpdir(),'sky-charge-lost-keyup-'));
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
  await import(`./ui.mjs?lostKeyup=${++serial}`);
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

for(const entry of ['source','offline'])for(const loss of ['blur','hidden'])for(const reduce of [false,true]){
 test(`${entry} · ${loss} · ${reduce?'reduced':'animated'}: outside release with no keyup restores the next fresh Space shot`,async t=>{
  const p=await boot(t,entry,reduce);
  p.id('mode-local').click();
  assert.equal(p.d.activeElement,p.arena);
  p.id('power').value='74';p.id('power').dispatchEvent(new p.w.Event('input',{bubbles:true}));
  const turn=p.text('turn-label'),wind=p.text('wind-label'),hp=p.hp(),shot=p.text('shot-status');
  assert.match(turn,/LƯỢT 1.*LÁ/);assert.deepEqual(hp,['100/100','100/100']);
  assert.equal(p.space('keydown',100),true);
  p.tick(100);p.tick(400);
  assert.equal(p.active(),true);assert.notEqual(p.text('power-value'),'74%');
  assert.equal(p.id('fire').disabled,true);

  if(loss==='blur')p.w.dispatchEvent(new p.w.Event('blur'));
  else{
   Object.defineProperty(p.d,'hidden',{value:true,configurable:true});
   p.d.dispatchEvent(new p.w.Event('visibilitychange'));
  }
  assert.equal(p.active(),false);
  assert.equal(p.text('charge-status'),'Đã hủy canh lực, chưa bắn.');
  assert.equal(p.text('power-value'),'74%');
  assert.equal(p.id('power').getAttribute('aria-valuetext'),'74 phần trăm');
  assert.equal(p.id('fire').disabled,false);
  p.tick(900);
  assert.equal(p.queue.length,0);
  assert.equal(p.text('power-value'),'74%');

  // Space was released while away, so this document receives no keyup for the old gesture.
  if(loss==='hidden'){
   delete p.d.hidden;
   assert.equal(p.d.hidden,false);
   p.d.dispatchEvent(new p.w.Event('visibilitychange'));
  }else p.w.dispatchEvent(new p.w.Event('focus'));
  p.arena.blur();p.arena.focus();
  assert.equal(p.text('turn-label'),turn);
  assert.equal(p.text('wind-label'),wind);
  assert.deepEqual(p.hp(),hp);
  assert.equal(p.text('shot-status'),shot);

  assert.equal(p.space('keydown',1000),true);
  assert.equal(p.active(),true,'first new gesture must rearm even without old keyup');
  p.tick(1000);p.tick(1600);
  assert.equal(p.text('power-value'),'51%');
  assert.equal(p.space('keydown',1610,true),true);
  assert.equal(p.space('keyup',1620),true);
  assert.equal(p.active(),false);
  assert.equal(p.text('charge-status'),'');
  if(!reduce){
   assert.match(p.text('turn-label'),/ĐẠN ĐANG BAY/);
   p.tick(1700);p.tick(2420);
  }
  assert.match(p.text('turn-label'),/LƯỢT 2.*MÂY/);
  assert.equal(p.id('fire').disabled,false);
  const settled={hp:p.hp(),shot:p.text('shot-status'),wind:p.text('wind-label')};
  assert.equal(p.space('keyup',2500),false);
  p.tick(3000);p.tick(4000);
  assert.match(p.text('turn-label'),/LƯỢT 2.*MÂY/);
  assert.deepEqual({hp:p.hp(),shot:p.text('shot-status'),wind:p.text('wind-label')},settled);
 });
}
