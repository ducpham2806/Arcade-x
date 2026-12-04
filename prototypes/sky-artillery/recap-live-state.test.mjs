import setTestMotion from "./tools/test-motion.cjs";
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {test} from 'node:test';
const {JSDOM,VirtualConsole}=await import(process.env.SKY_JSDOM?pathToFileURL(process.env.SKY_JSDOM).href:'jsdom');
const prebuilt=process.env.SKY_RECAP_LIVE_OFFLINE;
const temp=prebuilt?null:mkdtempSync(join(tmpdir(),'sky-recap-live-'));
const file=prebuilt??join(temp,'phao-dai-gio.html');
let html;
try{
 if(temp)execFileSync(process.execPath,[fileURLToPath(new URL('./tools/build-pixel-offline.mjs',import.meta.url)),fileURLToPath(new URL('.',import.meta.url)),file],{stdio:'pipe'});
 html=readFileSync(file,'utf8');
}finally{if(temp)rmSync(temp,{force:true,recursive:true});}

function boot(t,reduced=false){
 const frames=[],errors=[],vc=new VirtualConsole();
 vc.on('jsdomError',e=>errors.push(e.message));
 const dom=new JSDOM(html,{url:pathToFileURL(file).href,pretendToBeVisual:true,runScripts:'dangerously',virtualConsole:vc,beforeParse(w){
  w.matchMedia=()=>({matches:reduced});setTestMotion(w,reduced);
  w.requestAnimationFrame=f=>(frames.push(f),frames.length);
 }});
 const w=dom.window,d=w.document,id=k=>d.getElementById(k), arena=id('arena');
 t.after(()=>{w.close();assert.deepEqual(errors,[]);});
 return {id,text:k=>id(k).textContent,
  click:k=>id(k).click(),
  inject:k=>id(k).dispatchEvent(new w.MouseEvent('click',{bubbles:true,detail:1})),
  aims:(angle,power)=>{for(const [k,v] of [['angle',angle],['power',power]]){id(k).value=String(v);id(k).dispatchEvent(new w.Event('input',{bubbles:true}));}},
  key:(key,type,time)=>{arena.focus();const e=new w.KeyboardEvent(type,{key,bubbles:true,cancelable:true});Object.defineProperty(e,'timeStamp',{value:time});arena.dispatchEvent(e);},
  tick:time=>{const batch=frames.splice(0);assert.ok(batch.length);for(const f of batch)f(time);}
 };
}
function first(s){
 s.aims(44,65);s.click('fire');s.tick(100);s.tick(820);
 assert.match(s.text('turn-label'),/LẦN BẮN 2/);
 assert.match(s.text('recap-detail'),/Góc 44°.*Trúng bia/);
 s.aims(70,20);s.click('retry-aim');
 assert.match(s.text('recap-message'),/Chưa bắn/);
 assert.equal(s.text('angle-value'),'44°');assert.equal(s.text('power-value'),'65%');
}
test('accepted animated shot clears the obsolete recall status before the first frame',t=>{
 const s=boot(t);first(s);
 const prior=s.text('recap-detail');
 s.click('fire');
 assert.match(s.text('turn-label'),/ĐẠN ĐANG BAY/);
 assert.equal(s.text('recap-message'),'');
 assert.equal(s.text('recap-detail'),prior);
 s.inject('retry-aim');
 assert.equal(s.text('recap-message'),'');
});
test('retained recap asks players to wait mid-flight and restores normal help after settle',t=>{
 const s=boot(t);first(s); const prior=s.text('recap-detail'), note=s.text('recap-note');
 s.click('fire');
 assert.equal(s.id('shot-recap').hidden,false);
 assert.equal(s.id('retry-aim').disabled,true);
 assert.equal(s.text('recap-detail'),prior);
 assert.match(s.text('recap-note'),/Chờ phát đang bay kết thúc/);
 s.tick(1000);s.tick(1720);
 assert.equal(s.text('recap-note'),note);
 assert.equal(s.id('retry-aim').disabled,false);
 assert.match(s.text('turn-label'),/LẦN BẮN 3/);
 assert.notEqual(s.text('recap-detail'),prior);
});
test('cancelled charge and rejected fire preserve an honest recall message',t=>{
 const s=boot(t);first(s); const msg=s.text('recap-message');
 s.key(' ','keydown',1000);s.tick(1100);
 assert.equal(s.id('charge-track').dataset.active,'true');
 s.inject('fire');
 assert.equal(s.text('recap-message'),msg);
 s.key('Escape','keydown',1200);s.key(' ','keyup',1300);
 assert.match(s.text('turn-label'),/LẦN BẮN 2/);
 assert.equal(s.text('recap-message'),msg);
 assert.equal(s.text('power-value'),'65%');
});
test('reduced motion settles immediately and 1v1 never shows practice recap',t=>{
 const s=boot(t,true);s.aims(44,65);s.click('fire');s.click('retry-aim');
 assert.match(s.text('recap-message'),/Chưa bắn/);
 s.click('fire');
 assert.match(s.text('turn-label'),/LẦN BẮN 3/);
 assert.equal(s.text('recap-message'),'');
 assert.doesNotMatch(s.text('recap-note'),/Chờ phát đang bay/);
 s.click('mode-local');s.click('fire');
 assert.equal(s.id('shot-recap').hidden,true);
 assert.equal(s.text('recap-detail'),'');assert.equal(s.text('recap-message'),'');
});
