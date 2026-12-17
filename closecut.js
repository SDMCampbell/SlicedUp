// Spotlight uses the released line, its measured skin intervals and the
// original 89 ms crossing. Only film time and the drawing pose are remapped.
function fleshWindow(l){
 const start=alongLine(l,l.a),end=alongLine(l,l.b)
 let a=0,b=0
 for(const span of l.spans){
  const lo=max(start,span[0]),hi=min(end,span[1])
  if(hi-lo>b-a){a=lo;b=hi}
 }
 if(b-a<12)return null
 // Include an approach and a little daylight beyond the edge when possible.
 const from=max(start,a-24),to=min(end,b+14)
 return {from,to,enter:passage(l,from),leave:passage(l,to),length:b-a,
  biteAt:passage(l,a),clearAt:passage(l,b)}
}
function chooseDetails(battle,harvest,peak){
 const all=battle.concat(harvest)
 const shots=new Map()
 const main=fleshWindow(peak)
 if(main)shots.set(peak,main)
 // Alternate angles. Through can feature a takedown and a harvest, while
 // a short three-cut carve still has only one slow-motion insert.
 let other=null,best=0
 for(const l of all){
  if(l===peak)continue
  const separate=battle.includes(l)!==battle.includes(peak)
  if(main&&!separate&&(all.length<5||abs(l.index-peak.index)<2))continue
  const section=fleshWindow(l)
  if(!section||section.length<54)continue
  const weight=(separate?1000:0)+min(310,section.length)+
   128*abs(l.dx*peak.dy-l.dy*peak.dx)+24*l.crosses.length
  if(weight>best){best=weight;other=l}
 }
 if(other)shots.set(other,fleshWindow(other))
 return shots
}
function planDetail(l){
 const ref=review.cuts[l.index],section=review.signature.shots.get(ref)
 if(!section)return
 const primary=ref===review.signature.peak
 const end=dash.entry+dash.cross
 const gap=(review.times[l.index+1]-review.times[l.index])||.43
 const finish=min(.378,gap-.006)
 const span=section.leave-section.enter
 l.detail={...section,end,finish,
  cutRate:span/(primary?.4:.28),turnRate:min(1,(finish-end)/(primary?.31:.24)),
  flourish:l.variant===2?0:l.variant===3?1:(l.variant+l.index+stage)%3}
}
function activeDetail(){
 return review?.speed===1&&filmStroke()?cuts.at(-1).detail:null
}
function detailRate(d,age){
 if(age>=d.enter&&age<d.leave)return d.cutRate
 if(age>=d.end&&age<d.finish)return d.turnRate
 return 1
}
// Integrate across boundaries so a slow display can't jump over contact.
function filmDelta(dt){
 const d=activeDetail()
 if(!d)return dt*filmRate()
 const start=sceneTime-cuts.at(-1).time
 let age=start
 for(const limit of [d.enter,d.leave,d.end,d.finish]){
  if(limit<=age)continue
  const rate=detailRate(d,age),remaining=(limit-age)/rate
  if(dt<=remaining)return age-start+dt*rate
  dt-=remaining;age=limit
 }
 return age-start+dt
}
function studyFrame(){
 const d=activeDetail()
 if(!d)return null
 const l=cuts.at(-1),age=sceneTime-l.time
 if(age<d.enter)return null
 if(age>=d.leave){
  const q=clamp((age-d.end)/(d.finish-d.end))
  return {l,d,age,q,exit:true}
 }
 // Invert passage() on the blade line itself. The fighter's approach
 // overlaps entry and the feet lift before exit, neither moves the cut.
 const v=clamp((age-dash.entry)/dash.cross)
 const head=mix(alongLine(l,l.a),alongLine(l,l.b),1-(1-v)**2)
 const q=clamp((head-d.from)/(d.to-d.from))
 // Use time within the occupied span, excluding the air on either side.
 // This keeps the withdrawal readable even when the dash decelerates.
 const through=clamp((age-d.biteAt)/(d.clearAt-d.biteAt))
 const enter=smooth(through/.13),pull=smooth((through-.8)/.19)
 const buried=enter*(1-pull)
 const exposed=mix(110,21+4*cos(through*8),buried)
 return {l,d,age,q,head,exit:false,enter,pull,buried,exposed}
}
function detailPose(frame){
 const {l,age,head,q}=frame
 const p=striking(l,age),f=l.dx>0?-1:1
 // Anchor the exposed edge to the incision. Drive in with the shoulder,
 // then lift across the stroke to clear the tip without sliding backwards.
 const effort=smooth((q-.04)/.84)
 const pitch=-.52-.43*frame.enter-.31*frame.pull+.14*sin(PI*q)
 const angle=-.24-.35*sin(PI*q)+.21*frame.pull
 const roll=atan2(-f*l.dy,-f*l.dx)
 const grip={x:-35-10*effort,y:-22+14*effort-9*frame.pull,
  angle:PI+pitch-angle,exposed:frame.exposed}
 Object.assign(p,{face:f,side:1,yaw:f,tail:f,air:1,angle,roll,grip,
  sheath:0,guard:1,stance:0,pass:.4+.52*q,swing:sin(q*PI),tuck:.57*(1-effort),open:.55*effort,dive:0,invert:0})
 const contact=bladePoint(p,frame.exposed)
 const [x,y]=l.pos(head)
 p.x+=x-contact[0];p.y+=y-contact[1]
 return p
}
// Match fighter()'s root rotation, reflection, torso and prop transforms.
function bladePoint(p,along){
 const {x,y,angle}=p.grip,a=p.angle,r=p.roll||0
 const curve=-.00043*along*along
 const u=x+(along+11)*cos(angle)-curve*sin(angle)
 const v=y+(along+11)*sin(angle)+curve*cos(angle)
 const dx=p.face*(u*cos(a)-v*sin(a)),dy=u*sin(a)+v*cos(a)
 return [p.x+dx*cos(r)-dy*sin(r),p.y+dx*sin(r)+dy*cos(r)]
}
// Trigger sounds on the film clock. Crossing cues fire once, including
// when the viewer pauses or renders a second frame at the same time.
function soundDetail(frame){
 const {l,d,q,exit,head}=frame
 if(!exit){
  if(!d.bite&&l.spans.some(([a,b])=>head>=a&&head<b)){
   d.bite=true
   thud(.46);steel(803+l.variant*71,.076)
   noise(1320,160,.8,.54,.56)
   soundTone(291,52,.38,.14,0,.006,'triangle')
  }
  const bead=floor(q*9)
  if(d.bite&&bead!==d.bead){
   d.bead=bead
   noise(2790,409,2,.09,.22)
   soundTone(245+bead*31,614+bead*61,.072,.046,.012)
  }
 }else if(!d.out){
  d.out=true
  rush(.28,.5);noise(3100,7800,1,.128,.24)
 }else if(q>.65&&!d.catch){
  d.catch=true
  steel(1710,.044)
 }
}
function followDetail(frame){
 soundDetail(frame)
 const {l,d,age,q,exit}=frame
 if(exit){
  const push=smooth(q)
  const z=min(viewW/433,viewH/394)/scale
  const p=flourishPose(frame,q),tip=bladePoint(p,109)
  frameShot(mix(p.x,tip[0],.145),mix(p.y,tip[1],.145)-9,z*(.87+.11*push),l.sign*(.085-.1*push))
  return
 }
 const p=detailPose(frame),[x,y]=l.pos(frame.head)
 const size=min(viewW/(286+49*abs(l.dx)),viewH/(272+35*abs(l.dy)))
 const z=size/scale*(.94+.09*sin(PI*q))
 frameShot(mix(p.x,x,.43)-l.dy*13*p.face,mix(p.y,y,.43)+l.dx*13*p.face,z,
   -.092*l.dx+.048*l.dy+.075*(q-.5))
 // Leave room for the full draw even while the tip is behind the skin.
 // On steep exits pan a little before using a wider lens.
 const [tx,ty]=bladePoint(p,110),u=cos(cam.r),v=sin(cam.r)
 const dx=tx+offsetX-cam.x,dy=ty-cam.y
 const sx=dx*u-dy*v,sy=dx*v+dy*u
 const cx=clamp(sx,-viewW*.44/(z*scale),viewW*.44/(z*scale))
 const cy=clamp(sy,-viewH*.36/(z*scale),viewH*.36/(z*scale))
 const shiftX=(sx-cx)*.56,shiftY=(sy-cy)*.56
 cam.x+=shiftX*u+shiftY*v;cam.y+=shiftY*u-shiftX*v
 cam.z=min(z,viewW*.46/(scale*max(1,abs(sx-shiftX))),viewH*.38/(scale*max(1,abs(sy-shiftY))))
}

