// A piece's ink, floor contacts and attached tissue share one moving mesh.
// The material belongs to the species. Zero skips the solver entirely.
const softness=()=>clamp(level().softness??0)
const limbBodies=new Map()
const flexHz=120
let flexClock=0,joinedTorso=null
function resetFlex(){
 limbBodies.clear()
 flexClock=0;joinedTorso=null
}

// Coordinates are local to the fragment's original center. The same
// diagonal splits each cell for both the physical and painted triangles.
function bindPoint(m,x,y){
 const u=clamp((x-m.x0)/m.dx,0,m.cols),v=clamp((y-m.y0)/m.dy,0,m.rows)
 const i=min(m.cols-1,floor(u)),j=min(m.rows-1,floor(v))
 const cell=m.cells[j*m.cols+i],s=u-i,t=v-j
 if(s+t<=1)return {a:cell.a,b:cell.b,c:cell.c,u:1-s-t,v:s,w:t}
 return {a:cell.d,b:cell.c,c:cell.b,u:s+t-1,v:1-s,w:1-t}
}
function flexPoint({a,b,c,u,v,w}){
 return [a.x*u+b.x*v+c.x*w,a.y*u+b.y*v+c.y*w]
}
function makeMesh(piece,outline,inside){
 let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity
 for(const [x,y] of outline){
  left=min(left,x);right=max(right,x);top=min(top,y);bottom=max(bottom,y)
 }
 // Even a tiny shard can arrive at full speed. Keep cells wider than
 // the distance it can travel in a solver step to avoid folding over.
 const width=max(42,right-left+12),height=max(42,bottom-top+12)
 const size=max(width,height),cx=(left+right)/2,cy=(top+bottom)/2
 const x0=cx-width/2,y0=cy-height/2
 const divisions=length=>length<74?1:clamp(Math.ceil(length/83),2,6)
 const cols=divisions(width),rows=divisions(height)
 const dx=width/cols,dy=height/rows,nodes=[],cells=[]
 const soft=softness()
 // Long heavy pieces flex more slowly. Keep the extremes stable on
 // the same fixed time step, including near-rigid materials.
 const omega=clamp(13*(260/size)**.38/(.18+soft*.86),9,56)
 const mesh={soft,omega,nodes,cells,x0,y0,cx,cy,dx,dy,cols,rows,step:0,size}
 const sx=piece.tile.width/piece.w,sy=piece.tile.height/piece.h
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  nodes.push({u:i*dx-width/2,v:j*dy-height/2,x:0,y:0,vx:0,vy:0,px:0,py:0})
  if(i===cols||j===rows)continue
  cells.push({sx:(x0+i*dx-piece.dx)*sx,sy:(y0+j*dy-piece.dy)*sy,sw:dx*sx,sh:dy*sy})
 }
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const k=j*(cols+1)+i,f=cells[j*cols+i]
  f.a=nodes[k];f.b=nodes[k+1];f.c=nodes[k+cols+1];f.d=nodes[k+cols+2]
 }
 mesh.contacts=outline.map(([x,y])=>bindPoint(mesh,x,y))
 collisionSkin(mesh,inside)
 piece.mesh=mesh
}
// Release stored tension across the cut. The center of the exposed edge
// moves first, and the tips lag, bending even a long thin offcut.
function launchMesh(b){
 const m=b.mesh,cs=cos(b.r),sn=sin(b.r)
 const {cx,cy,nodes,soft,omega}=m
 const speed=hypot(b.vx,b.vy)
 const nx=speed>12?b.vx/speed:0,ny=speed>12?b.vy/speed:-1
 const extent=max(1,...nodes.map(p=>abs((p.u*cs-p.v*sn)*ny-(p.v*cs+p.u*sn)*nx)))
 const force=omega*min(255,m.size)*soft*(.34+.17*clamp(speed/400))
 let ax=0,ay=0
 for(const p of nodes){
  const x=p.u*cs-p.v*sn,y=p.v*cs+p.u*sn
  p.x=b.x+x+cs*cx-sn*cy;p.y=b.y+y+sn*cx+cs*cy
  const tangent=(x*ny-y*nx)/extent
  // Give the cut edge enough initial bow to carry through the damping.
  // The mean is removed below, so the piece keeps its release velocity.
  const push=1.35*force*(.5-tangent*tangent)-.33*soft*omega*(x*nx+y*ny)
  p.vx=nx*push+ny*tangent*force*.19
  p.vy=ny*push-nx*tangent*force*.19
  ax+=p.vx;ay+=p.vy
 }
 // The texture can include part of the foot below the reflective roof.
 // Resolve the initial overlap before it can become a launch velocity.
 let lift=0
 for(const {a,b,c,u,v,w} of m.contacts)lift=max(lift,a.y*u+b.y*v+c.y*w+1)
 for(const p of nodes){
  p.vx+=b.vx-ax/nodes.length-b.spin*(p.y-b.y)
  p.vy+=b.vy-ay/nodes.length+b.spin*(p.x-b.x)
  p.y-=lift
 }
 m.lift=lift
 m.active=true
}
// Keep the painted triangles upright even on a thin, trapped sliver.
function resistFold(a,b,c,area,limit){
 const x=b.x-a.x,y=b.y-a.y,u=c.x-a.x,v=c.y-a.y
 const det=x*v-y*u
 if(det>=limit&&det<=1.65*area)return
 const k=(clamp(det,limit,1.65*area)-det)/max(1,x*x+y*y+u*u+v*v+(y-v)**2+(u-x)**2)
 a.x+=k*(y-v);a.y+=k*(u-x)
 b.x+=k*v;b.y-=k*u
 c.x-=k*y;c.y+=k*x
}
// Prevent a glancing hit from pulling a narrow strip into a long spike.
function limitEdge(a,b,rest,stretch){
 const x=b.x-a.x,y=b.y-a.y,sq=x*x+y*y
 const lo=rest*(1-stretch),hi=rest*(1+stretch)
 if(sq>=lo*lo&&sq<=hi*hi)return
 const k=.5*(1-(sq<lo*lo?lo:hi)/sqrt(max(1e-8,sq)))
 a.x+=x*k;a.y+=y*k;b.x-=x*k;b.y-=y*k
}

