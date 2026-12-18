// Each target has its own snapshot of the suspension and clean cut limits.
// Stop anchors at the midpoint between neighboring organs so their webs
// don't cross through one another in a crowded chest.
function cradle(center,id){
 const count=organs.length===1?16:12
 const cords=Array.from({length:count},(_,i)=>{
  const a=(i+.28+.31*sin(3.13*i+.6))*TAU/count,u=cos(a),v=sin(a)
  const point=r=>[center[0]+r*u,center[1]+r*v]
  let reach=119+16*cos(3*a)
  for(const other of organs){
   const x=other[0]-center[0],y=other[1]-center[1],along=x*u+y*v
   if(along>0)reach=min(reach,.47*(x*x+y*y)/along)
  }
  const root=stage===0?31:.78*max(...targets[id].map(([x,y])=>(x-center[0])*u+(y-center[1])*v))
  return {a:point(root),b:point(reach),u,v}
 })
 const radius=max(...targets[id].map(p=>dist(p,center)))
 return {id,center,cords,radius,limits:[],at:0,x:0,y:0,vx:0,vy:0,fx:0,fy:0}
}
function organMotion(s,t=injuryTime){
 // Exact solution to a critically damped mass and spring, in alien time.
 const age=max(0,t-s.at),k=42,f=Math.exp(-k*age)
 function axis(p,v,goal){
  const d=p-goal,b=v+k*d
  return [goal+(d+b*age)*f,(v-k*b*age)*f]
 }
 let [x,vx]=axis(s.x,s.vx,s.fx),[y,vy]=axis(s.y,s.vy,s.fy)
 // Enforce each clean cut as a unilateral contact in material space.
 for(let pass=0;pass<4;pass++)for(const {u,v,minGap} of s.limits){
  const overlap=minGap-u*x-v*y
  if(overlap<=0)continue
  x+=overlap*u;y+=overlap*v
  const speed=min(0,u*vx+v*vy)
  vx-=u*speed;vy-=v*speed
 }
 return {x,y,vx,vy}
}
function cordCross(l,a,b){
 const da=l.side(a),db=l.side(b)
 if(da*db>0||abs(da-db)<1e-7)return
 const t=da/(da-db),q=[mix(a[0],b[0],t),mix(a[1],b[1],t)]
 if(inRange(l,q))return q
}
function cordBend(i,p,q,u,v,tension=0){
 const bow=(i%2?1:-1)*(9+5*sin(i*4)+7*tension)
 return [(p[0]+q[0])/2-v*bow,(p[1]+q[1])/2+u*bow]
}
// Intersect the displayed quadratic, including grazing hits. Convert
// the contact back to the moving sheet before saving the free ends.
function cutCord(cord,i,m,d,l){
 const {a,b,u,v}=cord
 const p=skinPoint([a[0]+m.x,a[1]+m.y],d),q=skinPoint(b,d)
 const mid=cordBend(i,p,q,u,v)
 const c=l.side(p),e=l.side(mid),k=c-2*e+l.side(q),h=e-c
 const disc=h*h-k*c
 if(disc<0)return
 const roots=abs(k)<1e-8?[-c/(2*h)]:[(-h-sqrt(disc))/k,(-h+sqrt(disc))/k]
 for(const t of roots)if(t>=0&&t<=1){
  const hit=[0,1].map(j=>mix(mix(p[j],mid[j],t),mix(mid[j],q[j],t),t))
  if(inRange(l,hit))return restPoint(hit,d)
 }
}
function cutCradle(s,l){
 const at=injuryTime+dash.hit*reactionRate,m=organMotion(s)
 let fx=0,fy=0,n=0
 const d=tissueShift()
 const cords=s.cords.map((cord,i)=>{
  const {u,v}=cord
  const split=cord.split||cutCord(cord,i,m,d,l)
  if(!split)return cord
  fx-=u;fy-=v;n++
  return cord.split?cord:{...cord,split,born:at}
 })
 const limits=s.limits.slice()
 for(const part of l.material)if(!l.hits[s.id]&&abs(alongLine(part,s.center))<=part.half+s.radius){
  const sign=part.side(s.center)>0?1:-1
  const d=min(...targets[s.id].map(p=>sign*part.side(p)))
  if(d<22)limits.push({u:-part.dy*sign,v:part.dx*sign,minGap:-d})
 }
 const travel=injuryRig.travel
 return {...s,...m,at,cords,limits,fx:12*travel*Math.tanh(fx*.27),fy:14*travel*Math.tanh((fy+n*.29)*.23)}
}
function organForm(id,t=injuryTime){
 const s=injuryRig&&injuryState().cradles[id]
 if(!s)return {center:organs[id],poly:targets[id]}
 const {x,y}=organMotion(s,t)
 const d=tissueShift(injuryState(),t)
 const move=([a,b])=>[a+x+d[0],b+y+d[1]]
 return {center:move(s.center),poly:targets[id].map(move)}
}
function targetOutlines(){
 return injuryRig?organs.map((_,i)=>organForm(i).poly):targets
}

