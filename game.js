let stage=0,level=()=>bout?.level||levels[stage]
const compact=()=>viewW/viewH<.98, home=()=>compact()?385:650
let mode,now=0,started=0,clock=0,walk=0,step=0,offsetX=0,hero,cuts,organs,broken
let aim=null,focusAt,focusFrom,autoAt,finAt,result,score,chainAt,demo=false,demoAt,demoStep,demoMoves
let cam={x:245,y:-278,z:1,r:0},paused=false,keys=new Set(),facing=1,fall=0,pace=0
let fx=[],dusts=[],chips=[],chunks=[],trails=[],fragments,shake=0,flash=0,cutTime=0,breakAt=0,nextPulse=0
const dialog=$('dialog'),hud=$('main')
let review=null
const buffered=[]
// now drives input, scoring and audio. sceneTime advances only the picture.
let sceneTime=0
const chainSeconds=4,finishSeconds=1.34
function shotAge(age){
 // Integrate a smooth fall from full speed to zero. The first 340 ms
 // include the complete 122 ms crossing, recoil and much of the follow-through.
 if(age<=.34)return age
 const t=clamp((age-.34)/.48)
 return .34+.48*(t-t**3+.5*t**4)
}
// Keep cycling across retries. Demos start in a known pose and replay
// reproduces the finishes the player actually saw.
const poses=[1,3,2,4,0]
let nextFinish=null
function chooseFinish(index){
 if(review)return review.cuts[index].variant
 if(demo)return poses[(stage+index)%poses.length]
 if(nextFinish===null)nextFinish=stage
 const variant=poses[nextFinish]
 nextFinish=(nextFinish+1)%poses.length
 return variant
}
function resetDeadline(){
 autoAt=cuts.length&&!demo&&!review&&!fighting()?now+(carve.ready?finishSeconds:chainSeconds):Infinity
}
const timer=$('#deadline'),timerText=timer.querySelector('span'),timerValue=timer.querySelector('b')
function updateCountdown(){
 const visible=mode==='focus'&&Number.isFinite(autoAt)&&!review
 if(timer.hidden===visible)timer.hidden=!visible
 if(!visible)return
 const left=max(0,autoAt-now),seconds=(Math.ceil(left*10-1e-7)/10).toFixed(1)+'s'
 if(timerValue.textContent!==seconds)timerValue.textContent=seconds
 const label=aim?'Timer paused':'Auto sheathe'
 if(timerText.textContent!==label)timerText.textContent=label
 timer.classList.toggle('urgent',left<=1)
 timer.classList.toggle('held',!!aim)
 timer.style.setProperty('--remaining',clamp(left/(carve.ready?finishSeconds:chainSeconds)))
}
function normalTip(){
 const press=matchMedia('(pointer:coarse)').matches?'Tap':'Click'
 const goal=organs.length>1?'Enclose each organ':'Cut around the '+specimen(0).name.toLowerCase()
 if(!freeAngle())return '<em>'+press+' to slash through</em> · '+goal
 return organs.length===1?'Drag to slash around the <em>'+specimen(0).name.toLowerCase()+'</em>':'Cut a separate shape around <em>each organ</em>'
}
const dist=(a,b)=>hypot(b[0]-a[0],b[1]-a[1])
function reset(n=stage,playing=false){
 clearClip()
 resetFlex()
 counter=null
 spill=null
 storm=null
 injuryRig=null;injuryTime=0
 exitsAtFocus=null
 menu.hidden=true;hud.hidden=false;cursor=null;buffered.length=0
 canvas.classList.toggle('targeting',!freeAngle()&&!playing)
 cinema.hidden=true;review=null;sceneTime=now;roofWind()
 stage=n%levels.length;bout=newBout();picker.hidden=true;hud.classList.remove('scanning')
 demo=playing;demoAt=now;demoStep=0;mode='live';started=now;clock=0;walk=1;step=0;offsetX=-108
 aim=null;autoAt=Infinity;focusAt=Infinity;cutTime=-10;chainAt=-10;
 hero={x:home(),y:-61,face:1,sheath:1,low:0,run:0,air:0}
 keys.clear();fall=0;pace=0;facing=1
 cam={x:compact()?55:243,y:-278,z:1,r:0};shake=flash=score=0
 cuts=[];fx=[];dusts=[];chips=[];trails=[];chunks=[];cutouts=[];fragments=null
 if(dialog.open)dialog.close()
 paused=false;hud.classList.remove('hidden')
 $('#sector').innerHTML='<b>'+pad(stage+1)+'</b>'+level().name
 $('#chain').textContent='';$('#par').textContent='PAR  '+pad(par())
 updateRig();assess();ui()
}
function updateRig(){
 paintAlien(clock,walk,step)
 updateTargets()
}
function updateTargets(){
 organs=level().organs.map(localPoint)
 targets=level().organs.map(([x,y,kind,r],i)=>{
  let k=r*organPulse(kind,clock,i)
  return specimens[kind].shape.map(([u,v])=>localPoint([x+u*k,y+v*k]))
 })
}
function ui(){
 updateCountdown()
 if(scanning())return scanHud()
 let n=carve.regions.filter(q=>q.state==='free').length
 $('#progress').textContent=style.toUpperCase()+'  ·  '+n+' / '+organs.length+(organs.length===1?' ORGAN':' ORGANS')+' FREE'
 $('#bounty').innerHTML=carve.regions.map(({state},i)=>{
  let {name,shape,light,tint,price}=specimen(i)
  let text=state==='broken'?'Damaged':state==='free'?'✓ '+credits(price):credits(price)
  return '<div class="spec '+state+'"><svg viewBox="-48 -48 96 96" aria-hidden="true"><polygon points="'+shape.join(' ')+'" fill="'+tint+'" stroke="'+light+'" stroke-width="4"/></svg><div>'+name+'<b>'+text+'</b></div></div>'
 }).join('')
 $('#num').textContent=pad(cuts.length);$('#tally .small').textContent=cuts.length===1?'Slash':'Slashes'
 const remaining=cutLimit()-cuts.length
 $('#par').textContent=remaining<=2?'LIMIT  '+cutLimit():'PAR  '+pad(par())
 $('#tally').classList.toggle('danger',remaining<=2)
 $('#finish').hidden=!cuts.length||demo
 $('#undo').hidden=!cuts.length||demo
 $('#watch').hidden=!!cuts.length&&!demo
 $('#watch').lastChild.textContent=demo?'Play':harvesting()?'Bounties':'Demo'
 $('#watch svg path').setAttribute('d',harvesting()&&!demo?'M10 1 19 10 10 19 1 10ZM10 6 6 10 10 14 14 10Z':'M4 2L17 10 4 18Z')
 $('#watch').title=harvesting()&&!demo?'Choose another bounty':'Watch a run (P)'
 if(fighting())return fightStatus(visibleInjury())
 if(harvesting())$('#progress').textContent='HARVEST   /   '+n+' OF '+organs.length+' FREE'
 $('#prompt').innerHTML=demo?'Demo · Click to play':broken.some(Boolean)?'<span class="bad">Organ hit</span> · Undo the last slash':carve.ready?'<b>Cut free</b> · Sheathing…':cuts.length?advice(carve):normalTip()
 if(!demo&&!review&&remaining>0&&remaining<=2)$('#prompt').innerHTML=remaining===1?
  '<span class="bad">Next slash destroys all organs</span>':
  '<em>Thousand Cuts in 2 slashes</em> · Bounty at risk'
}
function note(value){
 chainAt=now;$('#chain').textContent=value;$('#chain').style.opacity='1'
}
function slashLine(a,b){
 let len=dist(a,b),dx=(b[0]-a[0])/len,dy=(b[1]-a[1])/len
 let side=([x,y])=>dx*(y-a[1])-dy*(x-a[0])
 let k=side([0,-300])
 let center=[dy*k,-300-dx*k],pos=d=>[center[0]+dx*d,center[1]+dy*d]
 let from=-365,to=365
 for(let j=0;j<2;j++){
  let dl=j?dy:dx
  if(abs(dl)<.0001)continue
  let v=((j?-592:-340)-center[j])/dl,w=((j?-53:340)-center[j])/dl
  from=max(from,min(v,w));to=min(to,max(v,w))
 }
 return {side,dx,dy,center,pos,a:pos(from),b:pos(to),theta:atan2(dy,dx),valid:to-from>45&&abs(k)<299}
}
function intersect(l,m){
 let d=m.dx*l.dy-m.dy*l.dx
 if(abs(d)<.04)return null
 let p=l.pos(-m.side(l.center)/d)
 if(!inRange(l,p)||!inRange(m,p))return null
 if(abs(p[0])<300&&p[1]>-585&&p[1]<-36)return p
}
function skim(l){
 let near=null,gap=13
 for(const poly of targetOutlines())for(const p of poly){
  const d=abs(l.side(p))
  if(d<gap&&inRange(l,p)){near=p;gap=d}
 }
 return near
}
function strike(a,b){
 if(storm||paused||betweenPhases()||counter?.fatalAt!==undefined||!['live','focus'].includes(mode))return
 if(!freeAngle()){
  // A rapid second input waits only for the current dash to land. Keep
  // each destination in order so no slash starts in the middle of a cut.
  if(cuts.length&&sceneTime-cuts.at(-1).time<dash.entry+dash.cross){
   if(cuts.length+buffered.length<cutLimit())buffered.push(b)
   return
  }
  if(!review)a=originPoint()
 }
 if(freeAngle()&&dist(a,b)<15)return
 if(!freeAngle()&&mode==='live'){
  snapshotBody()
  exitsAtFocus=landingBounds(silhouette)
 }
 let l=freeAngle()?slashLine(a,b):aimedLine(a,b)
 if(!l){note('AIM THROUGH THE ALIEN');return}
 if(!l.valid){note('SWIPE ACROSS THE ALIEN');return}
 if(review&&injuryRig){
  const original=review.cuts[cuts.length]
  injuryTime=original.injuryTime
  if(original.beforeCounter)counter={...original.beforeCounter}
 }
 l.hits=fighting()?[]:targetOutlines().map(p=>touches(l,p))
 const breach=l.hits.some(Boolean)
 let near=!fighting()&&!breach&&!!skim(l)
 let crosses=cuts.map(m=>intersect(l,m)).filter(Boolean)
 if(l.half)crosses=crosses.filter((p,i)=>dist(p,l.a)>1&&crosses.findIndex(q=>dist(p,q)<1)===i)
 let fast=now-cutTime<.91
 if(freeAngle()&&cuts.some(m=>abs(m.side(l.center))<5&&abs(m.dx*l.dy-m.dy*l.dx)<.032)){note('ALREADY CUT');return}
 if(mode==='live')focus()
 l.material=cutTissue(l)
 const old=hero
 if(!cuts.length)drawSound()
 // Retain only occupied spans for the cooled, persistent cut marks.
 l.spans=[]
 const occupied=currentContact(l)
 const extent=l.half||590
 for(let k=-extent,start=null;;k=min(k+1,extent)){
  const covered=k<extent&&occupied(l.pos(k))
  if(covered&&start===null)start=k
  if(!covered&&start!==null){
   if(k-start>2)l.spans.push([start,k])
   start=null
  }
  if(k>=extent)break
 }
 l.gesture=[a,b]
 l.time=sceneTime;l.releasedAt=now;l.sign=cuts.length%3===2?1:-1;l.start=old;l.index=cuts.length;l.crosses=crosses
 l.variant=chooseFinish(l.index)
 prepareImpact(l)
 if(review)planDetail(l)
 recordInjury(l)
 l.bonus=breach?0:(fast?95:0)+(near?150:0)+min(3,crosses.length)*85
 l.title=breach?'ORGAN HIT':near?'CLOSE CUT':crosses.length?'CROSS CUT':fast?'QUICK DRAW':'CLEAN CUT'
 if(review){
  const original=review.cuts[l.index]
  l.bonus=original.bonus;l.title=original.title
 }
 cuts.push(l);trails.push(l);cutTime=now
 if(fighting())fightStroke(l)
 else assess()
 resetDeadline();ui()
 note(l.title+(l.bonus?'   +'+l.bonus:''))
 hero=striking(l,0)
 cutSound(l,breach,near)
 puff(old.x,old.y,10,1)
 if(cuts.length===cutLimit())beginBarrage(l)
}
function focus(){
 focusAt=now;mode='focus';focusFrom={...hero};pace=0;fall=0
 snapshotBody()
 if(!freeAngle())exitsAtFocus=landingBounds(silhouette)
 injuryTime=0;injuryRig=captureAnatomy()
 pulseSound()
}
function undo(){
 if(mode!=='focus'||demo||review||betweenPhases()||counter?.fatalAt!==undefined)return
 aim=null;buffered.length=0
 if(!cuts.length)return harvesting()?revisitScan():reset()
 const l=cuts.pop(),previous=cuts.at(-1)
 counter=l.beforeCounter||null
 injuryTime=l.injuryTime||0
 if(previous)sceneTime=max(sceneTime,previous.time+shotAge(now-previous.releasedAt))
 else roofWind()
 hero=previous?striking(previous,sceneTime-previous.time):l.start
 cutTime=previous?.releasedAt??-10
 trails=trails.filter(t=>t!==l)
 if(!fighting())assess()
 resetDeadline();ui();note('UNDO')
 soundTone(580,270,.14,.09)
}
const baseScore=()=>organs.reduce((sum,_,i)=>sum+specimen(i).price,0)
const fitBonus=()=>carve.regions.reduce((sum,q,i)=>sum+round((q.fit||0)*specimen(i).price*.5),0)
const styleBonus=()=>cuts.reduce((s,l)=>s+l.bonus,0)
const efficiency=()=>(par()-cuts.length)*260
const scoreKey=i=>'kiru:harvest:'+(freeAngle()?'':style+':')+i
function bestRun(i){
 try{return +localStorage.getItem(scoreKey(i))||0}catch{return 0}
}
function campaignTotal(){
 return levels.reduce((sum,_,i)=>sum+bestRun(i),0)
}
function sheathe(){
 if(fighting()||scanning()||mode!=='focus'||!cuts.length||counter?.fatalAt!==undefined)return
 startReturn()
}
function startReturn(){
 // Roll once at the final stroke. Spotlight always directs its own close-up.
 cuts.at(-1).cutaway=review?review.speed===1||review.cuts.at(-1).cutaway:Math.random()<.5
 if(review&&review.cuts.at(-1).returnTime!==undefined)injuryTime=review.cuts.at(-1).returnTime
 else cuts.at(-1).returnTime=injuryTime
 mode='return';finAt=now;aim=null;buffered.length=0;autoAt=Infinity;focusFrom={...hero}
 cam.departure={x:cam.x-offsetX,y:cam.y,z:cam.z,r:cam.r}
 canvas.classList.remove('targeting')
 hud.classList.add('hidden')
 roofWind();rush(.24,.26)
 if(review&&airBus){
  const at=audioTime()
  airBus.gain.setTargetAtTime(.014,at+.42,.155)
  airBus.gain.setTargetAtTime(.32,at+clickAt+.18,.28)
 }
 if(storm){
  nextPulse=cuts.length;breakAt=clickAt+.68
  return
 }
 spill=prepareSpill()
 fragments=explode()
 nextPulse=0;breakAt=igniteAt+.08+min(1.1,cuts.length*.137)
 result=carve.ready
 score=result?max(0,baseScore()+fitBonus()+efficiency()+styleBonus()):0
}
function controlHero(dt){
 let r=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)
 if(demo)r=now-demoAt>.29&&now-demoAt<(compact() ? .41 : .74)?-1:0
 const x=hero.x
 if(r)facing=-r
 pace=mix(pace,r,1-Math.exp(-dt*19))
 hero.x=clamp(x+pace*dt*495,-369,compact()?412:862)
 hero.gait=((hero.gait||0)+abs(hero.x-x)/180)%1
 hero.run=abs(pace)
 fall+=dt*1950
 let h=(hero.height||0)-fall*dt
 if(h<=0){if(fall>500){puff(hero.x,-8,12);thud(.19)}h=fall=0}
 hero.height=h;hero.face=facing;hero.air=clamp(h/90)
 hero.low=hero.run*(.34-.17*cos(TAU*(hero.gait-.2)*2))*(1-hero.air)
 hero.y=-61-h+hero.low*20
 hero.angle=-.19*hero.run
 if(hero.run>.45&&!hero.air&&random()<dt*22)puff(hero.x,-8,2,.54)
}
function advance(dt){
 if(paused||review?.held)return
 if(review)dt=filmDelta(dt)
 if(mode==='menu'){
  now+=dt;sceneTime+=dt;clock+=dt
  paintAlien(clock,0,TAU)
  return
 }
 const stroke=mode==='focus'&&cuts.at(-1)
 const age=stroke?now-stroke.releasedAt:0
 const stepTime=stroke&&!review?shotAge(age+dt)-shotAge(age):dt
 sceneTime+=stepTime
 now+=dt
 injuryClock(dt)
 let elapsed=now-started
 if(mode==='live'){
  clock+=dt;walk=1-smooth((elapsed-.66)/.51);step=min(elapsed,1.1)*TAU
  offsetX=-108*(1-smooth(elapsed/1.14))
  if((elapsed>=.49&&elapsed-dt<.49)||(elapsed>=.99&&elapsed-dt<.99)){
   if(elapsed<.9)alienCall(stage)
   if(level().flying){
    puff(0,-12,12,1.5);rush(.58,.12)
   }else{
    puff((elapsed<.9?133:-133)-offsetX,-12,18);thud(.3);shake=4
   }
  }
  updateRig();controlHero(dt)
 }else if(mode==='focus'){
  if(scanning())advanceScan(dt)
  else if(cuts.length){
   hero=striking(stroke,sceneTime-stroke.time)
   if(buffered.length&&sceneTime-stroke.time>=dash.entry+dash.cross)strike(originPoint(),buffered.shift())
   if(aim)autoAt+=dt
   else if(now>=autoAt)sheathe()
  }else if(arriving()){
   advanceEntrance(dt)
  }else{
   const wind=now-focusAt,load=ease(wind/.24)
   hero.low=mix(focusFrom.low||0,1.27+.08*sin(wind*6),load)
   hero.y=focusFrom.y+(freeAngle()?(hero.low-(focusFrom.low||0))*20:0)
   hero.run=(focusFrom.run||0)*(1-load);hero.coil=load
   hero.angle=mix(focusFrom.angle||0,-.076,load);hero.sheath=1
  }
 }else if(mode==='barrage'){
  advanceBarrage(dt)
 }else if(mode==='return'){
  let u=now-finAt
  hero=landPose(u)
  if(u>=.34&&u-dt<.34){puff(hero.x,-10,22,1.2);thud(.35);shock(hero.x,-25,124,'#fff4ef');shake=5}
  if(u>=.53&&u-dt<.53)slideSound()
  if(u>=clickAt&&u-dt<clickAt){
   snapSound();shake=9;flash=.16
   if(!cutawayFinish())rush(.17,.125,.085)
  }
  if(u>.36&&fragments){
   let batches=max(1,Math.ceil(dt*72))
   while(batches-->0)if(fragments.next().done){fragments=null;break}
  }
  let interval=(breakAt-igniteAt-.08)/cuts.length
  while(nextPulse<cuts.length&&u>igniteAt+nextPulse*interval){
   let l=cuts[nextPulse];l.burn=now
   impactSound(nextPulse++);shake=9;flash=slashEffect==='classic'?.13:.045
   // Each new treatment carries its own directional hit and spray.
   if(slashEffect!=='classic')continue
   const state=injuryState()
   for(let p of [l.center,...l.crosses]){
    if(reacting(state))p=mapPoint(collapseFrame(state),p)
    burst(...p,23,1);shock(...p,130,'#ff3446')
   }
  }
  if(u>=breakAt){mode='impact';flash=1;shake=17;finalSound();while(fragments&&!fragments.next().done){}}
 }else if(mode==='impact'&&now-finAt>breakAt+.151){
  if(storm)shatterBurst()
  else if(reacting(injuryState()))placeFragments(injuryState())
  mode='fall';shake=16;flash=.32
  if(!storm)for(let l of cuts)for(let i=0;i<5;i++){
   let p=l.pos(l.half?(random()*2-1)*l.half:random()*395-197)
   if(solid(p))burst(...p,15,1.6,bio)
  }
 }else if(mode==='fall'){
  let u=now-finAt-breakAt
  debris(dt,u)
  if(u>=1.36&&u-dt<1.36){
   for(let {x,y,id} of cutouts){
    const col=specimen(id).light
    shock(x,y-43,140,col,.5);burst(x,y-43,38,1.1,col)
   }
   if(cutouts.length)collectSound();else thud(.44)
  }
  if(u>=2.05&&u-dt<2.05&&cutouts.length){burst(home()-33,-76,48,1);shock(home()-33,-76,130,'#ffce74');shake=4}
  if(u>(review?3.28:demo?3.2:2.53)){endClip(true);finish()}
 }
 if(mode==='focus'&&bout?.wonAt&&now-bout.wonAt>=.39)beginScan()
 if(mode==='focus'&&counter&&(!aim||review||counter.fatalAt!==undefined))advanceCounter()
 if(mode==='return'||mode==='impact'||mode==='fall')advanceFlex()
 if(spill&&!paused)advanceSpill()
 if(demo||review)playDemo()
 for(let l of trails){
  if(!l.fired&&sceneTime-l.time>=dash.hit){
   l.fired=true;flash=.105
   if(fighting()){
    fightStatus(visibleInjury())
    if(bout.wonAt&&l===cuts.at(-1)){
     flash=.25
     note(level().name.toUpperCase()+' DISABLED')
     thud(.38)
     const p=l.injury.eye?.index===l.index?eyePoint():l.rift?l.pos(l.rift.mid):l.center
     shock(...p,142,cyan,.31)
     burst(...p,23,1.3)
    }
   }
   strikeSparks(l)
   for(let p of l.crosses){burst(...p,10,.85);shock(...p,53,'#ffafbd',.27)}
  }
 }
 trails=trails.filter(l=>sceneTime-l.time<.8)
 if(now-chainAt>1.23)$('#chain').style.opacity='0'
 if(aim){
  if(!freeAngle()&&!demo&&!review)aim.a=nextOrigin()
  updateAimCamera(dt)
 }
 else if(stepTime>0&&!scanning())track(stepTime)
 if(review)directShot()
 const decay=mode==='focus'&&counter?.result==='hit'?dt:stepTime
 shake*=Math.exp(-decay*17);flash*=Math.exp(-decay*20)
 updateCountdown()
}
function track(dt){
 if(mode==='barrage')return trackBarrage(dt)
 if(mode==='return')return cutawayFinish()?frameCutaway():frameSheath(now-finAt)
 let x=246,y=-278,z=1,r=0,k=4
 let l=cuts.at(-1),age=l?sceneTime-l.time:Infinity
 if(mode==='live'){
  x+=offsetX*.24+(hero.x-650)*.28;y+=min(0,hero.y+61)*.18
  if(!freeAngle())y-=54
  z=1+.016*sin(clock*.76)
 }else if(mode==='focus'){
  x=185;y=freeAngle()?-280:-336;r=.025;z=1.08
  if(l){
   x=hero.x*.42;y=-302+.22*(hero.y+302);z=1.15+.13*(1-ease((age-.1)/.43))
   r=(l.index%2?-1:1)*(-.035-.063*(1-ease((age-.1)/.58)))
   k=age<.14?22:5
  }
 }else{
  const d=now-finAt-breakAt,v=1-smooth((d-.56)/1.42)
  x=247-v*80;r=-.104*v;z=1+v*.098;k=12
 }
 if(compact()){
  z*=mode==='focus'&&cuts.length?1.09:1
  x=mode==='focus'?x*.25:66+offsetX*.42+(hero.x-home())*.19
  if(!freeAngle()&&mode==='focus'&&l){
   // Leave the far wing or tentacle in reach after crossing a wide enemy.
   const wide=fighting()&&(stage===3||stage===4||stage===5)
   x=offsetX+(wide?.11:.18)*hero.x
   if(wide)z=min(z,1.105+.1*(1-ease(age/.33)))
  }
 }
 const m=1-Math.exp(-dt*k)
 cam.x=mix(cam.x,x,m);cam.y=mix(cam.y,y,m);cam.z=mix(cam.z,z,m);cam.r=mix(cam.r,r,m)
}
// Demonstration gestures in the moving alien's local coordinates. They go
// through the same aim, slash and partition tests as player input.
const examples=[
 [[[-138,172],[58,-191]],[[-57,-190],[139,173]],[[222,61],[-222,61]]],
 [[[-175,112],[11,-234]],[[-98,-222],[95,139]],[[224,35],[-251,16]]],
 [[[-224,195],[224,-195]],[[109,-220],[101,220]],[[231,201],[-231,-201]],[[-111,-218],[-100,221]]],
 [[[236,7],[-236,-25]],[[-124,194],[-73,-208]],[[-226,-88],[229,-119]],[[108,-203],[82,197]],[[226,111],[-226,77]]],
 [[[-38,222],[38,-222]],[[-232,-114],[232,-53]],[[135,-210],[91,206]],[[243,107],[-246,56]],[[-139,204],[-96,-219]]],
 [[[252,2],[-252,2]],[[-113,219],[-127,-216]],[[-256,-101],[247,-89]],[[126,-214],[114,216]],[[218,90],[-228,100]],[[128,189],[-84,-197]]]
]
function playDemo(){
 let u=now-demoAt
 if(mode==='live'&&u>.74){
  focus()
  demoMoves=fighting()?[]:freeAngle()?examples[stage].map(pair=>pair.map(localPoint)):aimedDemo()
 }
 if(mode!=='focus'||betweenPhases())return
 if(review){
  if(demoStep<demoMoves.length&&u>=review.times[demoStep]){
   strike(...demoMoves[demoStep++])
  }
  if(u>review.times.at(-1)+.52)sheathe()
  return
 }
 if(fighting()){
  const due=1.56+demoStep*.81
  if(u>due-.19){
   const a=originPoint(),b=aim?.b||fightDemoTarget()
   aim={a,b}
   if(u>=due){aim=null;strike(a,b);demoStep++}
  }
  return
 }
 let at=1.56+demoStep*.7
 if(demoStep<demoMoves.length&&u>at-.165){
  let [a,b]=demoMoves[demoStep]
  aim={a,b:a.map((v,j)=>mix(v,b[j],smooth((u-at+.165)/.16)))}
  if(u>=at){aim=null;strike(a,b);demoStep++}
 }
 if(u>demoMoves.length*.7+1.49)sheathe()
}
// Keep the frozen rig and exact gestures. Compress only the pauses between cuts.
function replay(speed=1,{sameTake=false}={}){
 counter=null
 resetFlex()
 spill=null
 storm=null;buffered.length=0;fragments=null
 aim=null;flash=shake=0;keys.clear()
 review={cuts,score,result,carve,broken,cutouts,signature:readStyle()}
 if(harvesting())replayFight()
 review.entrance=planEntrance(review.harvest||review.cuts,review.cuts[0].start,sameTake)
 demoMoves=review.cuts.map(l=>l.gesture)
 demoStep=0;demoAt=now
 cuts=[];trails=[];chips=[];fx=[];chunks=[];dusts=[];cutTime=-10
 openTake(speed)
 cam={x:compact()?55:243,y:-278,z:1,r:0}
 hud.hidden=true
 focus();hero=entrancePose(review.entrance,0);assess();ui();directShot()
}
function showPanel(tag,title,html,buttons){
 paused=true
 $('#eyebrow').textContent=tag;$('h1').textContent=title;$('#summary').innerHTML=html
 $('#actions').replaceChildren()
 const honors=$('#distinctions')
 honors.hidden=!buttons.some(([,run])=>run===replay)
 // The finish textures are baked during the return or barrage.
 panelEffect.hidden=!['live','focus','done'].includes(mode)
 $('#clipRow').hidden=honors.hidden||!filmFormat()
 honors.replaceChildren()
 if(!honors.hidden)for(const trait of readStyle().traits){
  const row=document.createElement('div'),name=document.createElement('strong')
  name.textContent=trait.name
  row.append(name,trait.why);honors.append(row)
 }
 buttons.forEach(([s,f],i)=>{
  let b=document.createElement('button');b.textContent=s
  if(i===buttons.length-1)b.className='solid'
  b.onclick=()=>{if(ac&&!offline)ac.resume();dialog.close();paused=false;f()};$('#actions').append(b)
 })
 dialog.showModal();$('#actions').lastChild.focus()
}
function restoreTake(){
  endClip(false)
  if(review.held)holdFilm(false)
  cinema.hidden=true;hud.hidden=false;hud.classList.add('hidden')
  if(review.finishedBout){
   bout=review.finishedBout;review.cuts=review.harvest
   picker.hidden=true;hud.classList.remove('scanning');updateTargets()
  }
  cuts=review.cuts;score=review.score;result=review.result
  cutouts=review.cutouts;carve=review.carve;broken=review.broken;review=null;aim=null
}
function finish(){
 mode='done'
 if(demo){reset();return}
 if(review)restoreTake()
 // A replay may be skipped before the barrage itself begins.
 if(cuts.length===cutLimit()){
  showPanel(level().name+'   /   '+cuts.length+' slashes','Thousand Cuts',
   '<p>All organs destroyed. <strong>0 CR</strong> recovered.</p><p>Sheathe before slash '+cutLimit()+' to save your harvest.</p>',
   [['Main menu',openMenu],['Replay',replay],['Retry',()=>reset()]])
  return
 }
 let best=bestRun(stage),last=stage===levels.length-1
 if(result&&score>best){
  best=score
  try{localStorage.setItem(scoreKey(stage),String(best))}catch{}
 }
 let grade=score>=baseScore()+630?'S':score>=baseScore()?'A':score>=baseScore()*.84?'B':'C'
 const breakdown='<div class="earnings"><span class="rank">'+grade+'</span><div><strong>'+credits(score)+'</strong><small>Personal best '+credits(best)+'</small></div></div>'+
  '<div class="prices"><span>Organs <b>'+credits(baseScore())+'</b></span><span>Precision <b>+'+fitBonus()+'</b></span><span>Style <b>+'+styleBonus()+'</b></span><span>'+cuts.length+' cuts / par '+par()+' <b>'+(efficiency()>0?'+':'')+efficiency()+'</b></span></div>'
 const phaseSummary=harvesting()?'   /   Fight '+bout.spent+'   ·   Harvest '+cuts.length:''
 showPanel(pad(stage+1)+'   /   '+level().name+phaseSummary,
 result?(last?'Hunt complete':'Harvest secured'):broken.some(Boolean)?'Organ damaged':'Incomplete cut',
 result?breakdown+(last?'<p>Combined best payouts · '+credits(campaignTotal())+'</p>':''):'<p>'+advice(carve)+'</p>',
 result?[['Main menu',openMenu],['Retry',()=>reset()],['Replay',replay],[last?'Play again':'Next hunt',()=>reset(stage+1)]]:[['Main menu',openMenu],['Retry',()=>reset()]])
 if(result){
  showCutouts()
  // In short landscape views the samples can push Replay below the fold.
  $('#actions').scrollIntoView({block:'nearest'})
 }
}
function pause(){
 if(paused||mode==='menu'||counter?.fatalAt!==undefined)return
 if(ac&&!offline)ac.suspend()
 if(aim?.keyboard)ui()
 aim=null;keys.clear()
 showPanel('Kiru   /   '+style,'Paused',
 '<p><strong>'+controls()+'</strong> '+(bout?'<strong>Fight</strong> · '+encounter().task+'. Hold aim to stop the attack clock. Slash clear of the target or disable its source. The second hit ends the hunt. Combat cuts cannot hurt hidden organs.</p><p><strong>Harvest</strong> · Choose a bounty after the fight. ':'')+'Enclose each organ with at least three cuts. Keep every edge inside the alien. Red warns of damage. Cyan means the organ is free.</p><p>After each slash the alien moves in extreme slow motion until you aim. During harvest, start the next cut within <strong>'+chainSeconds+' seconds</strong> or the samurai will sheathe. Aiming pauses the countdown. At <strong>'+cutLimit()+' slashes</strong>, Thousand Cuts destroys every organ, including those already free. Sheathe earlier to secure the harvest.</p><p>Combined best payouts · <strong>'+credits(campaignTotal())+'</strong></p><p><strong>A / D</strong> Move &nbsp; <strong>W</strong> Jump &nbsp; <strong>Z</strong> Undo &nbsp; <strong>R</strong> Restart<br><strong>F</strong> Aim with arrows &nbsp; <strong>Enter</strong> Slash<br><strong>P</strong> Demo &nbsp; <strong>M</strong> Sound &nbsp; <strong>Esc</strong> Pause</p>',
 [['Main menu',openMenu],['Restart',()=>reset()],['History',()=>{window.top.location.href=(/\/versions\/v\d+\//.test(location.pathname)?'../../':'')+'Kiru-History.html'}],['Resume',()=>{}]])
}
function togglePause(){
 if(!paused)pause()
 else if(mode!=='done'&&mode!=='defeat'){if(ac&&!offline)ac.resume();dialog.close();paused=false}
}
canvas.onpointerdown=e=>{
 if(paused||mode==='menu'||!e.isPrimary||counter?.fatalAt!==undefined)return
 enableAudio()
 if(review){finish();return}
 if(demo){reset();return}
 if(betweenPhases())return
 if(e.button===2){sheathe();return}
 if(e.button||!['live','focus'].includes(mode))return
 canvas.setPointerCapture(e.pointerId)
 if(mode==='live')focus()
 if(aim?.keyboard)ui()
 if(!freeAngle())cursor=pointerLocation(e)
 aim=pointerAim(e)
}
canvas.oncontextmenu=e=>e.preventDefault()
function pointerLocation(e){return {clientX:e.clientX,clientY:e.clientY,touch:e.pointerType==='touch'}}
canvas.onpointermove=e=>{
 if(paused||demo||review||!e.isPrimary||aim?.keyboard)return
 if(!freeAngle())cursor=pointerLocation(e)
 if(aim)aim.b=pos(e)
}
canvas.onpointerup=e=>{
 if(!aim||aim.keyboard||!e.isPrimary||demo||review||e.button)return
 let a=aim.a;aim=null
 if(!freeAngle())cursor=pointerLocation(e)
 const b=pos(e)
 if(!freeAngle()||dist(a,b)>=15)strike(a,b)
 if(!cuts.length)cancelFocus()
}
function cancelFocus(){
 if(mode!=='focus'||cuts.length||review||demo||harvesting()||scanning())return
 // A canceled first hold releases the captured heart with the rest of the rig.
 injuryRig=null;injuryTime=0;exitsAtFocus=null
 hero=focusFrom;started+=now-focusAt;mode='live';focusAt=Infinity
}
canvas.onpointercancel=()=>{aim=null;cancelFocus()}
dialog.oncancel=e=>{e.preventDefault();togglePause()}
function toggleDemo(){enableAudio();reset(stage,!demo)}
$('#watch').onclick=()=>harvesting()&&!demo?revisitScan():toggleDemo()
$('#help').onclick=togglePause
$('#finish').onclick=sheathe
// A tap immediately after a swipe can arrive without a synthetic click.
// sheathe() ignores a later click once the return animation has started.
$('#finish').onpointerup=e=>{
 if(e.isPrimary&&e.pointerType==='touch'&&e.currentTarget.contains(document.elementFromPoint(e.clientX,e.clientY)))sheathe()
}
$('#undo').onclick=undo
$('#reset').onclick=()=>reset()
$('#sound').onclick=toggleAudio
document.addEventListener('visibilitychange',()=>{
 if(!ac||offline)return
 if(document.hidden)ac.suspend()
 else if(!review?.held&&(!paused||mode==='done'))ac.resume()
})
onblur=()=>{
 keys.clear()
 if(aim?.keyboard)ui()
 if(!demo)aim=null
}
function aimKeys(e){
 if(review||demo||betweenPhases()||counter?.fatalAt!==undefined||!['live','focus'].includes(mode))return false
 const key=e.code
 if(key==='KeyF'&&!e.repeat){
  if(aim&&!aim.keyboard)return false
  if(aim){aim=null;cancelFocus();ui();return true}
  enableAudio()
  if(mode==='live')focus()
  aim={keyboard:true,angle:0,offset:52}
  if(!freeAngle()){
   aim.a=nextOrigin()
   aim.b=cursor?pos(cursor):defaultTarget()
  }
 }else if(!aim?.keyboard)return false
 else if(key==='Enter'){
  if(!e.repeat){
   const {a,b}=aim
   aim=null;strike(a,b);ui()
  }
  return true
 }else if(key==='Tab'){
  aim=null;cancelFocus();ui();return false
 }else if(key.startsWith('Arrow')){
  const dir=key==='ArrowLeft'||key==='ArrowUp'?-1:1
  if(!freeAngle()){
   const i=key==='ArrowLeft'||key==='ArrowRight'?0:1
   aim.b[i]=clamp(aim.b[i]+dir*(e.shiftKey?1:10),i?-680:-420,i?-16:420)
  }else if(key==='ArrowLeft'||key==='ArrowRight')aim.angle+=dir*PI/(e.shiftKey?180:36)
  else aim.offset=clamp(aim.offset+dir*(e.shiftKey?1:6),-235,235)
 }else return false
 if(!freeAngle()){
  $('#prompt').textContent='Arrows to aim   ·   Shift Fine   ·   Enter Slash'
  return true
 }
 const {angle:a,offset:d}=aim
 const end=k=>localPoint([k*cos(a)-d*sin(a),k*sin(a)+d*cos(a)])
 aim.a=end(-183);aim.b=end(183)
 $('#prompt').textContent='← → Rotate   ·   ↑ ↓ Slide   ·   Shift Fine   ·   Enter Slash'
 return true
}
onkeydown=e=>{
 if(armory.open||paused)return
 if(mode==='menu'){
  if(e.code==='Enter'&&!e.repeat&&!menu.contains(document.activeElement))$('#through').click()
  return
 }
 if(scanning()&&!demo&&!review){
  if(/^Digit[1234]$/.test(e.code)&&!e.repeat)chooseBounty(Number(e.code.slice(-1))-1)
  if(e.code==='Enter'||e.code==='Space')return
 }
 if(aimKeys(e)){e.preventDefault();return}
 if(e.repeat)return
 if(!review?.held)enableAudio()
 if(review&&e.code!=='KeyM'){
  if(e.code==='Escape'){e.preventDefault();finish()}
  if(recording){if(e.code==='Space')e.preventDefault();return}
  if(e.code==='KeyR')rewindFilm()
  if(e.code==='KeyH')$('#spotFilm').click()
  if(e.code==='Space'){e.preventDefault();holdFilm(!review.held)}
  return
 }
 if(e.code==='Space'){e.preventDefault();sheathe()}
 if(e.code==='Escape'){e.preventDefault();togglePause()}
 if(e.code==='KeyZ')undo()
 if(e.code==='KeyR')reset()
 if(e.code==='KeyP')toggleDemo()
 if(e.code==='KeyM')toggleAudio()
 if(['KeyW','ArrowUp'].includes(e.code)&&mode==='live'&&fall===0){fall=-844;puff(hero.x,-10,10);rush(.15,.1)}
 keys.add(e.code)
}
onkeyup=e=>keys.delete(e.code)
