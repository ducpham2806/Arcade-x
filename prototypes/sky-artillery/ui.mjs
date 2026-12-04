import { WIDTH, HEIGHT, PLAYER_FOOT_OFFSET, DEFAULT_MAP, DEFAULT_WIND_PRESET, getMap, nextRoundWind, AIM, BOT_LEVELS, MATCH_TRAILS, MATCH_WARDROBE, TACTICS, WEAPONS, DEFAULT_WEAPON, weaponAmmo, weaponAngleLimit, canUseTactic, effectivePower, createMatch, simulateShot, fire, resetMatch, planBotShot, teamFor, isMatchOver, teamHealth, MOVEMENT, movePlayer } from "./engine.mjs";
import { mountLocalRoom } from "./room.mjs";
import { TACTIC_DRILLS, createDrillMatch, drillInstruction, judgeDrill, BASIC_LESSONS, basicProgress, createBasicMatch, judgeBasicLesson } from "./training.mjs";

const el=id=>document.getElementById(id);
const arena=el("arena");
const angleInput=el("angle"),powerInput=el("power"),fireButton=el("fire");
const chargeTrack=el("charge-track"),chargeReading=el("charge-reading"),chargeStatus=el("charge-status");
const status=el("shot-status"),motionToggle=el("reduce-motion");
const roomReturn=el("room-return");
const roundCount=el("round-count");
const windForecast=el("wind-forecast");
const tacticPicker=el("tactic-picker"),tacticAim=el("tactic-aim");
const weaponToggle=el("weapon-toggle");
const weaponDialog=el("weapon-dialog"),weaponOptions=el("weapon-options");
const tacticDialog=el("tactic-dialog"),tacticOptions=el("tactic-options");
let armedTactic;
let armedWeapon=DEFAULT_WEAPON;
const motionPreferenceKey="arcadex.sky-artillery.reduce-motion";
try{
 motionToggle.checked=document.defaultView.localStorage.getItem(motionPreferenceKey)==="true";
}catch{
 // The standalone HTML can run in contexts where storage is unavailable.
 motionToggle.checked=false;
}
document.documentElement.toggleAttribute("data-reduced-motion",motionToggle.checked);
const baseAim=()=>({angle:45,power:getMap(match.map).startPower});
const CHARGE_RAMP_MS=1200, MIN_HOLD_MS=120, MIN_DRAG_PX=8;
let charge=null,spaceHeld=false;
let match=createMatch("practice");
let roomPlayers=null;
let onlineGame=null;
let botLevel=null,botTimer;
let movementFx;
let drill=null;
let aims=[baseAim(),baseAim()],animationId=0,busy=false,drawn=null,pending=null;
arena.dataset.world=`0 0 ${WIDTH} ${HEIGHT}`;
angleInput.min=String(AIM.minAngle);angleInput.max=String(AIM.maxAngle);
powerInput.min=String(AIM.minPower);powerInput.max=String(AIM.maxPower);
const aimSeat=()=>onlineGame&&match.teamSize>1?onlineGame.side:match.turn;
const activeAim=()=>charge?{...aims[aimSeat()],power:charge.power}:aims[aimSeat()];
const hasBot=()=>Boolean(botLevel||(drill&&drill.kind!=="basics"));
const canAim=()=>!busy&&!isMatchOver(match)&&!drill?.outcome&&(!onlineGame||onlineGame.canShoot)&&(!hasBot()||match.turn===0);
const canAdjust=()=>canAim()||Boolean(onlineGame&&match.teamSize>1&&!busy&&!isMatchOver(match)&&match.players[aimSeat()].hp>0);
const sideNames=["Đội Lá","Đội Mây"];
const teamName=team=>hasBot()&&team===1?"Bot Mây":sideNames[team];
const sideName=id=>teamName(teamFor(id))+(match.teamSize>1?` ${Math.floor(id/2)+1}`:"");
const round=n=>Math.round(n*100)/100;
const xy=([x,y])=>`${round(x)},${round(y)}`;
const list=p=>p.map(xy).join(" ");
const windText=n=>n===0?"lặng":`${n>0?"→ phải":"← trái"} ${Math.abs(n)}`;
const rasterAsset=path=>globalThis.SKY_RASTER_ASSETS?.[path]||`./pixel/${path}`;
const arenaLayers={
 workshop:["01-copper-dawn-sky","02-kite-rooftops","03-draft-column","04-copper-bamboo-terrain","05-in-floor-inlay"],
 ravine:["kite-ravine"],
 pier:["cloud-pier"],
};
const box=(x,y,w,h)=>`position:absolute;left:${x/WIDTH*100}%;top:${y/HEIGHT*100}%;width:${w/WIDTH*100}%;height:${h/HEIGHT*100}%;pointer-events:none;`;
const pixel="image-rendering:pixelated;";
function rasterImage(path,css="",attr=""){
 return `<img alt="" aria-hidden="true" draggable="false" src="${rasterAsset(path)}" style="${pixel}${css}" ${attr}>`;
}
arena.style.position="relative";
arena.style.overflow="hidden";
const crosswind=Array.from({length:7},(_,i)=>
 `<i class="air-drift" style="${box(75+i*125,60+i%3*61,24,3)}--phase:-${i*.36}s"></i>`).join("");
const victorySparks=Array.from({length:10},(_,i)=>
 `<i style="--x:${8+i*9}%;--y:${16+i%3*27}%;--phase:${i%4*.05}s"></i>`).join("");
arena.innerHTML=`<div class="arena-backdrop" aria-hidden="true"></div>
 <div class="arena-cover" aria-hidden="true"></div>
 <div class="arena-air" aria-hidden="true"></div>
 <div data-arena-dynamics aria-hidden="true"></div>
 <div data-arena-actors aria-hidden="true"></div>
 <div data-arena-flight aria-hidden="true"></div>
 <div data-shot-fx aria-hidden="true"></div>
 <div data-tactic-fx aria-hidden="true"></div>
 <div class="arena-charge-fx" hidden aria-hidden="true"><i></i></div>
 <div class="arena-result" hidden aria-hidden="true">${victorySparks}<strong></strong><small hidden></small></div>`;