// Translucent tissue spans neighboring tendons. Each edge retreats
// independently to the heart when its own attachment is severed.
function drawWeb(s,m,d,t){
 const ribs=s.cords.map(({a,b,split,born,u,v},i)=>{
  const p=skinPoint([a[0]+m.x,a[1]+m.y],d)
  const released=split&&t>=born
  const f=released?ease((t-born)/.062):0
  const q=skinPoint(released?split:b,d)
  const end=[mix(q[0],p[0],.12+.48*f),mix(q[1],p[1],.12+.48*f)]
  return {p,end,f,mid:cordBend(i,p,end,u,v,f)}
 })
 for(let i=0;i<ribs.length;i++){
  const a=ribs[i],b=ribs[(i+1)%ribs.length]
  const tension=max(a.f,b.f),flex=.14+.29*tension
  const x=mix((a.end[0]+b.end[0])/2,s.center[0]+m.x+d[0],flex)
  const y=mix((a.end[1]+b.end[1])/2,s.center[1]+m.y+d[1],flex)
  c.beginPath();c.moveTo(...a.p);c.quadraticCurveTo(...a.mid,...a.end)
  c.quadraticCurveTo(x,y,...b.end);c.quadraticCurveTo(...b.mid,...b.p);c.closePath()
  const film=c.createLinearGradient(...a.p,x,y)
  film.addColorStop(0,'#712341bb')
  film.addColorStop(.63,alpha(tension?'#f73765':'#94316d',.23+.26*tension))
  film.addColorStop(1,'#14132e7a')
  c.fillStyle=film;c.fill()
  c.beginPath();c.moveTo(...a.end);c.quadraticCurveTo(x,y,...b.end)
  c.strokeStyle=alpha(tension?'#ff9a8c':'#8ebaca',.21+.57*tension)
  c.lineWidth=.95+1.1*tension;c.stroke()
 }
}
function drawCradles(state,t){
 if(fighting())return
 const d=tissueShift(state,t)
 for(const s of state.cradles)drawCradle(s,t,d)
}
function drawCradle(s,t,d){
 const m=organMotion(s,t)
 drawWeb(s,m,d,t)
 for(let i=0;i<s.cords.length;i++){
  const {a,b,split,born,u,v}=s.cords[i]
  const start=skinPoint([a[0]+m.x,a[1]+m.y],d)
  function fiber(p,q,f,tip){
   const mid=cordBend(i,p,q,u,v,f)
   c.beginPath();c.moveTo(...p);c.quadraticCurveTo(...mid,...q)
   c.lineWidth=i%3?3.3:7.2;c.strokeStyle='#220f32';c.stroke()
   c.lineWidth=i%3?1.7:5;c.strokeStyle=tip?'#cf436a':i%3?'#64506c':'#87324e';c.stroke()
   c.lineWidth=i%3?.8:1.3;c.strokeStyle=tip?'#ffb391':i%3?'#8799bb':'#ff8b81';c.stroke()
   if(!tip&&i%3===0){
    const ax=(p[0]+2*mid[0]+q[0])*.25,ay=(p[1]+2*mid[1]+q[1])*.25
    line([ax,ay,ax+u*18-v*9,ay+v*18+u*9,q[0]-v*13,q[1]+u*13],'#b05874',1.55)
    oval(ax,ay,3.5,1.8,'#ff9c8c',atan2(v,u))
   }
   if(tip){disk(...q,2.55,bio);disk(q[0]-.6,q[1]-.6,1,rim)}
  }
  if(!split||t<born)fiber(start,skinPoint(b,d),0,false)
  else{
   const f=ease((t-born)/.067)
   for(const p of [start,skinPoint(b,d)]){
    const tip=[0,1].map(k=>mix(skinPoint(split,d)[k],p[k],.09+.36*f))
    fiber(p,tip,f,true)
   }
  }
 }
}

