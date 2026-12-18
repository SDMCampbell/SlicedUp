// One clock drives the alien only. Impact light, spray, the hero, and
// the input deadline retain their own timing.
const reactionRate=.015
let injuryRig=null,injuryTime=0
const injuryLayer=surface(alien.width,alien.height)
const limbMask=surface(900,735).getContext('2d',{willReadFrequently:true})
const mapPoint=(m,[x,y])=>[m.a*x+m.c*y+m.e,m.b*x+m.d*y+m.f]
const useMatrix=m=>c.transform(m.a,m.b,m.c,m.d,m.e,m.f)
function turnAt([x,y],angle,dx=0,dy=0){
 return new DOMMatrix().translateSelf(x+dx,y+dy).rotateSelf(angle*180/PI).translateSelf(-x,-y)
}
function bodySpace(){
 c.translate(rig.x,rig.y);c.rotate(rig.a)
}
function paintArm(part,pose){
 c.save();bodySpace();paintPart(clock,part,pose);c.restore()
}
// Isolate each limb so overlapping tendrils, arms and torso cannot
// reconnect across a cut. Keep the connectivity grid in world units.
function captureLimb(part,angles){
 const {kind,side}=part,joints=[],save=c
 let mid
 const foot=kind==='leg'&&footfall(side,step/TAU)
 let x=-450,y=-705,w=900,h=735
 function joint(m,point=[0,0]){
  const [u,v]=mapPoint(m,point)
  joints.push([u-450,v-705])
 }
 function trace(points,width){
  const m=c.getTransform()
  joint(m,points[0]);joint(m,points[29])
  mid=mapPoint(m,points[17]).map((v,i)=>v-(i?705:450))
  // Read only the bounding rectangle of a narrow curved appendage.
  const path=points.map(p=>mapPoint(m,p))
  const xs=path.map(q=>q[0]),ys=path.map(q=>q[1]),pad=width*1.15+9
  x=max(-450,floor(min(...xs)-450-pad));y=max(-705,floor(min(...ys)-705-pad))
  w=min(450-x,Math.ceil(max(...xs)-450+pad)-x)
  h=min(30-y,Math.ceil(max(...ys)-705+pad)-y)
 }
 function paint(pose){
  c.lineJoin='round';c.lineCap='round'
  if(foot)haunch(foot.x-offsetX,-5-foot.lift*60,side,clock,foot.lift)
  else paintArm(part,pose)
 }
 c=limbMask
 c.save();c.clearRect(0,0,900,735);c.translate(450,705)
 paint({shoulder:0,elbow:0,wrist:0,...angles,joint,trace})
 c.restore()
 if(foot){
  const u=foot.x-offsetX,v=-5-foot.lift*60
  joints.push([u-12*side,v-166],[u,v-29])
  x=floor(u)-144;y=floor(v)-279;w=288;h=310
 }else if(kind==='arm'||kind==='claw'||kind==='wing'){
  // A raised wrist may cross the midline to guard the far eye.
  const reach=angles?400:kind==='arm'?216:138
  if(side>0)x=max(-450,floor(joints[0][0])-reach)
  w=min(450-x,side>0?900:Math.ceil(joints[0][0])+reach-x)
 }
 const pixels=limbMask.getImageData(x+450,y+705,w,h).data
 let left=w,top=h,right=0,bottom=0
 for(let i=3,k=0;i<pixels.length;i+=4,k++){
  if(pixels[i]<55)continue
  const u=k%w,v=floor(k/w)
  left=min(left,u);right=max(right,u);top=min(top,v);bottom=max(bottom,v)
 }
 left=max(0,left-3);top=max(0,top-3)
 const width=min(w,right+4)-left,height=min(h,bottom+4)-top
 const tile=surface(width*1.6,height*1.6)
 c=tile.getContext('2d')
 c.scale(1.6,1.6);c.translate(-x-left,-y-top)
 paint(angles)
 c=save
 const tissue=new Uint8Array(width*height)
 let area=0
 for(let v=0;v<height;v++)for(let u=0;u<width;u++){
  if(pixels[((v+top)*w+u+left)*4+3]>=112){tissue[v*width+u]=1;area++}
 }
 const {id,index}=part
 return {kind,side,id,index,joints,mid,tile,tissue,area,x:x+left,y:y+top,w:width,h:height}
}
function captureAnatomy(){
 const eyes=[],saved=c
 c=alienLayer(injuryLayer)
 const inv=c.getTransform().inverse()
 c.save();bodySpace()
 const plates=[]
 torso(clock,{capture:inv,plates})
 heads[stage](clock,{index:0,trace:(m,rx=34,ry=12,cy=-2)=>{
  const frame=inv.multiply(m)
  const poly=Array.from({length:24},(_,i)=>mapPoint(frame,[rx*cos(TAU*i/24),ry*sin(TAU*i/24)+cy]))
  eyes.push({center:mapPoint(frame,[0,cy]),poly,size:area(poly)})
 }})
 c.restore();c=saved
 const limbs=anatomy[stage].map(p=>captureLimb(p))
 return {limbs,eyes,plates,...organRig(),loose:[],loss:[],eye:null,impulses:[],struck:[]}
}
function organRig(){
 const center=[0,1].map(axis=>organs.reduce((total,p)=>total+p[axis],0)/organs.length)
 // Keep every target and its suspension travel within the uniformly
 // translated panel. The surrounding strips taper to the rigid shell.
 let inner=72
 for(const poly of targets)for(const [x,y] of poly)inner=max(inner,abs(x-rig.x)+20,abs(y-rig.y)+20)
 const outer=max(174,inner+68)
 const travel=organs.length===1?1:.32+.3*softness()
 return {center,inner,outer,travel,cradles:organs.map(cradle)}
}
function drawLimb(p){c.drawImage(p.tile,p.x,p.y,p.w,p.h)}
function limbMaterial(p,x,y){
 const i=floor(x-p.x),j=floor(y-p.y)
 return i>=0&&i<p.w&&j>=0&&j<p.h&&p.tissue[j*p.w+i]
}
// Tentacles and wings can yield dozens of offcuts. Shrink the mask and
// texture together, keeping the cut, pivot and joints in body coordinates.
function trimLoose(p){
 let left=p.w,top=p.h,right=0,bottom=0
 for(const [x,y] of p.edgePoints){
  left=min(left,x-p.x);right=max(right,x-p.x)
  top=min(top,y-p.y);bottom=max(bottom,y-p.y)
 }
 left=max(0,left-4);top=max(0,top-4)
 const w=min(p.w,right+5)-left,h=min(p.h,bottom+5)-top
 if(w===p.w&&h===p.h)return p
 const tissue=new Uint8Array(w*h)
 for(let j=0;j<h;j++){
  const start=(top+j)*p.w+left
  tissue.set(p.tissue.subarray(start,start+w),j*w)
 }
 return {...p,x:p.x+left,y:p.y+top,w,h,tissue}
}
// The elbow can fold over the shoulder. Only the lower arm should
// cross in front of the jaw when the guard is severed.
function raisedStump(p,angles){
 const tile=surface(p.tile.width,p.tile.height),save=c
 c=tile.getContext('2d');c.lineJoin='round';c.lineCap='round'
 c.scale(1.6,1.6);c.translate(-p.x,-p.y)
 paintArm(p,{...angles,lower:true})
 c.globalCompositeOperation='destination-in'
 drawLimb(p)
 c=save
 return {...p,tile}
}

