// Exercise the actual input handlers with a controlled frame clock.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const href=f=>require('node:url').pathToFileURL(require('node:path').resolve(f)).href
async function run(browser,phone){
 const viewport=phone?{width:390,height:844}:{width:1280,height:800}
 const p=await browser.newPage({viewport,hasTouch:phone,isMobile:phone,deviceScaleFactor:phone?2:1})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>{
  const raf=requestAnimationFrame
  window.requestAnimationFrame=fn=>fn.name==='frame'?0:raf.call(window,fn)
  window.tick=n=>{for(let i=0;i<n;i++)advance(1/60);render()}
  window.project=([x,y])=>{
   const u=x+offsetX-cam.x,v=y-cam.y,s=scale*cam.z
   return [viewW*(.5+ratio*((cam.kickX||0)+s*(u*cos(cam.r)-v*sin(cam.r)))/canvas.width),
    viewH*(.5+ratio*((cam.kickY||0)+s*(v*cos(cam.r)+u*sin(cam.r)))/canvas.height)]
  }
 })
 await p.addInitScript(require('./fight-setup.cjs'))
 await p.goto(href(phone?'index.html':'Kiru.html'))
 const cdp=await p.context().newCDPSession(p)
 const tap=locator=>phone?locator.tap():locator.click()
 const touch=(type,xy)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:xy?[{x:xy[0],y:xy[1]}]:[]})
 const down=async xy=>{
  if(phone)await touch('Start',xy)
  else{await p.mouse.move(...xy);await p.mouse.down()}
 }
 const up=()=>phone?touch('End'):p.mouse.up()
 const press=k=>p.keyboard.press(k)
 const tick=n=>p.evaluate(n=>tick(n),n)
 const back=async()=>{
  if(!await p.locator('dialog[open]').isVisible())await press('Escape')
  await tap(p.getByRole('button',{name:'Main menu'}))
  assert(await p.locator('#menu').isVisible())
 }
 assert.deepEqual(await p.locator('#modes>button').evaluateAll(items=>items.map(b=>b.id)),['through','omnislash'])
 const name='through'
 assert(await p.locator('main').isHidden())
 await tap(p.locator('#'+name))
 assert.equal(await p.evaluate(()=>style),name)
 await tick(100)
 // A held pointer can be moved. Its press point must never become the origin.
 const [start,wrong,tip]=await p.evaluate(()=>[originPoint(),project(localPoint([0,0])),project(localPoint([-82,65]))])
 await down(wrong)
 await tick(2)
 if(phone)await touch('Move',tip)
 else await p.mouse.move(...tip)
 await tick(16)
 assert(await p.evaluate(tip=>dist(project(aim.b),tip)<1&&dist(aim.a,originPoint())<.001,tip))
 await up()
 assert(await p.evaluate(start=>cuts.length===1&&dist(start,cuts[0].a)<.001&&
  abs(cuts[0].side(cuts[0].gesture[1]))<.001,start))
 await tick(57)
 await press('z')
 assert(await p.evaluate(start=>!cuts.length&&dist(start,originPoint())<.001,start))
 await press('r');await tick(90);await press('f');await press('ArrowUp')
 assert(await p.evaluate(()=>aim.keyboard&&dist(aim.a,originPoint())<.001))
 await press('Enter')
 assert.equal(await p.evaluate(()=>cuts.length),1)
 await tick(51)
 const stopped=await p.evaluate(()=>[sceneTime,counterAge(),cam.z])
 await down(await p.evaluate(()=>project(localPoint([0,-60]))))
 await tick(255)
 assert(await p.evaluate(([t,d,z])=>sceneTime===t&&abs(counterAge()-d)<.001&&cam.z>1.03*z,stopped))
 await up()
 for(let n=0;n<6;n++){
  const sweep=await p.evaluate(n=>{
   for(const frame of [1,32,53,74,99,178]){
    reset(n);tick(frame);focus()
    const a=originPoint()
    for(let j=0;j<240;j++){
     const angle=j*TAU/240,l=aimedLine(a,[415*cos(angle),-340+345*sin(angle)])
     if(!l)continue
     for(let t=l.half;t<=l.half+720;t++)if(solid(l.pos(t)))return {n,frame,j}
    }
   }
   return null
  },n)
  assert.equal(sweep,null,'Obstructed landing '+JSON.stringify(sweep))
  // Demos solve the same frozen state as the player, including phone framing.
  const ready=await p.evaluate(n=>{
   reset(n,true)
   for(let i=0;i<550&&mode!=='return';i++)advance(1/30)
   return mode==='return'&&carve.ready&&cuts.length<=par()&&bestRun(n)===0
  },n)
  assert(ready,name+' demo '+n)
  const count=await p.evaluate(n=>{
   reset(n);tick(95);enterHarvest()
   window.route=aimedDemo()
   return route.length
  },n)
  for(let i=0;i<count;i++){
   const [xy,at]=await p.evaluate(i=>[project(route[i][1]).map(Math.round),originPoint()],i)
   assert(xy[0]>=0&&xy[0]<viewport.width&&xy[1]>=0&&xy[1]<viewport.height,name+' offscreen '+n+' '+i)
   await down(xy)
   if(i===0)await tick(14)
   const marker=await p.evaluate(()=>aimedLine(aim.a,aim.b)?.b)
   assert(marker,'missing landing marker')
   await up()
   const check=await p.evaluate(([i,at,marker])=>{
    const l=cuts.at(-1)
    if(!l||cuts.length!==i+1)return 'missing cut'
    if(dist(l.a,at)>.001||i&&dist(l.a,cuts[i-1].b)>.001)return 'wrong origin'
    if(dist(l.b,marker)>.01)return 'missed marker'
    const target=l.gesture[1]
    if(abs(l.side(target))>.001||dist(l.a,l.b)<=dist(l.a,target))return 'stopped before exit'
    if(solid(l.b))return 'landed inside'
    for(let t=l.half+1;t<=l.half+900;t++)if(solid(l.pos(t)))return 'stopped before far edge'
    tick(48)
    if(dist(l.b,originPoint())>.001)return 'pose drift'
    if(broken.some(Boolean))return 'damaged'
    return 'ok'
   },[i,at,marker])
   assert.equal(check,'ok',name+' '+n+' #'+i+' '+check)
  }
  const states=await p.evaluate(()=>carve.regions.map(q=>q.state))
  assert(states.every(s=>s==='free'),name+' '+n+' '+states)
  await tick(410)
  assert(await p.evaluate(()=>mode==='done'&&result&&bestRun(stage)>0&&cutouts.length===organs.length))
  if(!n){
   const grade=await p.locator('#summary').innerText()
   await tap(p.getByText('Replay',{exact:true}))
   await tick(930)
   assert.equal(await p.locator('#summary').innerText(),grade)
  }
 }
 await back()
 console.log(viewport.width,name,'six pointer routes, demos, replay, timer, keyboard, undo passed')
 await tap(p.locator('#omnislash'))
 assert.equal(await p.evaluate(()=>freeAngle()&&!bestRun(0)),true)
 await back()
 await press('Enter')
 assert.equal(await p.evaluate(()=>style),'through')
 const issues=await p.evaluate(()=>{
  reset(0);tick(100);focus()
  const problems=[],at=(x,y)=>localPoint([x,y])
  const a=at(310,0),exit=farPoint(a,at(0,0))
  if(aimedLine(a,at(360,0))||aimedLine(a,a))problems.push('backward slash')
  for(const x of [270,0,-380]){
   const l=aimedLine(a,at(x,0))
   if(!l||dist(l.b,exit)>.001||!touches(l,targets[0]))problems.push('distance changed angle or reach')
  }
  enterHarvest()
  const path=aimedDemo().slice(0,3)
  for(const [,target] of path){strike(at(0,0),target);tick(2)}
  tick(18)
  if(cuts.length!==3||cuts.some((l,i)=>dist(l.a,path[i][0])>.001||abs(l.side(path[i][1]))>.001))problems.push('rapid slash')
  tick(250)
  if(mode!=='return')problems.push('timeout')
  return problems
 })
 assert.deepEqual(issues,[])
 assert.deepEqual(errors,[])
 await p.close()
}
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{for(const phone of [false,true])await run(browser,phone)}
 finally{await browser.close()}
})()
