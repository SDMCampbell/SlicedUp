// Exercise the close shots at different display rates without writing any media.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const url=require('node:url').pathToFileURL(require('node:path').resolve('Kiru.html')).href
async function test(browser,width,height){
 const page=await browser.newPage({viewport:{width,height},hasTouch:width<600})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.addInitScript(require('./fight-setup.cjs'))
 await page.addInitScript(()=>{window.requestAnimationFrame=()=>0})
 await page.goto(url)
 const results=await page.evaluate(()=>{
  const rates=[20,30,60,120],flourishes=new Set()
  const stats={shots:0,frames:0,width:0,height:0,contacts:0,buried:0}
  const check=(value,why)=>{if(!value)throw Error([style,stage,mode,why].join(' '))}
  const tick=n=>{for(let i=0;i<n;i++)advance(1/60)}
  // Verify the renderer hides the far edge and its bloom, then shows the
  // whole blade again. The shaft occupies y ≈ -2 at x = 80.
  const steel=surface(144,48).getContext('2d',{willReadFrequently:true})
  function steelAt(p){
   const prev=c
   c=steel;c.clearRect(0,0,144,48);c.save();c.translate(8,24)
   closeSteel({...p,shine:.84})
   c.restore();c=prev
   return steel.getImageData(88,22,1,1).data[3]
  }
  function framePoint([x,y]){
   const dx=x+offsetX-cam.x,dy=y-cam.y
   const h=abs(dx*cos(cam.r)-dy*sin(cam.r))*scale*cam.z/viewW
   const v=abs(dx*sin(cam.r)+dy*cos(cam.r))*scale*cam.z/viewH
   check(Number.isFinite(h+v)&&h<.48&&v<(compact()?.39:.42),'actor or blade left the frame')
   stats.width=max(stats.width,h)
   stats.height=max(stats.height,v)
  }
  for(const name of ['through','omnislash'])for(let i=0;i<levels.length;i++){
   chooseEffect(['classic','silver','ink','pressure'][(i+(name==='through'?0:2))%4])
   startMode(name,i);tick(99);focus();enterHarvest()
   const moves=freeAngle()?examples[i].map(pair=>pair.map(localPoint)):aimedDemo()
   for(const pair of moves){strike(...pair);tick(23)}
   sheathe();tick(370)
   const original=cuts,points=score,choice=bout?.choice
   check(dialog.open&&result&&points>0,'setup')
   $('#actions button:nth-child(3)').click()
   check(review.speed===1&&$('#spotFilm').getAttribute('aria-pressed')==='true','Spotlight not selected')
   const count=review.signature.shots.size,hz=rates[(i+(freeAngle()?1:0))%rates.length]
   check(count===document.querySelectorAll('#filmLine b').length,'markers')
   check(count===(freeAngle()&&moves.length<5?1:2),'shot selection '+count)
   const active=new Map()
   for(let n=0;n<25*hz&&review;n++){
    advance(1/hz)
    const shot=studyFrame()
    if(!shot)continue
    const {l,d,q,head,exit}=shot
    if(!active.has(l))active.set(l,{inside:0,turn:0,frames:0,sample:false,seconds:review.cuts[l.index]===review.signature.peak?.4:.28})
    const seen=active.get(l)
    if(exit){
     const p=flourishPose(shot,q)
     framePoint([p.x,p.y]);framePoint(bladePoint(p,109))
     flourishes.add(d.flourish)
     if(!seen.turn)check(steelAt(p)>240,'blade still buried during flourish')
     if(!seen.turn||seen.turn===floor(.19*hz))render()
     seen.turn++
    }else{
     const p=detailPose(shot),tip=bladePoint(p,109),spot=bladePoint(p,shot.exposed)
     check(p.grip&&p.sheath===0&&!hero.grip,'shot pose leaked')
     framePoint([p.x,p.y]);framePoint(tip);framePoint(spot);framePoint(bladePoint(p,0))
     const across=(shot.age-d.biteAt)/(d.clearAt-d.biteAt)
     if(across>=.14&&across<=.8){
      check(p.grip.exposed<=26&&p.grip.exposed>=16,'blade depth')
      if(!seen.occluded)check(steelAt(p)===0,'steel or glint showing through tissue')
      seen.occluded=true
      stats.buried++
     }
     if(across>=.99||across<=0)check(p.grip.exposed>109,'covered in air')
     if(seen.depth!==undefined&&across>.81)check(p.grip.exposed>=seen.depth-.05,'re-entered on exit')
     seen.depth=p.grip.exposed
     check(dist(spot,l.pos(head))<1e-6,'contact drift')
     check(head>=d.from-.001&&head<=d.to+.001&&head>=(seen.head??-Infinity),'head')
     seen.head=head
     if(l.spans.some(([a,b])=>head>=a&&head<b)){
      seen.inside++
      stats.contacts++
     }
     if(q>.4&&!seen.sample){
      render();const at=now
      holdFilm(true);tick(5);check(now===at,'pause')
      holdFilm(false);seen.sample=true
     }
     seen.frames++;stats.frames++
    }
   }
   check(!review&&score===points&&cuts===original&&choice===bout?.choice,'result')
   check(active.size===count,'shot count')
   for(const [l,s] of active){
    check(abs(s.frames-s.seconds*hz)<=1.01,'crossing length '+s.frames+' at '+hz)
    check(s.sample&&s.inside>=hz*.16&&s.turn>=hz*.24-1,'too short '+JSON.stringify(s))
    check(s.occluded&&s.depth>85,'missing burial or release')
    check(l.detail.bite&&l.detail.out&&l.detail.catch,'audio cue')
   }
   stats.shots+=count
  }
  check(flourishes.size===3,'exit variety')
  return stats
 })
 console.log(width,results)
 assert.deepEqual(errors,[])
 await page.close()
}
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{for(const [w,h] of [[1280,800],[390,844]])await test(browser,w,h)}
 finally{await browser.close()}
})()