// The rib cage stays planted while impacts move its inner membrane.
// A central patch and four trapezoids give an invertible material map.
function tissueShift(state=injuryState(),time=injuryTime){
 if(!state?.cradles)return [0,0]
 let x=0,y=0
 for(const hit of state.impulses){
  const age=time-hit.born
  if(age<=0||age>.34)continue
  const pull=hit.force*Math.exp(-12*age)*sin(36*age)
  x+=hit.dx*pull;y+=hit.dy*pull
 }
 return [8*state.travel*Math.tanh(x),8*state.travel*Math.tanh(y)]
}
function skinPoint(p,d){
 const {inner,outer}=injuryRig
 const w=clamp((outer-max(abs(p[0]-rig.x),abs(p[1]-rig.y)))/(outer-inner))
 return [p[0]+w*d[0],p[1]+w*d[1]]
}
function restPoint(p,d){
 // Each sloping patch has one affine weight. Solve against the
 // dominant axis, including intersections at the shared diagonals.
 const {inner,outer}=injuryRig
 let w=1
 for(let j=0;j<2;j++)for(let sign of [-1,1]){
  const z=p[j]-(j?rig.y:rig.x)
  w=min(w,(outer-sign*z)/(outer-inner-sign*d[j]))
 }
 w=max(0,w)
 return [p[0]-d[0]*w,p[1]-d[1]*w]
}

function tissueSegment(a,b){
 const dx=b[0]-a[0],dy=b[1]-a[1],len=hypot(dx,dy),u=dx/len,v=dy/len
 const center=[(a[0]+b[0])/2,(a[1]+b[1])/2]
 return {a,b,center,half:len*.5,dx:u,dy:v,
  side:([x,y])=>u*(y-a[1])-v*(x-a[0]),pos:t=>[center[0]+u*t,center[1]+v*t]}
}
const tissueFrame=tissueBounds.map((a,i)=>tissueSegment(a,tissueBounds[(i+1)%4]))
function cutTissue(l,d=tissueShift()){
 // Clip infinite lines to the material rectangle. Through has real
 // endpoints and must never acquire an extension at a fold in the skin.
 let low=l.half?-l.half:-1500,high=-low
 if(!l.half)for(let i=0;i<2;i++){
  const v=i?l.dy:l.dx
  if(abs(v)<1e-8)continue
  const a=(tissueBounds[0][i]-l.center[i])/v,b=(tissueBounds[2][i]-l.center[i])/v
  low=max(low,min(a,b));high=min(high,max(a,b))
 }
 const ts=[low,high]
 if(abs(d[0])+abs(d[1])>1e-8){
  const square=r=>[[-r,-r],[r,-r],[r,r],[-r,r]].map(([x,y])=>skinPoint([x+rig.x,y+rig.y],d))
  const inner=square(injuryRig.inner),outer=square(injuryRig.outer)
  function divide(a,b){
   const p=cordCross(l,a,b)
   if(p)ts.push(alongLine(l,p))
  }
  for(let i=0;i<4;i++){
   divide(inner[i],inner[(i+1)%4]);divide(outer[i],outer[(i+1)%4]);divide(inner[i],outer[i])
  }
 }
 ts.sort((a,b)=>a-b)
 const parts=[]
 let start=low
 for(const end of ts){
  if(end-start<1e-6)continue
  const segment=tissueSegment(restPoint(l.pos(start),d),restPoint(l.pos(end),d))
  parts.push(segment);start=end
 }
 return parts
}
function organPositions(){
 return injuryState().cradles.map(s=>{
  const {x,y}=organMotion(s)
  return [s.center[0]+x,s.center[1]+y]
 })
}
function tissuePartition(lines){
 const segments=[]
 const damaged=organs.map(()=>false)
 for(const l of lines){
  // Recorded strokes keep their original damage. Only a new preview
  // can hit the current, displaced outline.
  const hits=l.hits??targetOutlines().map(p=>touches(l,p))
  for(let i=0;i<hits.length;i++)damaged[i] ||= hits[i]
  segments.push(...(l.material||cutTissue(l)))
 }
 const omni=!lines[0].half
 if(omni)segments.push(...tissueFrame)
 return partitionSegments(segments,{omni,damaged,points:organPositions()})
}

