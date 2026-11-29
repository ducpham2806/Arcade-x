const assert=require('node:assert/strict');
const fs=require('node:fs');
const {createHash}=require('node:crypto');
const {JSDOM,VirtualConsole}=require(process.env.SKY_JSDOM||'jsdom');
const html=fs.readFileSync(process.argv[2],'utf8');
const errors=[];
const consolePipe=new VirtualConsole();
consolePipe.on('jsdomError',e=>errors.push(e));
const dom=new JSDOM(html,{
 url:'file:///local/Choi-Thu.html',runScripts:'dangerously',
 virtualConsole:consolePipe,beforeParse(w){w.matchMedia=()=>({matches:true});}
});
try {
 const {document:d,Event}=dom.window;
 const id=n=>d.getElementById(n), trace=n=>d.querySelector(`[data-aim-path="${n}"]`);
 assert.ok(id('path-history').hidden);
 const lesson=id('lesson-select');
 lesson.value='column';lesson.dispatchEvent(new Event('change',{bubbles:true}));
 const angle=id('angle');
 angle.value='44';angle.dispatchEvent(new Event('input',{bubbles:true}));
 const initial=trace('practice').getAttribute('points');
 id('fire').click();
 assert.equal(trace('flight'),null);assert.equal(trace('past'),null);
 assert.match(id('wind-label').textContent,/phải 2/);
 const current=trace('practice').getAttribute('points');
 const neutral=trace('no-column').getAttribute('points');
 assert.notEqual(initial,current);
 id('path-history-toggle').click();
 assert.equal(trace('past').getAttribute('points'),initial);
 assert.notEqual(trace('past').getAttribute('points'),current);
 assert.equal(trace('practice').getAttribute('points'),current);
 assert.equal(trace('no-column').getAttribute('points'),neutral);
 assert.match(id('path-history-wind').textContent,/Gió lúc bắn: lặng/);
 assert.match(id('turn-label').textContent,/LẦN BẮN 2/);
 id('mode-local').click();
 id('fire').click();
 assert.ok(id('path-history').hidden);
 assert.ok(trace('flight'));assert.equal(trace('past'),null);
 assert.equal(trace('local').getAttribute('points').split(' ').length,13);
 assert.equal(errors.length,0,errors.map(e=>e.message).join('; '));
 assert.equal(new Set(html.match(/data:image\/png;base64,[a-z0-9+/=]+/gi)).size,33);
 assert.equal(/<svg\b/i.test(html),false);
 console.log('PASS inline history position, live/old wind split, same-wind comparison, frozen 1v1 and 33 unique PNGs');
 console.log(`SHA256 ${createHash('sha256').update(html).digest('hex')}`);
}finally{dom.window.close();}
