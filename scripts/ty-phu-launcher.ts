import {execFileSync} from 'node:child_process';
import {createReadStream, readdirSync, readFileSync} from 'node:fs';
import path from 'node:path';
import type {Plugin, ViteDevServer} from 'vite';
import {createRoomApi} from '../vendor/ty-phu-online/scripts/api.mjs';

const root = path.resolve('vendor/ty-phu-online');
const web = path.join(root,'web-build');
const prefix = 'standalone/ty-phu-online/';
const types: Record<string,string> = {
  '.html':'text/html; charset=utf-8', '.js':'text/javascript', '.css':'text/css',
  '.png':'image/png', '.wasm':'application/wasm', '.pck':'application/octet-stream',
};

export function tyPhuLauncher(): Plugin {
  let built = false;
  function prepare() {
    if (!built) execFileSync(process.execPath,['scripts/prepare-cloud.mjs'],{cwd:root});
    built = true;
  }
  function install(server: ViteDevServer) {
    let api: ReturnType<typeof createRoomApi> | undefined;
    server.httpServer?.once('close',()=>api?.close());
    server.middlewares.use('/'+prefix, async (req,res,next)=>{
      const file = req.url!.split('?')[0].slice(1) || 'index.html';
      if (file==='api/version') return res.end('typhu-p3-db');
      if (file==='api/room') {
        const {Rooms} = await import('../vendor/ty-phu-online/scripts/rooms.ts');
        api ??= createRoomApi(new Rooms());
        return api.api(req,res);
      }
      const type = types[path.extname(file)];
      if (!type || !/^(engine\/)?[\w.-]+$/.test(file)) return res.writeHead(404).end();
      try {
        prepare();
        const gzip = file==='board.wasm' && /\bgzip\b/.test(req.headers['accept-encoding'] || '');
        if (gzip) res.setHeader('Content-Encoding','gzip');
        res.setHeader('Content-Type',type);
        createReadStream(path.join(web,file+(gzip?'.gz':''))).on('error',next).pipe(res);
      } catch (error) { next(error); }
    });
  }
  return {
    name:'ty-phu-launcher',
    config() {
      const html = readFileSync(path.join(root,'web/index.html'),'utf8')
        .replace('<head>', '<head><base href="/'+prefix+'">');
      return {define:{__TYPHU_BOARD_HTML__:JSON.stringify(html)}};
    },
    configureServer:install,
    generateBundle(){
      prepare();
      for (const file of readdirSync(web,{recursive:true,encoding:'utf8'})) {
        const name = file.replaceAll('\\','/');
        if (!types[path.extname(name)] || !/^(engine\/)?[\w.-]+$/.test(name)) continue;
        this.emitFile({type:'asset',fileName:prefix+name,source:readFileSync(path.join(web,file))});
      }
    },
  };
}