const dynamic=arena.querySelector("[data-arena-dynamics]");
const backdrop=arena.querySelector(".arena-backdrop");
const coverLayer=arena.querySelector(".arena-cover");
const coverState=el("cover-state");
const deckState=el("deck-state");
const air=arena.querySelector(".arena-air");
const arenaName=el("arena-name");
const actors=arena.querySelector("[data-arena-actors]");
const flightLayer=arena.querySelector("[data-arena-flight]");
let previousActors="";
const shotFx=arena.querySelector("[data-shot-fx]");
const tacticFx=arena.querySelector("[data-tactic-fx]");
const chargeFx=arena.querySelector(".arena-charge-fx");
const resultFx=arena.querySelector(".arena-result");
const resultTitle=resultFx.querySelector("strong");
const resultScore=resultFx.querySelector("small");
const teamSlots=[];
function addTeamSlot(id){
 const slot=document.createElement("div");
 slot.className=teamFor(id)===1?"team team-b":"team";
 slot.dataset.seat=String(id);
 slot.innerHTML='<div class="team-name"><span class="team-label"></span><span data-hp></span></div><div class="team-nickname" hidden></div><div class="tank-hp" aria-hidden="true"><span></span></div><div class="team-effects" hidden></div>';
 el("teams").append(slot);
 return {
  slot,label:slot.querySelector(".team-label"),nick:slot.querySelector(".team-nickname"),hp:slot.querySelector("[data-hp]"),
  fill:slot.querySelector(".tank-hp>span"),effects:slot.querySelector(".team-effects"),
 };
}
function renderArenaMap(){
 const id=match.map??DEFAULT_MAP;
 if(arena.dataset.map===id)return;
 const {name,description,column}=getMap(id);
 arena.dataset.map=id;
 arenaName.textContent=name.toUpperCase();
 arena.setAttribute("aria-label",`Sân ${name}. ${description}`);
 el("legend-column").hidden=!column;
 backdrop.innerHTML=arenaLayers[id].map(n=>rasterImage(`map/${n}.png`,box(0,0,WIDTH,HEIGHT),`data-map-raster="${n}"`)).join("");
 const updraft=column?Array.from({length:8},(_,i)=>
  `<i class="air-rise" style="${box(column.x+8+i%3*19,column.y+28+i*31,5,20)}--phase:-${i*.27}s"></i>`).join(""):"";
 air.innerHTML=updraft+crosswind;
}
let visibleCover="";
function renderArenaCover(){
 const {panels=[]}=getMap(match.map);
 const intact=panels.filter(({id})=>!match.brokenPanels?.includes(id));
 const markup=intact.map(({id,seat,x,y,w,h})=>
  `<i class="${seat===undefined?"cover-panel":"deck-panel"}" data-${seat===undefined?"cover":"deck"}-panel="${id}" style="${box(x,y,w,h)}"></i>`).join("");
 if(markup!==visibleCover){
  coverLayer.innerHTML=markup;
  visibleCover=markup;
 }
 for(const [node,label,isDeck] of [[coverState,"Mái chắn",false],[deckState,"Sàn yếu",true]]){
  const isType=panel=>(panel.seat!==undefined)===isDeck;
  const total=panels.filter(isType).length;
  node.hidden=!total;
  const remaining=total?`${label}: ${intact.filter(isType).length}/${total}`:"";
  if(node.textContent!==remaining)node.textContent=remaining;
 }
}
const vfxTiming={
 "hat-gio":[65,55,55,50,75,60,55,55,58,63,72,80,88,100],
 "dong-phach":[65,60,48,90,68,58,58,60,62,64,72,82,90,105],
};
if(!globalThis.SKY_RASTER_ASSETS){
 // Even the 160 ms still should be ready on the first shot.
 for(const name of Object.keys(vfxTiming)){
  for(const suffix of [".png","-reduce-motion.png"]){
   const image=document.createElement("img");
   image.src=rasterAsset(`vfx/${name}${suffix}`);
  }
 }
}
function frameAt(name,elapsed){
 let left=elapsed;
 for(const [index,time] of vfxTiming[name].entries()){
  if(left<time)return index;
  left-=time;
 }
 return -1;
}
function effectSprite(name,[x,y],index,small=false){
 const scale=small ? .62 : 1.28;
 const pos=box(x-40*scale,y-42*scale,80*scale,80*scale);
 if(index===null)return rasterImage(`vfx/${name}-reduce-motion.png`,pos,`data-vfx="${name}" data-vfx-frame="still"`);
 return `<span data-vfx="${name}" data-vfx-frame="${index}" style="${pos}${pixel}background-image:url('${rasterAsset(`vfx/${name}.png`)}');background-repeat:no-repeat;background-size:700% 200%;background-position:${(index%7)/6*100}% ${Math.floor(index/7)*100}%"></span>`;
}
let impactFx=null,impactStillTimer,launchFx=-1,skin="base";
function replayCue(node, cue){
 if(motionToggle.checked)return;
 node.classList.remove(cue);
 void node.offsetWidth;
 node.classList.add(cue);
}
function cueText(node,text,cue){
 if(node.textContent===text)return;
 node.textContent=text;
 replayCue(node,cue);
}
function clearShotFx(){
 shotFx.replaceChildren();
 delete shotFx.dataset.event;
 tacticFx.replaceChildren();
}
function tacticIcon(id){
 return `<i class="tactic-icon" data-tactic="${id}" aria-hidden="true">${TACTICS[id].icon}</i>`;
}
function renderTactics(){
 const blocked=!canAim()||Boolean(charge);
 tacticPicker.hidden=match.mode!=="local"||drill?.kind==="basics";
 tacticPicker.disabled=blocked;
 if(tacticDialog.open&&blocked)tacticDialog.close();
 const label=armedTactic?TACTICS[armedTactic].label:"Hiệu ứng";
 if(tacticPicker.textContent!==label)tacticPicker.textContent=label;
 if(armedTactic)tacticPicker.dataset.tactic=armedTactic;
 else delete tacticPicker.dataset.tactic;
}
function renderWeapon(blocked){
 const player=match.players[onlineGame?.side??(botLevel?0:match.turn)];
 weaponToggle.hidden=match.mode!=="local"||Boolean(drill&&drill.kind!=="basics")||(Boolean(onlineGame)&&!player.ammo);
 weaponToggle.disabled=blocked;
 if((blocked||weaponToggle.hidden)&&weaponDialog.open)weaponDialog.close();
 const active=armedWeapon!==DEFAULT_WEAPON;
 const label=active?`${WEAPONS[armedWeapon].shortName} · ${weaponAmmo(player,armedWeapon)}`:"Vũ khí";
 if(weaponToggle.textContent!==label)weaponToggle.textContent=label;
 weaponToggle.title=availableWeapons(player).slice(1).map(([id,{name}])=>
  `${name} còn ${weaponAmmo(player,id)} phát`).join(" · ");
 if(active)weaponToggle.dataset.weapon=armedWeapon;
 else delete weaponToggle.dataset.weapon;
}
function availableWeapons(player){
 return Object.entries(WEAPONS).filter(([id])=>
  id===DEFAULT_WEAPON||(player.secondary?id===player.secondary:!onlineGame||Object.hasOwn(player.ammo??{},id)));
}
weaponToggle.addEventListener("click",()=>{
 if(weaponToggle.hidden||weaponToggle.disabled)return;
 const player=match.players[match.turn];
 weaponOptions.innerHTML=availableWeapons(player).map(([weapon,profile])=>{
   const ammo=weaponAmmo(player,weapon);
   const label=Number.isFinite(ammo)?`Còn ${ammo}/${profile.capacity} phát`:"Không giới hạn";
   return `<button type="button" data-weapon="${weapon}" aria-pressed="${armedWeapon===weapon}"${ammo===0?" disabled":""}>
    <span class="weapon-glyph" aria-hidden="true"></span>
    <span><strong>${profile.name}</strong><small>${profile.description}</small></span>
    <span class="weapon-count">${label}</span>
   </button>`;
  }).join("");
 weaponDialog.showModal();
});
el("weapon-close").addEventListener("click",()=>weaponDialog.close());
weaponOptions.addEventListener("click",event=>{
 const option=event.target.closest("button[data-weapon]");
 if(!option||option.disabled||!canAim()||charge)return;
 armedWeapon=option.dataset.weapon;
 const limit=weaponAngleLimit(armedWeapon);
 const aim=aims[match.turn];
 const capped=aim.angle>limit;
 if(capped)aim.angle=limit;
 weaponDialog.close();
 const hint=capped?` Góc đã hạ xuống ${limit}°.`:"";
 cueText(status,`Đã chọn ${WEAPONS[armedWeapon].name}.${hint}`,"status-cue");
 render();
 weaponToggle.focus({preventScroll:true});
});
function paintTacticEvents(events=[]){
 if(motionToggle.checked)return;
 const eventsByPlayer=match.players.map(player=>{
  const icons=events.filter(event=>event.player===player.id).map(({id,type,amount})=>{
   const text=type==="burn"?`−${amount}`:id==="resin"&&amount?`+${amount}`:TACTICS[id].icon;
   return `<i data-tactic="${id}" data-tactic-event="${type}">${text}</i>`;
  }).join("");
  return icons?`<span class="tactic-burst" style="left:${player.x/WIDTH*100}%;top:${(player.y+PLAYER_FOOT_OFFSET-97)/HEIGHT*100}%">${icons}</span>`:"";
 });
 tacticFx.innerHTML=eventsByPlayer.join("");
}
function tacticReport(events=[]){
 return events.map(({id,type,player,amount})=>{
  const name=sideName(player);
  switch(type){
   case "used": return id==="resin"?`${name} hồi ${amount} HP.`:`${name} dùng ${TACTICS[id].label}.`;
   case "applied": return `${name} chịu ${TACTICS[id].label}.`;
   case "blocked": return `Giáp Tre giảm ${amount} sát thương.`;
   case "exposed": return `Rỉ Đồng tăng ${amount} sát thương.`;
   case "burn": return `${name} mất ${amount} HP vì Tàn Hồng.`;
  }
 }).join(" ");
}
tacticPicker.addEventListener("click",()=>{
 if(tacticPicker.disabled)return;
 const guidedTactic=drill&&match.turnNumber===1?TACTIC_DRILLS[drill.index].id:null;
 tacticOptions.innerHTML=[["buff","Có lợi"],["debuff","Bất lợi cho đối thủ"]].map(([tone,label])=>
  `<section><h3>${label}</h3>${Object.entries(TACTICS).filter(([,effect])=>effect.tone===tone).map(([id,effect])=>
   `<button type="button" data-tactic="${id}" aria-pressed="${id===armedTactic}"${id===guidedTactic?" data-drill-target":""}${canUseTactic(match,id)?"":" disabled"}>
    ${tacticIcon(id)}<span><strong>${effect.label}</strong><small>${effect.description}</small></span>
    ${canUseTactic(match,id)?"":"<small class=\"tactic-spent\">Đã dùng</small>"}</button>`).join("")}</section>`).join("");
 tacticDialog.showModal();
});
tacticOptions.addEventListener("click",event=>{
 const option=event.target.closest("button[data-tactic]");
 if(option&&!option.disabled&&canAim()&&canUseTactic(match,option.dataset.tactic)){
  armedTactic=option.dataset.tactic;
  tacticDialog.close();
  render();
  tacticPicker.focus({preventScroll:true});
 }
});
el("tactic-close").addEventListener("click",()=>tacticDialog.close());
el("tactic-clear").addEventListener("click",()=>{
 armedTactic=undefined;
 tacticDialog.close();
 render();
 tacticPicker.focus({preventScroll:true});
});
function blastWave([x,y],radius,still=false){
 return `<i class="cloud-blast"${still?" data-still":""} style="${box(x-radius,y-radius,radius*2,radius*2)}"></i>`;
}
function paintBurst(kind,[x,y],damage=0,radius=0){
 if(motionToggle.checked)return;
 const shattered=kind==="cover-break"||kind==="deck-break";
 const count=radius||shattered?16:kind==="hit"?12:kind==="terrain"?8:6;
 const dust=kind==="terrain";
 const sparks=Array.from({length:count},(_,i)=>{
  const heading=2*Math.PI*i/count;
  const dx=Math.cos(heading);
  const dy=dust?-Math.abs(Math.sin(heading))*.55:Math.sin(heading);
  return `<i class="burst-spark" style="--dx:${dx.toFixed(3)};--dy:${dy.toFixed(3)};--phase:${i%3*.024}s"></i>`;
 }).join("");
 const screenX=Math.min(WIDTH-24,Math.max(24,x));
 const screenY=Math.min(HEIGHT-24,Math.max(24,y));
 const wave=radius?blastWave([x,y],radius):"";
 shotFx.dataset.event=kind;
 shotFx.innerHTML=wave+`<div class="burst-anchor" style="left:${screenX/WIDTH*100}%;top:${screenY/HEIGHT*100}%">
  <i class="burst-ring"></i>${sparks}${damage>0?`<b class="burst-damage">−${damage}</b>`:""}
 </div>`;
}
export function roundLimitSummary(state){
 if(!state.roundLimitReached)return "";
 const [leaf,cloud]=teamHealth(state.players);
 return `Hết ${state.roundLimit} vòng · Lá ${leaf.hp}/${leaf.maxHp} HP · Mây ${cloud.hp}/${cloud.maxHp} HP`;
}
function matchResultText(state,handoff=""){
 const verdict=state.winner===null?"Hòa trận.":`${teamName(state.winner)}${handoff} thắng trận.`;
 const score=roundLimitSummary(state);
 return score?`${verdict} ${score}.`:verdict;
}
function syncResultFx(){
 const winner=match.winner;
 const finished=isMatchOver(match);
 const lost=winner!==null&&(onlineGame?teamFor(onlineGame.side)!==winner:botLevel&&winner===1);
 const score=roundLimitSummary(match);
 const title=!finished?"":winner===null?"Hòa trận":match.mode==="practice"?"Hoàn thành luyện bắn":
  onlineGame||botLevel?lost?"Bạn thua trận":"Bạn thắng trận":`${teamName(winner)} thắng trận`;
 if(resultTitle.textContent!==title)resultTitle.textContent=title;
 if(resultScore.textContent!==score)resultScore.textContent=score;
 resultScore.hidden=!score;
 resultFx.hidden=!finished||Boolean(drill);
 resultFx.dataset.tone=finished&&winner===null?"draw":lost?"loss":winner===1?"amber":"mint";
}
function syncChargeFx(power){
 const botAiming=hasBot()&&match.turn===1&&!busy&&!isMatchOver(match)&&!drill?.outcome;
 chargeFx.hidden=motionToggle.checked||(!charge&&!botAiming);
 if(chargeFx.hidden)return;
 const actor=match.players[match.turn];
 chargeFx.style.left=`${(actor.x+actor.facing*22)/WIDTH*100}%`;
 chargeFx.style.top=`${(actor.y-9)/HEIGHT*100}%`;
 chargeFx.style.setProperty("--charge-scale",String(.7+power*.009));
}
const skinSelect=el("skin-select");
const drillStart=el("drill-start"),drillPanel=el("drill-panel"),drillTitle=el("drill-title");
const drillCount=el("drill-count"),drillGoal=el("drill-goal"),drillResult=el("drill-result"),drillNext=el("drill-next");
const courseStart=el("course-start"),courseBot=el("course-bot");
const courseProgressKey="arcadex.sky-artillery.basic-course-v1";
let completedBasics=0;
try{completedBasics=basicProgress(JSON.parse(document.defaultView.localStorage.getItem(courseProgressKey)));}catch{}

