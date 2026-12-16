import { DatabaseSync } from 'node:sqlite';
import { createHash, randomBytes, randomInt } from 'node:crypto';
import { apply, createGame, type Action, type Event, type State } from '../src/game.ts';
import { decide } from '../src/policy.ts';
import { options } from '../src/choices.ts';

type Member = { digest:string; seen:number; left?:boolean };
type Room = {
  code:string; members:Member[]; state:State|null; touched:number; next:number; resumedAt?:number;
  last:{action:Action; seat:number; events:Event[]}|null; dice:number[];
};
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function digest(token:unknown) {
  return typeof token==='string' ? createHash('sha256').update(token).digest('hex') : '';
}
const presenceTimeout = 15_000;
const grace = 60_000;
const expiry = 30*60_000;
function online(m:Member, now:number) { return m.seen>=0 && now-m.seen < presenceTimeout; }
// An absent human still owns the seat. Never authorize property decisions
// through the normal bot strategy, including liquidation to cover a debt.
function disconnectedAction(s:State): Action | null {
  switch (s.phase) {
    case 'roll': return {type:'roll'};
    case 'buy': return {type:'pass'};
    case 'manage': return {type:'end'};
    default: return null;
  }
}
function check(condition:unknown, message:string): asserts condition {
  if (!condition) throw Error(message);
}
function commit(room:Room, action:Action, now:number) {
  const state=room.state!;
  const seat=state.active;
  const result=apply(state,{seat,revision:state.revision,action});
  room.state=result.state;
  room.last={action,seat,events:result.events};
  for (const event of result.events) if (event.type==='dice') room.dice=event.dice;
  room.next=now+(action.type==='roll'?2600:1050);
}

export class Rooms {
  private rooms = new Map<string,Room>();

  private db: DatabaseSync;
  private flushed = new Map<string,number>();
  private waking = new Set<string>();

  constructor(path=':memory:', now=Date.now()) {
    this.db=new DatabaseSync(path);
    // Exactly one scheduler owns this file. Refuse a second writer.
    this.db.exec(`PRAGMA locking_mode=EXCLUSIVE;
      PRAGMA synchronous=FULL;
      BEGIN EXCLUSIVE;
      CREATE TABLE IF NOT EXISTS rooms_v1(code TEXT PRIMARY KEY, snapshot TEXT NOT NULL);
      COMMIT;`);
    for (const row of this.db.prepare('SELECT code,snapshot FROM rooms_v1').all()){
      const room:Room=JSON.parse(String(row.snapshot));
      check(room.code===row.code && Array.isArray(room.members),'INVALID_ROOM');
      if (now-room.touched>=expiry) { this.remove(room.code); continue; }
      // A process restart does not imply the old browsers are still online.
      if(room.state){
        for(const member of room.members) member.seen=-1;
        this.waking.add(room.code);
      }
      this.rooms.set(room.code,room);
    }
  }

  close(){ this.db.close(); }

  private save(room:Room, heartbeat=false){
    if(!heartbeat || room.touched-(this.flushed.get(room.code)??-Infinity)>=5000){
      this.db.prepare('INSERT OR REPLACE INTO rooms_v1 VALUES (?,?)')
        .run(room.code,JSON.stringify(room));
      this.flushed.set(room.code,room.touched);
    }
    this.rooms.set(room.code,room);
    this.waking.delete(room.code);
  }

  private remove(code:string){
    this.db.prepare('DELETE FROM rooms_v1 WHERE code=?').run(code);
    this.rooms.delete(code);
    this.flushed.delete(code);
    this.waking.delete(code);
  }

  tick(now=Date.now()) {
    for (const [code,room] of this.rooms) {
      if (now-room.touched>=expiry) { this.remove(code); continue; }
      const s=room.state;
      if (!s) {
        const members=room.members.filter(m=>now-m.seen<60_000);
        if (!members.length) this.remove(code);
        else if(members.length!==room.members.length) this.save({...room,members});
        continue;
      }
      if (s.phase==='finished' || now<room.next || !room.members.some(m=>online(m,now))) continue;
      const active=room.members[s.active];
      const reserved=active && !active.left;
      if (reserved && now-Math.max(active.seen,room.resumedAt??0)<grace) continue;
      const action=reserved ? disconnectedAction(s) : decide(s);
      if (!action) continue;
      const next={...room};
      commit(next,action,now);
      this.save(next);
    }
  }

  request(data:Record<string,unknown>, now=Date.now()) {
    const {op,code,token}=data;
    const joining = op==='create' || op==='join';
    let room:Room;
    if (op==='create') {
      check(this.rooms.size<500,'BUSY');
      let id:string;
      do { id=Array.from({length:6},()=>alphabet[randomInt(alphabet.length)]).join(''); }
      while (this.rooms.has(id));
      room={code:id,members:[],state:null,touched:now,next:0,last:null,dice:[]};
    } else {
      const found=typeof code==='string' && this.rooms.get(code);
      check(found,'NO_ROOM');
      check(now-found.touched<expiry,'NO_ROOM');
      // apply() copies state. Copy presence too so SQL failures never publish a move.
      room={...found,members:found.members.map(m=>({...m}))};
      // On restart give each returning human a fresh window, even if another
      // seat acts first and changes room.next. Do not delay ordinary bots.
      if(this.waking.has(room.code)) room.resumedAt=now;
    }
    const secret=joining?randomBytes(32).toString('hex'):token;
    const hash=digest(secret);
    if (joining) {
      check(!room.state,'STARTED');
      check(room.members.length<4,'FULL');
      room.members.push({digest:hash,seen:now});
    }
    const seat=joining?room.members.length-1:room.members.findIndex(m=>m.digest===hash);
    check(seat>=0,'NO_SEAT');
    const member=room.members[seat]!;
    member.seen=room.touched=now;
    if (op==='leave') {
      if (room.state) {
        member.seen=-1;
        member.left=true;
        member.digest=digest(randomBytes(32).toString('hex'));
      } else {
        room.members.splice(seat,1);
      }
      if (!room.members.length) this.remove(room.code);
      else this.save(room);
      return {left:true} as const;
    }
    if (op==='start') {
      check(seat===0,'NOT_HOST');
      check(!room.state,'STARTED');
      const n=room.members.length;
      check(room.members.every(m=>online(m,now)),'WAIT');
      const bots=data.bots;
      check(typeof bots==='number' && Number.isInteger(bots) && bots>=0 && n+bots>=2 && n+bots<=4,'SEATS');
      room.state=createGame(room.members.map((_,i)=>'Người '+(i+1)),bots);
      room.next=now+1200;
    } else if (op==='act') {
      const s=room.state;
      check(s && s.phase!=='finished','CLOSED');
      check(data.revision===s.revision,'STALE');
      check(s.active===seat,'NOT_TURN');
      // The browser can only select an option from the current server list.
      const index=data.index;
      check(typeof index==='number' && Number.isInteger(index),'BAD_ACTION');
      const action=options(s)[index];
      check(action,'BAD_ACTION');
      commit(room,action,now);
    } else check(joining || op==='sync','BAD_OP');
    this.save(room,op==='sync');
    return {
      code:room.code, seat, ...(joining?{token:String(secret)}:{}),
      present:room.members.map(m=>online(m,now)),
      left:room.members.map(m=>Boolean(m.left)),
      state:room.state, last:room.last, dice:room.dice,
    };
  }
}
