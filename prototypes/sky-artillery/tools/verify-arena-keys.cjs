'use strict';
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const { JSDOM } = require(process.env.SKY_JSDOM || 'jsdom');
const [, , source] = process.argv;
const html = readFileSync(source, 'utf8');
function boot() {
 const dom = new JSDOM(html, { url:"https://offline.arcadex.test/", runScripts: 'dangerously', pretendToBeVisual:true,
  beforeParse(w) { w.localStorage.setItem("arcadex.sky-artillery.reduce-motion","true"); } });
 const w=dom.window,d=w.document,id=x=>d.getElementById(x);
 const key=(type,key,stamp,extra={})=>{
  const e=new w.KeyboardEvent(type,{key,code:key===' '?'Space':key,bubbles:true,cancelable:true,...extra});
  Object.defineProperty(e,'timeStamp',{value:stamp});
  return d.activeElement.dispatchEvent(e);
 };
 return { d,id,key,close:()=>w.close(),armed:()=>id('charge-track').dataset.active==='true',track:()=>id('angle').value };
}
test('ordinary page focus keeps Space, F and arrows, with neither aim nor shot changed',()=>{
 const s=boot();
 try{
  assert.equal(s.d.activeElement,s.d.body);
  assert.equal(s.key('keydown','ArrowDown',1),true,'page ArrowDown must scroll normally');
  assert.equal(s.track(),'45');
  assert.equal(s.key('keydown',' ',2),true,'page Space must not be consumed');
  assert.equal(s.key('keyup',' ',540),true);
  assert.equal(s.key('keydown','f',550),true);
  assert.match(s.id('turn-label').textContent,/^LẦN BẮN 1/);
  assert.equal(s.armed(),false);
 }finally{s.close();}
});
test('Space charge cancels the moment focus leaves arena; a fresh hold and release advances one turn',()=>{
 const s=boot();
 try{
  s.id('mode-local').click();
  assert.equal(s.d.activeElement,s.id('arena'));
  assert.equal(s.key('keydown','ArrowUp',10),false);
  assert.equal(s.track(),'46');
  assert.equal(s.key('keydown',' ',100),false);
  assert.equal(s.armed(),true);
  s.id('restart').focus();
  assert.equal(s.armed(),false,'focusout must immediately cancel armed keyboard charge');
  assert.equal(s.id('power-value').textContent,'65%');
  assert.equal(s.key('keyup',' ',850),true);
  assert.match(s.id('turn-label').textContent,/^LƯỢT 1/);
  s.id('arena').focus();
  assert.equal(s.key('keydown',' ',900,{repeat:true}),false);
  assert.equal(s.armed(),false);
  s.key('keyup',' ',930);
  assert.equal(s.key('keydown',' ',1000),false);
  assert.equal(s.armed(),true);
  assert.equal(s.key('keyup',' ',1800),false);
  assert.equal(s.key('keyup',' ',1900),true);
  assert.match(s.id('turn-label').textContent,/^LƯỢT 2 · ĐỘI MÂY/);
 }finally{s.close();}
});
test('pointer charge survives arena blur and native range/buttons remain independent',()=>{
 const s=boot();
 try{
  const track=s.id('charge-track');
  track.getBoundingClientRect=()=>({left:100,width:400});
  let capture;
  track.setPointerCapture=id=>{capture=id;};
  track.hasPointerCapture=id=>id===capture;
  track.releasePointerCapture=()=>{capture=undefined;};
  const pointer=(type,clientX)=>{const e=new s.d.defaultView.Event(type,{bubbles:true,cancelable:true});Object.assign(e,{clientX,pointerId:1,isPrimary:true,button:0});track.dispatchEvent(e);};
  s.id('arena').focus();
  pointer('pointerdown',200);
  assert.equal(s.armed(),true);
  s.id('restart').focus();
  assert.equal(s.armed(),true);
  pointer('pointermove',260);pointer('pointerup',260);
  assert.match(s.id('turn-label').textContent,/^LẦN BẮN 2/);
  s.id('angle').focus();
  assert.equal(s.key('keydown','ArrowDown',1),true);
  s.id('fire').focus();
  assert.equal(s.key('keydown',' ',2),true);
  assert.equal(s.key('keyup',' ',350),true);
  assert.match(s.id('turn-label').textContent,/^LẦN BẮN 2/);
  s.id('fire').click();
  assert.match(s.id('turn-label').textContent,/^LẦN BẮN 3/);
 }finally{s.close();}
});
