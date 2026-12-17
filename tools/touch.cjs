const {chromium}=require("playwright"),assert=require("node:assert/strict"),path=require("node:path")
;(async()=>{
 const b=await chromium.launch({channel:"chrome",headless:true})
 try{
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 const errors=[];p.on("pageerror",e=>errors.push(e.message))
 await p.goto(require("url").pathToFileURL(path.resolve("Kiru.html")).href)
 await p.tap("#omnislash")
 const session=await p.context().newCDPSession(p)
 async function swipe(x1,y1,x2,y2){
  for(let [type,touchPoints] of [["touchStart",[{x:x1,y:y1}]],["touchMove",[{x:x2,y:y2}]],["touchEnd",[]]]){
   await session.send("Input.dispatchTouchEvent",{type,touchPoints})
  }
 }
 await p.waitForTimeout(1540)
 await swipe(53,407,293,407)
 console.log(await p.locator("#prompt").innerText())
 assert(await p.evaluate(()=>broken.some(Boolean)))
 await p.tap("#finish")
 assert(await p.evaluate(()=>mode==='return'))
 await p.waitForSelector("dialog[open]",{timeout:6500})
 console.log(await p.locator("h1").innerText())
 await p.tap("dialog .solid")
 await p.waitForTimeout(1650)
 await swipe(66,361,291,371)
 console.log(await p.evaluate(()=>[carve.regions[0].state,broken]))
 assert(await p.evaluate(()=>cuts.length===1&&carve.regions[0].state==='open'&&!broken[0]))
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})()
