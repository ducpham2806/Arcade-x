import assert from 'node:assert/strict';
import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {Rooms} from './rooms.ts';
import type {State} from '../src/game.ts';

// Seed a real four-seat snapshot at a precise decision point. Drive only
// the public scheduler and requests once SQLite has restored the game.
const dir=mkdtempSync(join(tmpdir(),'typhu-reconnect-'));
const path=join(dir,'test.sqlite');
const start=100_000;
function scenario(phase:State['phase'], level=0, leave=false) {
  const initial=new Rooms(path,start);
  const first=initial.request({op:'create'},start);
  assert('code' in first);
  const code=first.code;
  const seats=[first];
  while (seats.length<4) {
    const guest=initial.request({op:'join',code},start);
    assert('code' in guest);
    seats.push(guest);
  }
  const auth=seats.map(({token})=>({code,token}));
  initial.request({op:'start',...auth[0],bots:0},start);
  initial.close();
  const db=new DatabaseSync(path);
  const row=db.prepare('SELECT snapshot FROM rooms_v1 WHERE code=?').get(code)!;
  const snapshot=JSON.parse(String(row.snapshot));
  const state:State=snapshot.state;
  state.active=state.first=3;
  state.phase=phase;
  state.players[3]!.position=6;
  if (phase!=='buy') state.deeds[6]={owner:3,level,mortgaged:false};
  if (phase==='debt') {
    state.players[3]!.cash=0;
    state.debt={amount:200,creditor:0};
  }
  db.prepare('UPDATE rooms_v1 SET snapshot=? WHERE code=?').run(JSON.stringify(snapshot),code);
  db.close();
  const rooms=new Rooms(path,start);
  const sync=(seat:number,ms:number)=>{
    const view=rooms.request({op:'sync',...auth[seat]},start+ms);
    assert('state' in view && view.state);
    assert.equal(view.seat,seat);
    return view;
  };
  try {
    sync(0,0);
    if (leave) {
      rooms.request({op:'leave',...auth[3]},start);
      rooms.tick(start+2000);
      assert.equal(sync(0,2000).last?.action.type,'buy');
      assert.throws(()=>sync(3,2000),/NO_SEAT/);
      return;
    }
    // An absent player after restart still gets a full minute.
    sync(1,59_999);
    rooms.tick(start+59_999);
    assert.deepEqual(sync(1,59_999).state,state);
    assert.deepEqual(sync(3,59_999).state,state);
    // Reconnecting and then dropping again starts a fresh window.
    sync(2,119_998);
    rooms.tick(start+119_998);
    assert.deepEqual(sync(2,119_998).state,state);
    rooms.tick(start+119_999);
    const result=sync(2,119_999);
    if (phase==='debt') {
      rooms.tick(start+125_000);
      assert.deepEqual(sync(3,125_000).state,state);
      // Only the returning owner can liquidate to pay the creditor.
      rooms.request({op:'act',...auth[3],revision:state.revision,index:0},start+125_001);
      assert.equal(sync(0,125_002).state.players[0]!.cash,state.players[0]!.cash+200);
      return;
    }
    assert.equal(result.last?.action.type,phase==='buy'?'pass':phase==='manage'?'end':'roll');
    assert.deepEqual(result.state.deeds,state.deeds);
    if (phase!=='roll') assert.deepEqual(result.state.players,state.players);
    for (const i of [0,1,2,3]) assert.deepEqual(sync(i,120_000).state,result.state);
    rooms.tick(start+123_000);
    assert.deepEqual(sync(3,123_000).state,result.state);
  } finally { rooms.close(); }
}
try {
  scenario('roll');
  scenario('buy');
  scenario('manage');
  scenario('debt');
  scenario('debt',1);
  scenario('buy',0,true);
  console.log('Reconnect PASS 4 seats, 60s, restart, pass, end, debt, explicit leave');
} finally { rmSync(dir,{recursive:true,force:true}); }
