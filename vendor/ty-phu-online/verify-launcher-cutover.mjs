import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
const modern='https://www.arcadex.space', old='https://arcade-x.netlify.app', other='https://unlisted.example';
const temp=await mkdtemp(join(tmpdir(),'typhu-cors-'));
const child=spawn(process.execPath,['scripts/serve.mjs'],{env:{...process.env,PORT:'0',TYPHU_DB:join(temp,'rooms.sqlite'),TYPHU_HOST:'127.0.0.1',TYPHU_ALLOWED_ORIGIN:modern+', '+old},stdio:['ignore','pipe','inherit']});
try {
 const s=String((await once(child.stdout,'data'))[0]); const endpoint=s.match(/http:\/\/127\.0\.0\.1:\d+/)?.[0]+'/api/room'; assert.match(endpoint,/^http/);
 for (const origin of [modern,old]) { const r=await fetch(endpoint,{method:'OPTIONS',headers:{Origin:origin,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type'}});assert.equal(r.status,204);assert.equal(r.headers.get('access-control-allow-origin'),origin);assert.equal(r.headers.get('vary'),'Origin'); }
 const post=async(origin,data)=>{const r=await fetch(endpoint,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(data)});return [r,await r.json()]};
 const [denied, reason]=await post(other,{op:'create'});assert.equal(denied.status,400);assert.equal(reason.error,'BAD_ORIGIN');assert.equal(denied.headers.get('access-control-allow-origin'),null);
 const [cr,a]=await post(modern,{op:'create'});assert.equal(cr.status,200);assert.equal(a.seat,0);assert.ok(a.token);
 const [jr,b]=await post(modern,{op:'join',code:a.code});assert.equal(jr.status,200);assert.equal(b.seat,1);assert.notEqual(a.token,b.token);
 const [sr,start]=await post(modern,{op:'start',code:a.code,token:a.token,bots:0});assert.equal(sr.status,200);assert.ok(start.state);
 const [rr,back]=await post(modern,{op:'sync',code:a.code,token:b.token});assert.equal(rr.status,200);assert.equal(back.seat,1);assert.equal(back.state.revision,start.state.revision);
 const [lr,legacy]=await post(old,{op:'sync',code:a.code,token:b.token});assert.equal(lr.status,200);assert.equal(legacy.seat,1);
 console.log('PASS: both exact origins, unlisted denied, create/join/start/reconnect, legacy still connects');
} finally {child.kill(); await once(child,'exit'); await rm(temp,{recursive:true,force:true});}
