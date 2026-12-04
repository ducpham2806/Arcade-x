import setTestMotion from "./tools/test-motion.cjs";
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {test} from 'node:test';
const {JSDOM,VirtualConsole}=await import(process.env.SKY_JSDOM?pathToFileURL(process.env.SKY_JSDOM).href:'jsdom');
const temporary=process.env.SKY_RESTART_OFFLINE?null:mkdtempSync(join(tmpdir(),'sky-restart-'));
const file=process.env.SKY_RESTART_OFFLINE??join(temporary,'phao-dai-gio.html');
let html;
try{
 if(temporary)execFileSync(process.execPath,[fileURLToPath(new URL('./tools/build-pixel-offline.mjs',import.meta.url)),fileURLToPath(new URL('.',import.meta.url)),file],{stdio:'pipe'});
 html=readFileSync(file,'utf8');
}finally{if(temporary)rmSync(temporary,{recursive:true,force:true});}
function boot(t){
 const errors=[],vc=new VirtualConsole();
 vc.on('jsdomError',e=>errors.push(e.message));
 const dom=new JSDOM(html,{runScripts:'dangerously',virtualConsole:vc,beforeParse(w){w.matchMedia=()=>({matches:true});setTestMotion(w,true);}});
 const w=dom.window,d=w.document,get=id=>d.getElementById(id),arena=get('arena');
 const focus=[],f=arena.focus.bind(arena);
 t.after(()=>{w.close();assert.deepEqual(errors,[]);});
 return {d,get,arena,focus,watch(){arena.focus=o=>{focus.push(o);f(o);};},
  click:detail=>get('restart').dispatchEvent(new w.MouseEvent('click',{detail,bubbles:true})),
  key:key=>d.activeElement.dispatchEvent(new w.KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}))};
}
for(const local of [false,true])test(`${local?'1v1':'Practice'} keyboard restart directs the deliberate next shot`,t=>{
 const s=boot(t);
 if(local)s.get('mode-local').click();
 s.get('fire').click();s.watch();s.get('restart').focus();s.click(0);
 assert.equal(s.d.activeElement,s.arena);
 assert.equal(s.focus.length,1);assert.equal(s.focus[0]?.preventScroll,true);
 assert.match(s.get('turn-label').textContent,local?/LƯỢT 1/:/LẦN BẮN 1/);
 s.key(local?'ArrowDown':'ArrowUp');
 assert.equal(s.get('angle-value').textContent,local?'44°':'46°');
 s.key('f');assert.match(s.get('turn-label').textContent,local?/LƯỢT 2/:/LẦN BẮN 2/);
});
test('pointer keeps restart button focus',t=>{
 const s=boot(t);s.get('restart').focus();s.watch();s.click(1);
 assert.equal(s.d.activeElement,s.get('restart'));assert.equal(s.focus.length,0);assert.equal(s.get('angle-value').textContent,'45°');
});
test('unfocused synthetic activation does not steal focus',t=>{
 const s=boot(t);s.get('angle').focus();s.watch();s.click(0);
 assert.equal(s.d.activeElement,s.get('angle'));assert.equal(s.focus.length,0);assert.equal(s.get('power-value').textContent,'65%');
});
