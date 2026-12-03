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
const tmp=mkdtempSync(join(tmpdir(),'sky-charge-escape-'));
after(()=>rmSync(tmp,{recursive:true,force:true}));
const offlineEntry=join(tmp,'phao-dai-gio.html');
execFileSync(process.execPath,[
 fileURLToPath(new URL('./tools/build-pixel-offline.mjs',import.meta.url)),
 fileURLToPath(new URL('.',import.meta.url)),offlineEntry
],{stdio:'pipe'});
const offline=readFileSync(offlineEntry,'utf8');
const canceled='Đã hủy canh lực, chưa bắn.';
let sequence=0;

async function boot(t,entry,reduce){
 const queue=[],errors=[],vc=new VirtualConsole();
 vc.on('jsdomError',e=>errors.push(e.message));
 const harness={
  matchMedia:()=>({matches:reduce}),
  requestAnimationFrame:fn=>(queue.push(fn),queue.length)
 };
 const usingSource=entry==='source';
 const dom=new JSDOM(usingSource?source:offline,{
  url:usingSource?sourceEntry.href:pathToFileURL(offlineEntry).href,
  pretendToBeVisual:true,virtualConsole:vc,runScripts:usingSource?undefined:'dangerously',
  beforeParse(w){Object.assign(w,harness);}
 });
 const w=dom.window,d=w.document,id=k=>d.getElementById(k),arena=id('arena');
 const keys=['document','matchMedia','requestAnimationFrame'];
 const before=Object.fromEntries(keys.map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]));
 t.after(()=>{
  w.close();
  if(usingSource)for(const key of keys){
   if(before[key])Object.defineProperty(globalThis,key,before[key]);
   else delete globalThis[key];
  }
  assert.deepEqual(errors,[]);
 });
 if(usingSource){
  Object.assign(globalThis,{document:d,...harness});
  await import(`./ui.mjs?chargeEsc=${++sequence}`);
 }
 function key(type,value,stamp,repeat=false){
  assert.equal(d.activeElement,arena);
  const event=new w.KeyboardEvent(type,{key:value,code:value===' '?'Space':value,bubbles:true,cancelable:true,repeat});
  Object.defineProperty(event,'timeStamp',{value:stamp});
  arena.dispatchEvent(event);
  return event.defaultPrevented;
 }
 function tick(now){for(const callback of queue.splice(0))callback(now);}
 const text=k=>id(k).textContent;
 const active=()=>id('charge-track').dataset.active==='true';
 const hp=()=>[...d.querySelectorAll('#teams [data-hp]')].map(x=>x.textContent);
 return {id,arena,w,key,tick,queue,text,active,hp};
}

for(const entry of ['source','offline'])for(const mode of ['practice','local'])for(const reduce of [false,true]){
 test(`${entry} · ${mode} · ${reduce?'reduced motion':'animated'}: Esc requires release and fresh Space; old charge frame cannot modify fresh hold`,async t=>{
  const p=await boot(t,entry,reduce);
  if(mode==='local')p.id('mode-local').click();
  p.id('power').value='73';
  p.id('power').dispatchEvent(new p.w.Event('input',{bubbles:true}));
  p.arena.focus();
  assert.equal(p.key('keydown','ArrowUp',20),true);
  assert.equal(p.text('angle-value'),'46°');
  const opening={turn:p.text('turn-label'),wind:p.text('wind-label'),hp:p.hp(),status:p.text('shot-status')};
  assert.equal(opening.hp.length,2);
  const unchanged=()=>{
   assert.equal(p.text('turn-label'),opening.turn);
   assert.equal(p.text('wind-label'),opening.wind);
   assert.deepEqual(p.hp(),opening.hp);
   assert.equal(p.text('shot-status'),opening.status);
   assert.equal(p.text('angle-value'),'46°');
   assert.equal(p.id('shot-recap').hidden,true);
  };

  assert.equal(p.key('keydown',' ',100),true);
  p.tick(100);p.tick(400);
  assert.equal(p.active(),true);
  assert.notEqual(p.text('power-value'),'73%');
  assert.equal(p.queue.length,1);
  assert.equal(p.key('keydown','Escape',450),true);
  assert.equal(p.active(),false);
  assert.equal(p.text('charge-status'),canceled);
  assert.equal(p.key('keydown',' ',600),true); // duplicate down still lacks a release edge
  assert.equal(p.key('keydown',' ',650,true),true);
  assert.equal(p.key('keydown',' ',670,true),true);
  assert.equal(p.key('keyup',' ',750),false);
  assert.equal(p.active(),false);
  assert.equal(p.text('charge-status'),canceled);
  assert.equal(p.text('power-value'),'73%');
  assert.equal(p.id('power').getAttribute('aria-valuetext'),'73 phần trăm');
  assert.equal(p.id('fire').disabled,false);
  unchanged();

  const stale=p.queue.shift();
  assert.equal(typeof stale,'function');
  assert.equal(p.queue.length,0);
  assert.equal(p.key('keydown',' ',1000),true);
  assert.equal(p.active(),true);
  assert.equal(p.text('power-value'),'1%');
  assert.equal(p.queue.length,1);
  stale(1250);
  assert.equal(p.queue.length,1,'canceled frame may not schedule itself against a new charge');
  assert.equal(p.text('power-value'),'1%','canceled frame may not publish power to a new charge');
  assert.equal(p.id('power').getAttribute('aria-valuetext'),'1 phần trăm');
  unchanged();

  p.tick(1000);p.tick(1600);
  assert.equal(p.text('power-value'),'51%');
  assert.equal(p.key('keydown',' ',1610,true),true);
  assert.equal(p.key('keyup',' ',1620),true);
  assert.equal(p.active(),false);
  assert.equal(p.text('charge-status'),'');
  if(!reduce){
   assert.match(p.text('turn-label'),/ĐẠN ĐANG BAY/);
   assert.equal(p.id('fire').disabled,true);
   p.tick(1700);p.tick(2420);
  }
  const finalTurn=mode==='practice'?/LẦN BẮN 2/:/LƯỢT 2.*MÂY/;
  assert.match(p.text('turn-label'),finalTurn);
  assert.equal(p.id('fire').disabled,false);
  if(mode==='practice')assert.match(p.text('recap-detail'),/Góc 46° · Lực 52%/);
  else assert.equal(p.id('shot-recap').hidden,true);
  const hp=p.hp(),wind=p.text('wind-label'),shot=p.text('shot-status');
  assert.equal(p.key('keyup',' ',2500),false);
  p.tick(3000);p.tick(4000);
  assert.match(p.text('turn-label'),finalTurn);
  assert.deepEqual(p.hp(),hp);
  assert.equal(p.text('wind-label'),wind);
  assert.equal(p.text('shot-status'),shot);
 });
}
