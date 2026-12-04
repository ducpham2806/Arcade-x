import setTestMotion from "./tools/test-motion.cjs";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { test } from "node:test";
const { JSDOM } = await import(process.env.SKY_JSDOM ? pathToFileURL(process.env.SKY_JSDOM).href : "jsdom");
const offline = process.env.SKY_TERMINAL_GUIDE_HTML;
const html = await readFile(offline || new URL("index.html", import.meta.url), "utf8");
const terminal = "Đã hạ bia. Chọn Thử lại cùng điều kiện để tiếp tục luyện bắn.";
let seq = 0;

async function boot(reduced) {
  const dom = new JSDOM(html, {url:"http://localhost/offline.html",pretendToBeVisual:true,runScripts:"outside-only"});
  const w = dom.window, d = w.document;
  setTestMotion(w,reduced);
  const saved = {document:globalThis.document,matchMedia:globalThis.matchMedia,requestAnimationFrame:globalThis.requestAnimationFrame};
  let q = [], now = 0;
  const raf = cb => (q.push(cb),q.length);
  const mm = () => ({matches:reduced,addEventListener(){}});
  Object.assign(globalThis,{document:d,matchMedia:mm,requestAnimationFrame:raf});
  Object.assign(w,{matchMedia:mm,requestAnimationFrame:raf});
  const close = () => {w.close();Object.assign(globalThis,saved);};
  try {
    if (offline) w.eval([...d.scripts].at(-1).textContent);
    else await import(`./ui.mjs?terminalguide=${++seq}`);
  } catch (e) { close(); throw e; }
  const get = id => d.getElementById(id);
  const change = (id,value,type="input") => {get(id).value=String(value);get(id).dispatchEvent(new w.Event(type,{bubbles:true}));};
  const frame = delta => {now+=delta; const current=q; q=[]; for(const cb of current) cb(now);};
  const hp = () => [...d.querySelectorAll("[data-hp]")].map(n=>n.textContent);
  return {get,change,frame,hp,close,tip:()=>get("mode-tip").textContent,click:id=>get(id).click()};
}

for (const [lesson,reduced] of [["free",true],["column",true],["aim",false]]) {
  test(`practice ${lesson} shows restart only after actual terminal shot`, async () => {
    const s = await boot(reduced);
    try {
      s.change("lesson-select",lesson,"change");
      const ready=s.tip();
      assert.notEqual(ready,terminal);
      for (const [i,power] of [92,92,95].entries()) {
        s.change("angle",15);s.change("power",power);
        s.click("fire");
        if (!reduced) {
          assert.notEqual(s.tip(),terminal);
          assert.equal(s.get("arena").dataset.forecast,"none");
          s.frame(20);s.frame(721);
        }
        assert.deepEqual(s.hp(),["100/100",`${Math.max(0,100-34*(i+1))}/100`]);
        if (i < 2) assert.notEqual(s.tip(),terminal);
      }
      assert.equal(s.get("arena").dataset.forecast,"none");
      assert.equal(s.get("forecast-reader").hidden,true);
      assert.equal((s.get("fire").getAttribute("aria-disabled")==="true"),true);
      assert.equal(s.tip(),terminal);
      s.click("restart");
      assert.equal(s.tip(),ready);
      assert.equal(s.get("arena").dataset.forecast,"full");
      assert.deepEqual(s.hp(),["100/100","100/100"]);
      assert.equal((s.get("fire").getAttribute("aria-disabled")==="true"),false);
    } finally {s.close();}
  });
}
test("local mode keeps its own pass-device guide",async()=>{
  const s=await boot(true);
  try {
    s.click("mode-local");
    assert.match(s.tip(),/^Chuyền máy/);
    s.click("fire");
    assert.match(s.tip(),/^Chuyền máy/);
    assert.notEqual(s.tip(),terminal);
  } finally {s.close();}
});
