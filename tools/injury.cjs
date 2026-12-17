// Run after node build.cjs. Deterministic simulation in the offline game.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const url=require('node:url').pathToFileURL(require('node:path').resolve('Kiru.html')).href

async function verify(browser,width,height){
 const page=await browser.newPage({viewport:{width,height},hasTouch:width<600})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.addInitScript(()=>window.requestAnimationFrame=()=>0)
 await page.goto(url)
 const checks=await page.evaluate(()=>{
  let count=0
  function check(ok,reason){if(!ok)throw Error(reason);count++}
  function tick(n){for(let i=0;i<n;i++)advance(1/60);render()}
  function start(mode='omnislash'){
   startMode(mode);tick(101);focus();tick(85)
  }
  const hitEye=()=>{
   const state=injuryState(),pose=injuryPose(state)
   const [x,y]=mapPoint(pose.body.multiply(pose.head),state.eyes[0].center)
   if(freeAngle())strike([x-200,y],[x+160,y])
   else strike(originPoint(),[x,y])
  }
  start()
  // Isolate one arm from the overlapping chest. Neither short segment
  // severs it by itself. Two connected cuts do, but a gap saves it.
  const arm=injuryRig.limbs.find(p=>p.kind==='arm'&&p.side===1)
  function nick(p,x,y){
   const a=[x,-248],b=[y,-248]
   return splitLimb(p,{...slashLine(a,b),a,b,half:(y-x)/2},new DOMMatrix())
  }
  const first=nick(arm,120,235)
  check(!first.piece&&!nick(arm,230,410).piece,'Short nick detached the hand')
  check(!nick(first.root,249,410).piece,'Uncut bridge lost')
  check(nick(first.root,231,410).piece,'Connected cuts did not separate')
  check(first.root.tissue!==arm.tissue,'Original tissue overwritten')

  const anchors=JSON.stringify({organs,targets,rig}),original=silhouette
  hitEye()
  check(!reacting(visibleInjury()),'Response before contact')
  tick(48)
  const mid=injuryPose(injuryState())
  check(mid.wince>0&&mid.guard>0&&mid.guard<.4,'Guard has no windup')
  const stopped=injuryTime
  aim={a:[120,-540],b:[120,-310]};tick(60)
  check(injuryTime===stopped,'Aim drift')
  aim=null;paused=true;tick(20);paused=false
  check(injuryTime===stopped,'Moved while paused')
  tick(126)
  check(injuryTime<.045&&injuryPose(injuryState()).guard<.1,'Guard rushed ahead of slash')
  // Inspect the far end of the lift, normally reached during a long
  // combination or after the click, without waiting out the auto timer.
  injuryTime=.28
  const guarded=injuryState(),pose=injuryPose(guarded)
  check(guarded.eye.hand===arm.id&&pose.guard===1,'Eye left unguarded')
  const bent=captureLimb(arm,armAngles(arm,pose))
  check(dist(bent.joints.at(-1),mapPoint(pose.head,guarded.eye.point))<38,'Guard missed face')
  strike([120,-540],[120,-310])
  check(visibleInjury()===guarded,'Follow-up visible before dash')
  tick(54)
  check(injuryState().loose.some(p=>p.front)&&!injuryState().eye.hand,'Raised hand did not detach')
  check(original===silhouette&&anchors===JSON.stringify({organs,targets,rig}),'Extraction surface moved')
  undo();tick(1)
  check(injuryState()===guarded&&!injuryState().loose.length,'Undo did not restore guard')
  undo();tick(1)
  check(!reacting(injuryState())&&!injuryTime,'Undo did not restore initial pose')

  strike([250,-300],[100,-109]);tick(140)
  hitEye()
  const opposite=injuryState()
  const other=opposite.limbs.find(p=>p.kind==='arm'&&p.side===-1)
  check(opposite.eye.hand===other.id,'Did not switch to remaining hand')
  for(const limb of [arm,other]){
   const state=limb===arm?guarded:opposite
   const inside=Array.from({length:19},(_,i)=>{
    const phase=injuryPose(state,state.eye.born+.003+.24*(i+1)/20)
    const q=captureLimb(limb,armAngles(limb,phase))
    return q.x>-450&&q.x+q.w<450&&q.y>-705
   })
   check(inside.every(Boolean),'Clipped reach on side '+limb.side)
  }
  start()
  strike([-250,-270],[280,-270]);tick(125)
  check(injuryState().loss.filter(p=>p.kind==='arm').length===2,'Missing forearm separation')
  hitEye();tick(165)
  check(injuryState().eye?.hand===null&&injuryPose(injuryState()).wince>.7,'Missing arm grew back')
  const wounded=injuryState()
  check(wounded.loss.filter(p=>p.kind==='arm').length===2,'Duplicate loss')
  // The sweep through the eyes can clip a spike from either upper arm.
  for(const p of wounded.loose.filter(p=>p.kind==='arm')){
   const stump=wounded.limbs.find(root=>root.id===p.id)
   check(p.free&&!p.tissue.some((cell,i)=>cell&&limbMaterial(stump,p.x+i%p.w,p.y+floor(i/p.w))),'Repeated tissue after recut')
  }

  start()
  strike([-220,-94],[210,-94]);tick(201)
  const both=injuryState(),buckled=injuryPose(both)
  check(buckled.left>0&&buckled.left<.1&&buckled.right>0&&buckled.right<.1,'Two-foot buckle')
  for(const piece of both.loose){
   const m=loosePose(piece,injuryTime)
   check(piece.edgePoints.every(p=>mapPoint(m,p)[1]<.01),'Piece through roof')
  }
  start('through')
  hitEye();tick(172)
  check(!!injuryState().eye&&injuryPose(injuryState()).guard>0&&injuryPose(injuryState()).guard<.12,'Through eye hit')
  start('through')
  // The longer path at shin height now crosses both legs. Angle down
  // through the near ankle so the other foot still supports the torso.
  strike(originPoint(),[-133,0]);tick(196)
  const state=injuryState(),lean=injuryPose(state)
  check(state.loss.length===1&&lean.right>0&&lean.right<.1&&lean.left===0,'Through lost wrong support')
  const foot=state.limbs.find(p=>p.kind==='leg'&&p.side<0)
  check(dist(mapPoint(limbFrame(foot,lean),foot.joints[1]),foot.joints[1])<.001,'Planted foot slid')
  sheathe()
  check(mode==='focus','Fight could be skipped with sheathe')
  // Isolate the underlying one-leg collapse before any other limb is cut.
  startReturn();tick(Math.floor(clickAt*60))
  check(collapseFrame(state).isIdentity,'Full fall before click')
  const before=injuryTime
  tick(37)
  check(injuryTime-before>.58&&collapseFrame(state).b>.52,'Click failed to release weight')
  const m=collapseFrame(state)
  check(chunks.every(b=>b.bounds.every(([x,y])=>mapPoint(m,[x+b.x,y+b.y])[1]<.01)),'Collapse passed through roof')
  tick(54)
  check(mode==='fall'&&state.loose.length===1&&chunks.length,'Lost piece at breakup')

  start()
  hitEye();tick(174);strike([120,-540],[120,-310]);tick(48)
  const losses=injuryState().loss.map(p=>p.kind+p.side)
  replay()
  // Spotlight can hold the first strike for a close-up. Inspect the same
  // second impact regardless of which cut earned the insert.
  for(let j=0;j<300&&!cuts[1]?.fired;j++)advance(1/60)
  check(cuts[1]?.fired,'Missing replay follow-up')
  render()
  check(JSON.stringify(injuryState().loss.map(p=>p.kind+p.side))===JSON.stringify(losses),'Replay missed moving guard')
  // Use legal paths through each distinct body type. The angle of
  // approach to Thornjaw's claw differs between phone and desktop.
  const kinds=['arm','frond','claw','wing','tentacle','arm']
  const exits=[187,146,compact()?197:269,187,245,187]
  const heights=[-268,-160,-492,-430,-430,-273]
  for(const style of ['through','omnislash'])for(let i=0;i<levels.length;i++){
   const label=style+' '+levels[i].name
   startMode(style,i);tick(101);focus();tick(85)
   check(!reacting(injuryState())&&injuryTime===0,label+' leaked state')
   const mask=silhouette,saved=JSON.stringify({targets,organs,rig})
   const eye=injuryRig.eyes[i===4?5:0]
   const [x,y]=eye.center
   if(freeAngle())strike([x-180,y],[x+180,y])
   else strike(originPoint(),eye.center)
   tick(90)
   const face=injuryState()
   check(face.eye&&face.struck.some(born=>born!==undefined),label+' missed eye')
   check(abs(injuryTime-.0225)<.0001&&injuryPose(face).guard<.04,label+' speed')
   undo()
   check(!reacting(injuryState())&&!injuryTime,label+' eye persisted after undo')
   const theta=exits[i]*PI/180,h=heights[i]
   if(freeAngle())strike([-230,h],[230,h])
   else strike(originPoint(),localPoint([310*cos(theta),242*sin(theta)]))
   tick(51)
   const a=injuryState(),piece=a.loose.find(p=>p.kind===kinds[i])
   check(piece,label+' expected '+kinds[i])
   const initial=loosePose(piece,injuryTime)
   tick(120)
   const end=loosePose(piece,injuryTime)
   check(abs(initial.b-end.b)>.003&&abs(initial.b-end.b)<.1,label+' spin')
   check(mask===silhouette&&saved===JSON.stringify({targets,organs,rig}),label+' target moved')
   if(i===5&&freeAngle())check(a.loss.filter(q=>q.kind==='arm').length===4,'Four separate Eclipse arms')
   if(i===3&&!freeAngle())check(injuryPose(a).bank*piece.side>0,'Bank toward missing wing')
   // Exercise the release physics directly for the combat-only test pose.
   if(fighting())startReturn()
   else sheathe()
   tick(73)
   check(injuryTime<.07&&collapseFrame(a).isIdentity,label+' early click')
   tick(40)
   check(injuryTime>.58,label+' missing release')
   tick(54)
   check(mode==='fall'&&chunks.length&&a.loose.includes(piece),label+' breakup')
  }
  return count
 })
 assert.deepEqual(errors,[])
 console.log(width,checks,'reaction checks passed')
 await page.close()
}
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  await verify(browser,1280,800)
  await verify(browser,390,844)
 }finally{await browser.close()}
})()
