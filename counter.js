// Each attack locks a landing in stage coordinates. The fighter may keep moving.
let counter=null
function landingOf(l){
 const p=striking(l,shotAge(1))
 return [p.x,p.y]
}
function readyArm(state,side){
 return state.limbs.find(p=>p.kind==='arm'&&p.side===side&&p.lost===undefined&&p.id!==state.eye?.hand)
}
function clawPoint(arm){
 return mapPoint(limbFrame(arm,injuryPose(injuryState())),arm.joints[2])
}
function eyePoint(){
 const state=injuryState(),pose=injuryPose(state)
 return mapPoint(pose.body.multiply(pose.head),state.eyes[0].center)
}
function sourceOf(q){
 if(q.g){
  const s=injuryState()
  return goalPoint(q.g,s,injuryPose(s))
 }
 return q.arm?clawPoint(q.arm):eyePoint()
}
function counterCut(l){
 if(!fighting())return
 l.beforeCounter=counter&&{...counter}

 if(counter&&!counter.result){
  const q=counter
  if(q.g)q.stop=disabledAt(l.injury,q.g)
  else if(q.arm){
   const arm=l.injury.limbs.find(p=>p.id===q.arm.id)
   if(arm.lost!==undefined)q.stop=arm.lost
   else if(l.injury.eye?.hand===arm.id)q.stop=l.injury.eye.born
  }else if(l.injury.struck[0]!==undefined)q.stop=l.injury.struck[0]
  return
 }
 armCounter(l)
}
function armCounter(l){
 if(stage!==0)return armTechnique(l)
 const target=landingOf(l),side=target[0]<rig.x?-1:1
 const arm=readyArm(l.injury,side)||readyArm(l.injury,-side)
 if(!arm&&l.injury.struck[0]!==undefined)return
 counter={target,born:injuryTime,arm,hits:counter?.hits||0,index:l.index}
}
const windup=2.35
const counterAge=()=>max(0,(injuryTime-counter.born)/reactionRate)
function drawCounter(){
 if(counter.result==='interrupt'){
  const f=clamp((injuryTime-counter.end)/reactionRate/.38)
  if(f<1){
   const [x,y]=counter.from,[a,b]=counter.target
   for(let i=-1;i<=1;i++){
    const t=(.94-.15*abs(i))*(1-ease(f)),k=i*57*sin(f*PI)
    line([x,y,mix(x,a,t*.55)-k*.7,mix(y,b,t*.55)+k,mix(x,a,t),mix(y,b,t)],alpha(cyan,1-f),4)
   }
   star(x,y,90*(1-f),rim,f)
   ring(x,y,22+90*f,alpha(cyan,1-f),5)
  }
  return
 }
 if(counter.result){
  const [x,y]=counter.target
  const f=clamp((injuryTime-counter.end)/reactionRate/.4)
  if(f<1&&counter.result==='hit'){
   for(let i=0;i<12;i++){
    const a=i*TAU/12,r=48+86*ease(f),dx=cos(a),dy=sin(a)
    line([hero.x+r*dx,hero.y+r*dy,hero.x+(r+28)*dx-15*dy,hero.y+(r+28)*dy+15*dx],alpha(cyan,1-f),5)
   }
  }
  if(counter.move){
   if(f<1)drawTechnique(counter,f)
  }else if(f<1&&!counter.arm){
   const {a,u,v}=lance(counter),end=[a[0]+u*1450,a[1]+v*1450]
   const width=lanceWidth*(1-smooth(f))
   line([...a,...end],'#ff224989',width*2)
   line([...a,...end],'#ff6147',width*1.44)
   line([...a,...end],'#fff59c',width*.81)
   line([...a,...end],rim,width*.45)
   star(...a,104*(1-f),rim,.24+f)
   c.save();c.translate(...a);c.rotate(atan2(v,u))
   for(let i=0;i<36;i++){
    const x=(i*149+f*640)%1100,y=(i%2?-1:1)*(width+6+f*(i%9)*19)
    line([x,y,x+35,y*1.04],alpha('#ffca70',1-f),3)
   }
   c.restore()
  }else if(f<1)drawRake(x,y,f,counter.arm.side)
  return
 }
 if(counter.move)return drawTechnique(counter)
 const age=counterAge()
 if(age<.14&&!aim)return
 c.save();c.globalAlpha*=aim?1:smooth((age-.14)/.2)
 const {target:[x,y]}=counter
 {
  const at=sourceOf(counter)
  if(!counter.arm){
   const {u,v}=lance(counter)
   c.save();c.translate(...at);c.rotate(atan2(v,u))
   rect(0,-lanceWidth,1450,2*lanceWidth,'#ff421c24')
   for(const side of [-1,1]){
    const y=side*lanceWidth
    line([0,y,1450,y],'#ff703eab',2)
    for(let i=0;i<10;i++){
     const x=145*i+145*((age*.97)%1)
     shape([x,y-side*10,x+34,y,x,y-side*3],'#ffb264')
    }
   }
   c.restore()
  }
  line([...at,x,y],'#ff7047',2)
  chargeSource(at,age,!!counter.arm)
 }
 const f=clamp(counterAge()/windup)
 const radius=counter.arm?104:lanceWidth
 drawLock(x,y,radius,f)
 if(freeAngle()){
  const p=projectedExit()
  if(p){
   const risk=inDanger(counter,p),col=risk?'#ff6851':cyan
   c.save();c.translate(...p);c.scale(1/(scale*cam.z),1/(scale*cam.z))
   ring(0,0,12,'#080d20',5);ring(0,0,12,col,2)
   disk(0,0,10,'#0c1128eb')
   if(risk){line([-4,-4,4,4],col,2);line([-4,4,4,-4],col,2)}
   else line([-5,0,-1,4,6,-4],col,2)
   c.restore()
  }
 }
 c.restore()
}
const lanceWidth=52
function lance(q){
 const a=q.from||sourceOf(q),dx=q.target[0]-a[0],dy=q.target[1]-a[1]
 const len=hypot(dx,dy)
 return {a,u:len<1?1:dx/len,v:len<1?0:dy/len}
}
function inDanger(q,p){
 if(q.move)return exposed(q,p)
 if(q.arm)return dist(q.target,p)<=104
 const {a,u,v}=lance(q),x=p[0]-a[0],y=p[1]-a[1]
 return hypot(min(0,x*u+y*v),x*v-y*u)<=lanceWidth
}
// An attack can resolve and rearm in the same gap between inputs. Keep
// resolved outcomes on the stroke that was current so undo removes them too.
function logResponse(q){
 const l=cuts.at(-1)
 if(!l.responses)l.responses=[]
 l.responses.push({...q})
}
function advanceCounter(){
 const q=counter
 if(q.result==='hit'&&q.hits>=2){
  if(now-q.fatalAt>=.28)loseHunt()
  return
 }
 if(q.result){
  if((injuryTime-q.end)/reactionRate>.82)armCounter(cuts.at(-1))
  return
 }
 // Schedule on crossings only. Never queue the final warning through a hold.
 if(!q.cued&&counterAge()>=.24){
  q.cued=true
  counterTone(q,'load')
 }
 if(!q.urgent&&counterAge()>=(q.delay||windup)-.54){
  q.urgent=true
  counterTone(q,'warn')
 }
 if(review){
  const l=cuts.at(-1),index=l.responseIndex||0
  const then=review.cuts[l.index].responses?.[index]
  if(then&&injuryTime>=then.end){
   l.responseIndex=index+1
   counter={...then}
   counterTone(counter,then.result)
   if(then.result==='hit'){shake=14;flash=.14}
  }
  return
 }
 if(q.stop!==undefined){
  if(injuryTime>=q.stop){
   q.from=sourceOf(q);q.end=injuryTime;q.result='interrupt'
   logResponse(q);counterTone(q,q.result)
   if(!bout?.wonAt)note((q.name||(q.arm?'CLAW':'BEAM'))+' INTERRUPTED')
  }
  return
 }
 // A slash released in time gets to finish crossing before damage is judged.
 if(counterAge()<(q.delay||windup)||sceneTime-cuts.at(-1).time<dash.entry+dash.cross)return
 q.from=sourceOf(q)
 q.result=inDanger(q,landingOf(cuts.at(-1)))?'hit':'dodge'
 q.end=injuryTime
 if(q.result==='hit')q.hits=(q.hits||0)+1
 logResponse(q);counterTone(q,q.result)
 if(q.result==='hit'){
  shake=14;flash=.14
  if(q.hits>=2){
   q.fatalAt=now
   note('HUNT LOST')
   return
  }
  note('GUARD BROKEN')
 }else note('EVADE')
}
function loseHunt(){
 mode='defeat';score=0;result=false;aim=null;buffered.length=0
 hud.classList.add('hidden')
 showPanel(level().name+'   /   Guard broken','Hunt lost',
  '<p>'+level().name+' struck twice. Hold to freeze the attack, then slash to a safe landing.</p>',
  [['Main menu',openMenu],['Retry',()=>reset()]])
}

