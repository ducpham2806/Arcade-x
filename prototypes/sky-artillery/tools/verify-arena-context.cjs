'use strict';
const A=require('node:assert/strict');
const fs=require('node:fs');
const {JSDOM,VirtualConsole,ResourceLoader}=require(process.env.SKY_JSDOM||'jsdom');
const html=fs.readFileSync(process.argv[2],'utf8');
class Offline extends ResourceLoader {
 fetch(url){if(!url.startsWith('data:image/png;base64,'))throw Error('Unexpected network URL '+url);return null;}
}
const context=['turn-label','wind-label','charge-help'];
let pass=0,total=0;
function test(name,reduce,run){
 total++;
 const errors=[],frames=[],virtualConsole=new VirtualConsole();
 virtualConsole.on('jsdomError',e=>errors.push(e.message));
 const dom=new JSDOM(html,{
  url:'file:///phao-dai-gio.html',runScripts:'dangerously',pretendToBeVisual:true,
  virtualConsole,resources:new Offline,beforeParse(w){
   w.matchMedia=()=>({matches:reduce});require("./test-motion.cjs")(w,reduce);
   w.requestAnimationFrame=f=>(frames.push(f),frames.length);
  }
 });
 try{
  const w=dom.window,d=w.document,id=x=>d.getElementById(x),arena=id('arena');
  const ids=()=>arena.getAttribute('aria-describedby').split(/\s+/);
  const text=x=>id(x).textContent;
  const description=()=>ids().map(x=>text(x)).join(' ');
  const key=value=>{
   const e=new w.KeyboardEvent('keydown',{key:value,bubbles:true,cancelable:true});
   d.activeElement.dispatchEvent(e);return e.defaultPrevented;
  };
  const tick=time=>{const f=frames.shift();A.ok(f);f(time);};
  const hp=()=>Array.from(d.querySelectorAll('[data-hp]'),n=>n.textContent);
  A.equal(Object.keys(w.SKY_RASTER_ASSETS).length,35);
  run({d,id,arena,ids,text,description,key,tick,hp,click:x=>id(x).click()});
  A.deepEqual(errors,[]);pass++;console.log('PASS',name);
 }catch(e){console.log('FAIL',name,e.message.replaceAll('\n',' '));}
 finally{dom.window.close();}
}
test('Local: selected arena describes team, shifting wind, and reset with no full forecast',true,s=>{
 s.click('mode-local');A.equal(s.d.activeElement,s.arena);
 A.deepEqual(s.ids(),['turn-label','wind-label','wind-forecast','charge-help']);
 A.match(s.description(),/LƯỢT 1 · ĐỘI LÁ Gió: lặng/);
 A.ok(s.key('f'));A.match(s.description(),/LƯỢT 2 · ĐỘI MÂY Gió: lặng/);
 A.deepEqual(s.hp(),['100/100','66/100']);
 A.ok(s.key('f'));A.match(s.description(),/LƯỢT 3 · ĐỘI LÁ Gió: → phải 2/);
 A.equal(s.id('forecast-reader').hidden,true);A.equal(s.arena.dataset.forecast,'lead');
 A.equal(s.arena.querySelector('[data-aim-path="local"]').getAttribute('points').split(' ').length,13);
 s.click('restart');A.match(s.description(),/LƯỢT 1 · ĐỘI LÁ Gió: lặng/);
 A.deepEqual(s.hp(),['100/100','100/100']);A.equal(s.d.activeElement,s.arena);
});
test('Practice adds the existing forecast only while available; in-flight arena still describes status and wind',false,s=>{
 s.arena.focus();A.deepEqual(s.ids(),[...context,'forecast-reader']);
 A.match(s.description(),/LẦN BẮN 1 · LUYỆN Gió: lặng.*Dự kiến phát tiếp: Trúng bia/);
 A.ok(s.key('f'));A.deepEqual(s.ids(),context);A.match(s.description(),/ĐẠN ĐANG BAY Gió: lặng/);
 A.equal(s.id('forecast-reader').hidden,true);A.equal(s.arena.dataset.forecast,'none');
 s.tick(100);s.tick(821);A.deepEqual(s.ids(),[...context,'forecast-reader']);
 A.match(s.description(),/LẦN BẮN 2 · LUYỆN Gió: → phải 2/);
 A.match(s.text('recap-detail'),/gió lúc bắn: lặng/i);
});
test('State readouts are existing plain text, references resolve once and native range still owns keys',true,s=>{
 for(const id of ['turn-label','wind-label','charge-help']){
  A.equal(s.d.querySelectorAll('#'+id).length,1);
  A.equal(s.id(id).closest('[aria-live],[role="status"],[aria-hidden="true"]'),null);
 }
 A.deepEqual(s.ids().slice(0,3),context);A.equal(new Set(s.ids()).size,s.ids().length);
 s.id('angle').focus();A.equal(s.key('f'),false);
 A.deepEqual(s.hp(),['100/100','100/100']);A.match(s.text('turn-label'),/LẦN BẮN 1/);
});
console.log('RESULT',pass+'/'+total);
if(pass!==total)process.exitCode=1;
