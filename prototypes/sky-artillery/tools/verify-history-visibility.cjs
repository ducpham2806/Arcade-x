'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {JSDOM,VirtualConsole,ResourceLoader}=require(process.env.SKY_JSDOM||'jsdom');
if(!process.argv[2])throw Error('Usage: node verify-history-visibility.cjs path/to/offline.html');
const html=fs.readFileSync(process.argv[2],'utf8');
class Offline extends ResourceLoader {
 fetch(url){if(!url.startsWith('data:image/png;base64,'))throw Error('Unexpected external resource: '+url);return null;}
}
let pass=0,total=0;
function test(name,reduced,run){
 total++;
 const errors=[],frames=[],virtualConsole=new VirtualConsole();
 virtualConsole.on('jsdomError',e=>errors.push(e.message));
 const dom=new JSDOM(html,{url:'file:///phao-dai-gio.html',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole,resources:new Offline,beforeParse(w){
  w.matchMedia=()=>({matches:reduced});require("./test-motion.cjs")(w,reduced);
  w.requestAnimationFrame=f=>(frames.push(f),frames.length);
 }});
 try{
  const w=dom.window,d=w.document,id=n=>d.getElementById(n);
  const input=(n,v)=>{id(n).value=String(v);id(n).dispatchEvent(new w.Event('input',{bubbles:true}));};
  const click=n=>id(n).click(), tick=ms=>{const f=frames.shift();assert.ok(f);f(ms);};
  const trace=n=>id('arena').querySelector(`[data-aim-path="${n}"]`);
  const state=()=>['turn-label','wind-label','shot-status','recap-detail','power-value','angle-value'].map(n=>id(n).textContent).concat([...d.querySelectorAll('[data-hp]')].map(n=>n.textContent));
  const history=()=>id('path-history-wind').textContent, checked=()=>id('path-history-toggle').getAttribute('aria-pressed')==='true';
  assert.equal(Object.keys(w.SKY_RASTER_ASSETS).length,35);
  const shot=(t=100)=>{click('fire');if(!reduced){tick(t);tick(t+720);}};
  run({id,input,click,tick,trace,state,history,checked,shot});
  assert.deepEqual(errors,[]);
  pass++;console.log('PASS',name);
 }catch(e){console.log('FAIL',name,e.message.replaceAll('\n',' '));}
 finally{dom.window.close();}
}
test('settled practice off and on describe only the real previous-path overlay',true,s=>{
 assert.equal(s.id('path-history').hidden,true);
 assert.equal(s.history(),'');
 s.input('angle',44);s.shot();
 const unchanged=s.state();
 assert.equal(s.id('path-history').hidden,false);
 assert.equal(s.trace('past'),null);
 assert.match(s.history(),/^Đường đã bay đang ẩn\..*Gió lúc bắn: lặng\./);
 s.click('path-history-toggle');
 assert.equal(s.checked(),true);
 assert.ok(s.trace('past').querySelector('.past-path-mark'));
 assert.match(s.history(),/^Ô vuông rỗng: đường đã bay\..*Gió lúc bắn: lặng\./);
 s.click('path-history-toggle');
 assert.equal(s.checked(),false);
 assert.equal(s.trace('past'),null);
 assert.match(s.history(),/^Đường đã bay đang ẩn\./);
 assert.deepEqual(s.state(),unchanged);
});
test('selected practice history pauses while a fresh shot flies and resumes for the newly settled wind',false,s=>{
 s.input('angle',44);s.shot();s.click('path-history-toggle');
 s.click('fire');s.tick(899);s.tick(900);s.tick(1000);
 assert.ok(s.trace('flight'));assert.equal(s.trace('past'),null);
 assert.equal(s.checked(),true);assert.equal(s.id('path-history-toggle').disabled,true);
 assert.match(s.history(),/^Đường đã bay tạm ẩn khi đạn đang bay; sẽ hiện lại sau phát này\..*Gió lúc bắn: lặng\./);
 assert.doesNotMatch(s.history(),/phải 2/);
 s.tick(1620);
 assert.equal(s.checked(),true);assert.equal(s.id('path-history-toggle').disabled,false);
 assert.ok(s.trace('past'));
 assert.match(s.history(),/^Ô vuông rỗng: đường đã bay\..*Gió lúc bắn: → phải 2\./);
});
test('unselected history stays hidden across flight and reports newly settled wind without changing the selected state',false,s=>{
 s.input('angle',44);s.shot();
 s.click('fire');s.tick(899);s.tick(900);s.tick(1000);
 assert.equal(s.checked(),false);assert.equal(s.id('path-history-toggle').disabled,true);
 assert.match(s.history(),/^Đường đã bay đang ẩn; có thể bật sau phát này\..*Gió lúc bắn: lặng\./);
 assert.equal(s.trace('past'),null);
 s.tick(1620);
 assert.equal(s.checked(),false);assert.equal(s.trace('past'),null);
 assert.match(s.history(),/^Đường đã bay đang ẩn\..*Gió lúc bắn: → phải 2\./);
 s.click('restart');
 assert.equal(s.id('path-history').hidden,true);assert.equal(s.history(),'');assert.equal(s.checked(),false);
});
test('1v1 never exposes practice history; the short aiming lead is preserved',true,s=>{
 s.input('angle',44);s.shot();s.click('path-history-toggle');
 s.click('mode-local');s.click('fire');
 assert.equal(s.id('path-history').hidden,true);assert.equal(s.checked(),false);assert.equal(s.history(),'');
 assert.equal(s.trace('past'),null);assert.equal(s.trace('local').getAttribute('points').split(' ').length,13);
 assert.match(s.id('turn-label').textContent,/LƯỢT 2/);
});
console.log('RESULT',pass+'/'+total);
if(pass!==total)process.exitCode=1;