function attackLoad(t){
 const q=counter
 if(!q)return 0
 if(mode!=='focus'||q.result==='interrupt')return 0
 const age=(t-q.born)/reactionRate,duration=q.delay||windup
 return smooth((age-.26)/(duration-.6))-1.38*smooth((age-duration+.19)/.27)+.38*smooth((age-duration-.08)/.47)
}

function chargeSource([x,y],age,claw){
 const f=clamp(age/windup),heat=f*f,flare=.5+.5*cos(15*age)
 c.save();c.translate(x,y)
 c.globalCompositeOperation='lighter'
 glow(0,0,70+45*heat,'#ff3016',.8+flare*.15)
 for(let i=0;i<15;i++){
  const t=(i*.618+age*.91+heat*.68)%1,a=i*2.4+2*t
  const r=14+(1-t)*(52+14*sin(i*13))
  c.save();c.rotate(a)
  shape([r,-2,r+18*t,-9*t,r+6,1,r,2],alpha('#ff832e',sin(t*PI)))
  c.restore()
 }
 if(claw){
  for(let i=-1;i<=1;i++){
   const a=age*2+i*TAU/3
   ring(0,0,29+15*(1-f),'#ff7132',4,a,a+1.24)
  }
 }else{
  glow(0,0,124,'#ff4619',1,14)
  ring(0,0,15+5*flare,'#ff5315',2)
 }
 disk(0,0,6+7*heat,'#ffb22c')
 star(0,0,34+19*flare+heat*46,'#ffe3a6',claw?age*1.7:.12)
 c.restore()
}

