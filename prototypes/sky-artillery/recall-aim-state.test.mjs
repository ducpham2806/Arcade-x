import assert from 'node:assert/strict';
import {test} from 'node:test';
import {execFileSync} from 'node:child_process';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const {JSDOM,VirtualConsole}=await import(process.env.SKY_JSDOM?pathToFileURL(process.env.SKY_JSDOM).href:'jsdom');
const prebuilt=process.env.SKY_RECALL_AIM_OFFLINE;
const tmp=prebuilt?null:mkdtempSync(join(tmpdir(),'sky-recall-aim-'));
const file=prebuilt??join(tmp,'phao-dai-gio.html');
let html;
try{
 if(tmp)execFileSync(process.execPath,[fileURLToPath(new URL('./tools/build-pixel-offline.mjs',import.meta.url)),fileURLToPath(new URL('.',import.meta.url)),file],{stdio:'pipe'});
 html=readFileSync(file,'utf8');
}finally{if(tmp)rmSync(tmp,{recursive:true,force:true});}
function boot(t,shotAngle=44,shotPower=65){
 const frames=[],errors=[],vc=new VirtualConsole();
 vc.on('jsdomError',e=>errors.push(e.message));
 const dom=new JSDOM(html,{url:pathToFileURL(file).href,pretendToBeVisual:true,runScripts:'dangerously',virtualConsole:vc,beforeParse(w){
  w.matchMedia=()=>({matches:false});
  w.requestAnimationFrame=f=>(frames.push(f),frames.length);
 }});
 const w=dom.window,d=w.document,id=k=>d.getElementById(k),arena=id('arena'),text=k=>id(k).textContent;
 t.after(()=>{w.close();assert.deepEqual(errors,[]);});
 const input=(name,value)=>{const n=id(name);n.value=String(value);n.dispatchEvent(new w.Event('input',{bubbles:true}));};
 function key(name,type,time){
  arena.focus();
  const e=new w.KeyboardEvent(type,{key:name,bubbles:true,cancelable:true});
  Object.defineProperty(e,'timeStamp',{value:time});arena.dispatchEvent(e);
  return e;
 }
 function tick(time){const batch=frames.splice(0);assert.ok(batch.length);for(const cb of batch)cb(time);}
 const step=(name,step)=>d.querySelector(`[data-adjust="${name}"][data-step="${step}"]`);
 const recall=()=>id('retry-aim').click();
 input('angle',shotAngle);input('power',shotPower);
 id('fire').click();tick(100);tick(820);
 assert.match(text('turn-label'),/LẦN BẮN 2/);
 assert.match(text('recap-detail'),new RegExp(`Góc ${shotAngle}° · Lực ${shotPower}%`));
 input('angle',70);input('power',20);
 recall();
 const message=text('recap-message'),recap=text('recap-detail'),wind=text('wind-label');
 assert.match(message,new RegExp(`góc ${shotAngle} độ, lực ${shotPower} phần trăm`));
 assert.equal(id('recap-message').getAttribute('role'),'status');
 id('path-history-toggle').click();
 const check=()=>{
  assert.equal(text('recap-detail'),recap);
  assert.equal(text('wind-label'),wind);
  assert.equal(id('path-history-toggle').getAttribute('aria-pressed'),'true');
  assert.match(text('turn-label'),/LẦN BẮN 2/);
 };
 return {d,id,text,input,key,step,recall,tick,check,message};
}
test('manual angle slider supersedes recall without touching prior shot or slider focus',t=>{
 const s=boot(t);s.id('angle').focus();s.input('angle',47);
 assert.equal(s.text('angle-value'),'47°');assert.equal(s.text('power-value'),'65%');
 s.check();assert.equal(s.d.activeElement,s.id('angle'));assert.equal(s.text('recap-message'),'');
});
test('power step supersedes recall without changing angle or moving focus',t=>{
 const s=boot(t),step=s.step('power',-1);step.focus();step.click();
 assert.equal(s.text('power-value'),'64%');assert.equal(s.text('angle-value'),'44°');
 s.check();assert.equal(s.d.activeElement,step);assert.equal(s.text('recap-message'),'');
});
test('arena arrow supersedes recall and reapplying last values repopulates real message',t=>{
 const s=boot(t);assert.equal(s.key('ArrowUp','keydown',900).defaultPrevented,true);
 assert.equal(s.text('angle-value'),'45°');assert.equal(s.d.activeElement,s.id('arena'));
 s.check();assert.equal(s.text('recap-message'),'');
 s.recall();assert.equal(s.text('angle-value'),'44°');assert.equal(s.text('recap-message'),s.message);s.check();
});
test('identical value and clamped decreases keep current recall and history',t=>{
 const s=boot(t,15,1);
 s.input('angle',15);s.input('power',1);s.step('power',-1).click();
 s.key('ArrowDown','keydown',900);s.check();
 assert.equal(s.text('angle-value'),'15°');assert.equal(s.text('power-value'),'1%');
 assert.equal(s.text('recap-message'),s.message);
});
test('rejected adjustment while canh lực and Escape cancellation keep recall',t=>{
 const s=boot(t);s.key(' ','keydown',1000);s.tick(1100);
 assert.equal(s.id('charge-track').dataset.active,'true');assert.equal(s.id('angle').disabled,true);
 s.input('angle',48);s.key('ArrowUp','keydown',1150);
 assert.equal(s.text('recap-message'),s.message);
 s.key('Escape','keydown',1200);s.key(' ','keyup',1250);
 assert.equal(s.text('angle-value'),'44°');assert.equal(s.text('power-value'),'65%');
 s.check();assert.equal(s.text('recap-message'),s.message);
});