// Remove only the actual traversed pixels. Flooding the remainder from
// the root allows a second, intersecting slash to finish an earlier nick.
function splitLimb(p,l,frame){
 const inv=frame.inverse(),{x,y,w,h,tissue}=p
 const a=mapPoint(inv,l.half?l.a:l.pos(-590)),b=mapPoint(inv,l.half?l.b:l.pos(590))
 // Skip grid scans for limbs entirely on one side of the slash.
 if(max(a[0],b[0])<x||min(a[0],b[0])>=x+w||max(a[1],b[1])<y||min(a[1],b[1])>=y+h)return {root:p}
 const dx=b[0]-a[0],dy=b[1]-a[1]
 if(abs(dx*(y+h*.5-a[1])-dy*(x+w*.5-a[0]))>abs(dx)*h*.5+abs(dy)*w*.5+abs(dx)+abs(dy))return {root:p}
 const n=Math.ceil(dist(a,b)*1.55)
 let grid=null
 for(let i=0;i<=n;i++){
  const u=floor(mix(a[0],b[0],i/n)-x),v=floor(mix(a[1],b[1],i/n)-y)
  if(u<1||u>=w||v<1||v>=h)continue
  const k=v*w+u
  if(!(tissue[k]||tissue[k-1]||tissue[k-w]||tissue[k-w-1]))continue
  if(!grid)grid=tissue.slice()
  grid[k]=grid[k-1]=grid[k-w]=grid[k-w-1]=0
 }
 if(!grid)return {root:p}
 const seen=new Uint8Array(grid.length),queue=new Int32Array(grid.length)
 const [sx,sy]=p.joints[0]
 let count=0
 function put(k){
  if(grid[k]&&!seen[k]){seen[k]=1;queue[count++]=k}
 }
 function fill(){
  for(let j=0;j<count;j++){
   const k=queue[j]
   put(k-w);put(k+w)
   if(k%w)put(k-1)
   if(k%w<w-1)put(k+1)
  }
 }
 const filament=p.kind==='frond'||p.kind==='feeler'||p.kind==='tentacle'
 const radius=filament?6:20
 if(p.free)put(fragmentSeed(p,grid,a,dx,dy))
 else for(let v=max(0,round(sy-y)-radius);v<=min(h-1,round(sy-y)+radius);v++)
  for(let u=max(0,round(sx-x)-radius);u<=min(w-1,round(sx-x)+radius);u++)put(v*w+u)
 if(!count)return {root:p}
 fill()
 let root={...p,tissue:grid}
 // Require a real distal section. Either of the two broad lobes can
 // carry a wing away, while thin tendrils have much smaller tips.
 const [tx,ty]=p.joints.at(-1)
 let piece=null
 for(let i=0;i<grid.length;i++){
  if(!grid[i]||seen[i])continue
  count=0;put(i);fill()
  if(count<(filament?max(65,p.area*.035):p.free?190:p.lost!==undefined?420:p.kind==='wing'?1350:640))continue
  let near=0
  for(let j=0;j<count;j++){
   const k=queue[j]
   if((k%w+x-tx)**2+(floor(k/w)+y-ty)**2<42**2)near++
  }
  if((p.free||p.lost!==undefined||p.kind==='wing'||near>(filament?30:420))&&(!piece||piece.length<count))piece=queue.slice(0,count)
 }
 if(!piece)return {root}
 const removed=new Uint8Array(w*h),high=new Int32Array(w).fill(h),low=new Int32Array(w).fill(-1)
 let mx=0,my=0
 for(const k of piece){
  const u=k%w,v=floor(k/w)
  removed[k]=1;grid[k]=0
  mx+=x+u;my+=y+v;high[u]=min(high[u],v);low[u]=max(low[u],v)
 }
 const center=[mx/piece.length,my/piece.length],edgePoints=[]
 for(let u=0;u<w;u++)if(low[u]>=0)edgePoints.push([x+u,y+high[u]],[x+u,y+low[u]])
 // Partition the actual sprite including the anti-aliased contour. The new
 // exposed edge is saved on the piece, so it travels with the animation.
 const stencil=surface(w,h),g=stencil.getContext('2d'),data=g.createImageData(w,h)
 const seam=[]
 for(const k of piece){
  const border=!removed[k+1]||!removed[k-1]||!removed[k-w]||!removed[k+w]
  if(!border){data.data[k*4+3]=255;continue}
  let adjacent=false
  for(let v=-3;v<=3;v++)for(let u=-3;u<=3;u++){
   const key=k+v*w+u
   if(grid[key])adjacent=true
   else data.data[key*4+3]=255
  }
  if(adjacent)seam.push([x+k%w,y+floor(k/w)])
 }
 g.putImageData(data,0,0)
 // A disconnected highlight that was already loose in the sprite
 // must never become a fragment when a different area is nicked.
 if(!seam.length)return {root:p}
 const cropped=(part,keep)=>{
  const tile=surface(part.w*1.6,part.h*1.6),ctx=tile.getContext('2d')
  ctx.scale(tile.width/part.w,tile.height/part.h);ctx.translate(-part.x,-part.y)
  ctx.drawImage(p.tile,x,y,w,h)
  ctx.globalCompositeOperation=keep?'destination-in':'destination-out'
  ctx.drawImage(stencil,x,y,w,h)
  ctx.globalCompositeOperation='source-atop'
  const layers=!filament?[[17,'#200f2a'],[12,'#8e224f'],[8,'#ee536d'],[4,'#ffbc93'],[1.6,bio]]:[[9,'#430d31'],[5,'#fd5975'],[2,bio]]
  for(const [width,color] of layers){
   ctx.fillStyle=color
   for(const [u,v] of seam)ctx.fillRect(u-width/2,v-width/2,width,width)
  }
  return tile
 }
 if(p.free)root=trimLoose(looseHull(root))
 const loose=trimLoose({...p,edgePoints,tissue:removed})
 root.tile=cropped(root,false)
 const bridges=(filament?[.32,.72]:[.16,.38,.59,.83]).map(t=>seam[floor(t*seam.length)])
 const born=injuryTime+passage(l,alongLine(l,mapPoint(frame,bridges[1])))*reactionRate
 root.lost=born
 return {root,loss:{kind:p.kind,side:p.side,id:p.id,index:p.index,born,fraction:piece.length/p.area},piece:{...loose,tile:cropped(loose,true),
  center,frame,edgePoints,bridges,born,dx:l.dx,dy:l.dy,
  free:true,area:piece.length}}
}

