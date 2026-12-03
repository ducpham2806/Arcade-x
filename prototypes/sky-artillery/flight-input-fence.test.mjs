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
const tmp=mkdtempSync(join(tmpdir(),'sky-flight-input-fence-'));
after(()=>rmSync(tmp,{recursive:true,force:true}));
const offlineEntry=join(tmp,'phao-dai-gio.html');
execFileSync(process.execPath,[
 fileURLToPath(new URL('./tools/build-pixel-offline.mjs',import.meta.url)),
 fileURLToPath(new URL('.',import.meta.url)),offlineEntry,
],{stdio:'pipe'});
const offline=readFileSync(offlineEntry,'utf8');
let serial=0;

async function boot(t,entry){
 const queue=[],errors=[],vc=new VirtualConsole();
 vc.on('jsdomError',e=>errors.push(e.message));
 const harness={matchMedia:()=>({matches:false}),requestAnimationFrame:fn=>(queue.push(fn),queue.length)};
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
  await import(`./ui.mjs?flightFence=${++serial}`);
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
function beginOrdinaryShot(p,at){
 p.id('fire').click();
 assert.match(p.text('turn-label'),/ĐẠN ĐANG BAY/);
 assert.equal(p.id('fire').disabled,true);
 p.tick(at);p.tick(at+100);
 assert.ok(p.d.querySelector('[data-projectile-raster]'),'real projectile is in flight');
}
function afterSettle(p,mode,n){
 assert.equal(p.text('turn-label'),mode==='practice'?`LẦN BẮN ${n} · LUYỆN`:`LƯỢT ${n} · ĐỘI ${n%2===0?'MÂY':'LÁ'}`);
 assert.equal(p.id('fire').disabled,false);
 assert.equal(p.active(),false);
 assert.equal(p.d.querySelector('[data-projectile-raster]'),null);
}
function readState(p){
 return {
  turn:p.text('turn-label'),wind:p.text('wind-label'),hp:p.hp(),
  angle:p.text('angle-value'),power:p.text('power-value'),
  status:p.text('shot-status'),recap:p.text('recap-detail'),
 };
}

for(const entry of ['source','offline'])for(const mode of ['practice','local'])for(const route of ['space','pointer']){
 test(`${entry} · ${mode} · ${route}: a gesture begun during flight cannot claim the next turn`,async t=>{
  const p=await boot(t,entry),{calls,pointer,captured}=pointers(p);
  if(mode==='local')p.id('mode-local').click();
  p.arena.focus();
  p.id('power').value='1';
  p.id('power').dispatchEvent(new p.w.Event('input',{bubbles:true}));
  assert.equal(p.text('power-value'),'1%');
  beginOrdinaryShot(p,1000);
  if(route==='space')assert.equal(p.space('keydown',1200),true);
  else{
   assert.equal(pointer('pointerdown',7),false,'pointer started in flight cannot reserve capture');
   pointer('pointermove',7,{x:150});
  }
  assert.equal(p.active(),false,'Space begun in flight cannot arm a charge');
  assert.equal(p.text('charge-status'),'');
  assert.equal(p.text('power-value'),'1%');
  assert.deepEqual([...captured],[]);
  p.tick(1500);
  assert.match(p.text('turn-label'),/ĐẠN ĐANG BAY/);

  p.tick(1720);
  afterSettle(p,mode,2);
  assert.deepEqual(p.hp(),['100/100','100/100']);
  if(mode==='practice')assert.match(p.text('recap-detail'),/Góc 45° · Lực 1%/);
  const prior=readState(p);
  if(route==='space'){
   assert.equal(p.space('keydown',1950,true),true);
   assert.equal(p.space('keyup',2200),false,'release of the rejected old gesture cannot shoot');
  }else{
   pointer('pointermove',7,{x:158});pointer('pointerup',7,{x:170});
  }
  p.tick(2400);
  afterSettle(p,mode,2);
  assert.deepEqual(readState(p),prior);
  assert.deepEqual(calls,[]);

  if(route==='space'){
   assert.equal(p.space('keydown',2500),true);assert.equal(p.active(),true);
   p.tick(2500);p.tick(2680);
   assert.equal(p.space('keyup',2700),true);
  }else{
   assert.equal(pointer('pointerdown',7),true);assert.equal(p.active(),true);
   pointer('pointermove',7,{x:45});pointer('pointerup',7,{x:46});
   assert.deepEqual(calls,[['capture',7],['release',7]]);
  }
  assert.equal(p.active(),false);
  assert.match(p.text('turn-label'),/ĐẠN ĐANG BAY/);
  p.tick(2800);p.tick(3520);
  afterSettle(p,mode,3);
  const settled=readState(p);
  if(route==='space')assert.equal(p.space('keyup',3650),false);
  else pointer('pointerup',7,{x:46});
  p.tick(4000);p.tick(5000);
  afterSettle(p,mode,3);
  assert.deepEqual(readState(p),settled);
 });
}
