import assert from 'node:assert/strict';
import {after,test} from 'node:test';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const {JSDOM,VirtualConsole}=await import(process.env.SKY_JSDOM?pathToFileURL(process.env.SKY_JSDOM).href:'jsdom');
let artifact=process.env.SKY_IME_RELEASE_OFFLINE;
if(!artifact){
 const tmp=mkdtempSync(join(tmpdir(),'sky-ime-release-'));
 after(()=>rmSync(tmp,{recursive:true,force:true}));
 artifact=join(tmp,'phao-dai-gio.html');
 execFileSync(process.execPath,[
  fileURLToPath(new URL('./tools/build-pixel-offline.mjs',import.meta.url)),
  fileURLToPath(new URL('.',import.meta.url)),artifact,
 ],{stdio:'pipe'});
}
const html=readFileSync(artifact,'utf8');

function game(t,reduced){
 const queue=[],errors=[],vc=new VirtualConsole();
 vc.on('jsdomError',error=>errors.push(error.message));
 const dom=new JSDOM(html,{
  url:pathToFileURL(resolve(artifact)).href,pretendToBeVisual:true,
  runScripts:'dangerously',virtualConsole:vc,
  beforeParse(w){
   w.matchMedia=()=>({matches:reduced});
   w.requestAnimationFrame=fn=>(queue.push(fn),queue.length);
  },
 });
 const w=dom.window,d=w.document,id=key=>d.getElementById(key),arena=id('arena');
 const text=key=>id(key).textContent, active=()=>id('charge-track').dataset.active==='true';
 t.after(()=>{w.close();assert.deepEqual(errors,[]);});
 const key=(type,at,flags={})=>{
  assert.equal(d.activeElement,arena);
  const e=new w.KeyboardEvent(type,{key:' ',code:'Space',bubbles:true,cancelable:true,...flags});
  Object.defineProperty(e,'timeStamp',{value:at});
  arena.dispatchEvent(e);
  return e.defaultPrevented;
 };
 const frame=at=>{for(const callback of queue.splice(0))callback(at);};
 const aimed=(kind,value)=>{
  id(kind).value=String(value);
  id(kind).dispatchEvent(new w.Event('input',{bubbles:true}));
 };
 const stable=()=>({
  turn:text('turn-label'),wind:text('wind-label'),shot:text('shot-status'),
  angle:text('angle-value'),power:text('power-value'),a11yPower:id('power').getAttribute('aria-valuetext'),
  hp:[...d.querySelectorAll('#teams [data-hp]')].map(el=>el.textContent),
 });
 id('mode-local').click();
 assert.equal(d.activeElement,arena);
 aimed('angle',39);aimed('power',74);
 assert.match(text('turn-label'),/LƯỢT 1.*LÁ/);
 assert.equal(text('angle-value'),'39°');
 assert.equal(text('power-value'),'74%');
 assert.deepEqual(stable().hp,['100/100','100/100']);
 return {d,id,arena,text,active,key,frame,queue,stable};
}

function followFresh(p,reduced){
 assert.equal(p.key('keydown',1100),true,'fresh Space starts after bypass/cancel');
 p.frame(1100);p.frame(1700);
 assert.equal(p.active(),true);
 assert.equal(p.key('keyup',1720),true,'only this release commits');
 assert.equal(p.active(),false);
 assert.equal(p.text('charge-status'),'');
 if(!reduced){
  assert.match(p.text('turn-label'),/ĐẠN ĐANG BAY/);
  p.frame(1750);p.frame(2475);
 }
 assert.match(p.text('turn-label'),/LƯỢT 2.*MÂY/);
 assert.equal(p.d.activeElement,p.arena);
 assert.equal(p.id('fire').disabled,false);
 const final=p.stable();
 assert.equal(p.key('keyup',2600),false,'late duplicate release has no owner');
 p.frame(2800);p.frame(3600);
 assert.deepEqual(p.stable(),final);
}

for(const guard of ['isComposing','metaKey'])for(const reduced of [false,true]){
 const variant=guard+' · '+(reduced?'reduced':'normal');
 test(variant+' · modified Space start never owns a charge',t=>{
  const p=game(t,reduced),before=p.stable(),status=p.text('charge-status');
  assert.equal(p.key('keydown',110,{[guard]:true}),false);
  p.frame(110);p.frame(420);
  assert.equal(p.active(),false);
  assert.equal(p.id('fire').disabled,false);
  assert.equal(p.key('keyup',435),false,'plain release cannot complete an ignored start');
  p.frame(700);
  assert.deepEqual(p.stable(),before);
  assert.equal(p.text('charge-status'),status);
  assert.equal(p.queue.length,0);
  followFresh(p,reduced);
 });
 test(variant+' · modified release cancels old Space and permits one new shot',t=>{
  const p=game(t,reduced),before=p.stable();
  assert.equal(p.key('keydown',100),true);
  p.frame(100);p.frame(400);
  assert.equal(p.active(),true);
  assert.equal(p.id('fire').disabled,true);
  assert.notEqual(p.text('power-value'),before.power);
  const consumed=p.key('keyup',420,{[guard]:true});
  assert.deepEqual(
   {consumed,active:p.active(),notice:p.text('charge-status'),after:p.stable()},
   {consumed:false,active:false,notice:'Đã hủy canh lực, chưa bắn.',after:before},
   'altered release belongs outside game and must never launch a shot',
  );
  assert.equal(p.id('fire').disabled,false);
  p.id('power').focus();
  assert.equal(p.d.activeElement,p.id('power'));
  p.arena.focus();
  p.frame(450);p.frame(900);
  assert.equal(p.queue.length,0,'stale preview callback does not keep RAF alive');
  assert.deepEqual(p.stable(),before);
  assert.equal(p.key('keyup',950),false,'plain duplicate release of the canceled gesture is inert');
  followFresh(p,reduced);
 });
}
