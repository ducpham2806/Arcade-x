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
const tmp=mkdtempSync(join(tmpdir(),'sky-stale-flight-handoff-'));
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
  await import(`./ui.mjs?staleFlightHandoff=${++serial}`);
 }
 const text=k=>id(k).textContent;
 const hp=()=>[...d.querySelectorAll('#teams [data-hp]')].map(el=>el.textContent);
 const tick=time=>{for(const cb of queue.splice(0))cb(time);};
 return {w,d,id,arena,text,hp,tick,queue};
}

function read(p){
 return {
  turn:p.text('turn-label'),wind:p.text('wind-label'),hp:p.hp(),shot:p.text('shot-status'),
  recap:p.text('recap-detail'),locked:p.id('fire').disabled,
  projectile:p.d.querySelector('[data-projectile-raster]')?.outerHTML,
 };
}
function f(p){
 assert.equal(p.d.activeElement,p.arena);
 const event=new p.w.KeyboardEvent('keydown',{key:'f',code:'KeyF',bubbles:true,cancelable:true});
 p.arena.dispatchEvent(event);
 assert.equal(event.defaultPrevented,true);
 assert.equal(p.text('turn-label'),'ĐẠN ĐANG BAY');
}
function activate(p,target){
 target.focus();
 assert.equal(p.d.activeElement,target);
 target.dispatchEvent(new p.w.MouseEvent('click',{bubbles:true,cancelable:true,detail:0}));
 assert.equal(p.d.activeElement,p.arena);
}

for(const entry of ['source','offline'])for(const first of ['practice','local'])for(const reset of ['restart','mode']){
 test(`${entry} · ${first} · ${reset}: delayed old animation cannot paint or settle a live new shot`,async t=>{
  const p=await boot(t,entry);
  if(first==='local')p.id('mode-local').click();
  p.arena.focus();f(p);
  p.tick(1100);p.tick(1175);
  assert.ok(read(p).projectile);
  const stale=p.queue.shift();
  assert.equal(typeof stale,'function');
  assert.equal(p.queue.length,0);

  const mode=reset==='restart'?first:first==='practice'?'local':'practice';
  const opener=reset==='restart'?p.id('restart'):p.id(`mode-${mode}`);
  activate(p,opener);
  assert.equal(p.id(`mode-${mode}`).getAttribute('aria-pressed'),'true');
  assert.equal(p.text('turn-label'),mode==='practice'?'LẦN BẮN 1 · LUYỆN':'LƯỢT 1 · ĐỘI LÁ');
  assert.deepEqual(p.hp(),['100/100','100/100']);
  assert.equal(read(p).projectile,undefined);
  assert.equal(p.id('fire').disabled,false);

  p.id('power').value='1';
  p.id('power').dispatchEvent(new p.w.Event('input',{bubbles:true}));
  f(p);
  p.tick(1250);p.tick(1300);
  const newFlight=read(p);
  assert.ok(newFlight.projectile);
  assert.equal(newFlight.locked,true);
  assert.deepEqual(newFlight.hp,['100/100','100/100']);
  assert.equal(p.queue.length,1);
  // Two controlled deliveries: old mid-flight time, then old settlement time, both before new settlement.
  for(const time of [1510,1900]){
   stale(time);
   assert.deepEqual(read(p),newFlight,'old callback must not redraw or settle the live new projectile');
   assert.equal(p.queue.length,1,'old callback may not enqueue another frame');
   assert.equal(p.d.activeElement,p.arena);
  }

  p.tick(1970);
  const expected=mode==='practice'?'LẦN BẮN 2 · LUYỆN':'LƯỢT 2 · ĐỘI MÂY';
  assert.equal(p.text('turn-label'),expected);
  assert.deepEqual(p.hp(),['100/100','100/100']);
  assert.equal(p.id('fire').disabled,false);
  assert.equal(p.d.activeElement,p.arena);
  assert.equal(p.id('shot-recap').hidden,mode==='local');
  if(mode==='practice')assert.match(p.text('recap-detail'),/Góc 45° · Lực 1%/);
  const final=read(p);
  stale(2500);
  assert.deepEqual(read(p),final);
 });
}
