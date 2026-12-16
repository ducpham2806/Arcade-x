import {storageKey,roomEndpoint} from './launcher.js';
const key=storageKey(window.frameElement ? 'room:'+new URL(roomEndpoint,document.baseURI).origin : 'room');
const messages={
  FULL:'Phòng đã đủ bốn ghế.', NO_ROOM:'Không tìm thấy phòng hoặc phòng đã hết hạn.',
  NO_SEAT:'Ghế không còn hiệu lực.', STARTED:'Phòng đã bắt đầu.',
  BUSY:'Máy chủ bận. Vui lòng thử lại sau.', WAIT:'Chờ người chơi kết nối lại.',
  STALE:'Lượt đã thay đổi. Đang đồng bộ.', NOT_TURN:'Chưa đến lượt bạn.',
  SEATS:'Cần từ 2 đến 4 ghế, tính cả máy.', INSUFFICIENT_FUNDS:'Bạn chưa đủ xu.',
};
export function roomClient(update, problem) {
  let auth, timer, generation=0, pending=false, lost=false;
  try { auth=JSON.parse(sessionStorage.getItem(key)); } catch {}
  function remember(value){
    auth=value;
    try {
      if(value) sessionStorage.setItem(key,JSON.stringify(value));
      else sessionStorage.removeItem(key);
    } catch {}
  }
  async function post(data) {
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),4500);
    try {
      const res=await fetch(roomEndpoint,{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify(data),signal:controller.signal});
      return await res.json();
    } finally { clearTimeout(timeout); }
  }
  function retry(delay){
    clearTimeout(timer);
    if(auth) timer=setTimeout(()=>request('sync'),delay);
  }
  async function request(op,args={}){
    if(pending) return;
    clearTimeout(timer);
    const id=++generation;
    pending=op!=='sync';
    try {
      const reply=await post({...auth,op,...args});
      if(id!==generation) return;
      if(reply.error){
        const expired=auth && ['NO_ROOM','NO_SEAT'].includes(reply.error);
        if(expired) remember(null);
        problem(messages[reply.error]||'Không thể thực hiện thao tác.',expired);
        return;
      }
      if(reply.token) remember({code:reply.code,token:reply.token});
      lost=false;
      update(reply);
    } catch {
      if(id!==generation) return;
      lost=Boolean(auth);
      problem(lost?'Mất kết nối · Đang thử lại…':'Không kết nối được máy chủ phòng.',false,lost);
    } finally {
      if(id===generation){
        pending=false;
        retry(lost?1600:700);
      }
    }
  }
  function leave(){
    ++generation;
    pending=false;
    clearTimeout(timer);
    if(auth) post({...auth,op:'leave'}).catch(()=>{});
    remember(null);
    lost=false;
  }
  return {request,leave,resume:()=>{if(!auth)return false; request('sync');return true;}};
}
