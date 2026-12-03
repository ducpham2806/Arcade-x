import { WIDTH, HEIGHT, GROUND_Y, COLUMN, AIM, createMatch, simulateShot, fire, resetMatch } from "./engine.mjs";

const el=id=>document.getElementById(id);
const arena=el("arena");
const angleInput=el("angle"),powerInput=el("power"),fireButton=el("fire");
const chargeTrack=el("charge-track"),chargeReading=el("charge-reading"),chargeStatus=el("charge-status");
const status=el("shot-status"),motionQuery=globalThis.matchMedia?.("(prefers-reduced-motion: reduce)");
const baseAim=()=>({angle:45,power:65});
const CHARGE_RAMP_MS=1200, MIN_HOLD_MS=120, MIN_DRAG_PX=8;
let charge=null,spaceHeld=false;
let match=createMatch("practice");
let aims=[baseAim(),baseAim()],animationId=0,busy=false,drawn=null,pending=null;
arena.dataset.world=`0 0 ${WIDTH} ${HEIGHT}`;
angleInput.min=String(AIM.minAngle);angleInput.max=String(AIM.maxAngle);
powerInput.min=String(AIM.minPower);powerInput.max=String(AIM.maxPower);
const activeAim=()=>charge?{...aims[match.turn],power:charge.power}:aims[match.turn];
const sideNames=["Đội Lá","Đội Mây"];
const round=n=>Math.round(n*100)/100;
const xy=([x,y])=>`${round(x)},${round(y)}`;
const list=p=>p.map(xy).join(" ");
const windText=n=>n===0?"lặng":`${n>0?"→ phải":"← trái"} ${Math.abs(n)}`;
const rasterAsset=path=>globalThis.SKY_RASTER_ASSETS?.[path]||`./pixel/${path}`;
const arenaLayers=[
 "01-copper-dawn-sky","02-kite-rooftops","03-draft-column",
 "04-copper-bamboo-terrain","05-in-floor-inlay",
];
const box=(x,y,w,h)=>`position:absolute;left:${x/WIDTH*100}%;top:${y/HEIGHT*100}%;width:${w/WIDTH*100}%;height:${h/HEIGHT*100}%;pointer-events:none;`;
const pixel="image-rendering:pixelated;";
function rasterImage(path,css="",attr=""){
 return `<img alt="" aria-hidden="true" draggable="false" src="${rasterAsset(path)}" style="${pixel}${css}" ${attr}>`;
}
arena.style.position="relative";
arena.style.overflow="hidden";
arena.innerHTML=arenaLayers.map(n=>rasterImage(`map/${n}.png`,box(0,0,WIDTH,HEIGHT),`data-map-raster="${n}"`)).join("")+
 '<div data-arena-dynamics aria-hidden="true"></div>';
const dynamic=arena.querySelector("[data-arena-dynamics]");
const vfxTiming={
 "hat-gio":[65,55,55,50,75,60,55,55,58,63,72,80,88,100],
 "dong-phach":[65,60,48,90,68,58,58,60,62,64,72,82,90,105],
};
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
const skinSelect=el("skin-select");
const lessonPanel=el("lesson-panel"),lessonSelect=el("lesson-select"),lessonHint=el("lesson-hint"),lessonFeedback=el("lesson-feedback");
const lessonHints=Object.freeze({
 aim:"Chỉnh góc hoặc lực khác thông số mở sân (45° / 65%), rồi chủ động bắn trúng bia. Khi gió lặng, thử 44° / 65%.",
 column:"Bắn qua cột khí sao cho kết quả đổi so với cùng góc, lực và gió ngang khi bỏ cột khí. Khi gió lặng, thử 45° / 65%.",
});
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
 lessonPanel.hidden=!practice;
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
 }else{
  const without=simulateShot({player:s.player,angle:s.angle,power:s.power,wind:s.wind,withColumn:false});
  result=s.usedColumn&&without.outcome!==s.outcome?"pass":"miss";
  feedback=result==="pass"?"Đạt: qua cột khí — "+consequence(s)+" Bỏ riêng cột khí — "+consequence(without):
   !s.usedColumn?"Chưa đạt: đạn chưa qua cột khí.":"Chưa đạt: đạn qua cột nhưng kết quả không đổi khi bỏ riêng cột khí.";
 }
 lessonFeedback.dataset.result=result;
 lessonFeedback.textContent=feedback;
}

