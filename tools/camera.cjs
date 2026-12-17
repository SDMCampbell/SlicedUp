// Run with node tools/camera.cjs from the project root. The same drag must
// produce the same world-space cut regardless of zoom, roll or impact.
const {chromium}=require('playwright')
const assert=require('node:assert/strict'),path=require('node:path')
const url=require('node:url').pathToFileURL(path.resolve(process.argv[2]||'Kiru.html')).href

async function verify(browser,width,height,deviceScaleFactor){
 const phone=width<600,errors=[]
 const p=await browser.newPage({viewport:{width,height},deviceScaleFactor,hasTouch:phone,isMobile:phone})
 p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>{
  window.requestAnimationFrame=()=>0
  window.tick=n=>{for(let j=0;j<n;j++)advance(1/60);render()}
  window.project=([x,y])=>{
   const u=x+offsetX-cam.x,v=y-cam.y,s=scale*cam.z
   return [viewW*(.5+ratio*(cam.kickX+s*(u*cos(cam.r)-v*sin(cam.r)))/canvas.width),
    viewH*(.5+ratio*(cam.kickY+s*(v*cos(cam.r)+u*sin(cam.r)))/canvas.height)]
  }
 })
 await p.goto(url)
 await p.evaluate(()=>{if(typeof startMode==='function')startMode('omnislash')})
 const cdp=await p.context().newCDPSession(p)
 const touch=(type,xy)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:xy?[{x:xy[0],y:xy[1]}]:[]})
 await p.evaluate(()=>{reset(0);tick(30)})
 let drift=0
 async function swipe(pair,frames=16,frozen=false){
  const [a,b]=await p.evaluate(pair=>pair.map(v=>project(localPoint(v)).map(Math.round)),pair)
  if(phone){await touch('Start',a);await touch('Move',b)}
  else{await p.mouse.move(...a);await p.mouse.down();await p.mouse.move(...b)}
  const result=await p.evaluate(([a,b,frames,frozen])=>{
   const z=cam.z,start=[...aim.a],end=[...aim.b]
   const time=sceneTime,remaining=autoAt-now
   let maxDrift=0
   for(let i=0;i<frames;i++){
    tick(1)
    maxDrift=max(maxDrift,dist(project(aim.a),a),dist(project(aim.b),b))
   }
   if(frozen){
    tick(270)
    if(sceneTime!==time||abs(autoAt-now-remaining)>.0001||!aim)throw Error('World or deadline advanced during held aim')
    maxDrift=max(maxDrift,dist(project(aim.a),a),dist(project(aim.b),b))
   }
   return {start,end,maxDrift,zoom:cam.z/z}
  },[a,b,frames,frozen])
  drift=Math.max(drift,result.maxDrift)
  assert(result.maxDrift<.02,'Reticle moved '+result.maxDrift+' px')
  if(frames>=16)assert(result.zoom>1.03&&result.zoom<1.06,'Aim zoom '+result.zoom)
  if(phone)await touch('End')
  else await p.mouse.up()
  assert(await p.evaluate(({start,end})=>{
   const l=cuts.at(-1)
   return !aim&&l.releasedAt===now&&l.time===sceneTime&&abs(l.side(start))<.01&&abs(l.side(end))<.01
  },result),'Cut moved during zoom')
  return p.evaluate(()=>{tick(6);return hypot(cam.kickX||0,cam.kickY||0)})
 }
 // First press catches a footstep. Second press catches a camera impulse.
 const kick=await swipe([[-150,52],[150,52]])
 assert(kick>2&&kick<=(phone?4:7))
 await swipe([[145,-86],[-145,-58]])
 assert(await p.evaluate(()=>{tick(13);return cuts.length===2&&!cam.kickX&&!cam.kickY}))
 // A stopped scene must still respond to a fresh press.
 await p.evaluate(()=>tick(52))
 await swipe([[-120,-104],[115,87]],16,true)
 // Release before the first new frame, then during the first frame of zoom.
 await swipe([[-110,113],[110,-125]],0)
 await swipe([[-110,-40],[105,36]],1)
 assert(await p.evaluate(()=>cuts.length===5))
 await p.keyboard.press('r')
 await p.evaluate(()=>tick(90))
 await p.keyboard.press('f')
 await p.keyboard.press('ArrowDown')
 const line=await p.evaluate(()=>{
  const z=cam.z,points=JSON.stringify([aim.a,aim.b])
  tick(15)
  if(cam.z<=z||JSON.stringify([aim.a,aim.b])!==points)throw Error('Keyboard aim drift')
  return points
 })
 await p.keyboard.press('Enter')
 assert.equal(await p.evaluate(()=>JSON.stringify(cuts[0].gesture)),line)
 assert(await p.evaluate(()=>{
  reset(0,true)
  for(let j=0;j<120;j++)advance(1/60)
  render()
  return cuts.length===1&&JSON.stringify(cuts[0].gesture)===JSON.stringify(demoMoves[0])
 }))
 assert.deepEqual(errors,[])
 console.log({width,height,kick,drift})
 await p.close()
}

;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{
  await verify(b,1281,801,1.25)
  await verify(b,390,844,2)
 }finally{await b.close()}
})()
