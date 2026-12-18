// Exercise the offline player. Recording is decoded in memory and never downloaded.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const href=require('node:url').pathToFileURL(require('node:path').resolve('Kiru.html')).href

async function test(b,width,height){
 const phone=width<500
 const p=await b.newPage({viewport:{width,height},hasTouch:phone,isMobile:phone})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.addInitScript(require('./fight-setup.cjs'))
 await p.addInitScript(()=>{
  const raf=requestAnimationFrame.bind(window)
  window.requestAnimationFrame=fn=>fn.name==='frame'?0:raf(fn)
  window.tick=(n,hz=60)=>{for(let i=0;i<n;i++)advance(1/hz);render()}
  window.check=(ok,why)=>{if(!ok)throw Error(style+' '+stage+' '+mode+' '+why)}
  window.sheatheWithRoll=roll=>{
   const original=Math.random
   Math.random=()=>roll
   try{sheathe()}finally{Math.random=original}
  }
  window.take=(name,i,pose)=>{
   startMode(name,i);tick(99)
   if(pose)Object.assign(hero,pose)
   focus()
   enterHarvest()
   const moves=freeAngle()?examples[i].map(p=>p.map(localPoint)):aimedDemo()
   for(const p of moves){strike(...p);tick(30)}
   sheatheWithRoll(i%4<2?.5:.499999);tick(365)
   check(dialog.open&&result&&score>0,'setup')
  }
 })
 await p.goto(href)
 const count=await p.evaluate(()=>{
  let count=0
  muted=true
  const cutaway=closeUp,snap=snapSound
  let overlays=0,clicks=0
  closeUp=u=>{overlays++;cutaway(u)}
  snapSound=()=>{clicks++;snap()}
  function whiteArea(){
   render()
   const [x,y]=sealPoint(hero),dx=x+offsetX-cam.x,dy=y-cam.y,s=scale*ratio*cam.z
   const cx=canvas.width/2+(dx*cos(cam.r)-dy*sin(cam.r))*s
   const cy=canvas.height/2+(dy*cos(cam.r)+dx*sin(cam.r))*s
   const sample=surface(48,48).getContext('2d')
   sample.drawImage(canvas,cx-s*80,cy-s*80,s*160,s*160,0,0,48,48)
   const data=sample.getImageData(0,0,48,48).data
   let n=0
   for(let i=0;i<data.length;i+=4)if(data[i]>240&&data[i+1]>215&&data[i+2]>160)n++
   return n
  }
  function checkFinish(expectCutaway){
   check(hero.sheath===1&&now-finAt>=clickAt,'closure')
   const before=overlays
   render()
   if(expectCutaway)check(overlays===before+1&&!hero.seal&&!sealImpactBeat()&&cam.z<2.2,'cutaway finish')
   else{
    const point=sealPoint(hero)
    check(overlays===before&&cam.z>3.3&&cam.z<4.5,'expected wider sheath shot')
    check(sealImpactBeat()===1,'impact on closure')
    const dx=point[0]+offsetX-cam.x,dy=point[1]-cam.y
    check(abs(dx*cos(cam.r)-dy*sin(cam.r))*scale*cam.z<viewW*.15,'horizontal seal framing')
    check(abs(dy*cos(cam.r)+dx*sin(cam.r))*scale*cam.z<viewH*.29,'vertical seal framing')
   }
  }
  for(const name of ['omnislash','through'])for(const roll of [.499999,.5]){
   startMode(name);tick(99);focus();enterHarvest()
   for(const pair of (freeAngle()?examples[0].map(p=>p.map(localPoint)):aimedDemo())){strike(...pair);tick(28)}
   const before=clicks
   const priorOverlays=overlays
   sheatheWithRoll(roll)
   if(roll<.5){
    tick(77)
    check(hero.sheath<1&&clicks===before&&!hero.seal,'early cutaway click')
    tick(1);checkFinish(true);tick(40)
    check(clicks===before+1&&cam.z<1.1,'cutaway release')
    continue
   }
   let gap=Infinity
   const beats=[],tones=[],light=[]
   for(let n=1;n<=118;n++){
    advance(1/60)
    const beat=sealImpactBeat()
    if(beat){
     check(clicks===before+1&&hero.sheath===1,'early or repeated impact')
     if(beats.at(-1)!==beat){
      render()
      // Measure the two contrasting drawings in memory, with letterboxing.
      const sample=surface(32,32).getContext('2d')
      sample.drawImage(canvas,0,0,32,32)
      const pixels=sample.getImageData(0,0,32,32).data
      let tone=0
      for(let i=0;i<pixels.length;i+=4)tone+=pixels[i+1]
      tones.push(tone/1024)
     }
     beats.push(beat)
    }
    if(n%4===0)render()
    if(n===73||n===85||n===94)light.push(whiteArea())
    if(hero.seal){
     const [x,y]=sealPoint(hero),a=hero.angle+hero.seal.a
     check(y+hero.seal.length*sin(a)+5*abs(cos(a))<0,'scabbard in roof')
    }
    if(n>=42&&n<=94){
     const j=joints(hero,sceneTime)
     check(j.gap<=gap+1e-6&&abs(hypot(j.handX-j.backX,j.handY-j.backY)-26-j.gap)<1e-5,'hand alignment')
     gap=j.gap
     check((hero.sheath===1)===(now-finAt>=clickAt),'closure timing')
     const [x,y]=sealPoint(hero),a=hero.angle+hero.seal.a
     check(hero.seal.knee===1&&hero.y>-39&&hero.y<-32,'kneeling stance')
     check(abs(a-PI/2)<1e-5&&abs(j.handX-j.backX)<1e-5&&j.handY<j.backY,'vertical grip')
     if(n>=51&&n<=84){
      const reach=hero.seal.length
      for(const [px,py] of [[hero.x-26,hero.y-78],[hero.x-56,0],[hero.x+68,0],
       [x+reach*cos(a),y+reach*sin(a)],[x-(gap+38)*cos(a),y-(gap+38)*sin(a)]]){
       const dx=px+offsetX-cam.x,dy=py-cam.y
       check(abs(dx*cos(cam.r)-dy*sin(cam.r))*scale*cam.z<viewW*.485,'cropped sword')
       check(abs(dx*sin(cam.r)+dy*cos(cam.r))*scale*cam.z<viewH*.42,'cropped stance')
      }
     }
    }
    if(n===78)checkFinish(false)
   }
   check(light[1]>350&&light[0]<100&&light[2]<100,'guard burst '+light)
   check(beats.join('')==='111222'&&tones[1]>tones[0]+65,'impact frames '+beats+' tones '+tones)
   check(overlays===priorOverlays&&clicks===before+1&&cam.z<1.1,'live return')
  }
  // Rewatch the very same cuts from ground level and from a left-side jump.
  for(const pose of [null,{x:-317,y:-242,height:181,air:1,face:-1}]){
   take('omnislash',0,pose)
   const goal=JSON.stringify(cuts[0].start),kinds=new Set()
   for(const hz of [20,30,60,120]){
    $('#actions button:nth-child(3)').click()
    const e=review.entrance
    check(arriving()&&review.speed===1&&review.times[0]===.84,'opening')
    kinds.add(e.kind)
    const start=hero.x
    check((start-e.goal.x)*e.side>=200&&e.side===(pose?-1:1),'approach direction')
    tick(8)
    holdFilm(true)
    const frozen=JSON.stringify([now,cam,hero])
    tick(6)
    check(JSON.stringify([now,cam,hero])===frozen,'paused entrance')
    rewindFilm()
    check(arriving()&&review.entrance.kind===e.kind&&hero.x===start,'same entrance on rewind')
    let prior=hero.x
    for(let n=0;n<=hz&&!cuts.length;n++){
     const dx=hero.x+offsetX-cam.x,dy=hero.y-cam.y
     const x=abs(dx*cos(cam.r)-dy*sin(cam.r)),y=abs(dx*sin(cam.r)+dy*cos(cam.r))
     check((x+74)*scale*cam.z<viewW*.5&&(y+78)*scale*cam.z<viewH*.39,'approach framing '+e.kind)
     check(hero.sheath===1&&(prior-hero.x)*e.side>=-1e-6,'approach motion')
     prior=hero.x
     if(n%5===0)render()
     advance(1/hz)
    }
    check(cuts.length===1&&!arriving()&&abs(now-review.started-.84)<1/hz+1e-6,'opening length')
    check(goal===JSON.stringify(cuts[0].start),'first pose')
    finish()
    check(goal===JSON.stringify(cuts[0].start),'original pose')
   }
   check(kinds.size===4,'entrance variety')
  }
  for(const name of ['through','omnislash'])for(let i=0;i<levels.length;i++){
   take(name,i)
   const original=cuts,first=bout?.battle,summary=$('#summary').textContent
   const picked=original.at(-1).cutaway
   check(picked===(i%4>=2),'recorded finish')
   const choice=bout?.choice,points=score,grade=$('#distinctions').textContent
   check(grade.includes('Ghost'),'fast chain')
   if(first)check(grade.includes('Untouchable'),'guard')
   if(organs.length>1)check(grade.includes('Eclipse'),'haul')
   $('#actions button:nth-child(3)').click()
   check(review.speed===1&&$('#spotFilm').getAttribute('aria-pressed')==='true','default Spotlight')
   if(i%2===0)$('#spotFilm').click()
   let slow=false,seen=0,last=null,clicked=false
   const hz=[30,60,120][i%3]
   for(let n=0;n<hz*25&&review;n++){
    advance(1/hz)
    if(!review)break
    if(scanning())check(!hero.seal&&!cutawayFinish(),'finish during scan')
    const l=cuts.at(-1)
    if(seen)check(!arriving(),'second entrance')
    if(filmRate()<.3)slow=true
    if(l&&l!==last){
     const ref=(fighting()?first:original)[l.index]
     check(ref&&ref.variant===l.variant&&ref.bonus===l.bonus,'style')
     check(dist(l.a,ref.a)<1e-5&&dist(l.b,ref.b)<1e-5,'line')
     check(l.injuryTime===ref.injuryTime&&String(l.hits)===String(ref.hits),'damage')
     check(l.injury.loss.length===ref.injury.loss.length,'sever')
     check(Number.isFinite(cam.x+cam.y+cam.r+cam.z)&&cam.z>0,'shot')
     seen++;last=l;render()
    }
    if(mode==='return'&&now-finAt>=clickAt&&!clicked){
     check(carve.ready&&score===points,'reconstructed score')
     checkFinish(i%2===1||picked);clicked=true
    }
   }
   check(seen===original.length+(first?.length||0)&&clicked&&slow===!!(i%2),'shot count')
   check(dialog.open&&cinema.hidden&&cuts===original&&cuts.at(-1).cutaway===picked&&bout?.choice===choice,'restore')
   check(score===points&&$('#summary').textContent===summary&&$('#distinctions').textContent===grade,'result')
   count+=seen
  }
  // Let the first hit land and a new attack start before the next release.
  // A snapshot at the next input alone would lose the guard hit.
  startMode('through');tick(99);focus()
  strike(originPoint(),[0,-85]);tick(200)
  check(counter.hits===1&&!counter.result,'guard and rearm')
  enterHarvest()
  for(const pair of aimedDemo()){strike(...pair);tick(30)}
  sheathe();tick(365)
  check(result&&!$('#distinctions').textContent.includes('Untouchable'),'lost guard')
  $('#actions button:nth-child(3)').click()
  let sawHit=false
  for(let i=0;fighting()&&i<550;i++){
   advance(1/60)
   if(counter?.result==='hit'){sawHit=true;render()}
  }
  check(sawHit&&scanning(),'missing attack after rearm')
  finish()
  // A tenth cut through nine horizontal seams must get its own spotlight
  // before handing off to the automatic barrage.
  startMode('omnislash');tick(99);focus()
  for(let i=0;i<9;i++){
   const y=-508+i*47
   strike([-265,y],[269,y]);tick(16)
  }
  strike([-2,-556],[0,-53]);tick(500)
  $('#actions button:nth-child(2)').click()
  check(review.speed===1&&arriving(),'default barrage Spotlight')
  check(review.signature.peak.index===9,'barrage peak')
  let slowest=1,sealed=false
  for(let j=0;j<700&&review&&!sealed;j++){
   advance(1/60);slowest=min(slowest,filmRate())
   if(mode==='return'&&now-finAt>=clickAt){checkFinish(true);sealed=true}
  }
  check(sealed&&slowest<.2&&filmRate()===1,'barrage spotlight')
  tick(600)
  check(!review&&!score&&!result,'barrage payout')
  muted=false
  take('omnislash',0)
  return count
 })
 console.log(width,count,'reconstructed strokes across both modes')
 const use=sel=>phone?p.tap(sel):p.click(sel)
 await use('#actions button:nth-child(3)')
 const entrance=await p.evaluate(()=>review.entrance.kind)
 await p.evaluate(()=>tick(60))
 await p.keyboard.press('Space')
 assert(await p.evaluate(()=>{const t=now;tick(50);return review.held&&t===now}))
 await use('#holdFilm')
 await use('#filmSpeed')
 assert(await p.evaluate(()=>filmRate()===.5))
 await p.keyboard.press('r')
 assert(await p.evaluate(()=>!cuts.length&&filmRate()===.5))
 await use('#spotFilm')
 assert(await p.evaluate(()=>review.speed===1&&cinema.scrollWidth<=innerWidth))
 await p.keyboard.press('Escape')
 assert(await p.evaluate(()=>dialog.open&&!review&&cinema.hidden))
 await use('#makeClip')
 await p.setViewportSize({width:width-8,height})
 await p.waitForFunction(()=>!recording&&dialog.open)
 assert(await p.evaluate(()=>!clipFile&&saveClip.hidden))
 await p.setViewportSize({width,height})
 await p.waitForFunction(w=>viewW===w,width)
 await p.selectOption('#clipEdit',phone?'1':'0')
 await use('#makeClip')
 assert.equal(await p.evaluate(()=>review.entrance.kind),entrance)
 const info=await p.evaluate(async()=>{
  const job=recording
  check(job&&job.recorder.stream.getAudioTracks().length===1,'audio')
  let before=performance.now(),frames=0
  const start=before
  while(recording){
   const t=await new Promise(requestAnimationFrame)
   advance(clamp((t-before)/1000,0,.05));render()
   before=t;frames++
   check(t-start<32000,'timeout')
  }
  await job.done
  check(clipFile?.size>50000&&!saveClip.hidden&&dialog.open,'export')
  check(job.recorder.stream.getTracks().every(t=>t.readyState==='ended'),'tracks')
  const video=document.createElement('video')
  video.src=saveClip.href;video.muted=true
  await video.play()
  check(video.videoWidth===canvas.width&&video.videoHeight===canvas.height,'decode')
  await new Promise(r=>setTimeout(r,250))
  check(video.currentTime>0,'video playback')
  video.pause()
  const stats={bytes:clipFile.size,name:clipFile.name,frames}
  if(clipFile.type==='video/webm'){
   const audio=await ac.decodeAudioData(await clipFile.arrayBuffer())
   check(audio.duration>5&&audio.getChannelData(0).some(x=>Math.abs(x)>.01),'soundtrack')
   stats.audioSeconds=audio.duration.toFixed(2)
  }
  return stats
 })
 console.log(width,info)
 await use('#newClip')
 assert(await p.evaluate(()=>!clipFile&&!saveClip.hasAttribute('href')))
 await p.evaluate(()=>{window.MediaRecorder=undefined;finish()})
 assert(await p.isHidden('#clipRow'))
 await use('#actions button:nth-child(3)')
 assert(await p.evaluate(()=>{tick(56);return review&&cuts.length>0}))
 await use('#leaveFilm')
 assert.deepEqual(errors,[])
 await p.close()
}
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{for(const [w,h] of [[1280,800],[390,844]])await test(b,w,h)}
 finally{await b.close()}
})()