function rememberBasic(index){
 completedBasics=Math.max(completedBasics,index+1);
 try{document.defaultView.localStorage.setItem(courseProgressKey,JSON.stringify(completedBasics));}catch{}
}

function renderDrill(){
 drillPanel.hidden=!drill;
 drillStart.disabled=match.mode!=="practice"||busy||Boolean(charge)||Boolean(onlineGame);
 courseStart.disabled=drillStart.disabled;
 courseStart.textContent=completedBasics===BASIC_LESSONS.length?"Ôn lại · 3 bước":completedBasics?`Học tiếp · Bước ${completedBasics+1}/3`:"Học chơi · 3 bước";
 el("course-progress").textContent=completedBasics?`Đã hoàn thành ${completedBasics}/3 bước trên máy này.`:"Góc và lực → đọc gió → phá mái. Có thể dừng và học tiếp.";
 courseBot.hidden=true;
 if(!drill)return;
 const {index,outcome,kind}=drill;
 const basics=kind==="basics";
 const lessons=basics?BASIC_LESSONS:TACTIC_DRILLS;
 const finished=outcome?.result==="pass"&&index===lessons.length-1;
 drillPanel.dataset.result=finished?"complete":outcome?.result??"playing";
 drillTitle.textContent=lessons[index].name;
 drillCount.textContent=finished?"Đã hoàn thành khóa tập":`${basics?"Học chơi":"Bài tập hiệu ứng"} · ${index+1}/${lessons.length}`;
 drillGoal.textContent=outcome?"":basics?lessons[index].goal:drillInstruction(index,match);
 drillGoal.hidden=Boolean(outcome);
 drillResult.hidden=!outcome;
 if(drillResult.textContent!==(outcome?.message??""))drillResult.textContent=outcome?.message??"";
 drillNext.hidden=outcome?.result!=="pass"||finished;
 courseBot.hidden=!basics||!finished;
}

function startDrill(index,kind="tactics"){
 const basics=kind==="basics";
 const lessons=basics?BASIC_LESSONS:TACTIC_DRILLS;
 if(onlineGame||!lessons[index])return;
 clearLesson(true);
 clearRecapMessage();
 showPastPath=false;
 resetShotMotion();
 drill={index,kind,outcome:null};
 match=basics?createBasicMatch(index):createDrillMatch(index);aims=[baseAim(),baseAim()];roomPlayers=null;botLevel=null;
 if(basics){
  aims[0]={angle:lessons[index].angle,power:lessons[index].power};
  if(index===1){lesson="wind";lessonSelect.value=lesson;}
 }
 status.textContent=basics?`Học chơi · Bước ${index+1}/3. Đọc mục tiêu bên dưới rồi thử bắn.`:"Đến lượt bạn. Mở Hiệu ứng cạnh nút Bắn.";
 render();
 replayCue(arena,"arena-enter");
 arena.focus();
}

const lessonPanel=el("lesson-panel"),lessonSelect=el("lesson-select"),lessonHint=el("lesson-hint"),lessonFeedback=el("lesson-feedback");
const lessonHints=Object.freeze({
 aim:"Chỉnh góc hoặc lực khác thông số mở sân (45° / 65%), rồi chủ động bắn trúng bia. Khi gió lặng, thử 44° / 65%.",
 column:"Bắn qua cột khí sao cho kết quả đổi so với cùng góc, lực và gió ngang khi bỏ cột khí. Khi gió lặng, thử 45° / 65%.",
 wind:"Giữ góc 45° và lực 65%. Bắn một lần khi gió lặng, rồi bắn lại khi thấy gió sang phải. So xem phát nào trúng bia.",
});
const comparisonRules={
 column:{
  path:"no-column",color:"#35606b",settings:{withColumn:false},
  label:"Bỏ riêng cột khí, cùng gió ngang",
  legend:"Đường nhạt: bỏ cột khí, giữ gió ngang",
  ifText:"Nếu chỉ bỏ cột khí và giữ nguyên gió ngang",
 },
 wind:{
  path:"no-wind",color:"#acedef",settings:{wind:0},
  label:"Gió ngang lặng, giữ cột khí",
  legend:"Đường xanh: gió ngang lặng, giữ cột khí",
  ifText:"Nếu gió ngang lặng và giữ nguyên cột khí",
 },
};
const noWindOrColumn={withColumn:false,wind:0};
function compareLastShot(s,settings){
 return simulateShot({player:s.player,angle:s.angle,power:s.actualPower??s.power,wind:s.wind,withColumn:s.withColumn,map:s.map,...settings});
}
const defeatedPracticeHint="Đã hạ bia. Chọn Thử lại cùng điều kiện để tiếp tục luyện bắn.";
let lesson="free";
function clearLesson(leave=false){
 if(leave){lesson="free";lessonSelect.value=lesson;}
 lessonFeedback.dataset.result="idle";
 if(lessonFeedback.textContent)lessonFeedback.textContent="";
}
function showLesson(){
 const practice=match.mode==="practice";
 const finished=practice&&match.winner!==null;
 lessonPanel.hidden=!practice||Boolean(drill);
 lessonSelect.disabled=!practice||busy||Boolean(charge)||finished;
 lessonHint.hidden=lesson==="free"&&!finished;
 const hint=finished?defeatedPracticeHint:lessonHints[lesson]||"";
 if(lessonHint.textContent!==hint)lessonHint.textContent=hint;
}
function judgeLesson(s){
 if(match.mode!=="practice"||lesson==="free")return;
 const start=baseAim();
 const changed=s.angle!==start.angle||s.power!==start.power;
 let result,feedback;
 if(lesson==="aim"){
  result=s.outcome==="hit"&&changed?"pass":"miss";
  feedback=result==="pass"?"Đạt: đã chỉnh thông số và bắn trúng bia.":
   s.outcome==="hit"?"Chưa đạt: đã trúng nhưng vẫn dùng 45° / 65%. Hãy đổi góc hoặc lực.":"Chưa đạt: phát này chưa trúng bia.";
 }else if(lesson==="column"){
  const without=compareLastShot(s,comparisonRules.column.settings);
  result=s.usedColumn&&without.outcome!==s.outcome?"pass":"miss";
  feedback=result==="pass"?"Đạt: qua cột khí — "+consequence(s)+" Bỏ riêng cột khí — "+consequence(without):
   !s.usedColumn?"Chưa đạt: đạn chưa qua cột khí.":"Chưa đạt: đạn qua cột nhưng kết quả không đổi khi bỏ riêng cột khí.";
 }else{
  const calm=compareLastShot(s,comparisonRules.wind.settings);
  const hitChanged=(s.outcome==="hit")!==(calm.outcome==="hit");
  result=hitChanged?"pass":"miss";
  feedback=s.wind===0?"Phát này dùng gió lặng. Giữ góc và lực rồi bắn ở lượt có gió.":
   `${hitChanged?"Đạt":"Chưa đạt"}: Gió lúc bắn ${windText(s.wind)}. ${consequence(s)} Nếu gió ngang lặng: ${consequence(calm)}`+
   (hitChanged?"":" Hãy tìm một phát mà gió làm đổi giữa trúng và trượt.");
 }
 lessonFeedback.dataset.result=result;
 lessonFeedback.textContent=feedback;
}

function wardrobeArt(profile,directory,pose,css,baseAttrs="",layerAttrs=""){
 const layer=slot=>profile?.[slot]===MATCH_WARDROBE[slot].item
  ?`<span aria-hidden="true" data-wardrobe-layer="${slot}" data-pose="${pose}" ${layerAttrs} style="${css}"><i style="background-image:url('${rasterAsset(`characters/la-rang-dong/${slot==="pet"?"idle":pose}.png`)}')"></i></span>`
  :"";
 return layer("wing")+rasterImage(`characters/${directory}/${pose}.png`,css,baseAttrs)+layer("outfit")+layer("weaponSkin")+layer("pet");
}

export function matchLookMarkup(profile,team){
 return wardrobeArt(profile,team===0?"la":"may","idle","position:absolute;inset:0;width:100%;height:100%;transform:scaleX("+(team===0?1:-1)+");");
}