// The insert uses the original articulated body with a longer exposure on
// the steel. Both hands and the guard share the same local blade transform.
function hatDetail(x,y){
 c.save();c.translate(x,y)
 shape([-33,-2,-4,-20,32,-6,-12,-4],grad(-19,-4,'#42435c','#101326','#17182d'))
 for(let i=-3;i<=3;i++){
  const u=i*9
  line([-4,-19,u,-4-u*.06],i<0?'#9faac366':'#706f9544',.8)
 }
 line([-29,-5,-4,-19,27,-8],'#ffd5ae',.74)
 line([-34,-2,34,-6],'#ff7452',.91)
 disk(-5,-20,2.1,'#cb8355')
 line([-18,-1,-7,-2],'#ffcf8c',1.45)
 c.restore()
}
function closeSteel(p){
 // The blade keeps its full length. The curved lip covers the tip, edge,
 // reflection and bloom together, leaving the hand guard outside.
 const reach=p.grip.exposed??110
 const surface=-.00043*reach*reach
 const pressure=clamp((110-reach)/23)
 c.save()
 if(pressure>0){
  c.beginPath()
  c.moveTo(-8,-32);c.lineTo(reach+2,-32)
  c.bezierCurveTo(reach+4,surface-5,reach-5,surface-3,reach,surface+2)
  c.lineTo(reach-3,32);c.lineTo(-8,32);c.clip()
 }
 shape([0,-3,60,-3.5,98,-6,111,-9,104,-3,93,-1,64,1.7,0,3.4],
  grad(-5,3,'#fcf8ef','#85a6c8','#263158','#c2eaff'),'#0a0818',1.6)
 line([0,2.8,60,1.2,94,-1.5,105,-4.5,110,-8],rim,1.7)
 line([3,-2.9,58,-3.3,98,-6,109,-8.7],'#ffdb9b',.88)
 for(let i=0;i<13;i++){
  const x=7*i+5,y=-.00042*x*x
  line([x,y+.34,x+3,y-.74,x+6,y-.21],'#cef3ffba',.58)
 }
 const q=p.shine,x=min(reach-6,8+88*q)
 glow(x,-x*x*.0004,36,'#aeedff',.82,7)
 star(x,-x*x*.0004,7+7*sin(PI*q),rim,.22)
 if(pressure>0){
  const shade=c.createLinearGradient(reach-13,0,reach,0)
  shade.addColorStop(0,'#190b2600');shade.addColorStop(1,alpha('#170921',pressure*.95))
  rect(reach-13,surface-6,15,13,shade)
 }
 c.restore()
 if(pressure>0){
  c.save();c.translate(reach,surface);c.globalAlpha=pressure
  // Compressed tissue rises over the cutting edge and catches a wet rim.
  c.beginPath();c.moveTo(-4,-10)
  c.quadraticCurveTo(4,-6,5,-1)
  c.quadraticCurveTo(5,6,-6,10)
  c.quadraticCurveTo(2,4,-3,0)
  c.quadraticCurveTo(-1,-4,-4,-10)
  c.fillStyle=grad(-10,10,cores[stage],'#6d1537','#240d27',bio);c.fill()
  c.lineWidth=1.4;c.strokeStyle=depth;c.stroke()
  line([-3,-8,-1,-4,-1,-1],cores[stage],1.32)
  line([-4,8,0,5,-1,2],bio,1.45)
  disk(-2,6,1.65,rim)
  c.restore()
 }
 oval(-1,0,3,11,'#251227',0)
 oval(-.6,0,1.9,10,'#ffbf70',0)
}
// Pull a triangular patch of the actual skin outward on each side. Pin the
// two ends and outer point. Each half shares the same displaced inner point.
function peelSkin(frame,image){
 const {l,head}=frame
 for(const w of l.wounds){
  const a=max(w.a,head-330),b=min(head,w.b),length=b-a
  if(length<40||head-b>125)continue
  const mid=b-min(68,length*.46),h=min(130,length*.72)
  const load=smooth((length-40)/58)*(1-smooth((head-b)/125))
  c.save();c.translate(...l.pos(mid));c.rotate(l.theta)
  for(const side of [-1,1])for(const end of [a-mid,b-mid]){
   const dx=side*l.sign*6*load,dy=side*11*load
   c.save()
   c.transform(1-dx/end,-dy/end,-side*dx/h,1-side*dy/h,dx,dy)
   path([0,0,end,0,0,side*h]);c.clip()
   c.rotate(-l.theta)
   const [x,y]=l.pos(mid)
   c.translate(-x,-y)
   c.drawImage(image,-450,-705,900,735)
   c.restore()
  }
  c.restore()
 }
}
function detailBackdrop(frame,state){
 atmosphere()
 c.save();c.translate(offsetX,0)
 const image=reacting(state)?recoilLayer:alien
 if(image===recoilLayer)paintInjured(image,state)
 c.drawImage(image,-450,-705,900,735)
 if(!frame.exit)peelSkin(frame,image)
 // Leave old seams in the shot without replaying all their beams.
 for(const l of cuts){
  if(l===frame.l)break
  for(const [a,b] of l.spans){
   const edge=[...l.pos(a),...l.pos(b)]
   line(edge,'#140d23',4)
   line(edge,alpha(bio,.58),.96)
  }
 }
 if(!fighting())organs.forEach((_,i)=>drawOrgan(i,sceneTime))
 rect(-1700,-1400,3500,1600,frame.exit?'#09082252':'#08071d6a')
 c.restore()
}
// Work in the cut's tangent frame. Each bank opens only behind the
// cutting edge and ends at the silhouette, even across disconnected limbs.
function closeWound(w,head){
 const a=w.a,b=min(head,w.b),len=b-a
 if(len<1)return
 const radius=x=>{
  const behind=max(0,head-x)
  const taper=smooth((x-a)/14)*smooth((w.b-x)/14)
  return taper*smooth(behind/28)*(7+12*Math.exp(-behind/135))*
   (.83+.14*sin(.12*x+w.phase)+.08*sin(.31*x))
 }
 const high=[],low=[],n=Math.ceil(len/3)
 for(let i=0;i<=n;i++){
  const x=mix(a,b,i/n),r=radius(x)
  high.push(x,-r);low.unshift(x,r*.89)
 }
 c.save();c.lineJoin='round'
 shape([...high,...low],grad(-19,17,'#e95677','#4f143e','#0a0921','#410d32','#f07c78'),'#0c0b1e',4)
 c.save();c.clip()
 for(let x=a+3,i=0;x<b;x+=8,i++){
  const side=i%2?-1:1,r=radius(x),k=.27+.2*sin(x*.09)
  if(r<1)continue
  oval(x,side*r*.82,10,r*k,'#911846',-.36*side)
  oval(x,side*r*.72,7.9,r*k*.82,cores[stage],-.36*side)
  oval(x-2,side*r*.71,3.2,.73,'#ffdfb4',-.38*side)
 }
 // Pairs of fibres stretch under tension, then recoil into the two lips.
 for(let x=a+9,i=0;x<b;x+=13,i++){
  const r=radius(x),u=smooth((head-x-66-37*sin(w.phase+i*5))/16)
  if(r<2)continue
  for(const side of [-1,1]){
   const y=r*side
   c.beginPath();c.moveTo(x-3*side,y)
   c.quadraticCurveTo(x+6,y*.51,x+6+5*side*u,y*u*.78)
   c.strokeStyle=i%2?'#ffdab8':bio;c.lineWidth=1.35;c.stroke()
  }
 }
 c.restore()
 line(low,bio,2.4);line(high,cores[stage],2.1)
 line(high,'#ffdeaa',.87);line(low,rim,.75)
 c.restore()
}
function wetEdge(frame){
 const {l,head,q}=frame
 // Spawn flecks by distance, so the spray remains on the exact contact
 // even when a clip is paused or rendered at a different refresh rate.
 for(const w of l.wounds){
  for(let i=0,x=w.a+3;x<min(head,w.b);i++,x+=7){
   const lag=head-x
   if(lag>205)continue
   const phase=w.phase+i*47.23,k=sin(phase)*.5+.5
   const side=i%2?1:-1,t=lag/205
   const rise=(1-(1-t)**3)*(21+64*k),drift=(.3+.14*cos(i*4))*lag
   const px=x+drift+l.dy*33*t*t,py=side*rise+l.dx*33*t*t
   const r=(1+.9*k+(i%4===0?2.35:0))*(1-smooth((t-.68)/.32))
   if(r<.14)continue
   if(i%5===0&&lag<86){
    const d=r*(1-smooth(lag/86))
    c.beginPath();c.moveTo(x-d*1.4,0)
    c.quadraticCurveTo(x-2,py*.74,px-d,py)
    c.lineTo(px+d,py);c.quadraticCurveTo(x+6,py*.51,x+d*2,0)
    c.strokeStyle=depth;c.lineWidth=1.2;c.stroke()
    c.fillStyle=bio;c.fill()
    c.beginPath();c.moveTo(x,0);c.quadraticCurveTo(x,py*.64,px,py)
    c.strokeStyle=rim;c.lineWidth=.31*d;c.stroke()
   }
   oval(px,py,r*(1.85-t)+.47,r+.47,depth,atan2(py,px-x))
   oval(px,py,r*(1.85-t),r,bio,atan2(py,px-x))
   disk(px-.26*r,py-.45*r,.41*r,rim)
  }
 }
 if(!l.spans.some(([a,b])=>a<=head&&head<=b))return
 c.save();c.translate(head,0)
 const release=sin(PI*frame.pull),light=1-.62*frame.buried
 glow(0,0,43,bio,.77*light,23)
 glow(0,0,55+36*release,'#ff784e',.84*light,7)
 for(let i=0;i<19;i++){
  const f=(7*q+.618*i)%1,y=(i%2?1:-1)*(5+i%7*6)*f,x=-(12+i%9*8)*f
  shape([x*.52,y*.52,x-1.2,y,x+1,y+.98],alpha(i%3?'#ffe8a5':bio,1-f))
 }
 star(-3,0,(16+5*sin(q*29))*light+19*release,rim,.08)
 c.restore()
}
function drawDetail(frame){
 const {l,exit,head}=frame
 c.save()
 if(!fighting()&&!storm){
  c.beginPath();c.rect(-1600,-1200,3200,1800)
  for(let i=0;i<organs.length;i++)if(!broken[i]){
   const poly=organForm(i).poly
   c.moveTo(...poly[0])
   for(const point of poly)c.lineTo(...point)
   c.closePath()
  }
  c.clip('evenodd')
 }
 c.translate(...l.center);c.rotate(l.theta)
 const front=exit?alongLine(l,l.b):head
 for(const w of l.wounds)closeWound(w,front)
 if(!exit){
  glow(head-42,0,144,'#f01a4a',.76,59)
  shape([head-178,-3,head+4,0,head-174,3],'#ff405555')
 }else{
  glow(front-50,0,240,'#ff3040',1-frame.q,19)
 }
 c.restore()
 if(exit)return drawFlourish(frame)
 const p=detailPose(frame)
 p.shine=.08+.1*frame.buried+.88*frame.pull
 fighter(p,sceneTime+.39*frame.q)
 c.save();c.translate(...l.center);c.rotate(l.theta)
 wetEdge(frame)
 c.restore()
}
// Re-sample the recorded exit pose over the shot. The wrist action is
// specific to the pose, and the ribbon is traced by the tip of that blade.
function flourishPose(frame,q){
 const {l,d}=frame
 const p=striking(l,d.end+q*.345)
 const arc=smooth((q-.12)/.58),settle=smooth((q-.72)/.28)
 const beat=sin(PI*arc),swing=d.flourish
 let pitch
 if(swing===0){
  // Rising fan into a high two-handed guard.
  pitch=-.76+1.94*arc-.36*settle
 }else if(swing===1){
  // Snap the point down, then catch the recoil.
  pitch=-.39+.96*smooth(q/.24)-1.67*smooth((q-.21)/.41)+.37*settle
 }else{
  // Sweep across the knees as the torso turns.
  pitch=-.34-.94*beat+.55*arc
 }
 p.grip={x:-39-5*beat,y:-16-9*sin(pitch),angle:PI+pitch}
 p.stance=p.guard||0
 p.sheath=0;p.guard=1;p.shine=arc;p.side=1;p.tail=p.face
 p.angle+=.21*beat-.13*settle
 return p
}
function drawFlourish(frame){
 const {q,l}=frame,p=flourishPose(frame,q)
 const edge=[],core=[],inside=[]
 const length=min(q,l.variant===1?.134:.204)
 const prior=t=>flourishPose(frame,clamp(q-length*t))
 const a=bladePoint(p,109),b=bladePoint(prior(1),109)
 const power=clamp(dist(a,b)/84)
 if(power>.01){
  for(let i=0;i<=18;i++){
   const k=i/18,prev=prior(k)
   edge.push(...bladePoint(prev,109))
   core.unshift(...bladePoint(prev,103+6*k))
   inside.unshift(...bladePoint(prev,33+76*k))
  }
  shape([...edge,...inside],alpha('#fe144b',power*.44))
  shape([...edge,...core],alpha('#ff7851',power*.94))
  line(edge,alpha('#ffe7ba',power*.91),2.1)
 }
 // Drops shed by the wrist flick inherit tip velocity, then fall.
 for(let j=0;j<13;j++){
  const at=.31+.021*j,t=q-at
  if(t<0||t>.48)continue
  const s=63+j%6*9,k=.66+.31*cos(j*3.2)
  const [x,y]=bladePoint(flourishPose(frame,at),s)
  const [u,v]=bladePoint(flourishPose(frame,at-.03),s)
  const px=x+(x-u)*k*t/.03,py=y+(y-v)*k*t/.03+215*t*t
  const r=(1.1+j%3)*(1-smooth((t-.27)/.21))
  oval(px,py,r*1.9,r,bio,atan2(y-v,x-u))
  disk(px-.25*r,py-.29*r,r*.4,rim)
 }
 fighter(p,sceneTime+.2*q)
 const catchLight=sin(PI*clamp((q-.67)/.26))
 if(catchLight>0){
  glow(...a,72,'#96faff',catchLight,13)
  star(...a,36*catchLight,rim,-.26*l.sign)
 }
}