function injuryState(){
 return cuts.at(-1)?.injury||injuryRig
}
function visibleInjury(){
 // A queued gesture must not reveal a severed limb before contact.
 if(!injuryRig)return null
 for(let i=cuts.length-1;i>=0;i--)if(cuts[i].fired)return cuts[i].injury
 return injuryRig
}
function reacting(state){
 return !!(state&&(state.impulses.length||state.eye||state.loss.length))
}
function injuryPose(state,t=injuryTime){
 let left=0,right=0,twist=0,sink=0,bank=0
 // Integrate the impulse of each hit in alien time. A second slash adds
 // to the ongoing recoil instead of restarting the flinch at full speed.
 let x=0,y=0
 for(const hit of state.impulses){
  const age=t-hit.born
  if(age<=0||age>=.52)continue
  const force=hit.force*1.8*sin(19*age)*Math.exp(-8.7*age)*(1-smooth((age-.34)/.18))
  x+=hit.dx*force;y+=hit.dy*force
 }
 x=Math.tanh(x);y=Math.tanh(y)
 for(const hit of state.loss){
  const age=t-hit.born
  if(hit.kind==='leg'){
   const load=smooth(age/(.355-.105*hit.fraction))
   if(hit.side<0)left=load
   else right=load
  }else if(hit.kind==='wing'){
   const load=wingLoad(hit)*ease(age/.29)
   bank+=hit.side*load;sink+=load
  }else{
   const strength=hit.kind==='claw'?.095:hit.kind==='arm'?.055:hit.kind==='tentacle'&&hit.index<3?.046:.012
   twist-=hit.side*strength*ease(age/.21)
   if(level().flying)sink+=.06*ease(age/.26)*hit.fraction
  }
 }
 const eye=state.eye,guard=eye?smooth((t-eye.born-.003)/.24):0
 const eyes=state.struck.map(born=>ease((t-born)/.068))
 const wince=eye?eyes[eye.hit]:0
 const flinch=wince*(eye?.side||0)
 const lean=.189*(right-left)+twist-.065*flinch+.021*x+.18*bank
 const buckle=min(left,right)
 const body=turnAt(state.center,lean,9*(right-left)+6*x+10*bank,7*max(left,right)+17*buckle+5*y+14*sink)
 const head=turnAt(localPoint([12,-125]),-.13*flinch+.11*(right-left)+.04*x,-12*flinch+5*x,15*wince+18*buckle+4*y)
 if(counter&&(stage===0&&!counter.arm||counter.g?.kind==='eye')){
  const load=attackLoad(t),side=counter.target[0]<rig.x?-1:1
  head.translateSelf(-side*19*load,-13*load)
 }
 if(stage===1&&wince){
  const [cx,cy]=state.eyes[0].center
  head.translateSelf(cx,cy).scaleSelf(1-.12*wince,1+.07*wince).translateSelf(-cx,-cy)
 }
 const recoil=clamp(hypot(x,y))
 return {body,head,eye,eyes,guard,wince,lean,left,right,bank,recoil,t}
}
const wingLoad=hit=>clamp(hit.fraction*1.45)
function limbFrame(p,pose){
 if(p.kind==='leg'){
  // Keep the planted foot still while the hip follows the tipping trunk.
  const [x,y]=p.joints[1],side=p.side
  const load=side<0?pose.left:pose.right
  const crouch=p.id===counter?.g?.id?attackLoad(pose.t):0
  return new DOMMatrix().translateSelf(x,y).skewXSelf(pose.lean*33)
   .scaleSelf(1+.07*crouch,1-.21*load-.16*crouch).translateSelf(-x,-y)
 }
 if(p.front){
  const drop=smooth((pose.t-p.lost)/.43)
  return pose.body.multiply(turnAt(p.joints[0],p.side*.88*drop))
 }
 if(p.brace)return pose.body.multiply(p.brace)
 if(p.lost!==undefined||pose.eye?.hand===p.id)return pose.body
 const side=p.side,guard=pose.guard*(pose.eye?.side===side?1:.48)
 let angle=0
 switch(p.kind){
  case 'arm':
   // The free arm swings out to break the fall.
   angle=-.27*((side<0?pose.left:pose.right)+.52*min(pose.left,pose.right))
    if(p.id===counter?.arm?.id)angle-=.366*attackLoad(pose.t)
   break
  case 'claw':
   // Close the sickles over Thornjaw's face and flare the lower one to brace.
   angle=-.48*guard+.21*(side<0?pose.left:pose.right)
   break
  case 'wing':
   angle=.12*guard-.18*abs(pose.bank)
   break
  case 'frond':angle=(.18+.036*p.index)*guard+.17*side*pose.bank;break
  case 'feeler':angle=-.23*guard;break
  case 'tentacle':angle=(p.index===0?-.64:p.index===2?-.38:.14)*guard;break
 }
 if(p.id===counter?.g?.id){
  const pull={arm:-.22,claw:-.27,wing:-.18,frond:-.46,tentacle:-.17}
  angle+=(pull[p.kind]||0)*attackLoad(pose.t)
 }
 return pose.body.multiply(turnAt(p.joints[0],side*angle))
}