function drawLock(x,y,r,f){
 const urgent=smooth((f-.68)/.32),pulse=urgent*(.5+.5*cos(42*f))
 c.save();c.translate(x,y)
 disk(0,0,r,alpha('#ff341a',.06+.13*pulse))
 ring(0,0,r,'#380f20bb',7)
 ring(0,0,r,urgent>.6?'#ff3441':'#ff7748',3)
 ring(0,0,r+6,'#ffc379',4,-PI/2,-PI/2+TAU*f)
 for(let i=0;i<12;i++){
  c.rotate(PI/6)
  if(i%3===0){
   const d=r+10+24*(1-f)+5*pulse
   shape([d,0,d+12,-8,d+9,0,d+12,8],urgent>.55?rim:'#ff9951')
  }else line([r-5,0,r+2,0],'#ffe395',2)
 }
 c.restore()
}

function drawRake(x,y,f,side){
 c.save();c.translate(x,y);c.scale(side,1);c.rotate(.67)
 glow(0,0,172,'#ff481f',1-f)
 for(let i=-1;i<=1;i++){
  const k=clamp((f-.043*(i+1))/.89)
  if(!k||k>=1)continue
  const reach=ease(k*3),fade=1-smooth((k-.24)/.76)
  c.save();c.translate(i*40,i*9)
  c.globalAlpha*=fade
  const stroke=(w,col)=>{
   c.beginPath();c.moveTo(20,-133)
   c.quadraticCurveTo(-26-w,-132+reach*120,-29,-133+reach*273)
   c.quadraticCurveTo(-26+w,-132+reach*120,20,-133)
   c.fillStyle=col;c.fill()
  }
  stroke(39,'#ff173a66');stroke(21,'#ff4d23');stroke(9,'#fffabb')
  star(-29,-133+reach*273,46*fade,rim,-.8)
  for(let j=0;j<7;j++){
   const dx=(28+90*k)*sin(j*9),dy=-94+32*j+74*k
   line([dx,dy,dx-7,dy+24*(1-k)],j%2?rim:'#ff9731',3)
  }
  c.restore()
 }
 c.restore()
}

