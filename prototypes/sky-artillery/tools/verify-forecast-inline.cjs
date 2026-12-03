const fs=require("node:fs"),assert=require("node:assert/strict");
const {JSDOM,VirtualConsole}=require(process.env.SKY_JSDOM||"jsdom");
const errors=[],vc=new VirtualConsole();
vc.on("jsdomError",err=>errors.push(err));
const dom=new JSDOM(fs.readFileSync(process.argv[2],"utf8"),{url:"file:///offline.html",runScripts:"dangerously",virtualConsole:vc});
try{
 const w=dom.window,d=w.document,id=s=>d.getElementById(s);
 const arena=id("arena"),readout=id("forecast-reader");
 assert.match(arena.getAttribute("aria-describedby"),/forecast-reader/);
 assert.equal(readout.textContent,"Dự kiến phát tiếp: Trúng bia. Bỏ cả gió ngang và cột khí: Đạn chạm sàn.");
 const angle=id("angle");angle.value="44";angle.dispatchEvent(new w.Event("input",{bubbles:true}));
 id("fire").click();
 const lesson=id("lesson-select");lesson.value="column";lesson.dispatchEvent(new w.Event("change",{bubbles:true}));
 assert.equal(readout.textContent,"Dự kiến phát tiếp: Đạn ra ngoài sân. Bỏ riêng cột khí, cùng gió ngang: Trúng bia.");
 assert.match(id("recap-detail").textContent,/lặng/);
 id("mode-local").click();
 assert.equal(readout.hidden,true);assert.equal(readout.textContent,"");
 assert.equal(arena.getAttribute("aria-describedby"),"turn-label wind-label wind-forecast charge-help");
 assert.equal(id("wind-forecast").textContent,"Gió vòng sau: → phải 2");
 assert.equal(arena.querySelector("[data-aim-path=local]").getAttribute("points").split(" ").length,13);
 assert.equal(errors.length,0,errors.map(e=>e.message).join("; "));
 console.log("PASS inline accessible forecast, same-wind comparator, exact 1v1 short preview, zero DOM errors");
}finally{dom.window.close();}
