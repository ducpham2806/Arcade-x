export function createRoomApi(rooms, allowedOrigin = '') {
  const allowedOrigins=new Set(allowedOrigin.split(',').map(origin=>origin.trim()).filter(Boolean));
  const attempts=new Map();
  const reset = setInterval(()=>attempts.clear(),60000).unref();

  async function api(req,res){
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Content-Type','application/json');
    const origin=req.headers.origin;
    if(origin && allowedOrigins.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary','Origin');
      res.setHeader('Access-Control-Allow-Headers','Content-Type');
      res.setHeader('Access-Control-Allow-Methods','POST');
      if(req.method==='OPTIONS') return res.writeHead(204).end();
    }
    try {
      if(origin && !allowedOrigins.has(origin) && new URL(origin).host!==req.headers.host) throw Error('BAD_ORIGIN');
      if(req.method!=='POST' || req.headers['content-type']!=='application/json') throw Error('BAD_REQUEST');

      let body='';
      for await(const chunk of req){
        body+=chunk;
        if(body.length>2048) throw Error('TOO_LARGE');
      }
      const input=JSON.parse(body);
      if(!input || typeof input!=='object') throw Error('BAD_REQUEST');
      if(input.op==='join'||input.op==='create'){
        const ip=req.socket.remoteAddress;
        const count=(attempts.get(ip)||0)+1;
        attempts.set(ip,count);
        if(count>40) throw Error('BUSY');
      }
      res.end(JSON.stringify(rooms.request(input)));
    } catch(error){
      const message=/^[A-Z_]+$/.test(error.message)?error.message:'BAD_REQUEST';
      res.writeHead(400).end(JSON.stringify({error:message}));
    }
  }

  const tick = setInterval(()=>rooms.tick(),250).unref();
  return {api, close(){clearInterval(reset); clearInterval(tick); rooms.close();}};
}