// Trace the two banks from the exact occupied intervals. The texture
// outside the chest stays anchored at the end of the four fold lines.
function seedLips(l){
 const d=tissueShift()
 for(const w of l.wounds){
  const count=max(3,Math.ceil((w.b-w.a)/6))
  w.nodes=Array.from({length:count+1},(_,i)=>{
   const t=i/count,q=restPoint(l.pos(mix(w.a,w.b,t)),d)
   const r=min(...organs.map(p=>dist(q,p)))
   const taper=pow(max(0,sin(PI*t)),.43)
   return {q,width:taper*(r<145?12:7)*(.93+.18*sin(i*.9+w.phase)+.14*cos(i*2.4)),t}
  })
 }
}
// Integrate a damped elastic strip with pinned ends. Sample on the
// alien clock rather than the display clock, including after undo.
function relaxStrip(w,age){
 const hz=480,t=clamp(age,0,.21)*hz,n=floor(t),len=w.nodes.length
 if(!w.strip||w.strip.step>n){
  w.strip={p:new Float32Array(len),v:new Float32Array(len),step:0}
 }
 const s=w.strip
 while(s.step<n){
  for(let i=1;i<len-1;i++){
   const q=s.p[i],stretch=s.p[i-1]+s.p[i+1]-2*q
   s.v[i]+=(2400*(w.nodes[i].width-q)+4100*stretch-52*s.v[i])/hz
  }
  for(let i=1;i<len-1;i++)s.p[i]+=s.v[i]/hz
  s.step++
 }
 return s
}
function lips(l,w,open){
 // The click leaves a thin, pressurized line until its own flash passes.
 // Loose tissue is only exposed by the space between moving fragments.
 if(spill&&(mode==='return'||mode==='impact')&&now-finAt>=clickAt){
  const age=l.burn===undefined?-1:now-l.burn
  return cutLining(l,w,age)
 }
 const d=tissueShift(),low=[],high=[],axis=[]
 const age=injuryTime-l.injuryTime-w.at*reactionRate,s=relaxStrip(w,age)
 const frac=clamp(age,0,.21)-s.step/480
 for(let i=0;i<w.nodes.length;i++){
  const node=w.nodes[i]
  const [x,y]=skinPoint(node.q,d)
  const r=open*node.width*.63+w.strength*(s.p[i]+frac*s.v[i])*.58
  low.push(x-l.dy*r,y+l.dx*r)
  high.push(x+l.dy*r,y-l.dx*r)
  axis.push(x,y)
 }
 const closed=low.slice()
 for(let i=high.length-2;i>=0;i-=2)closed.push(high[i],high[i+1])
 shape(closed,'#170e27',depth,4)
 c.save();c.clip()
 line(high,'#732044',9)
 line(low,'#490e39',8)
 for(let i=2;i<axis.length-2;i+=4){
  const x=axis[i],y=axis[i+1],r=hypot(x-low[i],y-low[i+1])
  if(r<1.7)continue
  const side=sin(i*.7+w.phase)>0?1:-1
  const a=(.42+.11*sin(i*13))*side
  const u=x-l.dy*r*a,v=y+l.dx*r*a
  oval(u,v,8.6,r*.56,'#a1244d',l.theta+.28*side)
  oval(u,v,6.4,r*.35,'#ee5468',l.theta+.28*side)
  oval(u-1,v-1,3,.76,'#ffc49a',l.theta+.28*side)
  if(i%12===2)line([high[i]-2,high[i+1],x+3,y+1,low[i],low[i+1]],'#ffb785',1.25)
 }
 c.restore()
 line(high,'#ff8e87',1.5)
 line(low,bio,1.7)
 const growth=clamp((sceneTime-l.time-w.at-.06)*5)*clamp(open*1.9)
 const bank=l.dx>0?low:high
 for(let i=6;i<axis.length-4;i+=18){
  const r=growth*(2.1+1.9*sin(i*.2+w.phase)**2)
  if(r<.5)continue
  const x=bank[i],y=bank[i+1],h=r*(1.9+1.4*cos(i*3)+min(3,age*40))
  c.beginPath();c.moveTo(x-r*1.8,y)
  c.quadraticCurveTo(x,y+r,x-r,y+h)
  c.bezierCurveTo(x-r,y+h+r*1.9,x+r,y+h+r*1.9,x+r,y+h)
  c.quadraticCurveTo(x,y+r,x+r*1.8,y)
  c.fillStyle=bio;c.fill();c.strokeStyle='#153346';c.lineWidth=.7;c.stroke()
  oval(x-.24*r,y+h,.39*r,.64*r,rim)
 }
 line(axis,alpha(bio,.94-.73*clamp(open)),1.6)
}