function playerMarkup(p){
 const leaf=teamFor(p.id)===0;
 const host=match.teamSize>1?`${leaf?"L":"M"}${Math.floor(p.id/2)+1}`:
  leaf?"A":match.mode==="practice"?"BIA":hasBot()?"BOT":"B";
 const active=p.id===match.turn&&!isMatchOver(match)&&!drill?.outcome;
 const directory=leaf?(!onlineGame&&skin==="rang-dong"?"la-rang-dong":"la"):"may";
 const size=match.teamSize>=3?70:96,foot=56*(size/64);
 const floor=p.y+PLAYER_FOOT_OFFSET;
 const aiming=active&&(charge||(hasBot()&&p.id===1&&!busy));
 const pose=motionToggle.checked?"idle":busy&&pending?.lastShot.player===p.id&&drawn<20?"recoil":aiming?"anticipation":"idle";
 const takingHit=impactFx?.target===p.id&&impactFx.index!==-1;
 const effectIcons=Object.keys(p.effects??{}).map(tacticIcon).join("");
 const prepared=busy?pending?.lastShot.player===p.id&&pending.lastShot.tactic:active&&armedTactic;
 const icons=effectIcons+(prepared?tacticIcon(prepared):"");
 const labelColor=leaf?"#a1e5ce":"#ffe0a1";
 const drop=impactFx?.drop?.player===p.id?impactFx.drop:null;
 const fall=drop?` data-fall style="--deck-drop:${(drop.toY-drop.fromY)/HEIGHT*100}%"`:"";
 const spritePosition=box(p.x-size/2,floor-foot,size,size)+`transform:scaleX(${p.facing});opacity:${p.hp>0?1:.42};`;
 const hit=takingHit?" data-hit":"";
 return `<div class="arena-actor"${fall}>`+
 wardrobeArt(match.profiles?.[p.id],directory,pose,spritePosition,
  `data-player="${p.id}" data-skin="${directory}" data-pose="${pose}" data-world-x="${p.x}" data-feet-y="${floor}"${hit}`,
  `data-wardrobe-seat="${p.id}"${hit}`)+
 `<span class="actor-tag"${active?" data-current":""} style="${box(p.x-28,floor-foot-26,56,20)}color:${labelColor};border-color:${labelColor}">${host}</span>`+
 (icons?`<span class="actor-effects" style="left:${p.x/WIDTH*100}%;top:${(floor-foot-29)/HEIGHT*100}%">${icons}</span>`:"")+"</div>";
}
function clearImpact(){
 impactFx=null;
 clearShotFx();
 if(impactStillTimer!==undefined){
  globalThis.clearTimeout(impactStillTimer);
  impactStillTimer=undefined;
 }
}
function holdImpactStill(sprite,id){
 // Approved metadata specifies the same 160 ms still for both effects.
 impactStillTimer=globalThis.setTimeout(()=>{
  if(id!==animationId||impactFx!==sprite)return;
  impactStillTimer=undefined;impactFx=null;drawArena();
 },160);
}
function runImpact(s,id){
 clearShotFx();
 if(s.outcome==="limit")return;
 const radius=["hit","splash","terrain"].includes(s.outcome)?WEAPONS[s.weapon??DEFAULT_WEAPON].radius:0;
 const effect=s.drop?"deck-break":s.brokenPanel?"cover-break":
  radius?s.weapon==="bolt"?"bolt-burst":"cloud":s.weapon==="dart"&&s.outcome==="hit"?"dart-hit":s.outcome;
 paintBurst(effect,s.impact,s.damage,radius);
 if(s.outcome==="hit"||s.damage>0||s.brokenPanel)replayCue(arena,"impact-kick");
 if(s.outcome==="offboard")return;
 const name=s.hitIndex!==null?"dong-phach":"hat-gio";
 const sprite={name,radius,drop:s.drop,point:s.impact,target:s.hitIndex,index:motionToggle.checked||!globalThis.requestAnimationFrame?null:0};
 impactFx=sprite;
 if(sprite.index===null){holdImpactStill(sprite,id);return;}
 let started;
 const frame=now=>{
  if(id!==animationId||impactFx!==sprite)return;
  started??=now;
  if(motionToggle.checked){sprite.index=null;holdImpactStill(sprite,id);drawArena();return;}
  const index=frameAt(name,now-started);
  if(index!==sprite.index){sprite.index=index;drawArena();}
  if(index>=0)requestAnimationFrame(frame);
 };
 requestAnimationFrame(frame);
}
let showPastPath=false;
const pathHistory=el("path-history"),pathHistoryToggle=el("path-history-toggle"),pathHistoryWind=el("path-history-wind");
const pixelDot=([x,y],color,size)=>`<span style="${box(x-size/2,y-size/2,size,size)}background:${color}"></span>`;
function trace(points,kind,color,interval){
 if(points.length<2)return "";
 const pix=points.filter((_,i)=>i%interval===0||i===points.length-1);
 const historic=kind==="past";
 const size=kind==="no-wind"?7:kind==="flight"?4:5;
 const marks=pix.map(([x,y])=>historic
  ? `<span class="past-path-mark" style="${box(x-5,y-5,10,10)}"></span>`
  : pixelDot([x,y],color,size));
 return `<span data-aim-path="${kind}" points="${list(points)}">${marks.join("")}</span>`;
}
function getForecast(settings={}){
 const {angle,power}=activeAim();
 const seat=aimSeat();
 return simulateShot({player:seat,angle,power:effectivePower(match.players[seat],power),wind:match.wind,
  withColumn:match.withColumn,map:match.map,brokenPanels:match.brokenPanels,weapon:armedWeapon,players:match.players,...settings});
}
const forecastReader=el("forecast-reader");
const pathLegend=el("legend-path");
function describeForecast(forecast,comparisonDetail){
 const reading=forecast?`Dự kiến phát tiếp: ${consequence(forecast)}${comparisonDetail}`:"";
 if(forecastReader.textContent!==reading)forecastReader.textContent=reading;
 forecastReader.hidden=!reading;
 const context=drill?`drill-title ${drill.outcome?"drill-result":"drill-goal"} `:"";
 const cover=(coverState.hidden?"":"cover-state ")+(deckState.hidden?"":"deck-state ");
 const description="turn-label wind-label "+context+cover+(roundCount.hidden?"":"round-count ")+(windForecast.hidden?"":"wind-forecast ")+(reading?"charge-help forecast-reader":"charge-help");
 if(arena.getAttribute("aria-describedby")!==description)arena.setAttribute("aria-describedby",description);
}
const modeTip=el("mode-tip");
function describePracticeGuide(forecast,comparisonKind){
 if(match.mode!=="practice"||drill)return;
 const text=
  match.winner!==null?defeatedPracticeHint:
  !forecast?"Đạn đang bay. Đường dự kiến trở lại khi phát bắn kết thúc.":
  comparisonKind==="no-wind"?"Đường xanh giữ cột khí và bỏ gió ngang; cùng góc và lực với đường đậm.":
  comparisonKind==="no-column"?"Đường đậm là dự kiến. Đường nhạt bỏ cột khí, giữ nguyên gió ngang.":
  comparisonKind==="calm"?"Đường đậm là dự kiến. Đường nhạt so sánh khi bỏ gió và cột khí.":
  "Chỉ có đường đậm: đường dự kiến của phát tiếp theo.";
 if(modeTip.textContent!==text)modeTip.textContent=text;
}
function drawArena(){
 const forecast=canAdjust()?getForecast():undefined;
 let comparisonDetail="",comparisonKind;
 let preview="";
 if(forecast){
  if(match.mode==="practice"){
   const comparison=comparisonRules[lesson];
   if(lesson==="wind"&&match.wind===0){
    comparisonDetail=" Gió ngang đang lặng, hai quỹ đạo trùng nhau.";
   }else if(comparison){
    const compared=getForecast(comparison.settings);
    const comparisonTrace=trace(compared.points,comparison.path,comparison.color,4);
    if(comparisonTrace)comparisonKind=comparison.path;
    preview+=comparisonTrace;
    comparisonDetail=` ${comparison.label}: ${consequence(compared)}`;
   }
   else if(match.wind!==0||forecast.usedColumn){
    const compared=getForecast(noWindOrColumn);
    const comparisonTrace=trace(compared.points,"calm","#35606b",4);
    if(comparisonTrace){comparisonKind="calm";comparisonDetail=` Bỏ cả gió ngang và cột khí: ${consequence(compared)}`;}
    preview+=comparisonTrace;
   }
   preview+=trace(forecast.points,"practice","#57392a",3);
   const [x,y]=forecast.impact;
   preview+=`<span style="${box(x-7,y-7,14,14)}border:2px solid #5b392b;"></span>`;
  }else if(drill)preview+=trace(forecast.points,"training","#57392a",3);
  else {
   const dark=match.map==="ravine"||match.map==="pier";
   const color=dark?(armedWeapon==="dart"?"#baffdf":"#ffe2a8"):(armedWeapon==="dart"?"#2f8576":"#57392a");
   preview+=trace(forecast.points.slice(0,13),"local",color,3);
  }
 }
 describePracticeGuide(forecast,comparisonKind);
 describeForecast(match.mode==="practice"||drill?forecast:undefined,comparisonDetail);
 const legend=!forecast?(isMatchOver(match)?match.mode==="practice"?"Đường ngắm ẩn: đã hạ bia":"Đường ngắm ẩn: trận đã kết thúc":busy?"Đường ngắm tạm ẩn: đạn đang bay":"Đường ngắm tạm ẩn"):
  match.mode!=="practice"&&!drill?"Đoạn đầu đường ngắm":
  comparisonKind==="no-column"?"Đường nhạt: bỏ cột khí, giữ gió ngang":
  comparisonKind==="no-wind"?comparisonRules.wind.legend:
  comparisonKind==="calm"?"Đường nhạt: bỏ gió ngang và cột khí":"Quỹ đạo dự kiến";
 if(pathLegend.textContent!==legend)pathLegend.textContent=legend;
 const s=(busy?pending:match)?.lastShot;
 const traveled=s?(busy?s.points.slice(0,drawn??1):s.points):[];
 const tail=traveled.at(-1);
 const history=!busy&&match.mode==="practice";
 const past=history&&showPastPath?trace(traveled,"past","",4):"";
 const cloud=s?.weapon==="cloud";
 const dart=s?.weapon==="dart";
 const bolt=s?.weapon==="bolt";
 const weaponMark=cloud||dart||bolt?` data-weapon="${s.weapon}"`:"";
 const trail=s&&match.profiles?.[s.player]?.trail;
 const tint=Object.hasOwn(MATCH_TRAILS,trail)?MATCH_TRAILS[trail].color:"";
 const trailMark=tint?` data-trail="${trail}"`:"";
 const trailStyle=tint?`--shot-trail:${tint};`:"";
 const weaponColor=cloud?"#e2c5ff":dart?"#adf8da":bolt?"#ffcb9c":"#fff6d4";
 let flight=history?"":trace(traveled,"flight",tint||weaponColor,3);
 if(tail&&busy){
  const wake=traveled.slice(-12,-1).filter((_,index)=>index%2===0);
  flight+=wake.map(([x,y],index)=>{
   const size=5+index;
   return `<span class="projectile-wake"${weaponMark}${trailMark} style="${box(x-size/2,y-size/2,size,size)}${trailStyle}opacity:${(index+2)/10}"></span>`;
  }).join("");
  const width=bolt?18:cloud?16:dart?24:12;
  const height=cloud?16:dart?9:12;
  const [x,y]=traveled.at(-2)??[tail[0]-match.players[s.player].facing,tail[1]];
  const bearing=dart?`transform:rotate(${Math.atan2(tail[1]-y,tail[0]-x)}rad)`:"";
  flight+=`<span data-projectile-raster${weaponMark}${s.tactic?` data-tactic="${s.tactic}"`:""} style="${box(tail[0]-width/2,tail[1]-height/2,width,height)}${bearing}"></span>`;
  if(launchFx>=0)flight+=effectSprite("hat-gio",traveled[0],launchFx,true);
 }
 if(impactFx&&impactFx.index!==-1){
  if(impactFx.radius&&impactFx.index===null)flight+=blastWave(impactFx.point,impactFx.radius,true);
  flight+=effectSprite(impactFx.name,impactFx.point,impactFx.index);
 }
 const {column}=getMap(match.map);
 const sign=column?`<span style="${box(column.x-28,column.y-32,column.w+56,26)}display:grid;place-items:center;color:#fff4c7;background:#2a515d;border:1px solid #abd6c1;font-size:clamp(.55rem,1.5vw,.79rem);font-weight:850;white-space:nowrap">CỘT KHÍ ↑</span>`:"";
 dynamic.innerHTML=sign+past+preview;
 const nextActors=match.players.map(playerMarkup).join("");
 if(previousActors!==nextActors){
  actors.innerHTML=nextActors;
  previousActors=nextActors;
 }
 flightLayer.innerHTML=flight;
 arena.dataset.forecast=forecast?(match.mode==="practice"?"full":"lead"):"none";
}
function teamStatus(){
 const teams=el("teams");
 teams.toggleAttribute("data-squads",match.teamSize>1);
 teams.toggleAttribute("data-dense",match.teamSize>=3);
 while(teamSlots.length>match.players.length)teamSlots.pop().slot.remove();
 for(const person of match.players){
  const {slot,label,nick,hp,fill,effects}=teamSlots[person.id]??(teamSlots[person.id]=addTeamSlot(person.id));
  const name=match.mode==="practice"&&person.id===1?"Bia tập":sideName(person.id);
  slot.classList.toggle("active",match.turn===person.id&&!isMatchOver(match)&&!busy&&!drill?.outcome);
  slot.dataset.outcome=match.winner===null?"":match.winner===teamFor(person.id)?"winner":"loser";
  slot.toggleAttribute("data-defeated",match.teamSize>1&&person.hp===0);
  const player=roomPlayers?.[person.id];
  const compactName=match.teamSize>=3?name.replace(/^Đội /, ""):name;
  const labelText=match.teamSize>1?`${compactName}${person.hp===0?" · Hạ":""}`:
   name+(player?` · P${player}`:match.mode==="local"&&!hasBot()?` · ${person.id===0?"A":"B"}`:"");
  if(label.textContent!==labelText)label.textContent=labelText;
  label.title=player?`Người chơi ${player}`:"";
  const nickname=match.profiles?.[person.id]?.nickname??"";
  if(nick.textContent!==nickname)nick.textContent=nick.title=nickname;
  nick.hidden=!nickname;
  const badges=Object.entries(person.effects??{}).map(([id,remaining])=>
   `<span data-tactic="${id}">${tacticIcon(id)}${TACTICS[id].label}${id==="ember"?` · ${remaining} lượt`:""}</span>`).join("");
  if(effects.innerHTML!==badges)effects.innerHTML=badges;
  effects.hidden=!badges;
  const previousHp=Number(hp.textContent.split("/")[0]);
  const newHp=`${person.hp}/${person.maxHp}`;
  if(hp.textContent===newHp)continue;
  hp.textContent=newHp;
  const width=`${100*person.hp/person.maxHp}%`;
  fill.style.width=width;
  slot.style.setProperty("--hp-width",width);
  if(person.hp<previousHp)replayCue(slot,"hp-cue");
 }
}
function consequence(s){
 if(s.outcome==="cover"){
  const side=s.panel.endsWith("left")?"trái":"phải";
  if(s.drop)return `Bulông làm sập sàn ${side}. ${sideName(s.drop.player)} rơi xuống tầng dưới.`;
  return s.brokenPanel?`${WEAPONS[s.weapon].name} phá mái chắn ${side}.`:`Đạn bị mái chắn ${side} chặn lại.`;
 }
 if(s.weapon==="dart"&&s.outcome==="hit")return `Ống Mũi Diều trúng ${sideName(s.hitIndex)}. −${s.damage} HP.`;
 if(s.weapon==="cloud"||s.weapon==="bolt"){
  const {name}=WEAPONS[s.weapon];
  if(s.outcome==="splash")return `${name} nổ sát ${sideName(s.hitIndex)}. ${s.damage?`−${s.damage} HP.`:"Đã chặn sát thương."}`;
  if(s.outcome==="hit")return `${name} trúng ${sideName(s.hitIndex)}. −${s.damage} HP.`;
  if(s.outcome==="terrain")return `${name} nổ ngoài tầm đối thủ.`;
 }
 if(s.outcome==="hit")return match.mode==="practice"?"Trúng bia.":`Trúng ${sideName(s.hitIndex)}. −${s.damage} HP.`;
 if(s.outcome==="terrain")return (s.map??match.map??DEFAULT_MAP)===DEFAULT_MAP&&s.impact[0]>=400&&s.impact[0]<=560?"Đạn chạm gò giữa.":"Đạn chạm sàn.";
 return s.outcome==="offboard"?"Đạn ra ngoài sân.":"Đã hết đường bay.";
}
const recapPanel=el("shot-recap"),recapDetail=el("recap-detail"),recapNote=el("recap-note"),retryAim=el("retry-aim"),recapMessage=el("recap-message");
function clearRecapMessage(){
 if(recapMessage.textContent)recapMessage.textContent="";
}