// Two links swing up in sequence, with the talons turning in last. Work
// in mirrored coordinates so either remaining arm can cover the eye.
function armAngles(p,pose){
 if(p.kind!=='arm'||!pose.guard||pose.eye?.hand!==p.id||p.lost!==undefined)return null
 const [s,e,w]=p.joints,side=p.side
 const target=mapPoint(pose.head,pose.eye.point)
 target[0]+=side*13;target[1]+=22
 const angle=(a,b)=>atan2(b[1]-a[1],(b[0]-a[0])*side)
 const upper=dist(s,e),lower=dist(e,w),d=dist(s,target)
 const bend=-Math.acos(clamp((d*d-upper*upper-lower*lower)/(2*upper*lower),-1,1))
 const reach=angle(s,target)-atan2(lower*sin(bend),upper+lower*cos(bend))
 const a=angle(s,e),b=angle(e,w)
 const shoulder=reach-a,elbow=bend-b+a
 const t=pose.guard
 // For a long cross-body reach, fold before extending so the claws
 // travel past the cheek instead of sweeping outside the playfield.
 const tuck=max(0,bend+2.25)*smooth(t/.36)*smooth((1-t)/.52)
 const fold=1.42*smooth(t/.34)*smooth((.78-t)/.37)
 return {shoulder:fold+shoulder*smooth((t-.28)/.72),elbow:elbow*smooth(t/.78)-tuck-fold,
  wrist:(-2.87-shoulder-elbow)*smooth((t-.41)/.59)-.9*sin(PI*t)+tuck*.65}
}
function recordInjury(l){
 if(!injuryRig)return
 const prior=injuryState(),pose=injuryPose(prior)
 const state={...prior,loose:recutPieces(prior,l),loss:prior.loss.slice()}
 if(l.rift){
  const born=injuryTime+passage(l,l.rift.mid)*reactionRate
  state.impulses=prior.impulses.concat({born,dx:l.dx,dy:l.dy,force:clamp((l.rift.b-l.rift.a)/115,.2,1)})
 }
 l.injuryTime=injuryTime
 state.limbs=prior.limbs.map(p=>{
  if(p.front)return p
  const frame=limbFrame(p,pose),angles=armAngles(p,pose)
  // Preserve the original joints for IK. Subsequent nicks in a held
  // guard share its posed mask until the forearm moves again.
  const held=angles&&p.bent?.guard===pose.guard
  const source=angles?(held?p.bent.root:captureLimb(p,angles)):p
  const cut=splitLimb(source,l,frame)
  if(cut.piece){
   if(angles){
    // Keep a severed guard on the face side of the head. Its stump
    // uncurls independently as the hand drops past the jaw.
    cut.root.front=raisedStump(cut.root,angles)
    cut.piece.front=true
   }else if(p.kind!=='leg'){
    cut.root.brace=cut.piece.brace=pose.body.inverse().multiply(frame)
   }
   cut.piece.lost=cut.piece.born
   state.loose.push(cut.piece)
   if(p.lost===undefined)state.loss.push(cut.loss)
   else cut.root.lost=p.lost
   if(state.eye?.hand===p.id)state.eye={...state.eye,hand:null}
  }else if(angles){
   return cut.root===source?p:{...p,bent:{guard:pose.guard,root:cut.root}}
  }
  return cut.root
 })
 // A single sweep may cross several eyes. Each closes independently,
 // and the largest struck eye determines the first protective gesture.
 const face=pose.body.multiply(pose.head)
 state.struck=prior.struck.slice()
 let hit=-1
 state.eyes.forEach((eye,i)=>{
  if(state.struck[i]!==undefined||!touches(l,eye.poly.map(q=>mapPoint(face,q))))return
  state.struck[i]=injuryTime+passage(l,alongLine(l,mapPoint(face,eye.center)))*reactionRate
  if(hit<0||eye.size>state.eyes[hit].size)hit=i
 })
 if(!state.eye&&hit!==-1){
  const point=state.eyes[hit].center,side=point[0]>rig.x?1:-1
  const free=s=>state.limbs.find(p=>p.side===s&&p.kind==='arm'&&p.lost===undefined)
  const guard=free(side)||free(-side)
  state.eye={hit,point,side,index:l.index,hand:guard?.id||null,born:state.struck[hit]}
 }
 l.shellHits=[]
 state.plates=sliceArmor(prior.plates,l,pose)
 if(!fighting())state.cradles=prior.cradles.map(s=>cutCradle(s,l))
 l.injury=state
}
function injuryClock(dt){
 if(!injuryRig||!cuts.length||storm?.skin)return
 if(mode==='focus'&&review&&review.cuts[cuts.length]){
  // Replay compresses the waits, but the hand must still reach the same
  // position before the next strike as it did during the original run.
  const a=cuts.at(-1),b=review.cuts[cuts.length]
  injuryTime=mix(a.injuryTime,b.injuryTime,clamp((now-a.releasedAt)/(review.times[cuts.length]-review.times[cuts.length-1])))
 }else if(mode==='focus'&&review&&review.cuts.at(-1).returnTime!==undefined){
  const l=cuts.at(-1)
  injuryTime=mix(l.injuryTime,review.cuts.at(-1).returnTime,clamp((now-l.releasedAt)/.52))
 }else if((mode==='focus'&&!aim&&!buffered.length)||mode==='barrage'){
  injuryTime+=dt*reactionRate
 }else if(mode==='return'){
  // Release the stored weight exactly at the click.
  const u=now-finAt
  injuryTime+=dt*reactionRate+(1-reactionRate)*clamp(u-clickAt,0,dt)
 }
}
function injuryMoving(){
 const state=injuryState()
 return reacting(state)&&!aim&&mode==='focus'
}

