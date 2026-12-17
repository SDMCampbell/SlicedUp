// Run from the project root after node build.cjs. No archives or media.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=require('node:url').pathToFileURL(require('node:path').resolve('Kiru.html')).href
async function trial(browser,width,height){
 const phone=width<600
 const page=await browser.newPage({viewport:{width,height},hasTouch:phone,deviceScaleFactor:phone?2:1})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.stack))
 await page.addInitScript(()=>window.requestAnimationFrame=()=>0)
 await page.addInitScript(require('./fight-setup.cjs'))
 await page.goto(url)
 const stats=await page.evaluate(()=>{
  let count=0
  function check(ok,msg){if(!ok)throw Error(msg);count++}
  function tick(n,hz=60){for(let i=0;i<n;i++)advance(1/hz);render()}
  function begin(name='omnislash',id=0){startMode(name,id);tick(99);focus()}
  function cross(y,n=54){strike([-265,y],[269,y]);tick(n)}
  begin()
  cancelFocus();tick(60)
  check(!injuryRig&&dist(organForm(0).center,organs[0])<1e-6,'Canceled aim left the heart behind')
  begin()
  const center=organs[0]
  for(const shift of [[-7,6],[5,0],[3,-6]]){
   for(let i=0;i<256;i++){
    const p=[rig.x+186*sin(i*71),rig.y+185*cos(i*43)]
    check(dist(restPoint(skinPoint(p,shift),shift),p)<1e-6,'Skin fold did not invert')
   }
  }
  cross(-378,114)
  const state=injuryState(),q=organForm(0).center
  check(dist(center,q)>1,'Heart did not move')
  const torn=state.cradles[0].cords.filter(p=>p.split)
  check(torn.length&&torn.length<16,'Missing or excessive tendon damage')
  check(state.plates.length>12,'Plate intact')
  const mass=set=>set.plates.reduce((v,p)=>v+area(p.hull),0)
  check(abs(mass(state)-mass(injuryRig))<.001,'Plate material duplicated')
  check(cuts[0].shellHits.every(h=>abs(cuts[0].side(h.point))<.001),'Bad chip origin')
  aim={a:[100,-480],b:[-120,-420]}
  tick(185)
  check(dist(q,organForm(0).center)<1e-6,'Aim drift')
  aim=null
  const bottom=poly=>max(...poly.map(p=>p[1]))
  const y=(bottom(targets[0])+bottom(organForm(0).poly))/2
  const probe=slashLine([-220,y],[220,y])
  check(!touches(probe,targets[0])&&touches(probe,organForm(0).poly),'Need a formerly safe line')
  check(partition(cuts.concat(probe)).broken[0],'No warning on moving target')
  cross(y)
  check(broken[0],'Moving target escaped contact')
  undo()
  check(injuryState()===state&&!broken[0]&&dist(q,organForm(0).center)<1e-6,'Undo lost suspension')
  undo()
  cross(bottom(targets[0])+.3,16);cross(-387,183)
  const rest=restPoint(organForm(0).center,tissueShift())
  check(bottom(targets[0])+rest[1]-organs[0][1]<=bottom(targets[0])+.3001,'Heart passed a skim')
  begin()
  cross(-265,122)
  const original=injuryState()
  check(original.loose.length===2,'Forearms still attached')
  cross(-184,60)
  const pieces=injuryState().loose
  check(pieces.length===4&&injuryState().loss.length===2,'Incorrect number of pieces or losses')
  for(const a of pieces){
   const b=pieces.find(p=>a!==p&&p.id===a.id)
   check(b&&!a.tissue.some((v,i)=>v&&limbMaterial(b,a.x+i%a.w,a.y+floor(i/a.w))),'Overlapping masks')
   const m=loosePose(a,injuryTime+.75)
   check(a.edgePoints.every(q=>mapPoint(m,q)[1]<.01),'Piece passed through roof')
  }
  undo()
  check(injuryState()===original&&original.loose.length===2,'Piece undo')
  // First slash through the eye used to finish inside the skull. A
  // complete crossing now splits it, without awarding an open heart.
  begin('through');enterHarvest()
  const a=originPoint(),eye=injuryRig.eyes[0].center,marker=aimedLine(a,eye)
  strike(a,eye);tick(44)
  const first=cuts[0]
  check(dist(originPoint(),marker.b)<.001&&dist(marker.b,first.b)<.001,'Eye exit drift')
  check(first.spans.length&&first.spans.at(-1)[1]<first.half-2,'Stopped inside skull')
  for(let i=0;i<720;i++)if(solid(first.pos(first.half+i)))throw Error('Missed far side of head')
  sheathe();tick(75)
  check(!spill.drops.length&&spill.elapsed===0,'Premature release')
  tick(44)
  check(chunks.length===2&&!cutouts.length&&!score,'A crossing should split the skull without payment')
  check(!spill.elapsed&&!spill.drops.length,'Spill during close-up wipe')
  tick(12)
  check(mode==='return'&&first.burn!==undefined&&spill.lumps.every(l=>!l.step),'Early tissue across flash')
  tick(24)
  check(mode==='fall'&&spill.drops.length&&spill.lumps.some(({chain:p})=>p[5].y>(p[0].y+p[10].y)/2+8),'No sag at separation')
  check(spill.lumps.every(l=>l.ends.every(e=>spill.bodies.has(e.cell))),'Unanchored strip')
  const progress=spill.elapsed
  paused=true;tick(20);paused=false
  check(spill.elapsed===progress,'Pause advanced fluid')
  tick(42)
  check(mode==='fall'&&spill.lumps.some(l=>l.torn)&&spill.marks.length,'No tearing or splashes')
  tick(27)
  // Check the actual loaded tissue at the roof, independent of the
  // particle and sound thresholds for a hard landing.
  check(chunks.some(({mesh:m})=>m.impact>0&&m.cells.some(({a,b,c,d})=>
   (d.x-a.x)*(c.y-b.y)-(d.y-a.y)*(c.x-b.x)<.9*2*m.dx*m.dy)),'No compression on impact')
  check(spill.lumps.every(l=>l.chain.every(p=>Number.isFinite(p.x+p.y))),'Unstable tissue')
  begin('through')
  check(!spill,'Spill survived reset')
  const steps=aimedDemo()
  strike(...steps[0]);tick(3)
  const predicted=aimedLine(nextOrigin(),steps[1][1]),at=injuryTime
  strike(...steps[1]);tick(7)
  check(dist(predicted.b,cuts[1].b)<1e-6&&cuts[1].injuryTime===at,'Buffered target drift')
  for(const name of ['through','omnislash']){
   for(const hz of [30,60,120]){
    begin(name);enterHarvest()
    const route=freeAngle()?examples[0].map(pair=>pair.map(localPoint)):aimedDemo()
    for(const [a,b] of route){
     const l=freeAngle()?slashLine(a,b):aimedLine(a,b)
     const preview=partition(cuts.concat(l))
     strike(a,b);tick(round(.55*hz),hz)
     check(preview.ready===carve.ready&&!broken[0],'Release differs from preview')
     check(cuts.at(-1).material.every(part=>part.half>0),'Zero-length material segment')
    }
    check(carve.ready&&cuts.length===par(),'Par route failed')
    const bonus=fitBonus(),last=injuryTime,tip=organForm(0).center
    check(bonus===round(900*area(targets[0])/area(carve.regions[0].poly))&&bonus>0,'Bad precision payout')
    sheathe()
    const flash=round((breakAt-.05)*hz)
    tick(flash,hz)
    check(mode==='return'&&cuts.every(l=>l.burn!==undefined)&&!spill.elapsed&&!spill.drops.length,'Loose tissue during slash sequence')
    tick(round(3.4*hz)-flash,hz)
    check(mode==='fall'&&cutouts.length===1&&chunks.length,'Missing fragments')
    check(spill.lumps.length&&spill.lumps.length<=10&&spill.drops.length<=154&&spill.marks.length<=84,'Spill budget')
    check(spill.lumps.every(l=>l.chain.every(p=>Number.isFinite(p.x+p.y))),'Unstable extraction')
    replay()
    for(let i=0;i<12*hz&&mode!=='return';i++)advance(1/hz)
    render()
    check(mode==='return'&&carve.ready&&fitBonus()===bonus,'Replay changed the harvest')
    check(injuryTime===last&&dist(tip,organForm(0).center)<1e-6,'Replay changed release pose')
   }
   for(let n=1;n<levels.length;n++){
    begin(name,n)
    const label=name+' '+level().name
    check(injuryRig.plates.length===12&&injuryRig.cradles.length===organs.length,label+' missing layer')
    enterHarvest()
    if(harvesting())check(injuryRig.plates===bout.body.plates&&injuryRig.cradles.length===organs.length,label+' lost combat injuries')
    check(targetOutlines().every((poly,i)=>dist(poly[0],targets[i][0])<1e-6),label+' stale target')
    if(freeAngle()&&organs.length>1){
     // A vertical hit through one organ must not mark its neighbors.
     for(let i=0;i<organs.length;i++){
      const [x,y]=organs[i]
      strike([x,y-160],[x,y+160]);tick(30)
      check(broken.every((hit,j)=>hit===(i===j)),label+' incorrect organ damage')
      undo()
      check(!broken.some(Boolean)&&injuryState()===injuryRig,label+' damage survived undo')
     }
    }
    const route=freeAngle()?examples[n].map(pair=>pair.map(localPoint)):aimedDemo()
    for(const pair of route){
     if(pair===route.at(-1)&&organs.length>1){
      const saved=carve.regions.map(q=>q.state==='free')
      const pieces=breakupCells()
      check(saved.some(Boolean)&&!saved.every(Boolean)&&saved.every((free,i)=>
       free===pieces.some(q=>q.salvage===i)),label+' partial harvest changed during breakup')
     }
     const line=freeAngle()?slashLine(...pair):aimedLine(...pair)
     const plan=partition(cuts.concat(line))
     strike(...pair)
     check(plan.regions.every((q,i)=>q.state===carve.regions[i].state),label+' preview mismatch')
     for(let i=0;i<33;i++)advance(1/60)
    }
    const state=injuryState(),at=injuryTime,centers=organPositions(),bonus=fitBonus()
    check(carve.ready&&cuts.length===par(),label+' par failed')
    check(state.cradles.every(s=>s.cords.some(c=>c.split)),label+' intact suspension')
    check(centers.every((p,i)=>dist(p,organs[i])>.01&&containsPoint(carve.regions[i].poly,p)),label+' displaced target')
    check(state.loose.every(p=>p.free&&p.tissue.length===p.w*p.h),label+' missing recut mask')
    const aimAt=targetOutlines()
    aim={a:originPoint(),b:organs[0]};tick(24);aim=null
    check(injuryTime===at&&JSON.stringify(aimAt)===JSON.stringify(targetOutlines()),label+' aim drift')
    sheathe()
    tick(round((breakAt-.05)*60))
    check(mode==='return'&&spill&&!spill.elapsed&&!spill.drops.length,label+' premature spill')
    tick(39)
    check(mode==='fall'&&spill.lumps.length&&spill.drops.length,label+' dry release')
    check(chunks.every(b=>b.mesh?.active)&&limbBodies.size===state.loose.length,label+' missing body')
    check(cutouts.length===organs.length&&cutouts.every(b=>{
     const poly=Array.from({length:b.poly.length/2},(_,j)=>b.poly.slice(j*2,j*2+2))
     return abs(area(poly)-area(carve.regions[b.id].poly))<.01
    }),label+' changed cutout')
    replay()
    for(let k=0;k<960&&mode!=='return';k++)advance(1/60)
    check(mode==='return'&&carve.ready&&fitBonus()===bonus&&injuryTime===at,label+' replay score or release time')
    check(organPositions().every((p,i)=>dist(p,centers[i])<1e-6),label+' replay suspension')
   }
  }
  return {count}
 })
 assert.deepEqual(errors,[])
 console.log(width,stats.count,'layered anatomy checks passed')
 await page.close()
}
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{await trial(browser,1280,800);await trial(browser,390,844)}
 finally{await browser.close()}
})()
