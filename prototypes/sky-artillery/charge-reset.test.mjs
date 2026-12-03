import setTestMotion from "./tools/test-motion.cjs";
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {execFileSync} from 'node:child_process';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const {JSDOM,VirtualConsole}=await import(process.env.SKY_JSDOM?pathToFileURL(process.env.SKY_JSDOM).href:'jsdom');
const prebuilt=process.env.SKY_CHARGE_RESET_HTML;
const tmp=prebuilt?null:mkdtempSync(join(tmpdir(),'sky-charge-reset-'));
const file=prebuilt??join(tmp,'phao-dai-gio.html');
let html;
try{
 if(tmp)execFileSync(process.execPath,[fileURLToPath(new URL('./tools/build-pixel-offline.mjs',import.meta.url)),fileURLToPath(new URL('.',import.meta.url)),file],{stdio:'pipe'});
 html=readFileSync(file,'utf8');
}finally{if(tmp)rmSync(tmp,{recursive:true,force:true});}

const canceled='Đã hủy canh lực, chưa bắn.';
function boot(t){
 const errors=[],vc=new VirtualConsole();
 vc.on('jsdomError',e=>errors.push(e.message));
 const dom=new JSDOM(html,{url:pathToFileURL(file).href,pretendToBeVisual:true,runScripts:'dangerously',virtualConsole:vc,beforeParse(w){w.matchMedia=()=>({matches:true});setTestMotion(w,true);w.requestAnimationFrame=()=>1;}});
 const w=dom.window,d=w.document,id=k=>d.getElementById(k),arena=id('arena'),status=id('charge-status'),track=id('charge-track');
 arena.focus();
 t.after(()=>{w.close();assert.deepEqual(errors,[]);});
 function key(name,type,time,opts={}){
  const e=new w.KeyboardEvent(type,{key:name,bubbles:true,cancelable:true,...opts});
  Object.defineProperty(e,'timeStamp',{value:time});arena.dispatchEvent(e);
  return e;
 }
 function hold(){
  key(' ','keydown',100);
  assert.equal(track.dataset.active,'true');
  assert.match(status.textContent,/Đang canh lực/);
 }
 function cancel(){
  hold();
  key('Escape','keydown',120);key(' ','keyup',150);
  assert.equal(status.textContent,canceled);
 }
 let captured=null, releases=0;
 track.getBoundingClientRect=()=>({left:0,top:0,width:200,height:24});
 track.setPointerCapture=i=>{assert.equal(captured,null);captured=i;};
 track.hasPointerCapture=i=>captured===i;
 track.releasePointerCapture=i=>{assert.equal(captured,i);captured=null;releases++;pointer('lostpointercapture',20);};
 function pointer(type,x){
  const e=new w.MouseEvent(type,{button:0,buttons:type==='pointerup'?0:1,clientX:x,clientY:12,bubbles:true,cancelable:true});
  Object.defineProperties(e,{pointerType:{value:'touch'},pointerId:{value:5},isPrimary:{value:true}});
  track.dispatchEvent(e);
 }
 const observer=new w.MutationObserver(()=>{});
 observer.observe(status,{childList:true});
 function published(){return observer.takeRecords().flatMap(r=>Array.from(r.addedNodes)).map(n=>n.textContent);}
 function notFired(){
  assert.equal(id('power-value').textContent,'65%');
  assert.equal(id('angle-value').textContent,'45°');
  assert.match(id('turn-label').textContent,/(LẦN BẮN|LƯỢT) 1/);
  assert.equal(id('shot-recap').hidden,true);
 }
 return {id,key,hold,cancel,pointer,published,notFired,status,track,releases:()=>releases,capture:()=>captured};
}

test('retry clears previous cancelled notice and preserves fresh same-condition start',t=>{
 const p=boot(t);p.cancel();
 const wind=p.id('wind-label').textContent;
 p.id('restart').click();
 p.notFired();
 assert.equal(p.id('wind-label').textContent,wind);
 assert.match(p.id('shot-status').textContent,/Đã về lượt đầu/);
 assert.equal(p.status.textContent,'');
});
test('actual mode transitions clear notice in both directions without consuming turns',t=>{
 const p=boot(t);p.cancel();
 p.id('mode-local').click();p.notFired();
 assert.equal(p.id('mode-local').getAttribute('aria-pressed'),'true');
 const localText=p.status.textContent;
 p.cancel();p.id('mode-practice').click();
 assert.equal(p.id('mode-practice').getAttribute('aria-pressed'),'true');p.notFired();
 assert.deepEqual([localText,p.status.textContent],['','']);
});
test('retry silently discards a held Space; stale key repeat and release do not shoot',t=>{
 const p=boot(t);p.hold();p.published();
 p.id('restart').click();
 assert.equal(p.track.dataset.active,'false');
 p.key(' ','keydown',300,{repeat:true});
 p.key(' ','keyup',450);p.notFired();
 const stale=p.status.textContent,notice=p.published();
 p.key(' ','keydown',500);assert.equal(p.track.dataset.active,'true');
 p.key('Escape','keydown',650);p.key(' ','keyup',680);
 assert.equal(p.status.textContent,canceled);
 assert.deepEqual([stale,notice.includes(canceled)],['',false]);
});
test('mode switch silently releases pointer capture once; old pointerup cannot shoot an opening turn',t=>{
 const p=boot(t);
 p.pointer('pointerdown',20);p.pointer('pointermove',175);
 assert.equal(p.track.dataset.active,'true');assert.equal(p.capture(),5);p.published();
 p.id('mode-local').click();p.pointer('pointerup',175);p.notFired();
 assert.equal(p.track.dataset.active,'false');assert.equal(p.capture(),null);
 assert.equal(p.releases(),1);
 const stale=p.status.textContent,notice=p.published();
 assert.equal(p.key('f','keydown',500).defaultPrevented,true);
 assert.match(p.id('turn-label').textContent,/LƯỢT 2.*MÂY/);
 assert.deepEqual([stale,notice.includes(canceled)],['',false]);
});
test('same-mode button preserves prior cancel or announces actual cancellation without restarting',t=>{
 const p=boot(t);
 p.key('f','keydown',80);
 assert.match(p.id('turn-label').textContent,/LẦN BẮN 2/);
 p.cancel();p.id('mode-practice').click();
 assert.equal(p.status.textContent,canceled);
 p.hold();p.published();p.id('mode-practice').click();p.key(' ','keyup',500);
 assert.equal(p.track.dataset.active,'false');
 assert.equal(p.status.textContent,canceled);
 assert.ok(p.published().includes(canceled));
 assert.match(p.id('turn-label').textContent,/LẦN BẮN 2/);
});