// A loose piece starts in its exact pose at contact. Give it a fraction
// of the dash impulse and a spin about its own center of mass.
function loosePose(piece,t){
 const age=max(0,t-piece.born),arm=piece.kind!=='leg',wing=piece.kind==='wing'
 const [x,y]=mapPoint(piece.frame,piece.center)
 const side=piece.side
 const vx=piece.drift?.vx??(piece.front?-112:arm?96:72)*side+piece.dx*(arm?66:45)
 const vy=piece.drift?.vy??(wing?14:arm?-39:-84)+piece.dy*54
 const spin=piece.drift?.spin??-side*(wing?.84:arm?2.15:1.28)
 const angle=spin*min(arm?.79:.48,age)
 const dx=vx*(1-Math.exp(-1.38*min(age,1.18)))/1.38
 const dy=age*(vy+(wing?435:640)*age)
 const m=turnAt([x,y],angle,dx,dy).multiply(piece.frame)
 let bottom=-Infinity
 for(const [a,b] of piece.edgePoints)bottom=max(bottom,m.b*a+m.d*b+m.f)
 if(bottom>0)m.f-=bottom
 return m
}
function drawLoose(state,pose,t,front=false,tiles){
 for(const p of state.loose){
  if(!!p.front!==front)continue
  const tile=tiles?.get(p)||p.tile
  if(limbBodies.has(p)){drawMesh(limbBodies.get(p),tile);continue}
  const frame=loosePose(p,t),age=t-p.born
  c.save();useMatrix(frame);c.drawImage(tile,p.x,p.y,p.w,p.h);c.restore()
  const root=limbFrame(p,pose)
  if(age<=0||age>.41||mode==='fall')continue
  for(let i=0;i<p.bridges.length;i++){
   const q=p.bridges[i],[x,y]=mapPoint(root,q),[u,v]=mapPoint(frame,q)
   const d=hypot(u-x,v-y)
   const f=clamp(1-d/(28+i*15))
   if(!f)continue
   const sag=min(28,d*.45)
   c.beginPath();c.moveTo(x,y)
   c.quadraticCurveTo((x+u)*.5,(y+v)*.5+sag,u,v)
   c.lineWidth=5*f;c.strokeStyle=crest;c.stroke()
   c.lineWidth=2.7*f;c.strokeStyle=bio;c.stroke()
   oval(x,y,3.6,4.3,bio)
   oval(u,v,3.1,4.7,bio)
   disk(u-.6,v-1,1.45,rim)
  }
 }
}
function renderInjured(state,pose,loose=true){
 if(loose)drawLoose(state,pose,pose.t)
 let raised=null,stump=null
 for(const p of state.limbs){
  if(p.front)stump=p
  const angles=armAngles(p,pose)
  if(angles){
   raised={p,angles}
   c.save();useMatrix(pose.body);paintArm(p,{...angles,upper:true});c.restore()
   continue
  }
  c.save();useMatrix(limbFrame(p,pose));drawLimb(p);c.restore()
 }
 c.save();useMatrix(pose.body)
 c.save();bodySpace();torso(clock,{plates:state.plates,time:pose.t});c.restore()
 c.save();useMatrix(pose.body.inverse());drawCradles(state,pose.t);c.restore()
 c.save();useMatrix(pose.head);bodySpace()
 heads[stage](clock,{index:0,eyes:pose.eyes,wince:pose.wince,guard:pose.guard,flinch:pose.recoil})
 c.restore()
 if(raised)paintArm(raised.p,{...raised.angles,lower:true})
 c.restore()
 if(stump){
  c.save();useMatrix(limbFrame(stump,pose));drawLimb(stump.front);c.restore()
 }
 c.save();bodySpace();dapple();c.restore()
 if(loose)drawLoose(state,pose,pose.t,true)
}
function paintInjured(layer,state,loose=true,time=injuryTime){
 const old=c
 c=alienLayer(layer)
 c.clearRect(-450,-705,900,735);c.lineJoin='round';c.lineCap='round'
 renderInjured(state,injuryPose(state,time),loose)
 c=old
}
// Sample the displayed pose on each new release, leaving the frozen organ
// geometry and original mask available to the extraction solver and undo.
function currentContact(l){
 const state=injuryState()
 if(!reacting(state)&&!counter)return solid
 paintInjured(injuryLayer,state)
 mask.clearRect(0,0,900,735);mask.drawImage(injuryLayer,0,0,900,735)
 let x0=0,y0=0,w=900,h=735
 if(l){
  const a=l.pos(-(l.half||590)),b=l.pos(l.half||590)
  x0=clamp(floor(min(a[0],b[0]))+449,0,899)
  y0=clamp(floor(min(a[1],b[1]))+704,0,734)
  w=clamp(Math.ceil(max(a[0],b[0]))+452-x0,1,900-x0)
  h=clamp(Math.ceil(max(a[1],b[1]))+707-y0,1,735-y0)
 }
 const data=mask.getImageData(x0,y0,w,h).data
 return ([x,y])=>{
  const u=floor(x+450)-x0,v=floor(y+705)-y0
  return u>=0&&v>=0&&u<w&&v<h&&data[4*(v*w+u)+3]>96
 }
}

