// Sample reproducible poses in a real browser, independently of host refresh rate.
const {chromium}=require('playwright')
const assert=require('node:assert/strict'),path=require('node:path')
const url=f=>require('node:url').pathToFileURL(path.resolve(f)).href

async function verify(browser,width,height){
 const p=await browser.newPage({viewport:{width,height},hasTouch:width<600})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.addInitScript(()=>{
  window.requestAnimationFrame=()=>0
  window.tick=(frames,hz=60)=>{
   for(let j=0;j<frames;j++)advance(1/hz)
   render()
  }
 })
 async function crossing(f){
  await p.goto(url(f))
  if(f==='Kiru.html')await p.evaluate(()=>startMode('omnislash'))
  return p.evaluate(()=>{
   const samples=[]
   // World-space swipes isolate the movement curve from the new alien poses.
   for(const pair of [[[-185,-260],[185,-260]],[[140,-400],[-140,-400]],[[70,-475],[70,-195]]]){
    reset(0);tick(96);focus()
    const [a,b]=pair
    aim={a,b};tick(24);aim=null;strike(a,b)
    // Match the full 122 ms dash. New choreography begins after this point.
    for(let j=1;j<=30;j++){
     advance(.122/30)
     samples.push([hero.x,hero.y,!!cuts[0].fired].map(n=>typeof n==='number'?+n.toFixed(5):n))
    }
   }
   return samples
  })
 }
 const before=await crossing('versions/v36/index.html')
 const after=await crossing('Kiru.html')
 assert.deepEqual(after,before,'v36 movement and contact must match during the crossing')
 await p.keyboard.press('r')
 await p.evaluate(()=>tick(96))
 await p.mouse.move(width/2,height/2)
 await p.mouse.down()
 assert(await p.evaluate(()=>{tick(18);return hero.sheath===1&&!cuts.length&&mode==='focus'}))
 await p.mouse.up()
 assert(await p.evaluate(()=>{tick(1);return mode==='live'}))
 await p.keyboard.press('f')
 assert(await p.evaluate(()=>{tick(21);return hero.sheath===1&&aim.keyboard}))
 await p.keyboard.press('Enter')
 assert(await p.evaluate(()=>{tick(6);return cuts[0].fired&&hero.sheath>=.8&&hero.sheath<1}))
 await p.keyboard.press('z')
 assert(await p.evaluate(()=>{tick(1);return !cuts.length&&hero.sheath===1}))
 const checks=await p.evaluate(()=>{
  function check(ok,msg){if(!ok)throw Error(msg)}
  // Distinguish an animation change from a change to the gameplay texture.
  const reduced=surface(150,122).getContext('2d',{willReadFrequently:true})
  function pixels(buf){
   reduced.clearRect(0,0,150,122);reduced.drawImage(buf,0,0,150,122)
   return reduced.getImageData(0,0,150,122).data
  }
  for(let i=0;i<levels.length;i++){
   reset(i);tick(96);focus()
   const original=pixels(alien),mask=silhouette,anchors=JSON.stringify({organs,targets,rig})
   strike(...examples[i][0].map(localPoint))
   tick(Math.round((dash.hit+.09)*60))
   const thisFrame=pixels(alien)
   check(original.every((v,j)=>v===thisFrame[j]),'Changed texture '+i)
   const pose=pixels(recoilLayer)
   check(original.some((v,j)=>abs(v-pose[j])>40),'Missing recoil '+i)
   check(mask===silhouette&&anchors===JSON.stringify({organs,targets,rig}),'Moving extraction surface '+i)
   tick(35)
   check(anchors===JSON.stringify({organs,targets,rig}),'Leaked pose '+i)
  }
  // The scene clock and suspended hero stop while the alien keeps moving.
  for(let stage=0;stage<5;stage++){
   reset(stage);tick(96);focus()
   const pair=[[-170,45],[170,45]]
   strike(...pair.map(localPoint))
   const l=cuts[0]
   tick(54)
   const image=canvas.toDataURL(),clock=sceneTime,left=timerValue.textContent,elapsed=injuryTime
   const suspended=JSON.stringify(hero)
   const pose=[true,abs(abs(hero.roll)-TAU)<.001,hero.guard===1&&hero.sheath===0,hero.dive===1,hero.invert===1]
   check(pose[l.variant],'Pose '+l.variant)
   tick(61)
   check(clock===sceneTime,'Scene drift '+l.variant)
   check(injuryMoving()&&image!==canvas.toDataURL(),'Missing slow reaction')
   check(abs(injuryTime-elapsed-61*.015/60)<.0001,'Injury speed')
   check(suspended===JSON.stringify(hero),'Hero drift '+l.variant)
   check(!timer.hidden&&left!==timerValue.textContent,'Countdown stopped')
   const deadline=autoAt-now
   aim={a:localPoint([10,-100]),b:localPoint([10,100])}
   tick(300)
   check(mode==='focus'&&sceneTime===clock&&abs(deadline-(autoAt-now))<.001,'Held aim')
   const {a,b}=aim;aim=null;strike(a,b)
   check(cuts[1].variant!==l.variant&&abs(autoAt-now-4)<.001,'Next release')
   tick(30)
   check(sceneTime>clock,'Scene did not resume')
   tick(209);check(mode==='focus','Early timeout')
   tick(2);check(mode==='return'&&timer.hidden,'Missing auto-sheathe')
  }
  return [30,60,120].map(hz=>{
   reset(0);tick(Math.round(1.6*hz),hz);focus()
   const anchors=JSON.stringify(targets)
   // Three releases 33 ms apart. No release can wait for the previous cut.
   for(const pair of [[[-185,52],[185,52]],[[-75,50],[0,-86]],[[0,-86],[75,50]]]){
    strike(...pair.map(localPoint))
    const l=cuts.at(-1)
    check(l.time===sceneTime&&l.releasedAt===now,'Delayed swipe')
    for(let j=0;j<=30;j++){
     const pose=striking(l,.122*j/30)
     check(pose.sheath>=.8&&pose.sheath<=1,'Exposed sword')
     if(j>=7)check(pose.sheath<1,'Fully closed during dash')
    }
    tick(hz/30,hz)
    check(anchors===JSON.stringify(targets),'Targets moved')
   }
   check(cuts.length===3&&carve.ready,'Triangle at '+hz)
   sheathe()
   check(mode==='return'&&finAt===now,'Delayed return')
   tick(Math.floor(1.20*hz),hz)
   check(cuts.every(l=>l.fired),'Lost contact')
   check(hero.sheath<1&&hero.sheath>=.8,'Bad sheath position before click')
   tick(Math.ceil(.12*hz),hz)
   check(hero.sheath===1&&hero.air===0&&carve.ready,'Late closure')
   return hz
  })
 })
 assert.deepEqual(errors,[])
 console.log({width,matchedFrames:after.length,refreshRates:checks})
 await p.close()
}
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{
  await verify(b,1280,800)
  await verify(b,390,844)
 }finally{await b.close()}
})()
