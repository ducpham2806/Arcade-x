// Run from the exported project root or an unpacked ZIP with Node 24.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import assert from 'node:assert/strict';
import { options } from '../src/choices.ts';
import { decide } from '../src/policy.ts';
import type { State } from '../src/game.ts';

const dir=mkdtempSync(join(tmpdir(),'typhu-test-'));
const origin='https://launcher.example.test';
function launch(){ return spawn(process.execPath,['scripts/serve.mjs'],{
  env:{...process.env,PORT:'0',TYPHU_DB:join(dir,'test.sqlite'),TYPHU_HOST:'127.0.0.1',TYPHU_ALLOWED_ORIGIN:origin},stdio:['ignore','pipe','inherit']
}); }
let proc=launch();
async function stop(){
  if(proc.exitCode!==null || proc.signalCode!==null) return;
  const exited=once(proc,'exit');
  proc.kill('SIGKILL');
  await exited;
}
type View={code:string;token?:string;seat:number;state:State;error?:string};
try {
  async function ready(){
    const [line]=await Promise.race([
      once(proc.stdout,'data'),once(proc,'exit').then(()=>{throw Error('Server exited');})
    ]);
    return line.toString().trim();
  }
  let base=await ready();
  async function call(body:object,status=200):Promise<View> {
    const response=await fetch(base+'api/room',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify(body)});
    assert.equal(response.status,status);
    return await response.json() as View;
  }
  for (const path of ['','board.wasm','board.pck','online.js','engine/game.js']) {
    const file=await fetch(base+path);
    assert.equal(file.status,200);
    await file.body?.cancel();
  }
  const preflight=await fetch(base+'api/room',{method:'OPTIONS',headers:{origin}});
  assert.equal(preflight.status,204);
  assert.equal(preflight.headers.get('access-control-allow-origin'),origin);
  const denied=await fetch(base+'api/room',{method:'POST',headers:{origin:'https://other.example.test',
    'Content-Type':'application/json'},body:JSON.stringify({op:'create'})});
  assert.equal(denied.headers.get('access-control-allow-origin'),null);
  assert.equal((await denied.json()).error,'BAD_ORIGIN');
  const first=await call({op:'create'});
  const code=first.code;
  const seats=[first];
  while(seats.length<4) seats.push(await call({op:'join',code}));
  assert.equal((await call({op:'join',code},400)).error,'FULL');
  const credentials=seats.map(({token})=>({code,token}));
  let view=await call({op:'start',...credentials[0],bots:0});
  while(view.state.phase!=='finished'){
    const s=view.state;
    const action=decide(s);
    const index=options(s).findIndex(a=>JSON.stringify(a)===JSON.stringify(action));
    const body={op:'act',...credentials[s.active],index,revision:s.revision};
    view=await call(body);
    assert.equal(view.state.revision,s.revision+1);
    if(!s.revision) assert.equal((await call(body,400)).error,'STALE');
    if([1,27,80].includes(view.state.revision) || view.state.phase==='finished'){
      await stop();
      proc=launch();
      base=await ready();
      console.log('Restart at revision',view.state.revision);
    }
    const snapshots=await Promise.all(credentials.map(auth=>call({op:'sync',...auth})));
    for(const [seat,other] of snapshots.entries()){
      assert.equal(other.seat,seat);
      assert.equal(other.token,undefined);
      assert.deepEqual(other.state,view.state);
    }
  }
  assert.ok(view.state.winners.length);
  console.log('HTTP PASS 4 seats',view.state.round,'rounds',view.state.revision,'actions');
} finally {
  await stop();
  rmSync(dir,{recursive:true,force:true});
}
