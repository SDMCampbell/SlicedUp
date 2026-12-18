// Post-click physics. All anchors live in the same material
// coordinates as the harvest. Nothing here can change the recorded score.
let spill=null

function breakupCells(){
 if(freeAngle())return carve.cells
 // Cutting from one side of the silhouette to the other makes two
 // physical pieces, even when the stroke didn't enclose an organ.
 // Close only the empty space between the landing and the texture edge.
 const segments=tissueFrame.slice()
 for(const l of cuts){
  const path=l.material.slice()
  let lo=-Infinity,hi=Infinity
  for(let i=0;i<2;i++){
   const v=i?l.dy:l.dx
   if(abs(v)<1e-8)continue
   const a=(tissueBounds[0][i]-l.center[i])/v,b=(tissueBounds[2][i]-l.center[i])/v
   lo=max(lo,min(a,b));hi=min(hi,max(a,b))
  }
  // A player who walked inside the creature can make a partial first cut.
  // Its starting point remains an open end, even during the collapse.
  const outside=exitAxes.some(([x,y],i)=>l.a[0]*x+(l.a[1]+326)*y>=exitsAtFocus[i]-.01)
  if(outside)path[0]=tissueSegment(l.pos(lo),path[0].b)
  path[path.length-1]=tissueSegment(path.at(-1).a,l.pos(hi))
  segments.push(...path)
 }
 // Closing empty space cannot award an extra organ or change a saved
 // cutout, including on a partial harvest with another damaged target.
 const damaged=carve.regions.map(q=>q.state!=='free')
 const plan=partitionSegments(segments,{omni:true,damaged,points:organPositions()})
 if(carve.regions.some(({state,poly},i)=>state==='free'&&
    (plan.regions[i].state!=='free'||abs(area(plan.regions[i].poly)-area(poly))>.01)))return carve.cells
 return plan.cells
}
function prepareSpill(){
 const cells=breakupCells()
 const lumps=[]
 const host=p=>cells.find(cell=>containsPoint(cell.poly,p)&&!cell.holes?.some(h=>containsPoint(h,p)))
 const candidates=[]
 for(const l of cuts)for(const w of l.wounds){
  if(w.nodes.length<6)continue
  const len=w.b-w.a
  for(let k=0;k<min(4,Math.ceil(len/120));k++){
   const f=(k+.5+.16*sin(k*4+w.phase))/Math.ceil(len/120)
   const i=clamp(round(f*(w.nodes.length-1)),2,w.nodes.length-3)
   const q=w.nodes[i].q
   const weight=clamp(1.32-min(...organs.map(p=>dist(q,p)))/360,.35,1)*clamp(len/90,.4,1)
   candidates.push({q,l,w,i,weight})
  }
 }
 candidates.sort((a,b)=>b.weight-a.weight)
 for(const {l,w,q,i,weight} of candidates){
  if(lumps.length===10)break
  if(lumps.some(a=>dist(a.q,q)<46))continue
  const k=lumps.length
  const phase=w.phase+k*2.4
  const width=6+weight*(7+4*sin(phase))
  const ends=[-1,1].map(sign=>{
   const p=w.nodes[clamp(i+sign*3,1,w.nodes.length-2)].q
   const pos=[p[0]-sign*l.dy*6,p[1]+sign*l.dx*6]
   return {pos,sign,cell:host(pos)}
  })
  if(ends[0].cell===ends[1].cell)continue
  // A slack, two-ended strip. A split gives the two free ends their
  // own momentum. Adjacent links still share load after that split.
  const chain=Array.from({length:11},(_,j)=>{
   const t=j/10
   const x=mix(ends[0].pos[0],ends[1].pos[0],t),y=mix(ends[0].pos[1],ends[1].pos[1],t)
   return {x,y,px:x,py:y}
  })
  lumps.push({q,ends,chain,width,weight,phase,dx:l.dx,dy:l.dy,
   delay:.025*(k%5),step:0,torn:false,rest:6+weight*6})
 }
 return {cells,bodies:new Map(),lumps,drops:[],marks:[],elapsed:0,nextSplash:0}
}
// The finished texture excludes severed limbs, which now have their own
// motion. Do not leave a strip pinned to air where a limb used to be.
function bindSpill(occupied){
 spill.lumps=spill.lumps.filter(lump=>lump.ends.every(end=>{
  if(!end.cell)return false
  if(occupied(end.pos))return true
  const {q,dx,dy}=lump
  for(const d of [3,10,19])for(const t of [0,-9,9,-18,18]){
   const p=[q[0]+dx*t-end.sign*dy*d,q[1]+dy*t+end.sign*dx*d]
   if(occupied(p)&&containsPoint(end.cell.poly,p)&&!end.cell.holes?.some(h=>containsPoint(h,p))){
    end.pos=p
    return true
   }
  }
  return false
 }))
}
// Reuse the actual contact samples in both shots. Keep the banks tightly
// closed until this particular cut ignites. In flight the tile clip keeps
// just the near edge of the cut on each corresponding piece.
function cutLining(l,w,age,detached=false){
 const hot=age>=0,wide=detached?1:smooth(age/.26)*.56
 const d=detached?null:tissueShift(),axis=[],left=[],right=[]
 for(const {q,t,width} of w.nodes){
  const [x,y]=detached?q:skinPoint(q,d)
  axis.push(x,y)
  if(slashEffect==='silver'||slashEffect==='ink')continue
  const grain=.82+.12*sin(17*t+w.phase)+.09*sin(35*t+w.phase)
  let s=1.6+grain*width*(.16+.74*wide)
  if(slashEffect==='pressure'){
   // The opening travels with the jet, then relaxes under surface tension.
   const along=mix(w.a,w.b,t),start=l.spans[0][0],end=l.spans.at(-1)[1]
   const a=age-.076*(along-start+22)/(end-start+48)
   const pulse=detached?.36:.24*smooth(a/.11)+.66*sin(PI*clamp(a/.25))
   s=.85+grain*width*pulse
  }
  left.push(x-l.dy*s,y+l.dx*s)
  right.push(x+l.dy*s,y-l.dx*s)
 }
 if(!left.length){
  line(axis,'#07091a',hot?5:3.2)
  line(axis,hot?slashFX.edgeColor():bio,hot?2.2:1)
  return
 }
 const edge=left.slice()
 for(let i=right.length-2;i>=0;i-=2)edge.push(right[i],right[i+1])
 if(slashEffect==='pressure'){
  shape(edge,depth,'#07091a',2)
  line(left,hot?bio:fluid,hot?2.1:1)
  line(right,fluid,1.6)
  if(hot)for(let i=4;i<left.length-2;i+=8){
   const side=sin(i+w.phase)>0?left:right,r=1.4+1.8*cos(i+w.phase)**2
   oval(side[i],side[i+1],1.6*r,r,bio,l.theta)
   disk(side[i]-.6,side[i+1]-.6,r*.49,rim)
  }
  return
 }
 shape(edge,'#310f2b','#0f1028',2.5)
 c.save();c.clip()
 line(left,'#822546',2+wide*8)
 line(right,'#ae3756',2+wide*9)
 if(wide>.08){
  // Short oblique fibers lead into the shell, breaking up the edge
  // without stamping a row of identical round cross sections.
  for(let i=2;i<axis.length-4;i+=2){
   const bank=sin(i*5+w.phase)>0?right:left
   const k=i+(sin(i+w.phase)>0?4:2)
   const x=mix(axis[i],bank[i],.21),y=mix(axis[i+1],bank[i+1],.21)
   line([x,y,bank[k],bank[k+1]],i%6?'#f76c73b0':'#4f123c',1.7*wide)
  }
 }
 c.restore()
 line(left,detached?'#ff807d':'#ff5a66',1.3)
 line(right,bio,1.2)
 line(axis,hot?'#ff804d':bio,hot?3:1.6)
 line(axis,hot?'#fff0c8':rim,1)
 // A few pinhead beads at the flash, inside the same skin mask as the
 // seam. Leave the large, falling droplets for the actual separation.
 if(!detached&&age>0&&age<.3&&w.b-w.a>55){
  for(let j=0;j<min(5,Math.ceil((w.b-w.a)/52));j++){
   const t=clamp((age-.009*j)/.24),side=j%2?1:-1
   const i=round((w.nodes.length-1)*(.5+.4*sin(w.phase+j*2.5)))*2
   const slip=18*t,dist=side*(26+42*cos(w.phase+j)**2)*ease(t)
   const x=axis[i]-l.dy*dist+l.dx*slip,y=axis[i+1]+l.dx*dist+l.dy*slip+12*t*t
   const r=(1-smooth((t-.42)/.58))*2.8
   if(t<=0||r<.3)continue
   oval(x,y,r*2.8,r,bio,l.theta+PI/2)
   disk(x,y,r*.55,rim)
  }
 }
}
function paintCutEdge(l,points){
 if(slashEffect==='classic'){
  line(points,'#270f29',9)
  line(points,'#f16761',4)
  line(points,'#ffedd1',1.4)
 }else{
  line(points,'#07091a',5)
  line(points,slashFX.edgeColor(),2.3)
 }
 for(const w of l.wounds)cutLining(l,w,0,true)
}
function tetherPoint(end){
 const [x,y]=end.pos
 const {piece:p,u,v}=spill.bodies.get(end.cell)
 if(p.mesh?.active){
  end.binding??=bindPoint(p.mesh,x-u,y-v)
  return flexPoint(end.binding)
 }
 let angle=p.r,size=1,lift=0
 if(end.cell.salvage!==undefined){
  const t=now-finAt-breakAt
  if(t>.96)return null
  lift=smooth((t-.19)/.93)
  angle=(p.tilt||0)*(1-lift)+(p.id%2?-1:1)*.16*lift
  size+=lift*.22
 }
 const a=(x-u)*size,b=(y-v)*size
 return [p.x+a*cos(angle)-b*sin(angle),p.y+a*sin(angle)+b*cos(angle)-43*lift]
}
function spurt(x,y,phase,n,speed,source=null){
 for(let i=0;i<n&&spill.drops.length<154;i++){
  const a=phase+i*2.4,r=(.34+.66*cos(i*7.2+phase)**2)*speed
  spill.drops.push({x,y,vx:cos(a)*r,vy:sin(a)*r*.71-110,source:i%3===0?source:null,
   r:1.5+5.4*sin(i*9.3+phase)**4,life:1.35,hit:false})
 }
}
function stepLump(lump,age,h){
 const {chain:p,ends,weight,phase,rest}=lump
 const a=tetherPoint(ends[0]),b=tetherPoint(ends[1])
 const length=a&&b?dist(a,b):Infinity
 if(!lump.step++){
  spurt((a[0]+b[0])/2,(a[1]+b[1])/2,phase,4,325+125*weight,p[5])
  // Start in the moving body's frame. Give the soft core a short
  // outward impulse before gravity takes over.
  for(let j=0;j<=10;j++){
   const t=j/10,node=p[j],s=sin(PI*t)
   node.x=mix(a[0],b[0],t)+s*cos(phase+t*5)*7
   node.y=mix(a[1],b[1],t)+s*7
   node.px=node.x-s*cos(phase)*h*235;node.py=node.y+h*s*110
  }
 }
 // Thin under load before the weight of the pieces pulls the fold loose.
 const post=now-finAt-breakAt
 lump.strain=clamp((length/rest-7)/6)
 if(!lump.torn&&(length>rest*13||post>.75+.23*sin(phase))){
  lump.torn=true;lump.snapAt=age
  spurt(p[5].x,p[5].y,phase+2,6,314,p[5])
 }
 if(!lump.wept&&age>.39+.11*cos(phase)){
  lump.wept=true
  spurt(p[5].x,p[5].y,phase+3,4,164,p[5])
 }
 if(lump.torn&&!lump.drained&&age-lump.snapAt>.13){
  lump.drained=true
  for(const tip of [p[5],p[6]]){
   if(tip.y>-21||spill.drops.length>=154)continue
   spill.drops.push({x:tip.x,y:tip.y,vx:clamp((tip.x-tip.px)/h,-220,220),
    vy:clamp((tip.y-tip.py)/h,0,180),source:tip,r:5+weight*4,life:1.35,hit:false})
  }
 }
 // An intact strip is pinned at both ends. The two stubs remain
 // attached to different bodies when the pieces go their separate ways.
 for(const [i,anchor] of [[0,a],[10,b]])if(anchor){
  const q=p[i]
  q.px=q.x;q.py=q.y;q.x=anchor[0];q.y=anchor[1]
 }
 for(let i=a?1:0;i<(b?10:11);i++){
  const q=p[i],dx=(q.x-q.px)*.984,dy=(q.y-q.py)*.984
  q.px=q.x;q.py=q.y
  q.x+=dx;q.y+=dy+1460*h*h
 }
 const limit=rest*(.5+.5*ease(age/.29))
 for(let pass=0;pass<6;pass++){
  for(let j=0;j<10;j++){
   if(lump.torn&&j===5)continue
   const q=p[j],r=p[j+1],dx=r.x-q.x,dy=r.y-q.y,d=hypot(dx,dy)
   if(d<.001)continue
   const k=(d-limit)/d*(d<limit?.21:.91)
   const left=j===0&&a?0:j===9&&b?1:.5
   q.x+=dx*k*left;q.y+=dy*k*left
   r.x-=dx*k*(1-left);r.y-=dy*k*(1-left)
  }
 }
 for(let i=a?1:0;i<(b?10:11);i++){
  const q=p[i]
  if(q.y>-5){q.y=-5;q.py=-5;q.px=mix(q.px,q.x,.37)}
 }
}
function advanceSpill(){
 // Start the simulation at separation. Keep the same amount of slack
 // for a single cut and a long series of flashes.
 if(mode!=='fall')return
 if(!spill.elapsed)spill.lumps=spill.lumps.filter(l=>l.ends.every(e=>spill.bodies.has(e.cell)))
 const t=now-finAt-breakAt-.151,h=1/120
 while(spill.elapsed+h<=t){
  spill.elapsed+=h
  for(const lump of spill.lumps){
   const age=spill.elapsed-lump.delay
   if(age>0)stepLump(lump,age,h)
  }
  for(const d of spill.drops){
   d.life-=h
   d.vy+=1260*h;d.x+=d.vx*h;d.y+=d.vy*h
   if(d.y<-1)continue
   if(!d.hit){
    if(spill.marks.length<84)spill.marks.push({x:d.x,r:d.r*(2.1+abs(d.vx)*.004),at:spill.elapsed})
    d.hit=true;d.vy*=-.23;d.vx*=.48;d.y=-1;d.r*=.67
   }else d.life=0
  }
  spill.drops=spill.drops.filter(d=>d.life>0)
 }
}