function playerMarkup(p){
 const host=match.mode==="practice"&&p.id===1?"BIA":p.id===0?"A":"B";
 const active=p.id===match.turn&&match.winner===null;
 const directory=p.id===0?(skin==="rang-dong"?"la-rang-dong":"la"):"may";
 const size=96,foot=56*(size/64);
 const pose=motionQuery?.matches===true?"idle":busy&&pending?.lastShot.player===p.id&&drawn<20?"recoil":charge&&active?"anticipation":"idle";
 const labelColor=p.id===0?"#a1e5ce":"#ffe0a1";
 return rasterImage(`characters/${directory}/${pose}.png`,box(p.x-size/2,GROUND_Y-foot,size,size)+`transform:scaleX(${p.facing});opacity:${p.hp>0?1:.42};`,
  `data-player="${p.id}" data-skin="${directory}" data-pose="${pose}" data-world-x="${p.x}" data-feet-y="${GROUND_Y}"`)+
 `<span style="${box(p.x-28,GROUND_Y-110,56,20)}display:grid;place-items:center;color:${labelColor};background:#171f32;border:1px solid ${labelColor};opacity:${active?1:.78};font-weight:900;font-size:clamp(.58rem,1.6vw,.8rem);line-height:1">${host}</span>`;
}
function clearImpact(){
 impactFx=null;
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
 if(s.outcome==="offboard"||s.outcome==="limit"){clearImpact();return;}
 const name=s.outcome==="hit"?"dong-phach":"hat-gio";
 const sprite={name,point:s.impact,index:motionQuery?.matches===true||!globalThis.requestAnimationFrame?null:0};
 impactFx=sprite;
 if(sprite.index===null){holdImpactStill(sprite,id);return;}
 let started;
 const frame=now=>{
  if(id!==animationId||impactFx!==sprite)return;
  started??=now;
  const index=frameAt(name,now-started);
  if(index>=0&&motionQuery?.matches===true){sprite.index=null;holdImpactStill(sprite,id);drawArena();return;}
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
 const marks=pix.map(([x,y])=>historic
  ? `<span class="past-path-mark" style="${box(x-5,y-5,10,10)}"></span>`
  : pixelDot([x,y],color,kind==="flight"?4:5));
 return `<span data-aim-path="${kind}" points="${list(points)}">${marks.join("")}</span>`;
}
function getForecast(withColumn=match.withColumn,wind=match.wind){
 return simulateShot({player:match.turn,...activeAim(),wind,withColumn});
}
const forecastReader=el("forecast-reader");
const pathLegend=el("legend-path");
function describeForecast(forecast,comparison,comparisonKind){
 const caption=comparisonKind==="no-column"?"Bỏ riêng cột khí, cùng gió ngang":"Bỏ cả gió ngang và cột khí";
 const reading=forecast?`Dự kiến phát tiếp: ${consequence(forecast)}${comparisonKind?` ${caption}: ${consequence(comparison)}`:""}`:"";
 if(forecastReader.textContent!==reading)forecastReader.textContent=reading;
 forecastReader.hidden=!reading;
 const context="turn-label wind-label charge-help";
 const description=reading?`${context} forecast-reader`:context;
 if(arena.getAttribute("aria-describedby")!==description)arena.setAttribute("aria-describedby",description);
}
const modeTip=el("mode-tip");
function describePracticeGuide(forecast,comparisonKind){
 const text=match.mode!=="practice"?"Chuyền máy khi đổi lượt. Chỉ hiện đoạn đầu đường ngắm trước khi bắn.":
  match.winner!==null?defeatedPracticeHint:
  !forecast?"Đạn đang bay. Đường dự kiến trở lại khi phát bắn kết thúc.":
  comparisonKind==="no-column"?"Đường đậm là dự kiến. Đường nhạt bỏ cột khí, giữ nguyên gió ngang.":
  comparisonKind==="calm"?"Đường đậm là dự kiến. Đường nhạt so sánh khi bỏ gió và cột khí.":
  "Chỉ có đường đậm: đường dự kiến của phát tiếp theo.";
 if(modeTip.textContent!==text)modeTip.textContent=text;
}
function drawArena(){
 const forecast=match.winner===null&&!busy?getForecast():undefined;
 let comparison,comparisonKind;
 let preview="";
 if(forecast){
  if(match.mode==="practice"){
   const requestedKind=lesson==="column"?"no-column":match.wind!==0||forecast.usedColumn?"calm":undefined;
   if(requestedKind){
    comparison=getForecast(false,requestedKind==="no-column"?match.wind:0);
    const comparisonTrace=trace(comparison.points,requestedKind,"#35606b",4);
    if(comparisonTrace)comparisonKind=requestedKind;
    preview+=comparisonTrace;
   }
   preview+=trace(forecast.points,"practice","#57392a",3);
   const [x,y]=forecast.impact;
   preview+=`<span style="${box(x-7,y-7,14,14)}border:2px solid #5b392b;"></span>`;
  }else preview+=trace(forecast.points.slice(0,13),"local","#57392a",3);
 }
 describePracticeGuide(forecast,comparisonKind);
 describeForecast(match.mode==="practice"?forecast:undefined,comparison,comparisonKind);
 const legend=!forecast?(match.winner===null?"Đường ngắm tạm ẩn: đạn đang bay":
  match.mode==="practice"?"Đường ngắm ẩn: đã hạ bia":"Đường ngắm ẩn: trận đã kết thúc"):
  match.mode==="local"?"Đoạn đầu đường ngắm":
  comparisonKind==="no-column"?"Đường nhạt: bỏ cột khí, giữ gió ngang":
  comparisonKind==="calm"?"Đường nhạt: bỏ gió ngang và cột khí":"Quỹ đạo dự kiến";
 if(pathLegend.textContent!==legend)pathLegend.textContent=legend;
 const s=(busy?pending:match)?.lastShot;
 const traveled=s?(busy?s.points.slice(0,drawn??1):s.points):[];
 const tail=traveled.at(-1);
 const history=!busy&&match.mode==="practice";
 const past=history&&showPastPath?trace(traveled,"past","",4):"";
 let flight=history?"":trace(traveled,"flight","#fff6d4",3);
 if(tail&&busy){
  flight+=`<span data-projectile-raster style="${box(tail[0]-6,tail[1]-6,12,12)}background:#ffe09b;border:1px solid #b56748;box-shadow:1px 1px #663c33"></span>`;
  if(launchFx>=0)flight+=effectSprite("hat-gio",traveled[0],launchFx,true);
 }
 if(impactFx&&impactFx.index!==-1)flight+=effectSprite(impactFx.name,impactFx.point,impactFx.index);
 dynamic.innerHTML=`<span style="${box(COLUMN.x-28,COLUMN.y-32,COLUMN.w+56,26)}display:grid;place-items:center;color:#fff4c7;background:#2a515d;border:1px solid #abd6c1;font-size:clamp(.55rem,1.5vw,.79rem);font-weight:850;white-space:nowrap">CỘT KHÍ ↑</span>`+
  past+preview+match.players.map(playerMarkup).join("")+flight;
 arena.dataset.forecast=forecast?(match.mode==="practice"?"full":"lead"):"none";
}
function teamStatus(){
 const teams=el("teams");teams.replaceChildren();
 for(const person of match.players){
  const label=match.mode==="practice"&&person.id===1?"Bia tập":sideNames[person.id];
  const slot=document.createElement("div");
  slot.className="team"+(person.id===1?" team-b":"")+(match.turn===person.id&&match.winner===null&&!busy?" active":"");
  slot.innerHTML='<div class="team-name"><span class="team-label"></span><span data-hp></span></div><div class="tank-hp" aria-hidden="true"><span></span></div>';
  slot.querySelector(".team-label").textContent=label+(match.mode==="local"?` · ${person.id===0?"A":"B"}`:"");
  slot.querySelector("[data-hp]").textContent=`${person.hp}/${person.maxHp}`;
  slot.querySelector(".tank-hp>span").style.width=`${100*person.hp/person.maxHp}%`;
  teams.append(slot);
 }
}
function consequence(s){
 if(s.outcome==="hit")return match.mode==="practice"?"Trúng bia.":`Trúng ${sideNames[s.hitIndex]}. −${s.damage} HP.`;
 if(s.outcome==="terrain")return s.impact[0]>=400&&s.impact[0]<=560?"Đạn chạm gò giữa.":"Đạn chạm sàn.";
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
 retryAim.disabled=!s||busy||Boolean(charge)||match.winner!==null;
 const note=busy&&s?"Chờ phát đang bay kết thúc; phần trên vẫn là phát trước.":match.winner!==null?defeatedPracticeHint:"Chỉ lấy góc và lực cũ. Gió hiện tại không đổi; bấm Bắn để thử lại.";
 if(recapNote.textContent!==note)recapNote.textContent=note;
 const summary=s?`Góc ${s.angle}° · Lực ${s.power}% · Gió lúc bắn: ${windText(s.wind)}. ${consequence(s)}${practiceMissDetail(s)}`:"";
 if(recapDetail.textContent!==summary)recapDetail.textContent=summary;
}
retryAim.addEventListener("click",event=>{
 const s=match.mode==="practice"?match.lastShot:null;
 if(!s||busy||charge||match.winner!==null)return;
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
function render(){
 const practice=match.mode==="practice";
 const currentAim=activeAim();
 const turnGlyph=el("turn-glyph"),windGlyph=el("wind-glyph");
 if(turnGlyph)turnGlyph.src=rasterAsset(`ui/turn-${busy||match.winner!==null?"wait":match.turn===0?"a":"b"}.png`);
 if(windGlyph)windGlyph.src=rasterAsset(`ui/wind-${match.wind===0?"calm":match.wind>0?"right":"left"}.png`);
 el("mode-practice").setAttribute("aria-pressed",String(practice));
 el("mode-local").setAttribute("aria-pressed",String(!practice));
 el("turn-label").textContent=busy?"ĐẠN ĐANG BAY":match.winner!==null?(practice?"ĐÃ HẠ BIA":`${sideNames[match.winner].toUpperCase()} THẮNG`):practice?`LẦN BẮN ${match.turnNumber} · LUYỆN`:`LƯỢT ${match.turnNumber} · ${sideNames[match.turn].toUpperCase()}`;
 el("wind-label").textContent=`Gió ngang: ${windText(match.wind)}`;
 const compareColumn=practice&&lesson==="column";
 el("angle-value").textContent=`${currentAim.angle}°`;el("power-value").textContent=`${currentAim.power}%`;
 angleInput.value=String(currentAim.angle);powerInput.value=String(currentAim.power);
 angleInput.setAttribute("aria-valuetext",`${currentAim.angle} độ`);
 powerInput.setAttribute("aria-valuetext",`${currentAim.power} phần trăm`);
 for(const node of [fireButton,angleInput,powerInput,...document.querySelectorAll("[data-adjust]")])node.disabled=busy||Boolean(charge)||match.winner!==null;
 syncCharge();
 showLesson();
 renderRecap();
 renderPathHistory();
 const latest=match.lastShot;
 const comparison=latest&&practice?simulateShot({player:latest.player,angle:latest.angle,power:latest.power,wind:compareColumn?latest.wind:0,withColumn:false}):null;
 const windEffect=latest?(latest.usedColumn?"Đạn vừa đi qua vùng sọc và được đẩy lên. ":"Đạn vừa không đi qua vùng nâng. ")+
  (latest.wind===0?"Lần vừa rồi gió ngang lặng.":`Lần vừa rồi gió đẩy sang ${latest.wind>0?"phải":"trái"}.`):"Gió ngang đẩy đạn lúc bay. Trong vùng sọc, cột khí nâng đạn lên.";
 el("wind-explain").textContent=windEffect+(comparison&&latest&&comparison.outcome!==latest.outcome?` ${compareColumn?"Nếu chỉ bỏ cột khí và giữ nguyên gió ngang":"Nếu bỏ cả hai tác động mà giữ nguyên góc/lực"}, kết quả đổi: ${consequence(comparison)}`:"");
 teamStatus();drawArena();
}
function mode(newMode){
 if(match.mode===newMode){cancelCharge();return;}
 cancelCharge(false);
 clearLesson(true);
 clearRecapMessage();
 showPastPath=false;
 animationId++;busy=false;drawn=null;pending=null;clearImpact();launchFx=-1;
 match=createMatch(newMode);aims=[baseAim(),baseAim()];
 status.textContent=newMode==="practice"?"Thử góc 45° và lực 65%, rồi bấm Bắn.":"Đội Lá mở lượt. Chỉnh góc và lực, sau đó bấm Bắn.";
 render();
 // The keyboard shortcuts belong to the arena, not the mode button just activated.
 arena.focus({preventScroll:true});
}
function restart(event){
 const returnToArena=event?.detail===0&&document.activeElement===event.currentTarget;
 cancelCharge(false);
 clearLesson();
 clearRecapMessage();
 showPastPath=false;
 animationId++;busy=false;drawn=null;pending=null;clearImpact();launchFx=-1;
 match=resetMatch(match);aims=[baseAim(),baseAim()];
 status.textContent="Đã về lượt đầu với cùng điều kiện.";
 render();
 if(returnToArena)arena.focus({preventScroll:true});
}
function adjust(key,value){
 if(busy||charge||match.winner!==null||!Number.isFinite(value))return;
 const [min,max]=key==="angle"?[AIM.minAngle,AIM.maxAngle]:[AIM.minPower,AIM.maxPower];
 const nextValue=Math.max(min,Math.min(max,Math.round(value)));
 if(nextValue!==aims[match.turn][key])clearRecapMessage();
 aims[match.turn][key]=nextValue;
 render();
}
function shot(returnKeyboardFocus=false){
 if(busy||charge||match.winner!==null)return;
 const next=fire(match,{...aims[match.turn],turnNumber:match.turnNumber});
 if(next===match)return;
 if(chargeStatus.textContent)chargeStatus.textContent="";
 clearRecapMessage();
 pending=next;drawn=null;clearImpact();launchFx=-1;
 const id=++animationId,complete=()=>{
  if(id!==animationId)return;
  match=next;pending=null;busy=false;
  const s=match.lastShot;
  judgeLesson(s);
  runImpact(s,id);
  status.textContent=match.mode==="practice"&&match.winner!==null?defeatedPracticeHint:`${consequence(s)} ${match.winner!==null?`${sideNames[match.winner]} thắng trận.`:match.mode==="practice"?"Chỉnh và bắn thử tiếp.":`Chuyền máy cho ${sideNames[match.turn]}.`}`;
  render();
 };
 if(motionQuery?.matches===true||!globalThis.requestAnimationFrame){
  // A finished round disables Bắn; leave a stable keyboard focus before render.
  if(next.winner!==null&&returnKeyboardFocus&&document.activeElement===fireButton)arena.focus({preventScroll:true});
  complete();return;
 }
 // Lesson feedback judges a settled shot, not the newly launched one.
 if(match.mode==="practice"&&lesson!=="free")clearLesson();
 busy=true;drawn=1;status.textContent="Đạn đang bay…";
 // Preserve the keyboard route before the focused fire control is disabled.
 if(returnKeyboardFocus&&document.activeElement===fireButton)arena.focus({preventScroll:true});
 render();
 let start;
 const animate=now=>{
  if(id!==animationId)return;
  start??=now;
  const f=Math.min(1,(now-start)/720);
  if(f>=1||motionQuery?.matches===true){complete();return;}
  drawn=Math.max(1,Math.ceil(pending.lastShot.points.length*f));
  const launch=frameAt("hat-gio",now-start);launchFx=launch>=0&&launch<=3?launch:-1;drawArena();
  requestAnimationFrame(animate);
 };
 requestAnimationFrame(animate);
}
function syncCharge(){
 const power=activeAim().power,enabled=match.winner===null&&!busy;
 chargeTrack.dataset.active=String(Boolean(charge));
 chargeTrack.dataset.blocked=String(!enabled);
 chargeTrack.style.setProperty("--fill",`${power}%`);
 chargeReading.textContent=`${power}%`;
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
 if(active.match!==match||busy||match.winner!==null){render();return;}
 aims[match.turn].power=power;
 chargeStatus.textContent="";
 shot();
}
function startSpace(event){
 if(busy||charge||match.winner!==null||event.repeat||document.hidden)return;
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
 if(busy||charge||match.winner!==null||document.hidden||event.button!==0||event.isPrimary===false)return;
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
document.addEventListener("visibilitychange",()=>{if(document.hidden){spaceHeld=false;cancelCharge();}});
lessonSelect.addEventListener("change",()=>{
 const value=lessonSelect.value;
 if(match.mode!=="practice"||busy||charge||match.winner!==null||!["free","aim","column"].includes(value)){
  lessonSelect.value=lesson;return;
 }
 if(value===lesson)return;
 lesson=value;
 clearLesson();
 render();
});
skinSelect?.addEventListener("change",()=>{skin=skinSelect.value==="rang-dong"?"rang-dong":"base";drawArena();});
el("mode-practice").addEventListener("click",()=>mode("practice"));
el("mode-local").addEventListener("click",()=>mode("local"));
el("restart").addEventListener("click",restart);
for(const [key,node] of [["angle",angleInput],["power",powerInput]])node.addEventListener("input",()=>adjust(key,Number(node.value)));
for(const button of document.querySelectorAll("[data-adjust]"))button.addEventListener("click",()=>{
 const key=button.dataset.adjust;
 adjust(key,aims[match.turn][key]+Number(button.dataset.step));
});
fireButton.addEventListener("click",event=>shot(event.detail===0));
// Holding Enter on the native fire button must not consume another turn.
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
 if(["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(event.key)){
  event.preventDefault();
  adjust("angle",aims[match.turn].angle+(event.key==="ArrowDown"||event.key==="ArrowLeft"?-1:1));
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
