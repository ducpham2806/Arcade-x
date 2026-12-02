'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {test}=require('node:test');
const {JSDOM,VirtualConsole}=require(process.env.SKY_JSDOM||'jsdom');
const html=fs.readFileSync(process.argv[2],'utf8');
function boot() {
 const errors=[],vc=new VirtualConsole();
 vc.on('jsdomError',error=>errors.push(error));
 const dom=new JSDOM(html,{url:"https://offline.arcadex.test/",runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){w.localStorage.setItem("arcadex.sky-artillery.reduce-motion","true");}});
 const w=dom.window,id=x=>w.document.getElementById(x),text=x=>id(x).textContent,click=x=>id(x).click();
 function aim(angle,power) {
  for(const [key,v] of [['angle',angle],['power',power]]) {
   id(key).value=String(v);id(key).dispatchEvent(new w.Event('input',{bubbles:true}));
  }
 }
 return {id,text,aim,click,close:()=>{dom.window.close();assert.deepEqual(errors,[]);}};
}
test('practice terrain miss reports confirmed left/right relative to target, not current prediction',()=>{
 const s=boot();
 try {
  s.aim(45,50);assert.equal(s.id('shot-recap').hidden,true);
  s.click('fire');
  const settled=s.text('recap-detail');
  assert.match(settled,/Gió lúc bắn: lặng.*Đạn chạm sàn.*trái tâm bia/);
  assert.match(s.text('wind-label'),/phải 2/);
  s.aim(44,65);assert.equal(s.text('recap-detail'),settled);
  s.click('retry-aim');assert.equal(s.id('power').value,'50');
  assert.equal(s.text('recap-detail'),settled);
  s.click('restart');assert.equal(s.id('shot-recap').hidden,true);
  s.aim(45,68);s.click('fire');
  assert.match(s.text('recap-detail'),/Đạn chạm sàn.*phải tâm bia/);
 }finally{s.close();}
});
test('edge miss is an actual right exit; a hit contains no miss hint',()=>{
 const s=boot();
 try {
  s.aim(45,75);s.click('fire');
  assert.match(s.text('recap-detail'),/ra ngoài sân.*mép phải/);
  assert.doesNotMatch(s.text('recap-detail'),/tâm bia/);
  s.click('restart');s.aim(44,65);s.click('fire');
  assert.match(s.text('recap-detail'),/Trúng bia/);
  assert.doesNotMatch(s.text('recap-detail'),/tâm bia|mép/);
 }finally{s.close();}
});
test('local two-player mode keeps both actual recap and geometry hints absent',()=>{
 const s=boot();
 try{
  s.aim(45,50);s.click('fire');
  s.click('mode-local');assert.equal(s.text('recap-detail'),'');
  s.aim(45,50);s.click('fire');
  assert.equal(s.id('shot-recap').hidden,true);
  assert.equal(s.text('recap-detail'),'');
  assert.doesNotMatch(s.text('shot-status'),/tâm bia|mép/);
  assert.match(s.text('turn-label'),/LƯỢT 2 · ĐỘI MÂY/);
 }finally{s.close();}
});