// Share a bend across adjacent cells. Only changes in slope are resisted,
// so a long strip can still swing, bow and drape over a supporting piece.
function smoothBend(a,b,c,k,d){
 const x=a.x-2*b.x+c.x,y=a.y-2*b.y+c.y
 const fx=(k*x+d*(x-(a.px-2*b.px+c.px)))/6
 const fy=(k*y+d*(y-(a.py-2*b.py+c.py)))/6
 a.x-=fx;a.y-=fy;b.x+=2*fx;b.y+=2*fy;c.x-=fx;c.y-=fy
}
// A trapped wingtip can leverage an entire row into a sharp corner
// during contact resolution. Share only the bend past about 35 degrees.
function limitBend(a,b,c){
 const x=b.x-a.x,y=b.y-a.y,u=c.x-b.x,v=c.y-b.y
 const turn=abs(x*v-y*u),dot=x*u+y*v
 if(turn<=.7*dot)return
 const k=.42*clamp(1-.7*dot/max(turn,.01))/6
 const dx=(u-x)*k,dy=(v-y)*k
 a.x-=dx;a.y-=dy;b.x+=2*dx;b.y+=2*dy;c.x-=dx;c.y-=dy
}
// Apply the elastic response once per step, independent of how many
// collision passes the pile needs. Slow motion scales springs by h²
// and damping by h since the displacement already contains one h.
function cushionMesh(m,h){
 const {cells,nodes,cols,soft}=m,stride=cols+1
 const t=h*flexHz/1.28,k=.12*t*t*mix(1.7,.8,soft)
 const rest=2*m.dx*m.dy
 for(const {a,b,c,d} of cells){
  // The cross product of the diagonals is twice the cell area. Use
  // all four corners so pressure doesn't favor the texture's diagonal.
  const x=d.x-a.x,y=d.y-a.y,u=c.x-b.x,v=c.y-b.y
  const area=x*v-y*u
  const prev=(d.px-a.px)*(c.py-b.py)-(d.py-a.py)*(c.px-b.px)
  const strain=clamp(1-area/rest,-.65,.65)
  const pressure=k*(rest-area)*(.24+5*strain*strain)+.21*t*(prev-area)
  const f=pressure/max(1,2*(x*x+y*y+u*u+v*v))
  a.x-=f*v;a.y+=f*u;d.x+=f*v;d.y-=f*u
  b.x+=f*y;b.y-=f*x;c.x-=f*y;c.y+=f*x
 }
 for(let i=0;i<nodes.length;i++){
  if(i%stride>=2)smoothBend(nodes[i-2],nodes[i-1],nodes[i],k,.22*t)
  if(i>=2*stride)smoothBend(nodes[i-2*stride],nodes[i-stride],nodes[i],k,.22*t)
 }
}

