// The outer fight cuts the active rig. Only strokes made after choosing a
// bounty enter the closed-region solver for the newly exposed tissue.
let bout=null
const fighting=()=>bout?.phase==='fight'
const scanning=()=>bout?.phase==='scan'
const harvesting=()=>bout?.phase==='harvest'
const betweenPhases=()=>scanning()||!!bout?.wonAt
const picker=document.getElementById('picker')
// A goal names one attachment or one eye on the actual painted anatomy.
// Paired attachments have independent collision masks and windups.
function pair(kind,index,label,attack){
 return [-1,1].map(side=>({kind,side,index,label,attack,id:kind+':'+side+':'+index}))
}
function sight(eye,label,attack){
 return {kind:'eye',eye,label,attack,id:'eye:'+eye}
}
const encounters=[
 {goals:[...pair('arm',0,'ARM','claw'),sight(0,'EYE','beam')],
  task:'Sever both arms and strike the marked eye'},
 {goals:[...pair('frond',4,'FROND','chime'),sight(0,'BELL EYE','lull')],
  task:'Cut both outer fronds and strike the bell eye'},
 {goals:[...pair('claw',0,'SICKLE','shear'),...pair('leg',0,'LEG','spike')],
  task:'Sever both sickles and both legs'},
 {goals:[...pair('wing',0,'WING','gale'),sight(0,'EYE','silk'),sight(1,'EYE','silk')],
  task:'Shear both wings and strike both eyes'},
 {goals:[...pair('tentacle',0,'HIGH TIP','hook'),...pair('tentacle',1,'LOW TIP','tide')],
  task:'Cut the four marked tentacles'},
 {goals:[...pair('arm',0,'TOP ARM','nova'),...pair('arm',1,'LOW ARM','nova'),sight(6,'CROWN','prism')],
  task:'Sever all four arms and strike the crown eye'}
]
const encounter=()=>encounters[stage]
const goals=()=>encounter().goals
const partFor=(state,g)=>state.limbs.find(p=>p.id===g.id)
const disabledAt=(state,g)=>g.kind==='eye'?state.struck[g.eye]:partFor(state,g)?.lost
function disabledParts(state){
 return goals().map(g=>!!state&&disabledAt(state,g)!==undefined)
}
function newBout(){
 return freeAngle()?null:{phase:'fight',live:[],spent:0}
}
function fightPrompt(done){
 if(!done.some(Boolean))return encounter().task
 const left=goals().filter((_,i)=>!done[i])
 if(!left.length)return level().name+' disabled'
 if(stage===4)return 'Sever the '+left.length+' remaining tentacle'+(left.length===1?'':'s')
 const remaining=[]
 for(const kind of new Set(left.map(g=>g.kind))){
  const parts=left.filter(p=>p.kind===kind),g=parts[0]
  const where=parts.length===1&&g.side?(g.side<0?'left ':'right '):''
  const name=kind==='eye'?g.label.toLowerCase():kind==='claw'?'sickle':kind
  remaining.push((parts.length>1?parts.length+' ':where)+name+(parts.length>1?'s':''))
 }
 return 'Remaining  ·  '+remaining.join('  +  ')
}
function fightStatus(state){
 const done=disabledParts(state),count=done.filter(Boolean).length
 $('#progress').textContent='FIGHT    /    '+count+' OF '+done.length+' DISABLED'
 const groups=[...new Set(goals().map(g=>g.label))]
 $('#bounty').innerHTML=groups.map(label=>{
  const ids=goals().map((g,i)=>g.label===label?i:-1).filter(i=>i>=0)
  const n=ids.filter(i=>done[i]).length,full=n===ids.length
  return '<div class="part'+(full?' down':'')+'"><i>'+(full?'✓':'')+'</i>'+label+
   (ids.length>1?'S '+n+'/'+ids.length:'')+'</div>'
 }).join('')
 $('#prompt').textContent=demo?'Demo · Click to play':fightPrompt(done)
 $('#finish').hidden=true
 $('#undo').hidden=!cuts.length||demo||!!bout.wonAt
 $('#par').textContent='LIMIT  '+cutLimit()
 if(!demo&&cuts.length>=cutLimit()-2)$('#prompt').textContent=cuts.length===cutLimit()-1?
  'Next slash destroys the bounty':'Thousand Cuts in 2 slashes'
}
function fightStroke(l){
 const down=disabledParts(l.injury)
 const prev=disabledParts(cuts.at(-2)?.injury)
 l.bonus=0
 const removed=goals().filter((g,i)=>down[i]&&!prev[i])
 const first=removed[0]
 l.title=!first?'REPOSITION':removed.length>1?removed.length+' PARTS DISABLED':
  first.kind==='eye'?first.label+' DISABLED':first.label+' SEVERED'
 counterCut(l)
 if(down.every(Boolean)&&cuts.length<cutLimit()){
  // Wait for the final dash. Inputs already queued for combat cannot
  // silently spend the first harvest stroke or select a bounty.
  bout.wonAt=now
  aim=null;buffered.length=0
 }
}
const bonusOrgans=[[ -99,-29,'gland',.78],[64,18,'lung',.78]]
const nativePar=[5,5,7,7,7,9]
const bounties=levels.map((enemy,n)=>{
 const all=bonusOrgans[n]?[...enemy.organs,bonusOrgans[n]]:enemy.organs
 const list=all.map(entry=>({name:specimens[entry[2]].name,organs:[entry],par:5}))
 list.push({name:all.length===2?'Both organs':'All organs',organs:all,par:Math.max(7,nativePar[n])})
 return list
})
bounties[0][1].route=[[-111,12],[-97,-73],[-23,-174],[-133,-5],[-53,-43]]
bounties[0][2].route=[[-136,41],[-38,-206],[-91,-99],[-75,77],[108,236],[-60,-152],[75,68]]
bounties[1][1].route=[[29,59],[71,-30],[158,-159],[-6,48],[131,-18]]
bounties[1][2].route=[[-100,24],[70,-179],[-5,-94],[-14,60],[88,250],[36,-153],[119,75]]
bounties[2][0].route=[[-70,76],[-54,-51],[30,-186],[-116,38],[19,-5]]
bounties[2][1].route=[[17,34],[50,-70],[178,-194],[-8,27],[135,-8]]
bounties[3][0].route=[[-54,5],[-28,-114],[82,-251],[-95,-60],[49,-58]]
bounties[3][1].route=[[10,94],[36,-30],[147,-123],[-30,65],[93,32]]
bounties[4][0].route=[[-65,42],[-61,-100],[64,-205],[-141,14],[-1,-55]]
bounties[4][1].route=[[48,78],[36,-46],[119,-171],[9,64],[134,24]]
bounties[5][0].route=[[-112,-3],[-56,-111],[28,-230],[-154,10],[-13,-44]]
bounties[5][1].route=[[45,21],[85,-105],[166,-227],[28,-23],[138,-47]]
bounties[5][2].route=[[-14,116],[24,3],[104,-122],[-52,81],[83,36]]
const choices=()=>bounties[stage]
const defaultChoice=()=>bonusOrgans[stage]?0:choices().length-1
const selectedOffer=()=>choices()[bout.choice]
function populatePicker(){
 const row=picker.querySelector('div')
 row.replaceChildren()
 for(const [i,offer] of choices().entries()){
  const items=offer.organs.map(e=>specimens[e[2]])
  const icons=items.map(({shape,tint,light})=>'<svg viewBox="-45 -45 90 90" aria-hidden="true"><polygon points="'+shape.join(' ')+'" fill="'+tint+'" stroke="'+light+'" stroke-width="4"/></svg>').join('')
  const button=document.createElement('button')
  button.innerHTML='<i>'+icons+'</i><span>'+offer.name+'<small>'+credits(items.reduce((s,x)=>s+x.price,0))+'</small></span><b>'+(i+1)+'</b>'
  button.onclick=()=>chooseBounty(i)
  row.append(button)
 }
}
function setOffer(id){
 bout.level={...levels[stage],organs:choices()[id].organs}
 updateTargets()
 injuryRig={...bout.body,...organRig(),impulses:[]}
 assess()
}
function beginScan(){
 const body=injuryState()
 bout={phase:'scan',battle:cuts,body,scanAt:now,spent:cuts.length,clock:injuryTime}
 focusFrom=hero
 cuts=[];trails=[];aim=null;buffered.length=0
 autoAt=Infinity;counter=null;cutTime=-10
 chainAt=-10;$('#chain').style.opacity='0'
 populatePicker()
 setOffer(choices().length-1)
 hud.classList.add('scanning')
 canvas.classList.remove('targeting')
 rush(.29,.22)
 soundTone(117,520,.73,.09,0,.11,'triangle')
 ui()
}
function advanceScan(dt){
 const u=now-bout.scanAt
 injuryTime=bout.clock+.085*smooth(u/.71)
 hero=landPose(u)
 const p=smooth(u/.63)
 hero.x=mix(hero.x,home(),p);hero.y=mix(hero.y,-61,p)
 hero.sheath=mix(hero.sheath,1,p)
 const follow=1-Math.exp(-10*dt)
 cam.x=mix(cam.x,compact()?31:206,follow)
 cam.y=mix(cam.y,compact()?-279:-312,follow)
 cam.r*=Math.exp(-12*dt);cam.z=mix(cam.z,compact()?1:1.04,follow)
 if(u>=.63&&!bout.open){
  bout.open=true
  snapSound();flash=.17;shake=5
  soundTone(522,780,.33,.059,.1)
  soundTone(784,1046,.41,.057,.19)
  if(!demo&&!review){
   picker.hidden=false
   picker.querySelector('button').focus({preventScroll:true})
  }
 }
 if((demo||review)&&u>=1.42)chooseBounty(review?.choice??defaultChoice())
}
function chooseBounty(id){
 if(!scanning()||!bout.open||paused||!choices()[id])return
 picker.hidden=true
 hud.classList.remove('scanning')
 bout.phase='harvest';bout.choice=id
 injuryTime=bout.clock+.085
 hero={x:home(),y:-61,face:1,sheath:1,low:0,run:0,air:0}
 focusFrom=hero;focusAt=now
 setOffer(id)
 if(!demo&&!review)canvas.classList.add('targeting')
 if(review){
  review.cuts=review.harvest
  review.times=cueSheet(review.cuts,.32)
  demoMoves=review.cuts.map(l=>l.gesture)
 }else if(demo)demoMoves=aimedDemo()
 demoAt=now;demoStep=0
 cursor=null
 ui();note('HARVEST')
 soundTone(660,990,.22,.055)
}
function revisitScan(){
 if(!harvesting()||cuts.length||demo||review)return
 aim=null;cursor=null
 bout.phase='scan';bout.open=true
 setOffer(choices().length-1)
 canvas.classList.remove('targeting')
 hud.classList.add('scanning')
 picker.hidden=false
 picker.querySelectorAll('button')[bout.choice].focus({preventScroll:true})
 ui()
}
function replayFight(){
 review.harvest=review.cuts;review.choice=bout.choice
 review.finishedBout=bout
 review.cuts=bout.battle
 bout=newBout()
 updateTargets()
}
// Demonstrations plan one real crossing at a time. Sample the remaining
// masks and favor a transverse cut that can sever more than one attachment.
function fightDemoTarget(){
 const state=injuryState(),pose=injuryPose(state),a=originPoint()
 if(!stage&&!cuts.length)return localPoint([0,43])
 const active=goals().filter(g=>disabledAt(state,g)===undefined)
 const points=active.map(g=>goalPoint(g,state,pose))
 const angles=active.map(g=>{
  if(g.kind==='eye')return
  const p=partFor(state,g),bent=armAngles(p,pose)
  return {frame:limbFrame(p,pose),part:bent?captureLimb(p,bent):p}
 })
 let best=0,plan=null
 const candidates=points.slice()
 for(const p of points)for(const q of points)if(p[0]<q[0])candidates.push([(p[0]+q[0])/2,(p[1]+q[1])/2])
 for(const p of candidates){
  const l=aimedLine(a,p)
  if(!l)continue
  let score=0
  active.forEach((g,i)=>{
   const b=angles[i]
   if(b){
    if(abs(l.side(points[i]))<145&&splitLimb(b.part,l,b.frame).piece)score+=1
   }else if(touches(l,state.eyes[g.eye].poly.map(v=>mapPoint(pose.body.multiply(pose.head),v))))score+=.97
  })
  score-=dist(l.b,a)<150?.1:0
  if(score>best){plan=p;best=score}
  if(score>=active.length-.05)break
 }
 if(plan)return plan
 // Reposition to get an angle across a limb when the current ray runs along it.
 const p=points[0]||[0,-320],vx=p[0]-a[0],vy=p[1]-a[1]
 const f=(cuts.length%2?-1:1)*155/max(1,hypot(vx,vy))
 const next=[p[0]-vy*f,p[1]+vx*f]
 return aimedLine(a,next)?next:localPoint([0,0])
}
function armMark(p,pose){
 const a=armAngles(p,pose)
 const frame=a?pose.body.multiply(turnAt(p.joints[0],p.side*a.shoulder)):limbFrame(p,pose)
 return mapPoint(frame,p.joints[1])
}
function markOnLimb(kind,joints,mid){
 const [root,end,tip]=joints
 if(mid)return mid
 const blend=(a,b,f)=>[mix(a[0],b[0],f),mix(a[1],b[1],f)]
 if(kind==='leg')return blend(root,end,.53)
 if(kind==='claw')return blend(end,tip,.49)
 if(kind==='wing')return blend(root,end,.73)
 return end
}
function goalPoint(g,state,pose){
 if(g.kind==='eye')return mapPoint(pose.body.multiply(pose.head),state.eyes[g.eye].center)
 const p=partFor(state,g)
 if(g.kind==='arm')return armMark(p,pose)
 return mapPoint(limbFrame(p,pose),markOnLimb(p.kind,p.joints,p.mid))
}
// Sample launch poses while drawing the walk-in. No second raster pass.
function liveLimb(part){
 const i=goals().findIndex(g=>g.id===part.id)
 if(i<0)return
 const joints=[]
 function joint(m,point=[0,0]){
  joints.push(mapPoint(bout.inverse.multiply(m),point))
  if(joints.length===(part.kind==='claw'?3:2))bout.live[i]=markOnLimb(part.kind,joints)
 }
 function trace(points){
  bout.live[i]=mapPoint(bout.inverse.multiply(c.getTransform()),points[17])
 }
 trace.live=true
 return {shoulder:0,elbow:0,wrist:0,joint,trace}
}
function liveEye(){
 let index=0
 return {trace:(m,rx,ry,cy=-2)=>{
  const i=goals().findIndex(g=>g.eye===index)
  if(i>=0)bout.live[i]=mapPoint(bout.inverse.multiply(m),[0,cy])
  index++
 }}
}
function drawMarks(state){
 const done=disabledParts(state)
 const pose=state&&injuryPose(state)
 const marks=pose?goals().map((g,i)=>done[i]?null:goalPoint(g,state,pose)):bout.live
 c.save()
 const z=scale*cam.z
 for(let i=0;i<marks.length;i++){
  if(done[i]||!marks[i])continue
  const eye=goals()[i].kind==='eye'
  const [x,y]=marks[i],r=(eye?19:23)/max(.73,z),col='#ffd181'
  const beat=.5+.5*sin(6*(mode==='live'?clock:injuryTime/reactionRate)+i)
  c.save();c.translate(x,y)
  glow(0,0,r*2,'#ff4a19',.29+beat*.14)
  for(let j=0;j<4;j++){
   c.rotate(PI/2)
   const k=r+beat*3
   const pts=[k-8,-7,k,0,k-8,7]
   line(pts,'#150d1e',5/z);line(pts,col,2/z)
  }
  if(!eye)line([-6,5,6,-5],rim,2/z)
  c.restore()
 }
 c.restore()
}
function scanLight(){
 const t=now-bout.scanAt
 if(t>1.32)return
 const edge=-680+712*smooth((t-.15)/.88)
 c.save()
 c.globalAlpha*=sin(PI*clamp((t-.11)/1.1))
 c.globalCompositeOperation='lighter'
 glow(0,edge,507,cyan,.64,30)
 line([-395,edge,395,edge],cyan,2)
 for(let i=0;i<32;i++){
  const x=-390+i*25
  line([x,edge-6,x,edge+6],rim,1)
 }
 c.restore()
}
function scanHud(){
 $('#progress').textContent='FIGHT COMPLETE   /   '+bout.spent+(bout.spent===1?' SLASH':' SLASHES')
 $('#bounty').replaceChildren()
 $('#par').textContent='DISABLED'
 $('#num').textContent=pad(bout.spent)
 $('#finish').hidden=$('#undo').hidden=$('#watch').hidden=true
 $('#prompt').textContent=''
}
