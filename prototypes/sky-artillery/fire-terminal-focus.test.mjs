import setTestMotion from "./tools/test-motion.cjs";
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {execFileSync} from 'node:child_process';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {simulateShot} from './engine.mjs';
const {JSDOM,VirtualConsole}=await import(process.env.SKY_JSDOM?pathToFileURL(process.env.SKY_JSDOM).href:'jsdom');
const built=process.env.SKY_TERMINAL_FOCUS_HTML;
const temp=built?null:mkdtempSync(join(tmpdir(),'sky-terminal-focus-'));
const file=built??join(temp,'phao-dai-gio.html');
let html;
try{
 if(temp)execFileSync(process.execPath,[fileURLToPath(new URL('./tools/build-pixel-offline.mjs',import.meta.url)),fileURLToPath(new URL('.',import.meta.url)),file],{stdio:'pipe'});
 html=readFileSync(file,'utf8');
}finally{if(temp)rmSync(temp,{force:true,recursive:true});}
function load(t,mode='reduced'){
 const errors=[],frames=[],vc=new VirtualConsole();
 vc.on('jsdomError',e=>errors.push(e.message));
 const dom=new JSDOM(html,{url:pathToFileURL(file).href,pretendToBeVisual:true,runScripts:'dangerously',virtualConsole:vc,beforeParse(w){
  w.matchMedia=()=>({matches:mode==='reduced'});setTestMotion(w,mode==='reduced');
  w.requestAnimationFrame=mode==='no-raf'?undefined:f=>(frames.push(f),frames.length);
 }});
 const w=dom.window,d=w.document,id=k=>d.getElementById(k),arena=id('arena'),fire=id('fire'),focus=[];
 const orig=arena.focus.bind(arena);arena.focus=opts=>{focus.push(opts);orig(opts);};
 t.after(()=>{w.close();assert.deepEqual(errors,[]);});
 const aim=(angle,power)=>{for(const [k,v] of [['angle',angle],['power',power]]){const n=id(k);n.value=v;n.dispatchEvent(new w.Event('input',{bubbles:true}));}};
 const flush=()=>{if(mode==='animated'){assert.ok(frames.length);for(const at of [100,820])for(const f of frames.splice(0))f(at);}};
 const click=(detail=0)=>{fire.dispatchEvent(new w.MouseEvent('click',{bubbles:true,detail,cancelable:true}));flush();};
 const hit=wind=>{const p=Array.from({length:100},(_,i)=>i+1).find(power=>simulateShot({player:0,angle:45,power,wind}).outcome==='hit'); assert.ok(p);aim(45,p);};
 const nearWin=()=>{id('mode-local').click();for(const wind of [0,2]){hit(wind);click(1);aim(15,1);click(1);} hit(-2);assert.match(id('turn-label').textContent,/LƯỢT 5/);focus.length=0;};
 const won=()=>{assert.match(id('turn-label').textContent,/ĐỘI LÁ THẮNG/);assert.ok((fire.getAttribute("aria-disabled")==="true"));assert.deepEqual([...d.querySelectorAll('[data-hp]')].map(n=>n.textContent),['100/100','0/100']);};
 return {d,id,arena,fire,focus,click,hit,nearWin,won};
}
for(const mode of ['reduced','no-raf']){
 test(`terminal synchronous shot keeps a stable focus on the guarded fire control (${mode})`,t=>{
  const p=load(t,mode);p.nearWin();p.fire.focus();assert.equal(p.d.activeElement,p.fire);
  p.click();p.won();assert.equal(p.d.activeElement,p.fire);assert.equal(p.focus.length,0);
  p.click();p.won();assert.equal(p.focus.length,0);
 });
}
test('nonterminal synchronous Bắn keeps focus for continued use',t=>{
 const p=load(t);p.id('mode-local').click();p.focus.length=0;p.hit(0);p.fire.focus();p.click();
 assert.equal(p.d.activeElement,p.fire);assert.equal(p.focus.length,0);assert.equal((p.fire.getAttribute("aria-disabled")==="true"),false);assert.match(p.id('turn-label').textContent,/LƯỢT 2/);
});
test('pointer terminal activation does not relocate focus',t=>{
 const p=load(t);p.nearWin();p.fire.focus();p.click(1);p.won();assert.equal(p.focus.length,0);
});
test('unfocused programmatic terminal activation does not steal another focused control',t=>{
 const p=load(t);p.nearWin();p.id('restart').focus();p.click();p.won();assert.equal(p.d.activeElement,p.id('restart'));assert.equal(p.focus.length,0);
});
