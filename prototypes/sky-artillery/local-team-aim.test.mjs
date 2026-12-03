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
const tmp=mkdtempSync(join(tmpdir(),'sky-local-team-aim-'));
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
  await import(`./ui.mjs?teamAim=${++serial}`);
 }
 const text=k=>id(k).textContent;
 const hp=()=>[...d.querySelectorAll('#teams [data-hp]')].map(el=>el.textContent);
 const tick=time=>{for(const cb of queue.splice(0))cb(time);};
 return {w,d,id,arena,text,hp,tick};
}

function snapshot(p,angle,power,disabled=false){
 for(const [name,n,unit,symbol] of [['angle',angle,'độ','°'],['power',power,'phần trăm','%']]){
  const slider=p.id(name);
  assert.equal(slider.value,String(n),`${name} range reflects the current team`);
  assert.equal(slider.getAttribute('aria-valuetext'),`${n} ${unit}`,`${name} a11y text reflects the current team`);
  assert.equal(slider.disabled,disabled);
  assert.equal(p.text(`${name}-value`),`${n}${symbol}`);
  assert.equal(p.d.querySelector(`[data-adjust="${name}"][data-step="-1"]`).disabled,disabled);
  assert.equal(p.d.querySelector(`[data-adjust="${name}"][data-step="1"]`).disabled,disabled);
 }
 assert.equal(p.text('charge-reading'),`${power}%`);
 assert.equal(p.id('fire').disabled,disabled);
}
function aimByRangeThenStep(p,name,value,step){
 const range=p.id(name),stepper=p.d.querySelector(`[data-adjust="${name}"][data-step="${step}"]`);
 range.focus();
 range.value=String(value);range.dispatchEvent(new p.w.Event('input',{bubbles:true}));
 assert.equal(p.d.activeElement,range);
 stepper.focus();
 stepper.dispatchEvent(new p.w.MouseEvent('click',{bubbles:true,cancelable:true,detail:0}));
 assert.equal(p.d.activeElement,stepper);
}
function shoot(p,reduce,at,prior,settled,nextTurn){
 p.arena.focus();
 const e=new p.w.KeyboardEvent('keydown',{key:'f',code:'KeyF',cancelable:true,bubbles:true});
 p.arena.dispatchEvent(e);
 assert.equal(e.defaultPrevented,true);
 if(!reduce){
  assert.match(p.text('turn-label'),/ĐẠN ĐANG BAY/);
  snapshot(p,...prior,true);
  p.tick(at);p.tick(at+720);
 }
 assert.equal(p.text('turn-label'),nextTurn);
 snapshot(p,...settled);
 assert.deepEqual(p.hp(),['100/100','100/100']);
}

for(const entry of ['source','offline'])for(const reduce of [false,true]){
 test(`${entry} · ${reduce?'reduced':'animated'}: 1v1 keeps each team's controls, readout and accessible aim separate`,async t=>{
  const p=await boot(t,entry,reduce);
  p.id('mode-local').click();
  assert.equal(p.text('turn-label'),'LƯỢT 1 · ĐỘI LÁ');
  const openingWind=p.text('wind-label');
  const base=[45,65],leaf=[16,3],cloud=[84,7];
  snapshot(p,...base);
  aimByRangeThenStep(p,'angle',15,1);
  aimByRangeThenStep(p,'power',4,-1);
  snapshot(p,...leaf);
  shoot(p,reduce,1000,leaf,base,'LƯỢT 2 · ĐỘI MÂY');

  aimByRangeThenStep(p,'angle',85,-1);
  aimByRangeThenStep(p,'power',6,1);
  snapshot(p,...cloud);
  shoot(p,reduce,2000,cloud,leaf,'LƯỢT 3 · ĐỘI LÁ');
  shoot(p,reduce,3000,leaf,cloud,'LƯỢT 4 · ĐỘI MÂY');

  const restart=p.id('restart');
  restart.focus();
  restart.dispatchEvent(new p.w.MouseEvent('click',{bubbles:true,cancelable:true,detail:0}));
  assert.equal(p.d.activeElement,p.arena);
  assert.equal(p.text('turn-label'),'LƯỢT 1 · ĐỘI LÁ');
  snapshot(p,...base);
  assert.equal(p.text('wind-label'),openingWind);
  assert.match(p.text('shot-status'),/Đã về lượt đầu/);
  // Keep the post-restart projectile deliberately weak; B must not retain its old 84°/7%.
  aimByRangeThenStep(p,'power',4,-1);
  shoot(p,reduce,4000,[45,3],base,'LƯỢT 2 · ĐỘI MÂY');
 });
}
