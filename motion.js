// The original dash overlaps the last 17 ms of approach with the crossing.
// All swipes use the same timings, regardless of distance or prior input.
const dash={approach:.05,entry:.033,cross:.089,hit:.077}
const drawFraction=.19
// World-space roll includes the legs and hat. The upper-body lean is local,
// so the shoulders can lead a rotation without spinning the scarf with them.
function unwind(p,weight){
 const angle=p.roll||0
 // Carry a turn past its quarter mark in the same direction through the join.
 const exit=abs(angle)>PI*.5?Math.sign(angle)*TAU:0
 return mix(angle,exit,weight)-exit
}
function transfer(p,weight){
 const remain=1-weight
 return {roll:unwind(p,weight),tuck:(p.tuck||0)*remain,open:(p.open||0)*remain,
  guard:(p.guard||0)*remain,dive:(p.dive||0)*remain,invert:(p.invert||0)*remain}
}
// The glint turns edge-on as the hands change position.
function guardSheath(guard){
 return (1-drawFraction)*(1-smooth((guard-.58)/.42))
}
function finishPose(p,l,dt){
 const f=p.face
 const rise=smooth(dt/.155),beat=smooth(dt/.345)
 const room=max(0,550+p.y)
 switch(l.variant){
  case 1: // Pull into the turn, accelerate through the tuck, then open the legs.
   p.roll=-f*TAU*beat
   p.tuck=smooth(dt/.088)*(1-smooth((dt-.182)/.141))
   p.open=smooth((dt-.2)/.16)
   p.angle-=.51*p.tuck+.67*p.open
   p.y-=min(58,room)*sin(PI*beat)+13*p.open
   break
  case 2: // A two-handed silhouette appears only once the crossing is over.
   p.guard=smooth((dt-.009)/.21)
   p.sheath=guardSheath(p.guard)
   p.angle+=.13*p.guard-.16*sin(PI*p.guard)
   p.x-=l.dx*24*rise
   p.y-=min(23,room)*rise
   break
  case 3: // A long horizontal silhouette with the ankles trailing apart.
   p.dive=smooth(dt/.228)
   p.roll=-f*(1.31*p.dive+.16*sin(PI*p.dive))
   p.angle-=.27*p.dive
   p.y-=min(27,room)*rise
   break
  case 4: // Hold the half turn with one raised knee and the other leg long.
   p.invert=smooth(dt/.29)
   p.roll=-f*(2.71*p.invert+.31*sin(PI*p.invert))
   p.angle-=.13*p.invert
   p.y-=min(37,room)*rise
   break
 }
 // Settle inside the portrait frame without shortening the actual dash.
 if(compact()){
  const edge=l.variant===2?235:295
  p.x=mix(p.x,clamp(p.x,-edge,edge),rise)
 }
 // Leave enough space for the pose on cuts exiting at the roof or skyline.
 p.y=mix(p.y,clamp(p.y,-540,-105),rise)
}
function striking(l,age){
 const p=l.start,w=ease(age/dash.approach)
 const v=clamp((age-dash.entry)/dash.cross),pass=1-(1-v)**2
 const x=mix(mix(p.x,l.a[0],w),l.b[0],pass)
 const y=mix(mix(p.y,l.a[1],w),l.b[1],pass)
 const lift=sin(max(0,age-.2)*3)*6-12*sin(ease((age-.12)/.57)*PI)
 const f=abs(l.dx)<.1?p.face:l.dx>0?-1:1
 const yaw=mix(p.yaw??p.face,f,smooth(age/dash.entry))
 const side=abs(yaw),face=yaw<0?-1:1
 const swing=sin(PI*v),settle=smooth((age-.12)/.36)
 const tail=p.gust??p.face,windTime=age-.018
 const pose={...transfer(p,smooth(age/.1)),
  x,y:y+lift,yaw,side,face,tail,windTime,gust:mix(tail,f,smooth(windTime/.22)),
  run:(p.run||0)*(1-w),gait:p.gait,air:mix(p.air||0,1,w),
  low:(p.low||0)*(1-w),coil:(p.coil||0)*(1-w),
  pass:(p.pass||0)*(1-w)+pass,swing:(p.swing||0)*(1-w)+swing,
  settle:(p.settle||0)*(1-w)+settle,
  angle:mix(p.angle||0,(-.12-.3*swing+.19*settle)*side,w),
  sheath:mix(p.sheath,1-drawFraction,smooth(age/.025))}
 pose.guard=(p.guard||0)*(1-smooth(age/.025))
 if(pose.guard)pose.sheath=guardSheath(pose.guard)
 const dt=age-dash.entry-dash.cross
 if(dt>0&&l.variant)finishPose(pose,l,dt)
 // Keep the animated limbs and rotation about the exact selected landing.
 if(l.half){pose.x=x;pose.y=y}
 return pose
}
// The bend point of two links of equal length. Feet and hands are
// constrained first, then elbows and knees follow without joint pops.
function hinge(ax,ay,bx,by,length,bend){
 const dx=bx-ax,dy=by-ay,d=max(.01,hypot(dx,dy))
 const h=sqrt(max(0,length*length-d*d*.25))*bend/d
 return [(ax+bx)*.5-dy*h,(ay+by)*.5+dx*h]
}
function boots(p,t,ghost){
 const {air=0,low=0,run=0,pass=0,swing=0,settle=0,side=1,angle=0}=p
 const {tuck=0,open=0,guard=0,dive=0,invert=0}=p
 const stride=p.gait||0,knee=p.seal?.knee||0
 c.save();c.rotate(-angle)
 for(const j of [1,-1]){
  const front=j<0,hip=j*7
  const cycle=(stride+(front?0:.5))%1
  const phase=clamp((cycle-.4)/.6)
  const lift=sin(PI*phase)**2
  const travel=cycle<.4?180*cycle-36:36+108*phase-180*smooth(phase)
  let x=mix(j*(27+low*12),travel,run),y=55-low*20-lift*29*run
  const stance=p.grip?p.stance:guard
  const rest=1-tuck-open-stance-dive-invert
  const forward=front?(-26-24*pass-8*swing+26*settle)*rest
      -35*tuck-49*open-51*stance-34*dive-19*invert
     :(41+16*swing-15*settle)*rest+17*tuck+26*open+41*stance+53*dive+29*invert
  const height=front?(8+21*pass+10*settle)*rest
      +6*tuck+12*open+43*stance+45*dive+16*invert
     :(7+14*pass+12*settle)*rest+9*tuck+51*open+9*stance+38*dive+58*invert
  x=mix(x,forward*side+j*13*(1-side),air)
  y=mix(y,height,air)
  let [a,b]=hinge(hip,-1,x,y,34,front?1:.89)
  if(knee){
   // Front shin stays upright. The other shin folds flat onto the roof.
   const floor=p.seal.floor
   x=mix(x,front?-39:48,knee)
   y=floor-6
   a=mix(a,front?-42:12,knee)
   b=mix(b,front?floor-43:floor-10,knee)
  }
  const shade=ghost?'#c41846':front?'#10132d':'#080a1d'
  const edge=ghost?'#ff5165':front?'#596080':'#33395c'
  c.lineJoin='round';c.lineCap='round'
  line([hip,-1,a,b,x,y],shade,15)
  line([hip,-1,a,b],shade,20)
  line([hip-6,1,a-6,b-1],edge,2.5)
  line([a-5,b+1,x-5,y-1],edge,2.5)
  line([a-6,b,a+5,b+2],ghost?'#ff6266':'#bd244d',3.5)
  if(knee){
   c.save();c.globalAlpha*=knee
   if(front){
    // Broad folds over the lifted thigh taper into the shin guard.
    shape([a-3,b-9,hip-3,-10,hip+7,-4,hip+5,9,a-2,b+10],'#131532','#090b1e',2)
    line([a-3,b-8,hip-7,-8,hip+2,-5],'#575578',1.6)
    shape([a+4,b+8,hip-5,0,hip-10,4],'#292b49')
    c.save();c.translate(a,b);c.rotate(atan2(y-b,x-a))
    const len=hypot(y-b,x-a)
    for(let i=0;i<3;i++){
     const d=8+i*len*.22
     line([d,-6,d+3,6],i?'#313555':'#9b2145',2.4)
    }
    line([8,6,len-2,6],'#77799a',1.2)
    c.restore()
   }else{
    shape([a-8,b+4,a+1,b-10,x+4,y-7,x+4,y+4],'#10132b','#08091f',1.3)
    line([a+8,b-5,x-2,y-6],'#444f70',1.4)
   }
   shape([a-9,b-6,a+6,b-6,a+9,b-2,a+6,b+4,a-5,b+6,a-10,b+2],'#1c2141','#080a1e',1.4)
   line([a-9,b-4,a-4,b-5,a+6,b-4],'#f6505c',1.9)
   line([a-8,b-1,a+4,b-1],'#864251',1.35)
   c.restore()
  }
  c.save();c.translate(x,y);c.rotate(air*(front?-.22:-.9)+lift*run*.41-.56*(tuck+dive))
  const rear=front?0:knee
  shape([-7,-6,6,-5,8+10*rear,5,-16+9*rear,6,-18+11*rear,2,-7,0],shade)
  line([-16+9*rear,6,7+11*rear,5],edge,2.2)
  line([-6,-4,5,-5],'#94889a',1.4)
  c.restore()
 }
 c.restore()
}
// The hands and both halves of the prop share the same local coordinates.
const belt={x:-13,y:3,angle:-.22,length:110}
function joints(p,t){
 const {air=0,low=0,side=1,pass=0,settle=0,sheath=1}=p
 const twist=air*sin(PI*(pass*1.3-.27))*(1-.73*settle)
 const knee=p.seal?.knee||0
 const sx=mix((-8-low*18-air*9+9*pass*air-10*twist)*side,-3,knee)
 const sy=-37+2*sin(t*3)+low*10+air*3+twist*5-knee
 const gap=belt.length*(1-sheath),width=.03+.97*side
 const pos=d=>[(belt.x+d*cos(belt.angle))*width,belt.y+d*sin(belt.angle)]
 if(p.seal){
  const {x,y,a}=p.seal
  const handX=x-(gap+12)*cos(a),handY=y-(gap+12)*sin(a)
  const backX=x+14*cos(a),backY=y+14*sin(a)
  return {sx,sy,twist,handX,handY,backX,backY,blade:a,gap,width}
 }
 if(p.grip){
  const {x:handX,y:handY,angle:blade}=p.grip
  const backX=handX-17*cos(blade),backY=handY-17*sin(blade)
  return {sx,sy,twist,handX,handY,backX,backY,blade,gap,width}
 }
 const guard=p.guard||0
 const hold=pos(-belt.length*min(drawFraction,1-sheath)-11),rear=pos(16)
 const handX=mix(hold[0],(-46-4*sin(PI*guard))*width,guard)
 const handY=mix(hold[1],-21,guard)
 const blade=belt.angle-2.45*guard
 const backX=mix(rear[0],handX-16*cos(blade)*width,guard)
 const backY=mix(rear[1],handY-16*sin(blade),guard)
 return {sx,sy,twist,handX,handY,backX,backY,blade,gap,width}
}
function sleevePose(ax,ay,x,y,far,ghost,bend=-1,elbow){
 const [u,v]=elbow||hinge(ax,ay,x,y,24,bend)
 const outline=ghost?'#bb1137':'#0a0a1b',red=ghost?'#fa3550':far?'#8b1132':'#e61c42'
 c.save();c.lineCap='round';c.lineJoin='round'
 line([ax,ay,u,v,x,y],outline,14)
 line([ax,ay,u,v],red,11)
 line([ax-1,ay-4,u,v-3],far?'#a83746':'#ff8871',2.2)
 line([u,v,x,y],far?'#22142a':'#342542',8)
 if(elbow){
  // Keep the bracer the same width as the arm changes its projected reach.
  c.save();c.translate(u,v);c.rotate(atan2(y-v,x-u))
  const d=hypot(x-u,y-v)
  shape([0,-6,d-2,-5,d,5,1,7],grad(-6,7,'#4f526f','#1a203b','#0c0c21','#4f1936'),outline,1.4)
  for(let j=0;j<4;j++){
   const s=d*(.12+j*.205)
   line([s,-5,s+2,5],j===3?'#f3b975':red,1.7)
  }
  line([0,-5,d-4,-4],far?'#ac4b54':'#ffc07b',1.1)
  c.restore()
 }else for(let j=.24;j<.94;j+=.24){
  const xx=mix(u,x,j),yy=mix(v,y,j)
  line([xx-(v-y)*.17,yy+(u-x)*.17,xx+(v-y)*.17,yy-(u-x)*.17],red,2)
 }
 disk(x,y,5.7,outline)
 c.restore()
}
function scarf(p,t,sx,sy,ghost){
 const {face=1,angle=0,air=0,coil=0,run=0,swing=0}=p
 // Counter-rotate to world space so a shoulder roll does not kick the tail.
 c.save();c.translate(sx,sy);c.rotate(-angle);c.scale(face,1);if(!p.grip)c.rotate(-(p.roll||0))
 for(let j=0;j<(ghost?1:2);j++){
  const upper=[],lower=[],trim=[]
  let x=0,y=-4
  const reach=(ghost?66:136-j*35+air*28+run*12+coil*32)/26
  for(let i=0;i<=26;i++){
   const u=i/26
   const lag=p.windTime===undefined?(p.yaw??face):mix(p.tail,face,smooth((p.windTime+.12-u*.23)/.18))
   const flutter=sin(t*6.5-u*8+j*1.4)*(.22+u*.4+j*.03)
   const gust=p.seal?clamp((p.seal.t-.12*u)/.27):0
   const lift=-.19+.25*j-.33*coil-.16*air+.13*swing+flutter
     +.76*(p.tuck||0)*cos(PI*u)+.56*(p.invert||0)*u-.39*sin(PI*gust)
   const turn=sin(PI*(lag+1)*.5)
   if(i){
    x+=reach*lag*cos(lift)
    y+=reach*(sin(lift)-.56*turn)
   }
   const width=(13-j*5)*(1-u*u)*(1+.14*sin(t*8-u*11))
   upper.push(x,y);lower.unshift(x,y+width)
   trim.push(x,y+width*.32)
  }
  shape(upper.concat(lower),j?'#a51132':ghost?'#e81940':'#ef123c')
  if(!j&&!ghost){line(upper,'#ff4e55',1.9);line(trim,'#ff995b',.95)}
 }
 c.restore()
}
function landPose(u){
 const p=focusFrom,v=clamp(u/.34),weight=smooth(v),air=sin(PI*v)
 const yaw=mix(p.yaw??p.face,1,smooth((v-.22)/.53))
 const lift=min(105,max(8,650+p.y))
 const skid=max(0,u-.34)
 // The last tangent of the flight equals the first velocity of the slide.
 const slide=clamp((home()-18-p.x)*.18,-32,48)
 const x=mix(p.x,home()-18-slide,weight)+slide*(.34*13*v*v*(v-1)+1-Math.exp(-skid*13))
 const y=mix(p.y,-61,weight)-lift*air
 const low=1.18*smooth(skid/.085)*(1-smooth((skid-.086)/.27))+.11*sin(skid*22)*Math.exp(-6*skid)
 const recover=smooth(u/.225)
 const pose={...transfer(p,recover),x,y:y+20*low,face:yaw<0?-1:1,yaw,side:abs(yaw),
  angle:mix(p.angle||0,-.11*abs(yaw),weight)+air*.42*abs(yaw),
  air:mix(p.air??1,0,smooth((v-.52)/.48)),low,
  settle:(p.settle||0)*(1-weight),swing:(p.swing||0)*(1-weight),
  pass:mix(p.pass||0,.53,weight),
  tail:p.gust??p.face,windTime:u-.12,
  sheath:p.guard&&recover<1?guardSheath(p.guard*(1-recover)):
   1-mix(1-p.sheath,drawFraction,smooth(u/.025))*gapAt(u)/366}
 if(mode==='return'&&!cutawayFinish()&&u>.34&&u<clickAt+.66)raiseSword(pose,u)
 return pose
}