function practiceMissDetail(s){
 const x=s.impact[0];
 if(s.outcome==="terrain"){
  const targetX=match.players[1-s.player].x;
  if(Math.abs(x-targetX)<1)return " Điểm chạm gần ngang tâm bia.";
  return ` Điểm chạm bên ${x<targetX?"trái":"phải"} tâm bia.`;
 }
 if(s.outcome==="offboard"&&(x<0||x>WIDTH)){
  return ` Đạn thoát qua mép ${x<0?"trái":"phải"}.`;
 }
 return "";
}
function renderRecap(){
 const s=match.mode==="practice"?match.lastShot:null;
 recapPanel.hidden=!s;
 retryAim.disabled=!s||busy||Boolean(charge)||isMatchOver(match);
 const note=busy&&s?"Chờ phát đang bay kết thúc; phần trên vẫn là phát trước.":match.winner!==null?defeatedPracticeHint:"Chỉ lấy góc và lực cũ. Gió hiện tại không đổi; bấm Bắn để thử lại.";
 if(recapNote.textContent!==note)recapNote.textContent=note;
 const summary=s?`Góc ${s.angle}° · Lực ${s.power}% · Gió lúc bắn: ${windText(s.wind)}. ${consequence(s)}${practiceMissDetail(s)}`:"";
 if(recapDetail.textContent!==summary)recapDetail.textContent=summary;
}
retryAim.addEventListener("click",event=>{
 const s=match.mode==="practice"?match.lastShot:null;
 if(!s||busy||charge||isMatchOver(match))return;
 const fromFocusedKey=event.detail===0&&document.activeElement===retryAim;
 aims[match.turn]={angle:s.angle,power:s.power};
 render();
 recapMessage.textContent=`Đã đặt lại góc ${s.angle} độ, lực ${s.power} phần trăm. Gió hiện tại: ${windText(match.wind)}. Chưa bắn.`;
 if(fromFocusedKey)arena.focus({preventScroll:true});
});
function renderPathHistory(){
 const past=match.mode==="practice"?match.lastShot:null;
 pathHistory.hidden=!past;
 pathHistoryToggle.disabled=!past||busy||Boolean(charge);
 pathHistoryToggle.setAttribute("aria-pressed",String(showPastPath));
 const caption=busy?(showPastPath?"Đường đã bay tạm ẩn khi đạn đang bay; sẽ hiện lại sau phát này.":"Đường đã bay đang ẩn; có thể bật sau phát này."):
  showPastPath?"Ô vuông rỗng: đường đã bay.":"Đường đã bay đang ẩn.";
 const text=past?`${caption} Gió lúc bắn: ${windText(past.wind)}.`:"";
 if(pathHistoryWind.textContent!==text)pathHistoryWind.textContent=text;
}
pathHistoryToggle.addEventListener("click",()=>{
 if(match.mode!=="practice"||!match.lastShot||busy||charge)return;
 showPastPath=!showPastPath;
 renderPathHistory();drawArena();
});
function renderMovement(){
 const controls=el("move-controls");
 controls.hidden=match.mode!=="local"||Boolean(drill);
 if(controls.hidden)return;
 const allowed=canAim()&&!charge;
 const count=MOVEMENT.steps-(match.moveStep??0);
 el("move-status").textContent=allowed?`Còn ${count} bước · A / D`:"Chờ lượt để di chuyển";
 for(const button of controls.querySelectorAll("[data-move]")){
  button.disabled=!allowed||movePlayer(match,{direction:Number(button.dataset.move)})===match;
 }
}
function paintMovement(from,to){
 movementFx?.cancel();
 if(motionToggle.checked)return;
 const actor=actors.querySelector(`[data-player="${to.id}"]`)?.closest(".arena-actor");
 movementFx=actor?.animate?.([
  {translate:`${(from.x-to.x)/WIDTH*100}% ${(from.y-to.y)/HEIGHT*100}%`},
  {translate:"0 0"},
 ],{duration:180,easing:"ease-out"});
 paintBurst("terrain",[to.x,to.y+PLAYER_FOOT_OFFSET]);
}
function move(direction){
 if(!canAim()||charge||drill)return;
 const next=movePlayer(match,{direction});
 if(next===match)return;
 if(onlineGame){onlineGame.move(direction);return;}
 const from=match.players[match.turn];
 const actor=next.players[next.turn];
 match=next;
 clearImpact();
 render();
 paintMovement(from,actor);
 cueText(status,`Đã di chuyển. Còn ${MOVEMENT.steps-(match.moveStep??0)} bước trước khi bắn.`,"status-cue");
}
function render(){
 renderArenaMap();
 renderArenaCover();
 const practice=match.mode==="practice";
 const finished=isMatchOver(match);
 const currentAim=activeAim();
 const turnGlyph=el("turn-glyph"),windGlyph=el("wind-glyph");
 const windDirection=match.wind===0?"calm":match.wind>0?"right":"left";
 arena.dataset.wind=windDirection;
 arena.toggleAttribute("data-in-flight",busy);
 if(turnGlyph)turnGlyph.src=rasterAsset(`ui/turn-${busy||finished?"wait":teamFor(match.turn)===0?"a":"b"}.png`);
 if(windGlyph)windGlyph.src=rasterAsset(`ui/wind-${windDirection}.png`);
 el("mode-practice").setAttribute("aria-pressed",String(practice||drill?.kind==="basics"));
 el("mode-local").setAttribute("aria-pressed",String(!practice&&!onlineGame&&!hasBot()&&!drill));
 el("online-entry").toggleAttribute("data-active",Boolean(onlineGame));
 skinSelect?.closest(".skin-control")?.toggleAttribute("hidden",Boolean(onlineGame));
 el("edition").textContent=onlineGame?match.teamSize>1?`MỐC C · ONLINE ${match.teamSize}v${match.teamSize}`:"MỐC B · THỬ ONLINE":drill?drill.kind==="basics"?"HỌC CHƠI · 3 BƯỚC":"LUYỆN HIỆU ỨNG":botLevel?`BOT · ${BOT_LEVELS[botLevel].label.toUpperCase()}`:"MỐC A · CHƠI CỤC BỘ";
 for(const id of ["mode-practice","mode-local","room-entry"])el(id).disabled=Boolean(onlineGame);
 el("restart").hidden=Boolean(onlineGame||drill);
 el("restart").textContent=botLevel?"Đấu lại":"Thử lại cùng điều kiện";
 roomReturn.hidden=!roomPlayers&&!botLevel;
 const turnText=busy?"ĐẠN ĐANG BAY":drill?.outcome?drill.outcome.result==="pass"?"ĐÃ ĐẠT":"THỬ LẠI BÀI":
  finished?(practice?"ĐÃ HẠ BIA":match.winner===null?"HÒA TRẬN":`${teamName(match.winner).toUpperCase()} THẮNG`):
  practice?`LẦN BẮN ${match.turnNumber} · LUYỆN`:`LƯỢT ${match.turnNumber} · ${sideName(match.turn).toUpperCase()}`;
 cueText(el("turn-label"),turnText,"turn-cue");
 cueText(el("wind-label"),`Gió: ${windText(match.wind)}`,"wind-cue");
 const followingWind=nextRoundWind(match);
 windForecast.hidden=followingWind===null;
 if(!windForecast.hidden)cueText(windForecast,`Gió vòng sau: ${windText(followingWind)}`,"wind-cue");
 roundCount.hidden=!match.roundLimit||finished;
 if(!roundCount.hidden){
  const number=match.windRound+1;
  const label=`Vòng ${number}/${match.roundLimit}`;
  if(roundCount.textContent!==label)roundCount.textContent=label;
  roundCount.toggleAttribute("data-final",number===match.roundLimit);
 }
 const comparison=practice?comparisonRules[lesson]:undefined;
 el("mode-tip").textContent=practice
  ? comparison?"Đường đậm dùng điều kiện hiện tại. Hai đường dùng cùng góc và lực.":"Đường đậm là dự kiến. Đường nhạt so sánh khi bỏ gió và cột khí."
  : drill?.kind==="basics"?"Bài tập hiện toàn bộ đường ngắm. Chọn vũ khí phù hợp để mở đường qua mái chắn.":onlineGame?(match.roundLimit?`Có thể chỉnh góc và lực trước lượt. Hạ hết pháo đối phương hoặc dẫn HP sau ${match.roundLimit} vòng.`:"Lượt bắn và gió theo máy chủ. Chỉnh góc và lực khi đến lượt."):hasBot()?"Chỉnh góc và lực khi đến lượt Đội Lá. Bot Mây tự ngắm và bắn.":"Chuyền máy khi đổi lượt. Chỉ hiện đoạn đầu đường ngắm trước khi bắn.";
 const legendPath=el("legend-path");
 legendPath.textContent=comparison?.legend??(practice||drill?"Quỹ đạo dự kiến":"Đoạn đầu đường ngắm");
 legendPath.previousElementSibling.classList.toggle("legend-wind-reference",practice&&lesson==="wind");
 el("angle-value").textContent=`${currentAim.angle}°`;el("power-value").textContent=`${currentAim.power}%`;
 angleInput.max=String(weaponAngleLimit(armedWeapon));
 angleInput.value=String(currentAim.angle);powerInput.value=String(currentAim.power);
 angleInput.setAttribute("aria-valuetext",`${currentAim.angle} độ`);
 powerInput.setAttribute("aria-valuetext",`${currentAim.power} phần trăm`);
 const aimingBlocked=!canAim()||Boolean(charge);
 // Keep focus on Bắn throughout flight so keyboard players can take the next shot.
 fireButton.setAttribute("aria-disabled",String(aimingBlocked));
 renderWeapon(aimingBlocked);
 renderTactics();
 for(const node of [angleInput,powerInput,...document.querySelectorAll("[data-adjust]")])node.disabled=!canAdjust()||Boolean(charge);
 syncCharge();
 renderDrill();
 renderMovement();
 showLesson();
 renderRecap();
 renderPathHistory();
 const latest=match.lastShot;
 const compared=latest&&practice?compareLastShot(latest,comparison?.settings??noWindOrColumn):null;
 const windEffect=latest?(latest.usedColumn?"Đạn vừa đi qua vùng sọc và được đẩy lên. ":"Đạn vừa không đi qua vùng nâng. ")+
  (latest.wind===0?"Lần vừa rồi gió ngang lặng.":`Lần vừa rồi gió đẩy sang ${latest.wind>0?"phải":"trái"}.`):"Gió ngang đẩy đạn lúc bay. Trong vùng sọc, cột khí nâng đạn lên.";
 const ifText=comparison?.ifText??"Nếu bỏ cả hai tác động mà giữ nguyên góc/lực";
 el("wind-explain").textContent=getMap(match.map).column?
  windEffect+(compared&&compared.outcome!==latest.outcome?` ${ifText}, kết quả đổi: ${consequence(compared)}`:""):
  match.map==="pier"?"Bình Xung Mây phá mái chắn. Bulông Tách Mái còn phá được sàn có vết nứt, làm pháo rơi xuống tầng dưới.":
  "Hẻm Cánh Diều có hai sườn cao và gió ngang đổi sau khi hai bên đã đi một lượt. Nhìn mũi tên gió trước khi chỉnh lực.";
 teamStatus();syncResultFx();drawArena();
}
function resetShotMotion(){
 movementFx?.cancel();
 cancelCharge(false);
 armedTactic=undefined;
 armedWeapon=DEFAULT_WEAPON;
 if(tacticDialog.open)tacticDialog.close();
 if(weaponDialog.open)weaponDialog.close();
 stopBotTurn();
 animationId++;busy=false;drawn=null;pending=null;clearImpact();launchFx=-1;
 arena.classList.remove("impact-kick");
 for(const {slot} of teamSlots)slot.classList.remove("hp-cue");
}
function mode(newMode,{players=null,bot=null,map=DEFAULT_MAP,loadout,windPreset=DEFAULT_WIND_PRESET}={}){
 if(onlineGame)return;
 if(match.mode===newMode&&match.map===map&&match.windPreset===windPreset&&!players&&!bot&&!hasBot()&&!drill){cancelCharge();return;}
 clearLesson(true);
 clearRecapMessage();
 showPastPath=false;
 resetShotMotion();
 drill=null;
 match=createMatch(newMode,{map,loadout,windPreset});aims=[baseAim(),baseAim()];roomPlayers=players;botLevel=bot;
 status.textContent=newMode==="practice"?"Thử góc 45° và lực 65%, rồi bấm Bắn.":
  botLevel?`Bạn đi trước. Bot Mây · ${BOT_LEVELS[botLevel].label}.`:`Đội Lá${players?` (P${players[0]})`:""} mở lượt. Chỉnh góc và lực, sau đó bấm Bắn.`;
 render();
 replayCue(arena,"arena-enter");
 // The keyboard shortcuts belong to the arena, not the mode button just activated.
 arena.focus({preventScroll:true});
}
function restart(event){
 const returnToArena=event?.detail===0&&document.activeElement===event.currentTarget;
 if(onlineGame)return;
 clearLesson();
 clearRecapMessage();
 showPastPath=false;
 resetShotMotion();
 match=resetMatch(match);aims=[baseAim(),baseAim()];
 status.textContent="Đã về lượt đầu với cùng điều kiện.";
 render();
 if(returnToArena)arena.focus({preventScroll:true});
 replayCue(arena,"arena-enter");
}
function stopBotTurn(){
 if(botTimer!==undefined)globalThis.clearTimeout(botTimer);
 botTimer=undefined;
}
function readyForBot(){
 return hasBot()&&!drill?.outcome&&match.turn===1&&!isMatchOver(match)&&!busy&&!document.hidden&&!document.querySelector("dialog[open]");
}
function scheduleBotTurn(){
 if(botTimer!==undefined||!readyForBot())return;
 const scheduled=match;
 botTimer=globalThis.setTimeout(()=>{
  botTimer=undefined;
  if(match!==scheduled||!readyForBot())return;
  const aim=drill?baseAim():planBotShot(scheduled,botLevel);
  aims[1]=aim;
  playShot(fire(scheduled,{...aim,turnNumber:scheduled.turnNumber}));
 },drill?1050:BOT_LEVELS[botLevel].aimMs);
}
function adjust(key,value){
 if(!canAdjust()||charge||!Number.isFinite(value))return;
 const [min,max]=key==="angle"?[AIM.minAngle,weaponAngleLimit(armedWeapon)]:[AIM.minPower,AIM.maxPower];
 const nextValue=Math.max(min,Math.min(max,Math.round(value)));
 if(nextValue!==aims[aimSeat()][key])clearRecapMessage();
 aims[aimSeat()][key]=nextValue;
 render();
}
function shot(){
 if(!canAim()||charge)return;
 const aim={...aims[match.turn],tactic:armedTactic,weapon:armedWeapon};
 if(onlineGame){onlineGame.send(aim);return;}
 const next=fire(match,{...aim,turnNumber:match.turnNumber});
 if(next===match)return;
 playShot(next);
}
function playShot(next){
 if(chargeStatus.textContent)chargeStatus.textContent="";
 clearRecapMessage();
 movementFx?.cancel();
 armedTactic=undefined;
 armedWeapon=DEFAULT_WEAPON;
 pending=next;drawn=null;clearImpact();launchFx=-1;
 const id=++animationId,complete=()=>{
  if(id!==animationId)return;
  match=pending;pending=null;busy=false;
  const s=match.lastShot;
  judgeLesson(s);
  if(drill){
   drill.outcome=drill.kind==="basics"?judgeBasicLesson(drill.index,match):judgeDrill(drill.index,match);
   if(drill.kind==="basics"&&drill.outcome?.result==="pass")rememberBasic(drill.index);
  }
  clearRecapMessage();
  runImpact(s,id);
  paintTacticEvents(match.effectEvents);
  const handoff=roomPlayers?` (P${roomPlayers[match.turn]})`:"";
  const nickname=match.profiles?.[match.turn]?.nickname;
  const turnText=onlineGame?`Đến lượt ${sideName(match.turn)}${nickname?` · ${nickname}`:""}.`:
   drill?.outcome?"":hasBot()?match.turn===1?"Bot Mây đang ngắm…":"Đến lượt bạn.":`Chuyền máy cho ${sideNames[match.turn]}${handoff}.`;
  const report=drill?.kind==="basics"?(drill.outcome.result!=="pass"?"Chưa đạt. Bấm Thử lại bài để chỉnh lại.":
   drill.index===BASIC_LESSONS.length-1?"Đã xong 3 bước. Bạn có thể đấu thử với bot.":`Đạt bước ${drill.index+1}/3. Bấm Bài tiếp theo.`):
   [consequence(s),tacticReport(match.effectEvents),isMatchOver(match)?matchResultText(match,handoff):match.mode==="practice"?"Chỉnh và bắn thử tiếp.":turnText].filter(Boolean).join(" ");
  cueText(status,match.mode==="practice"&&isMatchOver(match)?defeatedPracticeHint:report,"status-cue");
  render();
  scheduleBotTurn();
 };
 if(motionToggle.checked||!globalThis.requestAnimationFrame){complete();return;}
 if(match.mode==="practice"&&lesson!=="free")clearLesson();
 busy=true;drawn=1;cueText(status,"Đạn đang bay…","status-cue");render();
 paintBurst("muzzle",next.lastShot.points[0]);
 if(next.lastShot.tactic)paintTacticEvents([{id:next.lastShot.tactic,type:"used",player:next.lastShot.player}]);
 let start;
 const animate=now=>{
  if(id!==animationId)return;
  start??=now;
  const duration=next.lastShot.weapon==="dart"?540:720;
  const f=Math.min(1,(now-start)/duration);
  if(f>=1||motionToggle.checked){complete();return;}
  drawn=Math.max(1,Math.ceil(pending.lastShot.points.length*f));
  const launch=frameAt("hat-gio",now-start);launchFx=launch>=0&&launch<=3?launch:-1;drawArena();
  requestAnimationFrame(animate);
 };
 requestAnimationFrame(animate);
}
export function updateOnlineMatch(next, game){
 const previous=onlineGame;
 onlineGame=game;
 if(previous?.id!==game.id){
  resetShotMotion();
  drill=null;
  clearLesson(true);clearRecapMessage();showPastPath=false;
  roomPlayers=null;botLevel=null;match=next;aims=match.players.map(baseAim);
  status.textContent=isMatchOver(match)?matchResultText(match):`Bạn đang chơi cho ${sideName(game.side)}.`;
  render();
  replayCue(arena,"arena-enter");
  return;
 }
 if(pending?.turnNumber===next.turnNumber&&pending.winner===next.winner){
  pending=next;
  return;
 }
 if(match.turnNumber===next.turnNumber&&match.winner===next.winner){
  const moved=match.players.find((player,seat)=>player.x!==next.players[seat].x||player.y!==next.players[seat].y);
  const changed=Boolean(moved)||match.moveStep!==next.moveStep||match.players.some((player,seat)=>player.hp!==next.players[seat].hp);
  if(changed){
   match=next;
   if(moved)clearImpact();
  }
  if(changed||previous.canShoot!==game.canShoot){
   if(!game.canShoot&&charge)cancelCharge();
   else render();
   if(moved)paintMovement(moved,next.players[moved.id]);
  }
  return;
 }
 if(!busy&&next.lastShot?.turnNumber===match.turnNumber){
  cancelCharge();
  playShot(next);
  return;
 }
 resetShotMotion();
 match=next;
 paintTacticEvents(next.effectEvents);
 status.textContent=[tacticReport(next.effectEvents),isMatchOver(next)?matchResultText(next):`Đến lượt ${sideName(next.turn)}.`].filter(Boolean).join(" ");
 render();
}
export function clearOnlineMatch(){
 if(!onlineGame)return;
 onlineGame=null;
 mode("practice");
}
function syncCharge(){
 const power=activeAim().power,enabled=canAim();
 chargeTrack.dataset.active=String(Boolean(charge));
 chargeTrack.dataset.blocked=String(!enabled);
 chargeTrack.style.setProperty("--fill",`${power}%`);
 chargeReading.textContent=`${power}%`;
 const actual=effectivePower(match.players[match.turn],power);
 const weakened=Boolean(match.players[match.turn]?.effects?.drag);
 const reading=weakened?`→ ${actual}%`:"";
 if(tacticAim.textContent!==reading)tacticAim.textContent=reading;
 tacticAim.setAttribute("aria-label",weakened?`Nặng Nòng, lực thực tế ${actual}%`:"");
 tacticAim.title=weakened?`Nặng Nòng · Lực thực tế ${actual}%`:"";
 tacticAim.hidden=!weakened;
 syncChargeFx(power);
}
function chargePower(elapsed){
 return AIM.minPower+Math.round((AIM.maxPower-AIM.minPower)*Math.min(1,Math.max(0,elapsed)/CHARGE_RAMP_MS));
}
function previewPower(value){
 if(!charge||charge.power===value)return;
 charge.power=value;
 el("power-value").textContent=`${value}%`;
 powerInput.value=String(value);
 powerInput.setAttribute("aria-valuetext",`${value} phần trăm`);
 syncCharge();
 drawArena();
}
function cancelCharge(announce=true){
 const old=charge;
 if(!old&&announce)return;
 charge=null;
 if(old?.kind==="pointer"&&chargeTrack.hasPointerCapture?.(old.pointerId)){
  try{chargeTrack.releasePointerCapture(old.pointerId);}catch{}
 }
 // A new round renders its own status; do not publish the old input outcome.
 if(!announce){
  if(chargeStatus.textContent)chargeStatus.textContent="";
  return;
 }
 chargeStatus.textContent="Đã hủy canh lực, chưa bắn.";
 render();
}
function commitCharge(active,power){
 if(charge!==active)return;
 charge=null;
 if(active.kind==="pointer"&&chargeTrack.hasPointerCapture?.(active.pointerId)){
  try{chargeTrack.releasePointerCapture(active.pointerId);}catch{}
 }
 if(active.match!==match||busy||isMatchOver(match)){render();return;}
 aims[match.turn].power=power;
 chargeStatus.textContent="";
 shot();
}
function startSpace(event){
 if(!canAim()||charge||event.repeat||document.hidden)return;
 const active={kind:"space",match,power:AIM.minPower,pressedAt:event.timeStamp,rafAt:null,elapsed:0};
 charge=active;
 chargeStatus.textContent="Đang canh lực. Thả Space để bắn, Esc để hủy.";
 render();
 function chargeFrame(now){
  if(charge!==active)return;
  active.rafAt??=now;
  const sameClock=now-active.pressedAt;
  active.elapsed=Math.max(active.elapsed,sameClock>=0?sameClock:now-active.rafAt);
  previewPower(chargePower(active.elapsed));
  if(active.elapsed<CHARGE_RAMP_MS)globalThis.requestAnimationFrame?.(chargeFrame);
 }
 globalThis.requestAnimationFrame?.(chargeFrame);
}
function pointerPower(clientX,rect){
 if(!Number.isFinite(clientX)||rect.width<=0)return undefined;
 const fraction=Math.max(0,Math.min(1,(clientX-rect.left)/rect.width));
 return AIM.minPower+Math.round((AIM.maxPower-AIM.minPower)*fraction);
}
const touchBoxKeys=["left","top","width","height"];
function dragBoxChanged(active,rect){
 return active.box.some(([key,value])=>value!==rect[key]&&!(Math.abs(value-rect[key])<1));
}
function dragDirection(active,event){
 if(active.moved)return "aim";
 const dx=Math.abs(event.clientX-active.initialX);
 if(!Number.isFinite(dx))return "wait";
 if(active.touch){
  const dy=Math.abs(event.clientY-active.initialY);
  if(!Number.isFinite(dy))return "wait";
  if(dy>=MIN_DRAG_PX&&dy>=dx)return "pan";
 }
 return dx>=MIN_DRAG_PX?"aim":"wait";
}
const interactive=target=>Boolean(target?.closest?.("input,textarea,select,button,a[href],summary,[contenteditable]:not([contenteditable=false]),[role=button],[role=slider]"));
const isSpace=event=>event.code==="Space"||event.key===" "||event.key==="Spacebar";
chargeTrack.addEventListener("pointerdown",event=>{
 if(!canAim()||charge||document.hidden||event.button!==0||event.isPrimary===false)return;
 const rect=chargeTrack.getBoundingClientRect();
 if(rect.width<=0||!Number.isFinite(event.clientX)||typeof chargeTrack.setPointerCapture!=="function")return;
 const touch=event.pointerType==="touch";
 if(touch&&!Number.isFinite(event.clientY))return;
 const box=(touch?touchBoxKeys:["left","width"]).map(key=>[key,rect[key]]);
 const active={kind:"pointer",match,power:aims[match.turn].power,pointerId:event.pointerId,
  initialX:event.clientX,initialY:event.clientY,touch,box,moved:false};
 try{chargeTrack.setPointerCapture(event.pointerId);}catch{return;}
 event.preventDefault();
 charge=active;
 chargeStatus.textContent="Kéo để canh lực, thả để bắn. Esc để hủy.";
 render();
});
chargeTrack.addEventListener("pointermove",event=>{
 const active=charge;
 if(active?.kind!=="pointer"||event.pointerId!==active.pointerId)return;
 const rect=chargeTrack.getBoundingClientRect();
 if(document.hidden||dragBoxChanged(active,rect)){cancelCharge();return;}
 if((event.pointerType==="mouse"||event.pointerType==="pen")&&event.buttons!==0&&(event.buttons&1)===0){cancelCharge();return;}
 const direction=dragDirection(active,event);
 if(direction==="pan"){cancelCharge();return;}
 if(direction!=="aim")return;
 const power=pointerPower(event.clientX,rect);
 if(power===undefined)return;
 active.moved=true;previewPower(power);
});
chargeTrack.addEventListener("pointerup",event=>{
 const active=charge;
 if(active?.kind!=="pointer"||event.pointerId!==active.pointerId)return;
 const rect=chargeTrack.getBoundingClientRect();
 if(document.hidden||event.button!==0||dragBoxChanged(active,rect)){cancelCharge();return;}
 const at=pointerPower(event.clientX,rect);
 // A deliberate quick drag may have no intermediate pointermove sample.
 if(at===undefined||dragDirection(active,event)!=="aim"){cancelCharge();return;}
 commitCharge(active,at);
});
for(const kind of ["pointercancel","lostpointercapture"]){
 chargeTrack.addEventListener(kind,event=>{
  if(charge?.kind==="pointer"&&event.pointerId===charge.pointerId)cancelCharge();
 });
}
document.defaultView?.addEventListener("blur",()=>{spaceHeld=false;cancelCharge();});
document.addEventListener("visibilitychange",()=>{
 if(document.hidden){spaceHeld=false;cancelCharge();stopBotTurn();}
 else scheduleBotTurn();
});
document.addEventListener("close",scheduleBotTurn,true);
drillStart.addEventListener("click",()=>{
 if(!drillStart.disabled)startDrill(0);
});
courseStart.addEventListener("click",()=>{
 if(!courseStart.disabled)startDrill(completedBasics===BASIC_LESSONS.length?0:completedBasics,"basics");
});
courseBot.addEventListener("click",()=>{
 if(drill?.kind==="basics"&&drill.index===BASIC_LESSONS.length-1&&drill.outcome?.result==="pass"){
  mode("local",{bot:"easy",loadout:["cloud","cloud"]});
 }
});
drillNext.addEventListener("click",()=>{
 if(drill?.outcome?.result==="pass")startDrill(drill.index+1,drill.kind);
});
el("drill-retry").addEventListener("click",()=>{
 if(drill)startDrill(drill.index,drill.kind);
});
el("drill-exit").addEventListener("click",()=>{
 if(!drill)return;
 const basics=drill.kind==="basics";
 mode("practice");
 (basics?courseStart:drillStart).focus();
});
lessonSelect.addEventListener("change",()=>{
 const value=lessonSelect.value;
 if(match.mode!=="practice"||busy||charge||isMatchOver(match)||(value!=="free"&&!Object.hasOwn(lessonHints,value))){
  lessonSelect.value=lesson;return;
 }
 if(value===lesson)return;
 lesson=value;
 clearLesson();
 render();
});
skinSelect?.addEventListener("change",()=>{
 skin=skinSelect.value==="rang-dong"?"rang-dong":"base";
 drawArena();
 if(!busy&&!charge&&!isMatchOver(match))paintBurst("skin",[match.players[0].x,match.players[0].y+PLAYER_FOOT_OFFSET-42]);
});
motionToggle.addEventListener("change",()=>{
 const reduced=motionToggle.checked;
 document.documentElement.toggleAttribute("data-reduced-motion",reduced);
 try{
  const storage=document.defaultView.localStorage;
  if(reduced)storage.setItem(motionPreferenceKey,"true");
  else storage.removeItem(motionPreferenceKey);
 }catch{} // The setting still applies for this session.
 if(reduced){
  movementFx?.cancel();
  clearShotFx();
  arena.classList.remove("arena-enter","impact-kick");
  el("turn-label").classList.remove("turn-cue");
  el("wind-label").classList.remove("wind-cue");
  status.classList.remove("status-cue");
  for(const {slot} of teamSlots)slot.classList.remove("hp-cue");
 }
 syncChargeFx(activeAim().power);
 drawArena();
});
el("mode-practice").addEventListener("click",()=>mode("practice"));
el("mode-local").addEventListener("click",()=>mode("local"));
const openRoom=mountLocalRoom(
 el("room-dialog"),
 (players,map,loadout,windPreset)=>mode("local",{players,map,loadout,windPreset}),
 (level,map,loadout,windPreset)=>{if(Object.hasOwn(BOT_LEVELS,level))mode("local",{bot:level,map,loadout,windPreset});}
);
for(const button of [el("room-entry"),roomReturn])button.addEventListener("click",()=>{
 if(onlineGame)return;
 cancelCharge();
 stopBotTurn();
 openRoom(button);
});
el("restart").addEventListener("click",restart);
for(const [key,node] of [["angle",angleInput],["power",powerInput]])node.addEventListener("input",()=>adjust(key,Number(node.value)));
for(const button of document.querySelectorAll("[data-adjust]"))button.addEventListener("click",()=>{
 const key=button.dataset.adjust;
 adjust(key,aims[aimSeat()][key]+Number(button.dataset.step));
});
for(const button of document.querySelectorAll("[data-move]"))button.addEventListener("click",()=>move(Number(button.dataset.move)));
fireButton.addEventListener("click",shot);
fireButton.addEventListener("keydown",event=>{
 if(event.key==="Enter"&&event.repeat)event.preventDefault();
});
arena.addEventListener("focusout",()=>{if(charge?.kind==="space")cancelCharge();});
document.addEventListener("keydown",event=>{
 if(event.key==="Escape"&&charge){if(!interactive(event.target))event.preventDefault();cancelCharge();return;}
 if(event.defaultPrevented||event.altKey||event.ctrlKey||event.metaKey||event.isComposing||event.target!==arena)return;
 if(isSpace(event)){
  event.preventDefault();
  if(!spaceHeld){spaceHeld=true;startSpace(event);}
  return;
 }
 if(["a","d"].includes(event.key.toLowerCase())){
  event.preventDefault();
  if(!event.repeat)move(event.key.toLowerCase()==="a"?-1:1);
 }else if(["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(event.key)){
  event.preventDefault();
  adjust("angle",aims[aimSeat()].angle+(event.key==="ArrowDown"||event.key==="ArrowLeft"?-1:1));
 }else if(event.key.toLowerCase()==="f"&&!event.repeat){event.preventDefault();shot();}
});
document.addEventListener("keyup",event=>{
 if(!isSpace(event))return;
 spaceHeld=false;
 const active=charge;
 if(active?.kind!=="space")return;
 if(event.defaultPrevented||event.target!==arena||event.altKey||event.ctrlKey||event.metaKey||event.isComposing||document.hidden){cancelCharge();return;}
 event.preventDefault();
 const elapsed=Math.max(active.elapsed,event.timeStamp-active.pressedAt);
 if(elapsed<MIN_HOLD_MS){cancelCharge();return;}
 commitCharge(active,chargePower(elapsed));
});
status.textContent="Thử góc 45° và lực 65%, rồi bấm Bắn.";
render();
