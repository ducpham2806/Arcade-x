const fs=require("node:fs"),assert=require("node:assert/strict");
const {JSDOM,VirtualConsole}=require(process.env.SKY_JSDOM||"jsdom");
const errors=[];
const vc=new VirtualConsole();vc.on("jsdomError",err=>errors.push(err));
const dom=new JSDOM(fs.readFileSync(process.argv[2],"utf8"),{url:"https://offline.arcadex.test/",runScripts:"dangerously",pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){
 w.localStorage.setItem("arcadex.sky-artillery.reduce-motion","true");
}});
try{
 const w=dom.window,d=w.document,id=s=>d.getElementById(s);
 const choose=s=>{id(s).focus();id(s).click();};
 const step=(type,stamp)=>{
  const e=new w.KeyboardEvent(type,{key:" ",code:"Space",bubbles:true,cancelable:true});
  Object.defineProperty(e,"timeStamp",{value:stamp});return d.activeElement.dispatchEvent(e);
 };
 assert.equal(id("mode-practice").getAttribute("aria-pressed"),"true");
 choose("mode-local");assert.equal(d.activeElement,id("arena"));
 assert.equal(step("keydown",100),false);
 assert.equal(id("charge-track").dataset.active,"true");
 assert.equal(step("keyup",900),false);
 assert.match(id("turn-label").textContent,/LƯỢT 2 · ĐỘI MÂY/);
 choose("mode-practice");assert.equal(d.activeElement,id("arena"));
 id("angle").focus();assert.equal(step("keydown",1200),true);
 assert.equal(step("keyup",1900),true);assert.equal(id("charge-track").dataset.active,"false");
 assert.match(id("turn-label").textContent,/LẦN BẮN 1/);
 assert.equal(errors.length,0,errors.map(e=>e.message).join("\n"));
 console.log("PASS inline actual focus, one 1v1 shot through Space, reverse focus, native slider Space untouched");
}finally{dom.window.close();}
