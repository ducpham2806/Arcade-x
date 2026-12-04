import setTestMotion from "./tools/test-motion.cjs";
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {execFileSync} from 'node:child_process';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const {JSDOM,VirtualConsole}=await import(process.env.SKY_JSDOM?pathToFileURL(process.env.SKY_JSDOM).href:'jsdom');
const prebuilt=process.env.SKY_CHARGE_NOTICE_HTML;
const tmp=prebuilt?null:mkdtempSync(join(tmpdir(),'sky-charge-notice-'));
const file=prebuilt??join(tmp,'phao-dai-gio.html');
let html;
try{
 if(tmp)execFileSync(process.execPath,[fileURLToPath(new URL('./tools/build-pixel-offline.mjs',import.meta.url)),fileURLToPath(new URL('.',import.meta.url)),file],{stdio:'pipe'});
 html=readFileSync(file,'utf8');
}finally{if(tmp)rmSync(tmp,{recursive:true,force:true});}
const cancelled='Đã hủy canh lực, chưa bắn.';
function boot(t,reduce=false){
 const frames=[],errors=[],vc=new VirtualConsole();
 vc.on('jsdomError',e=>errors.push(e.message));
 const dom=new JSDOM(html,{url:pathToFileURL(file).href,pretendToBeVisual:true,runScripts:'dangerously',virtualConsole:vc,beforeParse(w){
  w.matchMedia=()=>({matches:reduce});setTestMotion(w,reduce);
  w.requestAnimationFrame=f=>(frames.push(f),frames.length);
 }});
 const w=dom.window,d=w.document,id=k=>d.getElementById(k),arena=id('arena'),status=id('charge-status'),fire=id('fire');
 assert.equal(status.getAttribute('role'),'status');
 arena.focus();
 assert.equal(d.activeElement,arena);
 t.after(()=>{w.close();assert.deepEqual(errors,[]);});
 function key(name,type,time,opts={}){
  const e=new w.KeyboardEvent(type,{key:name,bubbles:true,cancelable:true,...opts});
  Object.defineProperty(e,'timeStamp',{value:time});arena.dispatchEvent(e);
  return e;
 }
 function tick(time){for(const cb of frames.splice(0))cb(time);}
 function cancel(esc=true){
  key(' ','keydown',100);
  assert.match(status.textContent,/Đang canh lực/);
  if(esc)key('Escape','keydown',115);
  key(' ','keyup',130);
  assert.equal(status.textContent,cancelled);
  assert.equal(id('charge-track').dataset.active,'false');
 }
 function click(){fire.dispatchEvent(new w.MouseEvent('click',{bubbles:true,cancelable:true,detail:1}));}
 return {id,status,arena,fire,key,tick,cancel,click};
}
test('accepted ordinary Bắn clears older Escape notice before animated settlement',t=>{
 const s=boot(t);
 s.cancel();
 const wind=s.id('wind-label').textContent;
 assert.match(s.id('turn-label').textContent,/LẦN BẮN 1/);
 s.click();
 assert.match(s.id('turn-label').textContent,/ĐẠN ĐANG BAY/);
 const firstStatus=s.status.textContent;
 s.tick(200);s.tick(920);
 assert.match(s.id('turn-label').textContent,/LẦN BẮN 2/);
 assert.match(s.id('recap-detail').textContent,/Góc 45° · Lực 65%/);
 assert.equal(wind,'Gió: lặng');
 assert.equal(s.id('wind-label').textContent,'Gió: → phải 2');
 assert.equal(firstStatus,'');
 assert.equal(s.status.textContent,'');
});
test('accepted arena F clears short-hold notice for a synchronous local shot',t=>{
 const s=boot(t,true);
 s.id('mode-local').click();
 s.cancel(false);
 assert.match(s.id('turn-label').textContent,/LƯỢT 1.*LÁ/);
 assert.equal(s.key('f','keydown',150).defaultPrevented,true);
 assert.match(s.id('turn-label').textContent,/LƯỢT 2.*MÂY/);
 assert.match(s.id('shot-status').textContent,/Chuyền máy cho Đội Mây/);
 assert.equal(s.status.textContent,'');
});
test('unrelated key and repeat F do not erase a genuine cancel or accept a shot',t=>{
 const s=boot(t,true);
 s.cancel(false);
 s.key('ArrowUp','keydown',150);
 s.key('f','keydown',160,{repeat:true});
 assert.match(s.id('turn-label').textContent,/LẦN BẮN 1/);
 assert.equal(s.id('angle-value').textContent,'46°');
 assert.equal(s.status.textContent,cancelled);
});
test('attempts during a held Space do not clear active charge or shoot',t=>{
 const s=boot(t,true);
 s.key(' ','keydown',100);
 const charging=s.status.textContent;
 assert.match(charging,/Đang canh lực/);
 assert.equal((s.fire.getAttribute("aria-disabled")==="true"),true);
 s.click();s.key('f','keydown',140);
 assert.equal(s.status.textContent,charging);
 assert.match(s.id('turn-label').textContent,/LẦN BẮN 1/);
 assert.equal(s.id('charge-track').dataset.active,'true');
 s.key('Escape','keydown',150);s.key(' ','keyup',160);
 assert.equal(s.status.textContent,cancelled);
});
