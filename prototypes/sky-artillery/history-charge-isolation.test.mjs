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
const tmp=mkdtempSync(join(tmpdir(),'sky-history-charge-isolation-'));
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
  await import(`./ui.mjs?historyChargeIsolation=${++serial}`);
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

function angleOrPower(p,name,value){
 const range=p.id(name);
 range.value=String(value);range.dispatchEvent(new p.w.Event('input',{bubbles:true}));
}
function pressF(p){
 assert.equal(p.d.activeElement,p.arena);
 const e=new p.w.KeyboardEvent('keydown',{key:'f',code:'KeyF',bubbles:true,cancelable:true});
 p.arena.dispatchEvent(e);assert.equal(e.defaultPrevented,true);
}
function points(p,kind){return p.d.querySelector(`[data-aim-path="${kind}"]`)?.getAttribute('points');}
function legacy(p){
 return {
  checked:p.id('path-history-toggle').getAttribute('aria-pressed'),
  wind:p.text('path-history-wind'),recap:p.text('recap-detail'),past:points(p,'past'),
  hp:p.hp(),turn:p.text('turn-label'),
 };
}

for(const entry of ['source','offline'])for(const shown of [false,true])for(const reduce of [false,true]){
 test(`${entry} · ${shown?'shown':'hidden'} · ${reduce?'reduced':'animated'}: tentative charge edits only the forecast, not shot history`,async t=>{
  const p=await boot(t,entry,reduce);
  const toggle=p.id('path-history-toggle');
  p.arena.focus();
  angleOrPower(p,'angle',44);pressF(p);
  if(!reduce){p.tick(1000);p.tick(1720);}
  if(shown)toggle.click();
  const old=legacy(p),forecast=points(p,'practice');
  assert.ok(forecast);
  assert.equal(old.checked,String(shown));
  assert.equal(Boolean(old.past),shown);
  assert.match(old.wind,/Gió lúc bắn: lặng/);
  assert.match(old.recap,/Góc 44° · Lực 65%/);
  assert.match(old.turn,/LẦN BẮN 2/);
  assert.equal(toggle.disabled,false);
  assert.equal(p.text('wind-label'),'Gió ngang: → phải 2');

  assert.equal(p.space('keydown',2000),true);
  p.tick(2000);p.tick(2300);
  assert.equal(p.active(),true);
  assert.notEqual(points(p,'practice'),forecast,'forecast follows only the pending power');
  assert.equal(toggle.disabled,true);
  assert.deepEqual(legacy(p),old);
  toggle.dispatchEvent(new p.w.MouseEvent('click',{bubbles:true,cancelable:true,detail:0}));
  assert.deepEqual(legacy(p),old,'late history activation during charge cannot change user preference');
  assert.equal(p.d.activeElement,p.arena);

  const esc=new p.w.KeyboardEvent('keydown',{key:'Escape',code:'Escape',bubbles:true,cancelable:true});
  p.arena.dispatchEvent(esc);
  assert.equal(esc.defaultPrevented,true);
  assert.equal(p.space('keyup',2500),false);
  assert.equal(p.active(),false);
  assert.equal(toggle.disabled,false);
  assert.equal(p.text('power-value'),'65%');
  assert.equal(points(p,'practice'),forecast);
  assert.deepEqual(legacy(p),old);

  angleOrPower(p,'power',1);pressF(p);
  if(!reduce){
   assert.equal(p.text('turn-label'),'ĐẠN ĐANG BAY');
   assert.equal(toggle.disabled,true);
   assert.equal(points(p,'past'),undefined);
   assert.equal(toggle.getAttribute('aria-pressed'),String(shown));
   assert.match(p.text('path-history-wind'),/Gió lúc bắn: lặng/);
   assert.equal(p.text('recap-detail'),old.recap);
   p.tick(2600);p.tick(3320);
  }
  const next=legacy(p);
  assert.match(next.turn,/LẦN BẮN 3/);
  assert.equal(toggle.disabled,false);
  assert.equal(next.checked,String(shown));
  assert.equal(Boolean(next.past),shown);
  if(shown)assert.notEqual(next.past,old.past);
  assert.match(next.wind,/Gió lúc bắn: → phải 2/);
  assert.match(next.recap,/Góc 44° · Lực 1% · Gió lúc bắn: → phải 2/);
  assert.deepEqual(next.hp,old.hp);
  p.tick(4000);p.tick(5000);
  assert.deepEqual(legacy(p),next);
 });
}