// During planning the torso rocks around the extraction target. After
// the click the body, organ and cut planes all fall in the same frame.
function collapseFrame(state,age=now-finAt-clickAt){
 const legs=state.loss.filter(p=>p.kind==='leg')
 const wings=state.loss.filter(p=>p.kind==='wing')
 if(!legs.length&&!wings.length)return new DOMMatrix()
 const t=clamp(age/.8)
 const fall=smooth(t/.82)+.036*sin(t*PI*4)*sin(PI*t)
 const hit=smooth((t-.12)/.66)+.1*sin(PI*clamp((t-.47)/.53))
 let m
 if(wings.length){
  const bank=wings.reduce((v,p)=>v+p.side*wingLoad(p),0)
  const liftLost=wings.reduce((v,p)=>v+wingLoad(p),0)
  m=turnAt(state.center,.5*bank*fall,81*bank*fall,110*min(1.6,liftLost)*hit)
 }else{
  const lean=legs[0].side,both=legs.length===2
  const load=clamp(.77+.48*legs[0].fraction,.83,1.2)
  m=turnAt(state.center,lean*fall*(both?.23:.78*load),lean*(both?35:148*load)*fall,(both?97:57*load)*hit)
 }
 // The lowest point can be a bracing hand, the remaining foot or a
 // stump. Reuse the exact fragment outlines to meet the roof at breakup.
 if(t&&chunks.length){
  let bottom=-Infinity
  for(const b of chunks){
   const y=m.b*b.x+m.d*b.y+m.f
   for(const q of b.bounds)bottom=max(bottom,y+m.b*q[0]+m.d*q[1])
  }
  m.f-=max(0,bottom)*smooth(t/.18)
 }
 return m
}
function placeFragments(state){
 const m=collapseFrame(state),angle=atan2(m.b,m.a)
 if(spill)spill.releaseFrame=m
 for(const b of [...chunks,...cutouts]){
  const [x,y]=mapPoint(m,[b.x,b.y])
  b.x=x;b.y=y
  if(b.bounds){
   b.r=angle
   b.vx+=angle*126;b.spin+=angle*.6
  }else b.tilt=angle
 }
}
function shieldScars(state){
 const pose=injuryPose(state)
 const arm=state.limbs.find(p=>p.kind==='arm'&&(p.front||p.id===state.eye.hand))
 const angles=arm&&armAngles(arm,pose)
 if(!angles&&!arm?.front)return
 c.save()
 c.globalCompositeOperation='destination-out'
 if(arm.front){
  useMatrix(limbFrame(arm,pose));drawLimb(arm.front)
 }else{
  useMatrix(pose.body);paintArm(arm,{...angles,lower:true})
 }
 c.restore()
}
function drawInjuryScars(state){
 // Clip settled wounds to skin. An old line must not float across a
 // space that a limb has vacated.
 const output=c
 c=alienLayer(injuryLayer)
 c.clearRect(-450,-705,900,735)
 scars(true,state)
 if(!fighting())for(let i=0;i<organs.length;i++)if(!broken[i]){
  c.globalCompositeOperation='destination-out'
  shape(organForm(i).poly.flat(),rim,rim,2)
 }
 c.globalCompositeOperation='destination-in'
 c.drawImage(recoilLayer,-450,-705,900,735)
 for(const p of state.loose)if(p.front){
  c.save();c.globalCompositeOperation='destination-out'
  useMatrix(loosePose(p,injuryTime));drawLimb(p);c.restore()
 }
 c.globalCompositeOperation='source-over'
 c=output
 c.drawImage(injuryLayer,-450,-705,900,735)
 scars(false)
}