// Use the local tangent for the two edges of a folded, tapering membrane.
// Quadratic joins keep its outline smooth even as successive links buckle.
function drawFold(lump,points,width){
 const n=points.length-1,outer=[],inner=[],glint=[],ridge=[]
 for(let i=0;i<=n;i++){
  const a=points[max(0,i-1)],b=points[min(n,i+1)],q=points[i]
  const len=max(.01,hypot(b.x-a.x,b.y-a.y))
  const t=i/n,w=width*(.9+.12*cos(i*1.7+lump.phase))*
   (lump.torn?.04+1.2*(1-t)**1.5:.32+.97*(2*t-1)**2)
  const u=(a.y-b.y)*w/len,v=(b.x-a.x)*w/len
  const at=k=>[q.x+u*k,q.y+v*k]
  outer.push(at(1));inner.push(at(-1))
  glint.push(at(-.52));ridge.push(at(.37+.22*sin(i*2.1)))
 }
 function arc(arr){
  c.lineTo(...arr[0])
  for(let i=1;i<arr.length-1;i++){
   const a=arr[i],b=arr[i+1]
   c.quadraticCurveTo(...a,(a[0]+b[0])/2,(a[1]+b[1])/2)
  }
  c.lineTo(...arr.at(-1))
 }
 function stripe(arr,color,r){
  c.beginPath();arc(arr);c.strokeStyle=color;c.lineWidth=r;c.stroke()
 }
 c.save()
 c.beginPath();arc(outer);arc(inner.reverse());c.closePath()
 if(slashEffect==='pressure'){
  c.fillStyle=fluid;c.fill();c.clip()
  stripe(glint,bio,width*.67)
  stripe(glint,rim,1.1)
  c.restore()
  return
 }
 c.fillStyle='#76204a';c.fill();c.lineWidth=2;c.strokeStyle='#170f2d';c.stroke();c.clip()
 stripe(outer,'#3c1337',width*.76)
 stripe(ridge,'#b63860',width*.48)
 stripe(glint,'#d64765',width*.57)
 stripe(glint,'#ff9c84',1.35)
 stripe(inner,bio,1.55)
 for(let i=1;i<n;i+=2){
  const [x,y]=glint[i]
  oval(x-1,y-1,width*.22,width*.085,'#fffde6',-.4)
  line([...ridge[i],...outer[i+1]],'#3e132eaa',1.3)
 }
 c.restore()
}
function drawFluid(){
 const post=now-finAt-breakAt
 c.save()
 c.lineJoin='round';c.lineCap='round'
 for(const m of spill.marks){
  const t=spill.elapsed-m.at,r=m.r*(.6+ease(t/.23))
  oval(m.x,-1,r,r*.14,alpha(scaleMid,.8))
  oval(m.x,-2,r*.83,r*.078,alpha(fluid,.8))
  oval(m.x-r*.27,-2.6,r*.32,.7,edge)
  if(t<.36){
   c.beginPath();c.ellipse(m.x,-1,3+r*t*6,1+8*t,0,0,TAU)
   c.strokeStyle=alpha(bio,.8*(1-t/.36));c.lineWidth=1.4;c.stroke()
  }
 }
 c.globalAlpha*=1-smooth((post-1.63)/.67)
 drawDrops()
 c.restore()
}
function drawTethers(){
 c.save()
 c.lineJoin='round';c.lineCap='round'
 c.globalAlpha*=1-smooth((now-finAt-breakAt-1.63)/.67)
 for(const lump of spill.lumps){
  const age=spill.elapsed-lump.delay
  if(age<=0)continue
  const p=lump.chain,w=lump.width*ease(age/.18)*(.95+.08*sin(17*age+lump.phase))*(slashEffect==='pressure'?.65:1)
  if(lump.torn){
   const a=p[5],b=p[6],t=(age-lump.snapAt)/.24
   if(t<1){
    const x=(a.x+b.x)/2,y=(a.y+b.y)/2+t*36
    c.beginPath();c.moveTo(a.x,a.y);c.quadraticCurveTo(x,y,b.x,b.y)
    c.strokeStyle=fluid;c.lineWidth=(1-t)*5;c.stroke()
    c.strokeStyle=rim;c.lineWidth=1-t;c.stroke()
    disk(x,(a.y+2*y+b.y)/4,(1-t)*5,bio)
   }
   drawFold(lump,p.slice(0,6),w)
   drawFold(lump,p.slice(6).reverse(),w)
  }else drawFold(lump,p,w*(1-.53*lump.strain))
 }
 c.restore()
}
function drawDrops(){
 for(const d of spill.drops){
  const a=atan2(d.vy,d.vx),s=hypot(d.vx,d.vy)
  const r=d.r*clamp(d.life*6),l=r*(1+min(2.6,s*.003))
  if(r<.25)continue
  // A viscous filament trails the first bead. Its neck pinches off as
  // the bead and its moving attachment pull in different directions.
  if(d.source&&!d.hit){
   const {x,y}=d.source,len=hypot(d.x-x,d.y-y)
   const f=1-smooth(max(len/125,(1.35-d.life)/.42))
   if(f>.03){
    c.beginPath();c.moveTo(x,y)
    c.quadraticCurveTo((x+d.x)/2,(y+d.y)/2+len*.19,d.x,d.y)
   c.strokeStyle=fluid;c.lineWidth=1.36*r*f;c.stroke()
    c.strokeStyle=bio;c.lineWidth=.74*r*f;c.stroke()
    c.strokeStyle=rim;c.lineWidth=1.2*f;c.stroke()
   }
  }
  oval(d.x,d.y,l+1,r+1,dark,a)
  oval(d.x,d.y,l,r,r>4?fluid:bio,a)
  oval(d.x-r*.21,d.y-r*.34,l*.55,r*.3,rim,a)
 }
}
