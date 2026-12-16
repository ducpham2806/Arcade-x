import { BOARD, RULES, isProperty } from './engine/board.js';
import { start, play, encode, restore } from './engine/session.js';
import { unlock, cue, soundOn, toggleSound } from './audio.js';
import { createGame, wealth, rent } from './engine/game.js';
import { decide } from './engine/policy.js';
import { options, label } from './engine/choices.js';

import { roomClient } from './online.js';
import { storageKey, paused, hasRoomServer } from './launcher.js';

const el = id => document.getElementById(id);
const panel = el('content'), modal = el('modal'), info = el('info'), surface = el('surface');
const colors = ['#df4d31','#1781ce','#e5a317','#9f52c3'];
const coins = n => n.toLocaleString('vi-VN') + ' xu';
let humans = 1, bots = 1, state = null, packet = '', serial = 0;
let locked = true, fast = false, note = '', timer;
const slot = storageKey('game');
let session, saved, saveError = '', arrival;
try {
  const raw = localStorage.getItem(slot);
  if (raw) saved = restore(raw);
} catch {
  saveError = 'Không đọc được bản lưu. Kiểm tra bộ nhớ trình duyệt.';
}
function persist() {
  try {
    localStorage.setItem(slot,encode(session));
    saved = session;
    saveError = '';
  } catch {
    saveError = 'Chưa lưu được lượt này. Hãy giữ trang mở và kiểm tra bộ nhớ.';
  }
}
function enter(game) {
  unlock();
  session=game;
  state=game.state;
  humans=game.humans;
  bots=game.bots;
  note=state.revision ? 'Đã khôi phục · '+state.players[state.active].name : state.players[state.first].name+' đi trước.';
  persist();
  send(state,[],state.active,null,game.dice);
  if (game.dice.length) displayDice(...game.dice);
  render();
}
function displayDice(a,b) {
  const result = el('result');
  result.textContent = String.fromCodePoint(0x267f+a,0x267f+b)+'  '+(a+b);
  result.setAttribute('aria-label','Xúc xắc '+a+' và '+b+', tổng '+(a+b));
  result.hidden = false;
}
let room=null, queued=null, connecting=false, offline=false, boot=true;
const net=roomClient(syncRoom,roomError);
function leaveRoom(){
  net.leave();
  room=queued=arrival=null;
  offline=connecting=false;
  modal.close();
  restart();
}
function roomError(message,expired,lost){
  if(expired) leaveRoom();
  else if(connecting && !lost){connecting=false; setup();}
  if(lost){
    offline=true;
    if(state) render();
    else {
      panel.innerHTML='<p class="warning">Mất kết nối · Đang thử lại…</p>';
      button(panel,'Rời phòng',leaveRoom);
    }
  } else show('Phòng online',[message]);
}
function openRoom(op,args){
  unlock();
  connecting=true;
  modal.close();
  panel.textContent='Đang kết nối…';
  net.request(op,args);
}
function joinMenu(){
  show('Chơi online',['Dùng chung địa chỉ máy chủ. Chủ phòng có thể thêm máy trước khi bắt đầu.']);
  button(info,'Tạo phòng',()=>openRoom('create'),true).id='create-room';
  const input=document.createElement('input');
  input.id='invite';
  input.placeholder='Mã mời 6 ký tự';
  input.setAttribute('aria-label','Mã mời');
  input.maxLength=6;
  input.autocomplete='off';
  info.append(input);
  const join=button(info,'Vào phòng',()=>{
    const code=input.value.trim().toUpperCase();
    if(code.length!==6){input.focus();return;}
    openRoom('join',{code});
  });
  join.id='join-room';
  input.onkeydown=e=>{if(e.key==='Enter') join.click();};
}
const reconnectRule='Mất mạng, bạn có 60 giây để trở lại cùng tab. Sau đó máy chỉ tung xúc xắc, bỏ qua mua và kết thúc lượt. Nếu cần xử lý tài sản để trả nợ, ván chờ bạn.';
function lobby(){
  const n=room.present.length;
  el('round').textContent='PHÒNG CHỜ';
  panel.innerHTML='<div class="setup lobby"><div class="eyebrow">Mã mời · Chạm để sao chép</div><button id="code"></button><div id="members"></div><p></p></div>';
  const wrap=panel.firstChild;
  wrap.querySelector('p').textContent=reconnectRule;
  el('code').textContent=room.code;
  el('code').onclick=async()=>{
    try { await navigator.clipboard.writeText(room.code); wrap.firstChild.textContent='Đã sao chép mã mời'; }
    catch { window.prompt('Sao chép mã mời',room.code); }
  };
  room.present.forEach((here,i)=>{
    const p=document.createElement('div');
    p.textContent='Người '+(i+1)+(i===room.seat?' · Bạn':'')+(i===0?' · Chủ phòng':'')+(here?'':' · Mất mạng');
    el('members').append(p);
  });
  if(room.seat===0){
    const select=document.createElement('select');
    select.setAttribute('aria-label','Số máy');
    for(let i=n===1?1:0;i<=4-n;i++) select.add(new Option(i+' đối thủ máy',i));
    wrap.append(select);
    button(wrap,'Bắt đầu ván',()=>net.request('start',{bots:Number(select.value)}),true).id='begin';
  } else {
    const p=document.createElement('div');
    p.textContent='Đang chờ chủ phòng bắt đầu…';
    wrap.append(p);
  }
  button(wrap,'Rời phòng',leaveRoom);
}
function syncRoom(data){
  if(locked){queued=data;return;}
  if(!room) modal.close();
  const changed=offline || !room || room.seat!==data.seat || String(room.present)!==String(data.present);
  offline=false;
  connecting=false;
  room=data;
  if(!data.state){ if(changed) lobby(); return; }
  if(state?.revision===data.state.revision){ if(changed) render(); return; }
  session={events:data.last?.events||[],seat:data.last?.seat??data.state.active};
  if(state && data.state.revision===state.revision+1){
    presentAction(data.last.action,{state:data.state,events:data.last.events});
  } else {
    state=data.state;
    note='Phòng '+data.code+' · Bạn là Người '+(data.seat+1);
    send(state,[],state.active,null,data.dice);
    if(data.dice.length) displayDice(...data.dice);
    render();
  }
}
// Probe a separate canvas so Godot still chooses its own WebGL context options.
function usesSoftwareRendering() {
  const gl=document.createElement('canvas').getContext('webgl2');
  if (!gl) return false;
  const info=gl.getExtension('WEBGL_debug_renderer_info');
  const name=gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|software rasterizer/i.test(name);
}
const bridge = window.typhu = {
  lowPower: usesSoftwareRendering(),
  tiles: JSON.stringify(BOARD), w: 800, h: 600, angle: -.14, zoom: 1, follow: true, hit: false,
  take() { const value = packet; packet = ''; return value; },
  ready() {
    el('loading').hidden = true;
    preview();
  },
  landed(id, a, b) {
    if (id !== serial) return;
    displayDice(a,b);
    cue('land');
  },
  done(id) {
    if (id !== serial) return;
    locked = false;
    if (boot) {
      boot=false;
      connecting=hasRoomServer && net.resume();
      if(connecting){panel.textContent='Đang trở lại phòng…';return;}
    }
    if (arrival) cue(arrival);
    arrival=null;
    if (queued){
      const incoming=queued;
      queued=null;
      if (state) render();
      syncRoom(incoming);
      return;
    }
    if (state) {
      render();
      schedule();
    }
    else setup();
  },
  pick(id) {
    this.hit = false;
    if (id < 0 || modal.open) return;
    const t = BOARD[id], d = state?.deeds[id];
    const lines = [isProperty(t) ? 'Giá mua · '+coins(t.price) : ({
      start:'Đi qua hoặc dừng lại nhận '+coins(RULES.salary), festival:'Nhận '+coins(RULES.festival),
      detain:'Về trạm và bỏ lượt kế tiếp.', visit:'Ghé thăm miễn phí.',
      market:'Rút thẻ biến động thị trường.',chance:'Rút thẻ cơ hội.',
    })[t.kind]];
    if (t.kind === 'land') {
      const group = BOARD.filter(x=>x.kind==='land' && x.group===t.group);
      lines.push('Cùng nhóm · '+group.map(x=>x.name).join(', '), 'Xây mỗi cấp · '+coins(t.build),
        'Thuê cơ bản · '+coins(t.rent));
    }
    if (d) lines.push('Chủ · '+state.players[d.owner].name+' · Cấp '+d.level,
      d.mortgaged ? 'Đang thế chấp' : 'Tiền thuê'+(t.kind==='utility'?' (7 điểm)':'')+' · '+coins(rent(state,id,7)));
    show('Ô '+id+' · '+t.name,lines);
  },
};
function show(title, lines) {
  info.replaceChildren();
  const heading = document.createElement('h2');
  heading.textContent = title;
  info.append(heading);
  for (const line of lines) {
    const p = document.createElement('p');
    p.textContent = line;
    info.append(p);
  }
  if (!modal.open) modal.showModal();
}
function button(parent, title, fn, primary = false) {
  const item = document.createElement('button');
  item.textContent = title;
  item.onclick = fn;
  if (primary) item.className = 'primary';
  parent.append(item);
  return item;
}
function send(snapshot, events = [], seat = 0, effect = null, faces = []) {
  locked = true;
  packet = JSON.stringify({serial:++serial, state:snapshot, events, seat, effect, faces, speed:fast ? .24 : 1});
}
function preview() {
  const demo = createGame(['A','B','C','D'],0,()=>0);
  demo.players.forEach((p,i)=>{p.position=i*10;});
  [1,6,9,16,26].forEach((tile,i)=>{
    demo.deeds[tile]={owner:i%4,level:i+1,mortgaged:false};
  });
  send(demo);
}
function setup() {
  el('round').textContent = 'BÀN CỜ 3D';
  panel.innerHTML = '<div class="setup"><div class="eyebrow">Việt Nam · 40 ô</div><h1>Ván cờ mới</h1><div><label>Người chơi cùng máy</label><div class="row" id="humans"></div></div><div><label>Đối thủ máy</label><div class="row" id="bots"></div></div><p>Kéo để xoay, chụm hai ngón để thu phóng. Chạm vào ô để xem giá và tiền thuê.</p><div id="start"></div></div>';
  for (let i = 1; i <= 4; i++) {
    const b = button(el('humans'),String(i),()=>{
      humans=i; bots=Math.min(4-i,Math.max(i===1?1:0,bots)); setup();
    });
    b.setAttribute('aria-pressed',i===humans);
  }
  for (let i = humans===1?1:0; i <= 4-humans; i++) {
    const b = button(el('bots'),String(i),()=>{bots=i;setup();});
    b.setAttribute('aria-pressed',i===bots);
  }
  button(el('start'),'Bắt đầu · '+(humans+bots)+' ghế',()=>{
    if (locked || state) return;
    const fresh = ()=>enter(start(humans,bots));
    if (saved && saved.state.phase!=='finished') {
      show('Thay ván đang lưu?', ['Bắt đầu ván mới sẽ ghi đè ván ở vòng '+saved.state.round+'.']);
      button(info,'Thay ván và bắt đầu',()=>{ modal.close(); fresh(); },true);
    } else fresh();
  },true);
  if (saved && saved.state.phase!=='finished') {
    const resume = button(panel.firstChild,'Tiếp tục · Vòng '+saved.state.round+' · '+saved.state.players.length+' ghế',()=>enter(saved),true);
    resume.id='resume';
    panel.firstChild.prepend(resume);
  }
  if (hasRoomServer) button(panel.firstChild,'Chơi online · Tạo / vào phòng',joinMenu).id='online';
  warn();
}
function warn() {
  if (!saveError) return;
  const p=document.createElement('p');
  p.className='warning';
  p.setAttribute('role','alert');
  p.textContent=saveError;
  panel.prepend(p);
}
function showCard(card) {
  const market = BOARD[state.players[session.seat].position].kind==='market';
  const tile = document.createElement('section');
  tile.className='drawn '+(market?'market':'chance');
  tile.setAttribute('role','status');
  tile.innerHTML='<span aria-hidden="true"></span><small></small><b></b><strong></strong>';
  tile.querySelector('span').textContent=market?'◆':'✦';
  tile.querySelector('small').textContent=(market?'CHỢ PHIÊN':'CƠ HỘI')+' · '+state.players[session.seat].name;
  tile.querySelector('b').textContent=card.name;
  tile.querySelector('strong').textContent=(card.amount>0?'+':'')+coins(card.amount);
  panel.append(tile);
}
function render() {
  el('round').textContent = 'VÒNG '+state.round+' / '+RULES.maxRounds;
  panel.replaceChildren();
  document.querySelector('aside').scrollTop=0;
  const list = document.createElement('div');
  list.className = 'list';
  panel.append(list);
  state.players.forEach((p,i)=>{
    const line = document.createElement('div');
    line.className = 'seat'+(i===state.active?' active':'');
    line.innerHTML = '<span style="background:'+colors[i]+'">'+(i+1)+'</span><b>'+p.name+
      '<small>'+BOARD[p.position].name+'</small></b><strong>'+(p.out?'Phá sản':coins(p.cash))+'</strong>';
    list.append(line);
  });
  if(room){
    const status=document.createElement('p');
    status.id='room-status';
    status.dataset.revision=state.revision;
    status.dataset.seat=room.seat;
    status.textContent=offline?'Mất kết nối · Đang thử lại…':'Phòng '+room.code+' · Bạn là Người '+(room.seat+1);
    if(offline) status.className='warning';
    panel.prepend(status);
    room.present.forEach((present,i)=>{
      if(!present) list.children[i].querySelector('b').prepend(room.left?.[i]?'Máy thay · ':'Mất mạng · ');
    });
  } else warn();
  const card = !locked && session.events.find(e=>e.type==='card');
  if (card) showCard(card);
  const msg = document.createElement('div');
  msg.className='log'; msg.textContent=note; if (!card || state.debt || state.players[session.seat].out) panel.append(msg);
  const actor = state.players[state.active];
  const title = document.createElement('h3');
  panel.append(title);
  if (state.phase==='finished' && !locked) {
    title.textContent='Chiến thắng · '+state.winners.map(i=>state.players[i].name).join(', ');
    for (const [i,p] of state.players.entries()) {
      const row = document.createElement('p');
      row.textContent = p.name+' · '+coins(wealth(state,i)); panel.append(row);
    }
    button(panel,room?'Rời phòng':'Chơi lại',room?leaveRoom:restart,true);
    return;
  }
  title.textContent = state.debt ? 'Phải trả '+coins(state.debt.amount) :
    actor.name+' · '+BOARD[actor.position].name;
  if (locked || actor.bot || (room && (offline || room.seat!==state.active))) {
    const p = document.createElement('p');
    const waiting=room && room.present[state.active]===false && !room.left?.[state.active];
    p.textContent = locked ? 'Đang thực hiện…' : waiting && state.debt
      ? 'Chờ '+actor.name+' trở lại để xử lý nợ.' : actor.name+' đang chọn…';
    panel.append(p);
  } else {
    const actions = document.createElement('div');
    actions.className='actions'; panel.append(actions);
    const expected = state.revision;
    options(state).forEach((a,i)=>{
      const caption=a.type==='end' && state.doubles?'Tiếp tục lượt đôi':label(state,a).replace(/\((\d+)\)$/,(_,n)=>'· '+coins(Number(n)).replace(' ', '\u00a0'));
      const b = button(actions,caption,()=>{
        if (state?.revision!==expected || locked || state.players[state.active].bot) return;
        if (room) {
          if (!offline && room.seat===state.active) net.request('act',{revision:expected,index:i});
        } else run(a);
      },i===0);
      b.dataset.action=a.type;
      if (a.type==='buy' && actor.cash < BOARD[actor.position].price) b.disabled=true;
    });
  }
  button(panel,'Xem tài sản',assets).className='portfolio';
}
function run(action) {
  if (locked || !state) return;
  let result;
  try { result=play(session,action); }
  catch (e) {
    show('Chưa thể thực hiện',[e.message==='INSUFFICIENT_FUNDS'?'Bạn chưa đủ xu.':e.message]); return;
  }
  persist();
  presentAction(action,result);
}
function presentAction(action,result) {
  const before=state;
  const seat=state.active;
  const name=state.players[seat].name;
  const card = result.events.find(e=>e.type==='card');
  arrival = result.state.phase==='finished'?'win':card?(card.amount>0?'reward':'loss'):null;
  const rolling = result.events.some(e=>e.type==='dice');
  if (rolling) {
    cue('roll');
    el('result').hidden=true;
    note=name+' đang tung xúc xắc…';
    locked=true;
    render();
  }
  state=result.state;
  const lines = [name+' · '+label(before,action)];
  for (const e of result.events) {
    if (e.type==='dice') lines.push(e.dice.join(' + '));
    if (e.type==='move') {
      if (e.passedStart) lines.push('Qua xuất phát +'+coins(RULES.salary));
      if (BOARD[e.to].kind==='festival') lines.push('Lễ hội +'+coins(RULES.festival));
    }
    if (e.type==='payment') lines.push('Trả '+coins(e.amount)+' cho '+(e.creditor===null?'ngân hàng':state.players[e.creditor].name));
    if (e.type==='card') lines.push(e.name+' '+(e.amount>0?'+':'')+coins(e.amount));
    if (e.type==='bankrupt') lines.push(name+' phá sản');
    if (e.type==='detained') lines.push('Bị tạm giữ');
    if (e.type==='released') lines.push(state.players[e.seat].name+' bỏ lượt');
  }
  if (action.type==='roll' && state.doubles>0 && !state.players[seat].out) lines.push('Tung đôi, thêm lượt');
  note=lines.join(' · ');
  const effect = action.type==='buy' || action.type==='build'
    ? {type:action.type,tile:action.tile ?? before.players[seat].position} : null;
  if (effect) cue(effect.type);
  send(state,result.events,seat,effect);
  if (!rolling) render();
}
function schedule() {
  clearTimeout(timer);
  if (paused || room || !state || locked || modal.open || state.phase==='finished' || !state.players[state.active].bot) return;
  timer=setTimeout(()=>{if (!modal.open && state && !locked) run(decide(state));},fast ? 110 : session.events.some(e=>e.type==='card') ? 2100 : 790);
}
function assets() {
  show('Tài sản',state.players.map((p,i)=>{
    const land=Object.entries(state.deeds).filter(([,d])=>d.owner===i)
      .map(([id,d])=>BOARD[id].name+(d.mortgaged?' (thế chấp)':' · '+d.level));
    return p.name+' · '+coins(wealth(state,i))+' — '+(land.join(', ')||'Chưa mua đất');
  }));
}
function restart() {
  clearTimeout(timer); el('result').hidden=true; state=null; reset(); panel.replaceChildren(); preview();
}
modal.onclose=schedule;
function syncHost(){
  document.body.inert=paused;
  schedule();
}
window.addEventListener('typhu:pause',syncHost);
syncHost();
el('gear').onclick=()=>{
  show('Bàn chơi',[room?reconnectRule+' Rời phòng sẽ trả ghế cho máy.':saveError || 'Tự lưu sau mỗi thao tác trên trình duyệt này.','Người cuối cùng còn lại thắng. Hết vòng '+RULES.maxRounds+', so tổng tài sản. Mua trọn nhóm để tăng tiền thuê.']);
  button(info,'Tốc độ · '+(fast?'Nhanh':'Thường'),e=>{
    fast=!fast;
    e.target.textContent='Tốc độ · '+(fast?'Nhanh':'Thường');
  });
  const license=document.createElement('a');
  license.href='https://godotengine.org/license/';
  license.textContent='Godot Engine · Giấy phép';
  license.target='_blank';
  license.rel='noopener';
  info.append(license);
  const soundLabel=()=> 'Âm thanh · '+(soundOn()?'Bật':'Tắt');
  button(info,soundLabel(),e=>{toggleSound();e.target.textContent=soundLabel();});
  if (room || connecting) {
    button(info,'Rời phòng',()=>{
      show('Rời phòng?',['Bạn sẽ mất quyền điều khiển ghế này.']);
      button(info,'Xác nhận rời phòng',leaveRoom,true);
    });
    return;
  }
  if (state && !locked && state.phase!=='finished') button(info,'Lưu và về menu',()=>{
    persist();
    if (saveError) { show('Chưa lưu được',[saveError]); return; }
    modal.close();
    restart();
  });
  if (state && !locked) button(info,'Ván mới',()=>{
    show('Kết thúc ván này?',['Tiến độ hiện tại sẽ mất.']);
    button(info,'Xác nhận ván mới',()=>{
      try { localStorage.removeItem(slot); saved=null; } catch { saveError='Không xoá được ván trước.'; }
      modal.close();restart();
    },true);
  });
};
function reset(){bridge.zoom=1;bridge.angle=0;}
function zoom(factor){bridge.zoom=Math.min(3,Math.max(1,bridge.zoom*factor));}
el('minus').onclick=()=>zoom(1/1.23);
el('plus').onclick=()=>zoom(1.23);
el('reset').onclick=reset;
el('follow').onclick=()=>{
  bridge.follow=!bridge.follow;
  el('follow').setAttribute('aria-pressed',bridge.follow);
  if (bridge.follow && bridge.zoom===1) zoom(1.45);
};
const fingers=new Map();
let moved=false;
const gap=()=>{const [a,b]=[...fingers.values()];return Math.hypot(a.x-b.x,a.y-b.y);};
surface.onpointerdown=e=>{
  surface.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId,{x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY});
  moved=fingers.size>1;
};
surface.onpointermove=e=>{
  const old=fingers.get(e.pointerId);
  if(!old)return;
  const dx=e.clientX-old.x;
  const previous=fingers.size===2?gap():0;
  old.x=e.clientX;old.y=e.clientY;
  if(Math.hypot(old.x-old.startX,old.y-old.startY)>5)moved=true;
  if(fingers.size===2 && previous>5)zoom(gap()/previous);
  else if(fingers.size===1 && moved)bridge.angle-=dx*.009;
};
surface.onpointercancel=e=>{fingers.delete(e.pointerId);moved=true;};
surface.onpointerup=e=>{
  if(!moved && fingers.has(e.pointerId)){
    const r=surface.getBoundingClientRect();
    bridge.px=(e.clientX-r.left)*bridge.w/r.width;
    bridge.py=(e.clientY-r.top)*bridge.h/r.height;
    bridge.hit=true;
  }
  fingers.delete(e.pointerId);
};
surface.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.001));};
function resize(){
  const scale=Math.min(bridge.lowPower ? 1 : 2,devicePixelRatio);
  bridge.w=Math.max(1,Math.round(surface.clientWidth*scale));
  bridge.h=Math.max(1,Math.round(surface.clientHeight*scale));
  const view=el('canvas');
  if (view.width!==bridge.w || view.height!==bridge.h) {
    view.width=bridge.w; view.height=bridge.h;
  }
}
resize();
new ResizeObserver(resize).observe(surface);
const canvas=el('canvas');
canvas.width=bridge.w;canvas.height=bridge.h;
const engine=new Engine(window.boardConfig);
engine.startGame({canvas,onProgress:(n,max)=>{
  if(max)el('loading').textContent='Đang dựng bàn cờ · '+Math.round(100*n/max)+'%';
}}).catch(e=>{el('loading').textContent='Không mở được WebGL 2. '+e.message;});
