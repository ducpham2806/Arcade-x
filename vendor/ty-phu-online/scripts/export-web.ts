import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const target = 'web-build';
mkdirSync(target, {recursive:true});
for (const args of [['--editor','--import'], ['--export-release','Web','../web-build/board.html']]) {
  const result = spawnSync(process.env.GODOT_BIN ?? 'godot', ['--headless','--path','godot',...args], {encoding:'utf8'});
  if (result.status !== 0 || /SCRIPT ERROR|Parse Error|^ERROR:/m.test(result.stderr)) {
    console.error(result.error ?? result.stdout, result.stderr);
    process.exit(1);
  }
}
const generated = readFileSync(target+'/board.html','utf8');
const config = generated.match(/const GODOT_CONFIG = (.+);/)?.[1];
if (!config || JSON.parse(config).executable !== 'board') throw new Error('Unexpected Godot shell');
writeFileSync(target+'/config.js','window.boardConfig='+config+';');
rmSync(target+'/board.html');
rmSync(target+'/board.wasm.gz',{force:true});
execFileSync(process.execPath,['scripts/prepare-cloud.mjs','--pack']);
execFileSync(process.execPath,['scripts/prepare-cloud.mjs']);
