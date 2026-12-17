// One approach per film. Keep the chosen choreography on a restart or export.
const entranceDuration=.84,entranceKinds=['flip','blink','sprint','drop']
const entranceByRun=new WeakMap()
let nextEntrance=0
function planEntrance(run,goal,sameTake){
 let kind=sameTake&&entranceByRun.get(run)
 if(!kind){
  kind=entranceKinds[nextEntrance++%entranceKinds.length]
  entranceByRun.set(run,kind)
 }
 const side=goal.x<rig.x?-1:1
 const distance=kind==='drop'?240:kind==='sprint'?397:345
 const land=kind==='blink'?.48:kind==='drop'?.56:.61
 const skid=kind==='drop'?22:kind==='blink'?75:47
 const height=goal.air?max(0,goal.height||(-61-goal.y+20*(goal.low||0))):0
 const entry={kind,side,goal,distance,land,skid,height,steps:[]}
 // The running pose plants alternate feet every 90 units of travel.
 if(kind==='sprint')for(let d=90;d<=(height?90:270);d+=90){
  entry.steps.push({at:land*d/(distance-skid),x:goal.x+side*(distance-d-36)})
 }
 if(kind==='flip')entry.steps.push({at:.105,x:goal.x+side*(distance+18)})
 return entry
}
function arriving(){
 // Through also has an empty cut list between the scan and the harvest.
 return review&&mode==='focus'&&!cuts.length&&!scanning()&&review.cuts!==review.harvest
}
// Sample in film time so a dropped frame, a pause or a speed change can't move
// the first cut. Each motion brakes into the player's original release pose.
function entrancePose(entry,t){
 const {kind,goal,side,distance,land,skid,height}=entry
 if(t>=entranceDuration)return {...goal}
 const u=clamp(t/land),brake=clamp((t-land)/.19)
 const settle=smooth((t-land-.036)/(entranceDuration-land-.036))
 let progress=u
 let lift=0,run=0,tuck=0,open=0,roll=0,dive=0,low=0,angle=0
 if(kind==='flip'){
  const jump=clamp((t-.105)/(land-.105))
  progress=.06*u+.94*jump
  low=(.54+.48*smooth(t/.07))*(1-smooth((t-.072)/.092))
  lift=4*193*jump*(1-jump)+height*jump
  tuck=smooth((jump-.04)/.22)*(1-smooth((jump-.58)/.25))
  open=smooth((jump-.62)/.22)*(1-smooth((jump-.88)/.12))
  roll=-side*TAU*smooth((jump-.026)/.88)
  angle=-.32-.36*tuck+.24*jump
 }else if(kind==='drop'){
  lift=height+329*(1-u*u)
  dive=1-smooth((u-.79)/.21)
  open=sin(PI*u)*.56*(1-dive)
  angle=-.61+.44*u
 }else{
  if(kind==='blink')progress=.28*u+.72*smooth((t-.254)/.144)
  const stride=(distance-skid)*progress/180
  run=(1-smooth((u-.77)/.23))*(kind==='blink'?1-smooth((t-.18)/.08):1)
  low=run*(.42-.14*cos(TAU*(stride-.2)*2))+.79*(1-run)
  angle=-.38-.13*(1-run)
  if(height){
   const jump=clamp((u-.45)/.55)
   lift=height*(1-(1-jump)**2)
   open=sin(PI*jump)
   run*=1-jump
  }
 }
 const travel=(distance-skid)*progress+skid*ease(brake)
 const air=clamp(lift/48)
 low=mix(low,1.32,smooth((t-land+.035)/.084)*(1-brake)*(1-air))
 const yaw=mix(side,goal.face,settle)
 return {
  x:goal.x+side*(distance-travel),y:mix(-61+20*low-lift,goal.y,settle),
  face:yaw<0?-1:1,side:abs(yaw),yaw,roll,tuck,open,dive,
  air:mix(air,goal.air||0,settle),low:mix(low,goal.low||0,settle),
  run:mix(run,goal.run||0,settle),gait:mix((travel/180)%1,goal.gait||0,settle),
  angle:mix(angle,goal.angle||0,settle),coil:mix(.3,goal.coil||0,settle),sheath:1
 }
}
function advanceEntrance(dt){
 const e=review.entrance,t=now-review.started
 hero=entrancePose(e,t)
 const cue=e.kind==='blink'?.22:.1
 if(t>=cue&&t-dt<cue)rush(e.kind==='blink'?.16:.32,.085)
 for(const {at} of e.steps)if(t>=at&&t-dt<at){
  soundTone(165,69,.11,.065)
  noise(2360,722,.9,.13,.046)
 }
 if(t>=e.land&&t-dt<e.land&&!e.goal.air){
  thud(e.kind==='drop'?.27:.16)
  noise(3000,510,.85,.21,.058)
 }
}
function frameEntrance(e,t){
 // Pan through the blink instead of teleporting the lens with the actor.
 const track=smooth(t/.77),push=smooth((t-.17)/.64)
 const z=mix(compact()?1.18:1.02,2.76,push)
 const lead=viewW/(scale*z)*mix(.325,.115,track)
 const x=e.goal.x+e.side*(e.distance*(1-track)-lead)
 // Let the flip rise through the frame. Settle the lens on ground contact.
 const arc=e.kind==='flip'?sin(PI*clamp((t-.105)/(e.land-.105))):0
 const y=mix(-248,hero.y-23,.32+.68*push)+70*arc
 const hit=e.goal.air?0:clamp((t-e.land)/.15)
 frameShot(x,y+8*sin(TAU*hit)*(1-hit),z,e.side*mix(-.044,.023,track))
}
function roofSpray(x,side,age,weight){
 const q=age/(.14+.13*weight)
 if(q<0||q>=1)return
 glow(x,-3,164*weight,'#ff3350',1-q,16*weight)
 for(let i=0;i<26*weight;i++){
  const dx=side*(i%4?1:-1)*(63+i*7)*weight,dy=(14+i%7*11)*weight
  const v=max(0,q-.077)
  line([x+dx*v,-3-4*dy*v*(1-v),x+dx*q,-3-4*dy*q*(1-q)],
   alpha(i%4?'#ffe5b1':'#fe3155',1-q),1.2+i%3)
 }
}
function drawEntrance(e,t){
 const {kind,goal,side,land}=e,age=t-land
 const blink=kind==='blink',fade=blink?smooth((t-.228)/.049)*(1-smooth((t-.376)/.056)):0
 const speed=smooth(t/.14)*(1-smooth((t-land+.07)/.15))
 if(speed){
  // Follow the actual arc with a thinning scarf wake, including the turn.
  c.save()
  const wake=[hero.x,hero.y-23]
  for(let i=1;i<=12;i++){
   const lag=i*(blink?.024:.011),past=entrancePose(e,max(0,t-lag))
   wake.push(past.x,past.y-23+sin(i*.45)*8)
   if(i%4===0&&t>lag){
    c.globalAlpha=speed*(1-i/15)*(blink?.49:.21)
    fighter(past,sceneTime-lag,true)
   }
  }
  c.globalAlpha=speed
  line(wake,'#ff174455',8);line(wake,'#ff63799e',1.5)
  if(blink){
   const flash=sin(PI*clamp((t-.2)/.285))
   glow(hero.x,hero.y-16,255,'#ff0028',flash,33)
   star(hero.x,hero.y-16,98*flash,'#fff4cd',-.12*side)
   for(let i=0;i<13;i++){
    const x=goal.x+side*(55+((i*57+(.48-t)*790)%288)),y=hero.y-55+i*6
    line([x,y,x+side*(23+76*flash),y-i%5],alpha(i%3?'#ff3653':'#ffdda1',flash),1+i%3)
   }
  }
  c.restore()
 }
 for(const step of e.steps)roofSpray(step.x,side,t-step.at,.42)
 if(age>0){
  if(!goal.air)roofSpray(goal.x+side*e.skid,side,age,1)
  drawPressure(age)
 }
 c.save();c.globalAlpha=1-fade
 fighter(hero,sceneTime)
 c.restore()
}
