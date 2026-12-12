import {readFileSync,readdirSync,writeFileSync,lstatSync} from 'node:fs';
import {resolve,relative,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {Script} from 'node:vm';
function buildSkyShell(inDir){
const root=resolve(inDir);
const get=(p)=>{let k=resolve(root,p);if(!k.startsWith(root+sep)||!lstatSync(k).isFile())throw Error('not a source file '+p);return readFileSync(k)};
const table={};
function walk(path){
 for(const n of readdirSync(path).sort()){
  const p=resolve(path,n),f=lstatSync(p);if(f.isDirectory())walk(p);
  else if(f.isFile()&&/\.png$/.test(n)){
   const key=relative(resolve(root,'pixel'),p).split(sep).join('/'),b=get('pixel/'+key);
   if(!b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))throw Error('non-PNG signature '+key);
   table[key]='data:image/png;base64,'+b.toString('base64');
  }else if(!f.isFile()||!n.endsWith('.json'))throw Error('non-raster pixel input '+n);
 }
}
walk(resolve(root,'pixel'));
const replace=(data)=>data.replace(/(?:\.\/)?pixel\/([a-z0-9][a-z0-9./-]*\.png)/gi,(s,k)=>{if(!Object.hasOwn(table,k))throw Error('missing PNG '+k);return table[k]});
const once=(text,re,fn)=>{if([...text.matchAll(re)].length!==1)throw Error('expected one match '+re);return text.replace(re,fn)};
let h=replace(get('index.html').toString('utf8')), css=replace(get('style.css').toString('utf8'));
h=once(h,/<link\s+rel="stylesheet"\s+href="\.\/style\.css"\s*\/?>/g,()=>'<style>\n'+css+'\n</style>');
h=once(h,/<script\s+type="module"\s+src="\.\/ui\.mjs"\s*>\s*<\/script>/g,()=>'');
return {h,table,get,once};
}

export async function buildSkyLauncherHtml(inDir){
  const {build} = await import('esbuild');
  const {h,table,once} = buildSkyShell(inDir);
  const result = await build({
    entryPoints: [resolve(inDir,'online-ui.mjs')],
    write: false, bundle: true, format: 'iife', target: 'es2022',
    define: { 'globalThis.SKY_PUBLIC_API': JSON.stringify('https://arcadex-sky-online.onrender.com/api/sky') },
    banner: {js: 'globalThis.SKY_RASTER_ASSETS=Object.freeze('+JSON.stringify(table)+');'},
  });
  const code = result.outputFiles[0].text;
  if (/<\/script/i.test(code)) throw Error('Unsafe inline script');
  return once(h,/<\/body>/gi,()=>'<script>\n'+code+'\n</script>\n</body>');
}

export function buildSkyOfflineHtml(inDir){
let {h,table,get,once}=buildSkyShell(inDir);
const engine=get('engine.mjs').toString('utf8').replace(/^export (?=(?:const|function)\b)/gm,'');
const room=once(get('room.mjs').toString('utf8'),/^import\s+\{[^}]+\}\s+from\s+['"]\.\/engine\.mjs['"];?\s*$/gm,()=>'').replace(/^export (?=function\b)/gm,'');
const training=once(get('training.mjs').toString('utf8'),/^import\s+\{[^}]+\}\s+from\s+['"]\.\/engine\.mjs['"];?\s*$/gm,()=>'').replace(/^export (?=(?:const|function)\b)/gm,'');
const uiWithRoom=once(get('ui.mjs').toString('utf8'),/^import\s+\{[^}]+\}\s+from\s+['"]\.\/engine\.mjs['"];?\s*$/gm,()=>'');
const uiWithTraining=once(uiWithRoom,/^import\s+\{ mountLocalRoom \}\s+from\s+['"]\.\/room\.mjs['"];?\s*$/gm,()=>'');
const ui=once(uiWithTraining,/^import\s+\{[^}]+\}\s+from\s+['"]\.\/training\.mjs['"];?\s*$/gm,()=>'').replace(/^export (?=function\b)/gm,'');
const code='(()=>{"use strict";\nglobalThis.SKY_RASTER_ASSETS=Object.freeze('+JSON.stringify(table)+');\n'+engine+'\n'+room+'\n'+training+'\n'+ui+'\n})();';
if(/<\/script/i.test(code)||/^\s*(?:import|export)\s/m.test(code)||/\b(?:import\s*\(|fetch\s*\(|XMLHttpRequest\b|WebSocket\b)/.test(code))throw Error('unresolved script or network dependency');
if(/<(?:svg|use)\b|\.svg\b/i.test(h+code))throw Error('SVG resource detected');
for(const p of h.matchAll(/\b(?:src|href)\s*=\s*["']([^"']+)["']|\burl\(\s*["']?([^"'\s)]+)/gi)){
 let u=p[1]??p[2];if(!/^(?:#|data:image\/png;base64,)/i.test(u))throw Error('unresolved HTML asset '+u);
}
new Script(code);
h=once(h,/<\/body>/gi,()=>'<script>\n'+code+'\n</script>\n</body>');
return { html:h, pngCount:Object.keys(table).length };
}

if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
 const [inDir,outFile]=process.argv.slice(2);
 if(!inDir||!outFile)throw Error('Usage: node build-pixel-offline.mjs PREVIEW OUTPUT');
 const root=resolve(inDir),dest=resolve(outFile);
 if(dest===root||dest.startsWith(root+sep))throw Error('Do not write generated HTML into preview source');
 const { html,pngCount }=buildSkyOfflineHtml(root);
 writeFileSync(dest,html);
 console.log('PASS',pngCount,'embedded PNGs,',Buffer.byteLength(html),'bytes; no external resource or SVG');
}