// Fit the translated and rotated rest grid. Springs act only on the
// residual deformation, leaving the body's flight and spin unconstrained.
function predictMesh(b,h){
 const m=b.mesh,{nodes,soft,omega}=m,n=nodes.length
 m.step++
 m.impact=0
 let x=0,y=0,vx=0,vy=0
 for(const p of nodes){x+=p.x;y+=p.y;vx+=p.vx;vy+=p.vy}
 x/=n;y/=n;vx/=n;vy/=n
 let dot=0,cross=0,angular=0,inertia=0
 for(const p of nodes){
  const u=p.x-x,v=p.y-y
  dot+=u*p.u+v*p.v;cross+=v*p.u-u*p.v
  angular+=u*p.vy-v*p.vx;inertia+=u*u+v*v
 }
 const axis=max(1,hypot(dot,cross)),cs=dot/axis,sn=cross/axis
 const spin=clamp(angular/max(1,inertia),-7,7)
 const k=h*omega*omega,d=h*omega*(1.1-.42*soft)
 for(const p of nodes){
  const u=p.x-x,v=p.y-y
  p.vx+=(cs*p.u-sn*p.v-u)*k+(vx-spin*v-p.vx)*d
  p.vy+=(sn*p.u+cs*p.v-v)*k+(vy+spin*u-p.vy)*d+1610*h
  p.px=p.x;p.py=p.y
  p.x+=p.vx*h;p.y+=p.vy*h
 }
 cushionMesh(m,h)
 b.x=x-cs*m.cx+sn*m.cy;b.y=y-sn*m.cx-cs*m.cy
 b.r=atan2(sn,cs);b.vx=vx;b.vy=vy;b.spin=spin
}
function constrainMesh(m){
  const {cells,contacts,soft,nodes}=m,stride=m.cols+1
  for(let i=2;i<nodes.length;i++){
   if(i%stride>=2)limitBend(nodes[i-2],nodes[i-1],nodes[i])
   if(i>=2*stride)limitBend(nodes[i-2*stride],nodes[i-stride],nodes[i])
  }
  const area=m.dx*m.dy,limit=area*(.92-.3*soft),stretch=.1+soft*.35
  for(const {a,b,c,d} of cells){
   limitEdge(a,b,m.dx,stretch);limitEdge(c,d,m.dx,stretch)
   limitEdge(a,c,m.dy,stretch);limitEdge(b,d,m.dy,stretch)
   resistFold(a,b,c,area,limit);resistFold(d,c,b,area,limit)
  }
  // Use the cut silhouette, including concavities and empty corners.
  // Project pressure and friction back onto the three supporting masses.
  for(const {a,b,c,u,v,w} of contacts){
   const depth=a.y*u+b.y*v+c.y*w+1
   if(depth<=0)continue
   const mass=1/(u*u+v*v+w*w),lift=depth*mass
   const slip=((a.x-a.px)*u+(b.x-b.px)*v+(c.x-c.px)*w)
   const drag=clamp(slip,-depth*.47,depth*.47)*mass
   a.y-=u*lift;b.y-=v*lift;c.y-=w*lift
   a.x-=u*drag;b.x-=v*drag;c.x-=w*drag
   if(depth>m.impact){m.impact=depth;m.at=a.x*u+b.x*v+c.x*w}
  }
}
function finishMesh(b,h){
 const m=b.mesh,{nodes,impact,at}=m
 // A thin scrap can be trapped between the falling torso and the roof.
 // Preserve its orientation even if that leaves a little contact overlap.
 const minArea=.3*m.dx*m.dy
 for(let i=0;i<3;i++){
  let folded=false
  for(const {a,b,c,d} of m.cells){
   if((b.x-a.x)*(c.y-a.y)-(c.x-a.x)*(b.y-a.y)<minArea||
      (c.x-d.x)*(b.y-d.y)-(b.x-d.x)*(c.y-d.y)<minArea){folded=true;break}
  }
  if(!folded)break
  constrainMesh(m)
 }
 if(impact/h>340&&b.bounces===0){
  b.bounces++
  if(mode==='fall'&&spill?.lumps.length)spurt(at,-6,b.r,6,330)
  puff(at,-3,10,.65);burst(at,-8,10,.52);thud(.055)
 }
 for(const p of nodes){
  p.vx=(p.x-p.px)/h;p.vy=(p.y-p.py)/h
  // A node squeezed between two incoming layers can receive impulses
  // from both in one tick. Limit the speed that carries into the next step.
  const speed2=p.vx*p.vx+p.vy*p.vy
  if(speed2>1800**2){
   const f=1800/sqrt(speed2)
   p.vx*=f;p.vy*=f
  }
 }
}
function stepBodies(bodies,h,torso=null){
 for(const b of bodies)predictMesh(b,h)
 const contacts=findContacts(torso?[...bodies,torso]:bodies,h)
 if(spill&&mode==='fall'&&now-finAt-breakAt>.49)contactSplash(contacts,h)
 for(let pass=0;pass<(contacts.length?5:3);pass++){
  pressTogether(contacts)
  for(const b of bodies)constrainMesh(b.mesh)
 }
 for(const b of bodies)finishMesh(b,h)
}
// Detached arms can land before the rest breaks up. Their support follows
// the collapsing silhouette until the individual cut faces take over.
function prepareTorso(tile,occupied){
 const body={tile,w:900,h:735,dx:-450,dy:-705}
 makeMesh(body,[[-450,-705],[450,30]],(x,y)=>occupied([x,y]))
 body.mesh.mobility=0
 joinedTorso={mesh:body.mesh}
}
function moveTorso(){
 const m=joinedTorso.mesh
 const pose=mode==='fall'?null:collapseFrame(injuryState(),(flexClock+1)/flexHz)
 for(const p of m.nodes){
  const x=m.cx+p.u,y=m.cy+p.v
  p.px=p.x;p.py=p.y
  if(pose){
   p.x=pose.a*x+pose.c*y+pose.e
   p.y=pose.b*x+pose.d*y+pose.f
  }
  if(!m.step){p.px=p.x;p.py=p.y}
 }
 m.step++
}
// Limbs are already in flight at the click. Transfer their current pose
// and velocity only once, without changing the cut or undo snapshots.
function releaseLimbs(state,time){
 for(const p of state.loose){
  const m=loosePose(p,time),next=loosePose(p,time+.001)
  const [u,v]=p.center,[x,y]=mapPoint(m,p.center),[a,b]=mapPoint(next,p.center)
  const piece={tile:p.tile,w:p.w,h:p.h,dx:p.x-u,dy:p.y-v,x,y,r:atan2(m.b,m.a),
   vx:(a-x)*1000,vy:(b-y)*1000,spin:(next.b*m.a-next.a*m.b)*1000,bounces:0}
  makeMesh(piece,p.edgePoints.map(([a,b])=>[a-u,b-v]),(x,y)=>limbMaterial(p,x+u,y+v))
  limbBodies.set(p,piece)
 }
}
function advanceFlex(){
 if(storm||!softness())return
 const age=now-finAt-clickAt
 if(age<=0)return
 if(mode==='return'&&!limbBodies.size&&injuryState()?.loose.length)releaseLimbs(injuryState(),injuryTime-age)
 const bodies=Array.from(limbBodies.values())
 for(const b of bodies)if(!b.mesh.active){
  launchMesh(b)
  if(joinedTorso)clearTorso(joinedTorso.mesh,b.mesh)
 }
 // Resolve the last pre-breakup limb steps before adding the cut pieces.
 // Once in contact, every body has to advance on the same clock.
 const start=breakAt+.151-clickAt
 const first=floor(start*flexHz+1e-6)
 const before=min(first,floor(age*flexHz+1e-6))
 while(flexClock<before){
  if(joinedTorso)moveTorso()
  if(bodies.length)stepBodies(bodies,1/flexHz,joinedTorso)
  flexClock++
 }
 if(mode!=='fall')return
 joinedTorso=null
 let lift=0
 for(const b of chunks)if(b.mesh){
  if(!b.mesh.active){
   launchMesh(b)
   lift=max(lift,b.mesh.lift)
  }
  bodies.push(b)
 }
 // Lifting just the feet out of the roof would embed them in the next
 // piece. Keep the cut faces aligned on the first shared frame.
 if(lift)for(const b of chunks)if(b.mesh){
  for(const p of b.mesh.nodes)p.y+=b.mesh.lift-lift
 }
 const end=first+floor((age-start)*flexHz+1e-6)
 while(flexClock<end){
  const u=.151+(flexClock-first+.5)/flexHz
  stepBodies(bodies,mix(.22,1.28,smooth((u-.27)/.79))/flexHz)
  flexClock++
 }
}