const threat=document.getElementById('threat')
function counterHud(){
 const q=counter
 const broken=q?.hits===1&&q.result==='hit'
 if(!q||mode!=='focus'||demo||review||q.result&&!broken||!aim&&counterAge()<.16){
  if(!threat.hidden)threat.hidden=true
  return
 }
 const duration=q.delay||windup,left=max(0,duration-counterAge())
 threat.classList.toggle('special',!!q.move)
 if(q.move&&threat.dataset.move!==q.move){
  threat.dataset.move=q.move
  threat.style.setProperty('--tone',q.hue)
  threat.querySelector('.glyph path').setAttribute('d',q.icon)
 }
 threat.hidden=false
 threat.classList.toggle('eye',!q.arm&&!q.move)
 threat.classList.toggle('urgent',left<.65)
 threat.style.setProperty('--load',clamp(1-left/duration))
 const write=(sel,text)=>{
  const el=threat.querySelector(sel)
  if(el.textContent!==text)el.textContent=text
 }
 threat.classList.toggle('exposed',q.hits>0)
 write('span',q.hits?'LAST LIFE':'GUARD')
 if(broken){
  threat.classList.remove('preview','danger')
  write('strong','HIT')
  write('b','')
  write('small','One more hit ends the hunt')
  return
 }
 write('strong',q.name||(q.arm?'CLAW':'EYE BEAM'))
 write('b',left.toFixed(1)+'s')
 const point=projectedExit()
 const stroke=cuts.at(-1)
 const clear=!aim&&sceneTime-stroke.time>=dash.entry+dash.cross&&!inDanger(q,landingOf(stroke))
 const risk=point&&inDanger(q,point)
 threat.classList.toggle('preview',!!point||clear)
 threat.classList.toggle('danger',!!risk)
 const hint=q.hint?q.hint+' or cut source':q.arm?'Exit ring or sever lit arm':'Exit beam or hit lit eye'
 const hold=aim?'Held':(matchMedia('(pointer:coarse)').matches?'Hold':'Hold / F')
 if(clear)write('small',q.move?'Clear  ·  Avoid the lit area':q.arm?'Clear  ·  Stay outside the ring':'Clear  ·  Stay out of the beam')
 else if(point)write('small',(risk?'Landing exposed':'Landing clear')+'  ·  Aim held')
 else write('small',hold+'  ·  '+hint)
}

function projectedExit(){
 if(!aim||demo||review)return null
 if(!freeAngle())return aimedLine(nextOrigin(),aim.b)?.b
 if(dist(aim.a,aim.b)<15)return null
 const l=slashLine(aim.a,aim.b)
 if(!l.valid||cuts.some(m=>abs(m.side(l.center))<5&&abs(m.dx*l.dy-m.dy*l.dx)<.032))return null
 return landingOf({...l,start:hero,variant:poses[nextFinish??stage]})
}
