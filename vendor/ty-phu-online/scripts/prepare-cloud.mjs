// Package the Godot export once. Build the browser engine from the current commit.
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { gzipSync, gunzipSync } from 'node:zlib';

const files=['board.wasm','board.js','board.pck','board.audio.worklet.js',
  'board.audio.position.worklet.js','board.png','board.icon.png','board.apple-touch-icon.png','config.js'];
const pack=process.argv.includes('--pack');
if(pack) mkdirSync('runtime',{recursive:true});
mkdirSync('web-build/engine',{recursive:true});
for(const name of files){
  const target='web-build/'+name;
  const archive='runtime/'+name+'.gz';
  if(pack) writeFileSync(archive,gzipSync(readFileSync(target),{level:9}));
  const compressed=readFileSync(archive);
  if(!pack) writeFileSync(target,gunzipSync(compressed));
  if(name==='board.wasm') writeFileSync(target+'.gz',compressed);
}
if(!pack){
  cpSync('web','web-build',{recursive:true});
  for(const name of ['board','game','policy','choices','session']){
    const source=readFileSync('src/'+name+'.ts','utf8');
    const js=stripTypeScriptTypes(source).replaceAll(".ts'",".js'");
    writeFileSync('web-build/engine/'+name+'.js',js);
  }
  await import('../web-build/engine/session.js');
}