// Recut in the moving piece's own coordinates. Detached masks have no
// joint, so keep the component farthest from the stroke as the new base.
function fragmentSeed(p,grid,a,dx,dy){
 let key=-1,best=-1
 for(let k=0;k<grid.length;k++)if(grid[k]){
  const x=p.x+k%p.w-a[0],y=p.y+floor(k/p.w)-a[1]
  const d=abs(dx*y-dy*x)
  if(d>best){key=k;best=d}
 }
 return key
}
function looseHull(p){
 let mx=0,my=0,n=0
 const edgePoints=[]
 for(let u=0;u<p.w;u++){
  let top=p.h,bottom=-1
  for(let v=0;v<p.h;v++)if(p.tissue[v*p.w+u]){
   n++;mx+=u;my+=v
   top=min(top,v);bottom=v
  }
  if(bottom>=0)edgePoints.push([p.x+u,p.y+top],[p.x+u,p.y+bottom])
 }
 if(!n)return p
 return {...p,area:n,edgePoints,center:[p.x+mx/n,p.y+my/n]}
}
function recutPieces(prior,l){
 const out=[],pose=injuryPose(prior)
 for(const part of prior.loose){
  const frame=loosePose(part,injuryTime)
  const {root,piece}=splitLimb(part,l,frame)
  if(!piece){
   const anchor=limbFrame(part,pose)
   const bridges=part.bridges.filter(q=>!cordCross(l,mapPoint(anchor,q),mapPoint(frame,q)))
   out.push(bridges.length===part.bridges.length?root:{...root,bridges})
   continue
  }
  for(const p of [root,piece]){
   p.frame=frame;p.born=piece.born;p.bridges=[]
   p.dx=l.dx;p.dy=l.dy
   const at=mapPoint(frame,p.center)
   const step=.0002
   const next=loosePose(part,injuryTime+step)
   const end=mapPoint(next,p.center)
   const spin=(atan2(next.b,next.a)-atan2(frame.b,frame.a))/step
   const sign=l.side(at)>0?1:-1
   const kick=sign*clamp(95*sqrt(part.area/(2*p.area)),58,204)
   p.drift={vx:(end[0]-at[0])/step-l.dy*kick,vy:(end[1]-at[1])/step+l.dx*kick,
    spin:clamp(spin,-5,5)+kick*.026}
   out.push(p)
  }
 }
 return out
}

