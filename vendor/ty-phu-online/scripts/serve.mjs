import {createRoomApi} from './api.mjs';
import {mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
import {Rooms} from './rooms.ts';
import {networkInterfaces} from 'node:os';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';

const root = fileURLToPath(new URL('../web-build/',import.meta.url));
const mime = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.wasm':'application/wasm','.png':'image/png','.pck':'application/octet-stream'};
const port=Number(process.env.PORT||56924);
const dbFile=process.env.TYPHU_DB || fileURLToPath(new URL('../.runtime/rooms-'+port+'.sqlite',import.meta.url));
let api;
const server = createServer(async (req,res)=>{
  if(req.url==='/api/version') return res.end('typhu-p3-db');
  if(req.url==='/api/room') return api(req,res);
  const path=req.url.split('?')[0].slice(1)||'index.html';
  const type=mime[extname(path)];
  if (!/^(engine\/)?[\w.-]+$/.test(path) || !type) return res.writeHead(404).end();
  try {
    let body;
    if(path==='board.wasm' && /\bgzip\b/.test(req.headers['accept-encoding']||'')){
      try {
        body=await readFile(root+path+'.gz');
        res.setHeader('Content-Encoding','gzip');
        res.setHeader('Vary','Accept-Encoding');
      } catch { /* A local Godot export may only contain the original binary. */ }
    }
    body ??= await readFile(root+path);
    res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store','Content-Length':body.length}).end(body);
  } catch { res.writeHead(404).end(); }
});
// Keep the same origin for browser saves across launches.
const open=process.platform==='win32' && process.argv.includes('--open');
server.on('error',async error=>{
  if(error.code==='EADDRINUSE' && open){
    const url='http://127.0.0.1:'+port+'/';
    try {
      const page=await fetch(url+'api/version',{redirect:'error',signal:AbortSignal.timeout(2000)});
      if(page.ok && await page.text()==='typhu-p3-db'){
        spawn('explorer.exe',[url]);
        return;
      }
    } catch { /* Show the original listen error below. */ }
  }
  if(error.code==='EADDRINUSE') console.error('Cong dang ban. Dong may chu cu hoac mo Choi-LAN.cmd.');
  console.error(error.message);
  process.exitCode=1;
});
const host=process.env.TYPHU_HOST || '127.0.0.1';
server.listen(port,host,()=>{
  if(dbFile!==':memory:') mkdirSync(dirname(dbFile),{recursive:true});
  api=createRoomApi(new Rooms(dbFile),process.env.TYPHU_ALLOWED_ORIGIN).api;
  const url='http://127.0.0.1:'+server.address().port+'/';
  console.log(url);
  if(host==='0.0.0.0') for(const nic of Object.values(networkInterfaces()).flat()){
    if(nic.family==='IPv4'&&!nic.internal) console.log('LAN: http://'+nic.address+':'+server.address().port+'/');
  }
  if(open) spawn('explorer.exe',[url]);
});