// Render each triangular patch from the original piece. A narrow overlap
// hides canvas clip antialiasing along the interior of the mesh.
function drawMesh(piece,tile=piece.tile){
 const {dx,dy,cells}=piece.mesh
 const rx=1.8/dx,ry=1.8/dy
 function patch(cell,a,b,d,reverse){
  const sign=reverse?-1:1
  const ux=(b.x-a.x)*sign,uy=(b.y-a.y)*sign
  const vx=(d.x-a.x)*sign,vy=(d.y-a.y)*sign
  c.save()
  c.transform(ux,uy,vx,vy,reverse?a.x-ux-vx:a.x,reverse?a.y-uy-vy:a.y)
  c.beginPath()
  if(reverse){
   c.moveTo(1+rx,1+ry);c.lineTo(-3*rx,1+ry);c.lineTo(1+rx,-3*ry)
  }else{
   c.moveTo(-rx,-ry);c.lineTo(1+3*rx,-ry);c.lineTo(-rx,1+3*ry)
  }
  c.closePath();c.clip()
  const {sx,sy,sw,sh}=cell
  c.drawImage(tile,sx-rx*sw,sy-ry*sh,sw*(1+2*rx),sh*(1+2*ry),-rx,-ry,1+2*rx,1+2*ry)
  c.restore()
 }
 for(const cell of cells){
  const {a,b,c,d}=cell
  patch(cell,a,b,c,false);patch(cell,d,c,b,true)
 }
}