// A rigid plate keeps its own local frame through repeated cuts.
// The cut clips the original painted rib, including the luminous ridge.
const ribHull=[[-78,4],[-47,-3],[-15,-14],[5,-34],[24,-57],[37,-63],[46,-56],[47,-43],[42,-29],[30,-8],[6,15],[-19,18],[-56,10]]
function platePose(p,t){
 if(!p.kick)return new DOMMatrix()
 const f=1-Math.exp(-max(0,t-p.born)*25)
 return turnAt(p.pivot,p.kick.spin*f,p.kick.dx*f,p.kick.dy*f).multiply(p.base)
}
function sliceArmor(armor,l,pose){
 const plates=[]
 for(const p of armor){
  const base=platePose(p,pose.t)
  const frame=pose.body.multiply(p.frame).multiply(base)
  const poly=p.hull.map(q=>mapPoint(frame,q))
  if(!touches(l,poly)||l.half&&(containsPoint(poly,l.a)||containsPoint(poly,l.b))){
   plates.push(p);continue
  }
  const inv=frame.inverse()
  const local=tissueSegment(mapPoint(inv,l.a),mapPoint(inv,l.b))
  const halves=[1,-1].map(side=>clipSide(p.hull,local,side))
  const sizes=halves.map(area)
  if(min(...sizes)<14){plates.push(p);continue}
  if(l.shellHits){
   const edge=halves[0].filter(q=>abs(local.side(q))<.001)
   if(edge.length>=2){
    const point=mapPoint(frame,edge[0].map((x,k)=>(x+edge[1][k])/2))
    l.shellHits.push({point,at:passage(l,alongLine(l,point))})
   }
  }
  for(let i=0;i<2;i++){
   const hull=halves[i],sign=i?-1:1
   const pivot=mapPoint(base,hull.reduce((v,q)=>[v[0]+q[0]/hull.length,v[1]+q[1]/hull.length],[0,0]))
   const mass=sizes[i]/(sizes[0]+sizes[1])
   const k=sign*(3.5+14*(1-mass)**2)
   const dx=-local.dy*k,dy=local.dx*k
   const kick={dx:base.a*dx+base.c*dy,dy:base.b*dx+base.d*dy,spin:sign*(.025+.34*(1-mass)**2)}
   const clip=clipSide(p.clip,local,sign)
   const edges=[...(p.edges||[]),[...local.pos(-980),...local.pos(980)]]
   plates.push({...p,clip,hull,base,kick,pivot,edges,born:pose.t+dash.hit*reactionRate})
  }
 }
 return plates
}
function armorRib(q,armor,id){
 if(armor.capture){
  const frame=armor.capture.multiply(c.getTransform())
  armor.plates.push({id,frame,hull:ribHull,clip:[[-90,-80],[70,-80],[70,45],[-90,45]]})
  return
 }
 for(const p of armor.plates){
  if(p.id!==id)continue
  if(!p.kick){drawRib(q);continue}
  c.save();useMatrix(platePose(p,armor.time))
  path(p.clip.flat());c.clip()
  drawRib(q)
  c.save();path(p.hull.flat());c.clip()
  for(const edge of p.edges){
   line(edge,'#2a142e',8);line(edge,'#926080',5);line(edge,'#fff1cc',2.3)
  }
  c.restore();c.restore()
 }
}

function shellDust(l){
 const age=sceneTime-l.time
 for(const {point,at} of l.shellHits){
  const t=age-at
  if(t<=0||t>.52)continue
  const f=1-smooth((t-.09)/.43)
  for(let j=0;j<4;j++){
   const theta=l.theta+(j%2?1:-1)*(.87+j*.53+sin(point[0])*.43)
   const step=t*(1.2-.79*t)*(95+61*j)
   c.save();c.translate(point[0]+cos(theta)*step,point[1]+sin(theta)*step+255*t*t)
   c.rotate(theta+t*(4+j*6));c.scale(f,f)
   shape([-6,-1,5,-2,2,2,-1,3],j%2?edge:'#ffdf9b',depth,1)
   shape([-6,-1,5,-2,-2,.6],rim)
   c.restore()
  }
 }
}

function breakImpulse(poly,x,y){
 const scale=clamp(121/sqrt(area(poly)),.46,1.85)
 let vx=0,vy=0,spin=0
 for(const l of cuts){
  const offset=l.side([x,y])
  const weight=(offset>0?1:-1)*clamp(1-abs(offset)/215)
  vx+=(l.dx*.3-l.dy*weight)*83
  vy+=(l.dy*.3+l.dx*weight)*87
  spin+=weight*1.13
 }
 return {vx:x*1.49+scale*clamp(vx,-215,215),
  vy:(y+315)*.75-190+scale*clamp(vy,-136,107),
  spin:scale*clamp(spin+x*.005,-3.54,3.54)}
}
