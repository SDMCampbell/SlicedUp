// Through takes the direction from the bubble. Only the path from the
// samurai to the far side of the moving alien counts as a cut.
let style='through',cursor=null
const freeAngle=()=>style==='omnislash'
const originPoint=()=>[hero.x,hero.y]
const par=()=>harvesting()?selectedOffer().par:freeAngle()?level().par:nativePar[stage]
function controls(){
 if(freeAngle())return 'Drag to slash.'
 return 'Aim from the samurai with the bubble. Release to slash through the alien and land at the diamond.'
}
function nextOrigin(){
 if(freeAngle()||!cuts.length||mode!=='focus')return originPoint()
 let p=cuts.at(-1).b
 for(const b of buffered)p=aimedLine(p,b)?.b||p
 return p
}
const defaultTarget=()=>localPoint([-65,58])

// Draw over the composited scene so the cursor stays sharp even while the
// camera rolls or the fighter overlaps the next corner.
function drawTarget(age){
 if(!aim&&(demo||review||age<.135))return
 if(mode==='live'&&(!exitsAtFocus||now>=nextOutline)){
  // Sample the walking pose cheaply. Holding aim captures it at full size.
  outlineMask.clearRect(0,0,180,147)
  outlineMask.drawImage(alien,0,0,180,147)
  exitsAtFocus=landingBounds(outlineMask.getImageData(0,0,180,147).data,5)
  nextOutline=now+.08
 }
 const a=nextOrigin(),b=aim?.b||(cursor?pos(cursor):defaultTarget())
 const l=aimedLine(a,b)
 const plan=!fighting()&&l&&cuts.length?partition([...cuts,l]):null
 const hit=!fighting()&&l&&targetOutlines().some(t=>touches(l,t))
 const near=!fighting()&&l&&!hit&&skim(l)
 const color=!l?'#ffac78':hit?'#ff425b':plan?.ready?'#5dffbb':near?'#ffca55':cyan
 const z=scale*cam.z
 c.save()
 c.translate(canvas.width/2+ratio*(cam.kickX||0),canvas.height/2+ratio*(cam.kickY||0))
 c.rotate(cam.r);c.scale(z*ratio,z*ratio);c.translate(offsetX-cam.x,-cam.y)
 if(plan&&!hit&&(aim||!carve.ready))drawRegions(plan,true)
 if(hit)for(let p of targetOutlines())if(touches(l,p))shape(p.flat(),'#ff153b51',red,2.4/z)
 if(near){
  const p=l.pos(alongLine(l,near))
  glow(...p,32/z,'#ffad23',.8)
  star(...p,10/z,rim,l.theta)
 }
 const r=compact()?14:18,d=dist(a,b)*z,reach=l?l.half*2*z:d
 c.save()
 c.translate(...a);c.rotate(atan2(b[1]-a[1],b[0]-a[0]));c.scale(1/z,1/z)
 c.globalAlpha=aim?1:.86
 if(d>r+4){
  const end=min(d-r,reach)
  if(!l)c.setLineDash([5,6])
  line([0,0,end,0],'#02071fca',4)
  line([0,0,end,0],color,aim?2.3:1.6)
  c.setLineDash([])
  if(end>76){
   const x=26+(end-39)*(.32+(now*.6%1)*.66)
   glow(x,0,30,color,.84,9)
   line([x-6,-4,x,0,x-6,4],rim,1.65)
  }
 }
 if(l){
  if(abs(reach-d)>r+7){
   c.setLineDash([6,5])
   line([d+(reach>d?r:-r),0,reach,0],color,1.6)
   c.setLineDash([])
  }
  glow(reach,0,26,color,.94)
  shape([reach+9,0,reach,-6,reach-7,0,reach,6],'#11152a',color,2)
  disk(reach,0,2.6,rim)
 }
 if(d>r+5){glow(0,0,21,color,.84);disk(0,0,3,rim)}
 c.restore()
 c.translate(...b);c.scale(1/z,1/z);c.rotate(-cam.r)
 c.globalAlpha=!aim&&cursor?.touch ? .56 : 1
 glow(0,0,r*2.45,color,.34)
 disk(0,0,r,alpha(color,.14))
 ring(0,0,r,'#070921a6',4)
 ring(0,0,r,color,1.8)
 ring(0,0,r-3.5,'#ffffffb6',1.3,3.53,4.67)
 disk(0,0,3.2,'#040916');disk(0,0,2.1,rim)
 for(let i=0;i<4;i++){
  c.rotate(PI/2)
  line([0,r+2,0,r+6],rim,1.45)
 }
 c.restore()
}
// The exit is a convex outline around the captured body. Supporting
// planes keep the marker continuous across gaps between the jaw and arms.
// World-space limits are also the bounds of the collision texture.
const exitAxes=Array.from({length:16},(_,i)=>[cos(i*PI/8),sin(i*PI/8)])
const landingPad=24
const outlineMask=surface(180,147).getContext('2d',{willReadFrequently:true})
let nextOutline=0
function landingBounds(pixels,stride=1){
 // Keep a stable approach to the sides even when an arm has come off.
 const bounds=exitAxes.map(([u,v])=>hypot(358*u,284*v))
 const w=900/stride
 let bottom=339
 if(pixels)for(let j=0;j<735/stride;j++){
  const row=j*w*4+3
  let l=0,r=w-1
  while(l<=r&&pixels[row+4*l]<=96)l++
  if(l>r)continue
  // Some flying poses dip past the roof on their first downbeat.
  bottom=max(bottom,(j+1)*stride-379+3)
  while(r>l&&pixels[row+4*r]<=96)r--
  for(let k=0;k<exitAxes.length;k++){
   const [u,v]=exitAxes[k]
   const reach=u*((u>0?r+1:l)*stride-450)+v*((j+(v>0?1:0))*stride-379)
   bounds[k]=max(bounds[k],reach+landingPad)
  }
 }
 bounds[0]=min(454,bounds[0]);bounds[8]=min(454,bounds[8])
 bounds[4]=min(bottom,bounds[4]);bounds[12]=min(386,bounds[12])
 return bounds
}
let exitsAtFocus=null
function farPoint(a,b){
 const bounds=exitsAtFocus||landingBounds()
 const x=a[0],y=a[1]+326,dx=b[0]-x,dy=b[1]-a[1]
 let near=0,far=Infinity
 for(let i=0;i<exitAxes.length;i++){
  const [u,v]=exitAxes[i],dot=u*dx+v*dy,gap=bounds[i]-u*x-v*y
  if(abs(dot)<1e-8){if(gap<-.001)return null;continue}
  if(dot>0)far=min(far,gap/dot)
  else near=max(near,gap/dot)
 }
 if(!(far>near&&Number.isFinite(far)))return null
 if(x*dx+y*dy>=0&&hypot(x,y)>280)return null
 return [a[0]+dx*far,a[1]+dy*far]
}
function aimedLine(a,target){
 if(dist(a,target)<6)return null
 const b=farPoint(a,target)
 if(!b||dist(a,b)<12)return null
 const l=slashLine(a,b),half=dist(a,b)/2
 const center=[(a[0]+b[0])/2,(a[1]+b[1])/2]
 return {...l,a,b,center,half,valid:true,
  pos:t=>[center[0]+t*l.dx,center[1]+t*l.dy]}
}
const alongLine=(l,p)=>(p[0]-l.center[0])*l.dx+(p[1]-l.center[1])*l.dy
const inRange=(l,p)=>!l.half||abs(alongLine(l,p))<=l.half+1e-6
function containsPoint(poly,[x,y]){
 let inside=false
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const [u,v]=poly[i],[a,b]=poly[j]
  if((v>y)!==(b>y)&&x<u+(a-u)*(y-v)/(b-v))inside=!inside
 }
 return inside
}
function segmentTouches(l,p){
 if(containsPoint(p,l.a)||containsPoint(p,l.b))return true
 for(let i=0;i<p.length;i++){
  const a=p[i],b=p[(i+1)%p.length],u=l.side(a),v=l.side(b)
  if(abs(u)<1e-6&&inRange(l,a))return true
  if((u>0)!==(v>0)&&abs(mix(alongLine(l,a),alongLine(l,b),u/(u-v)))<=l.half+1e-6)return true
 }
 return false
}

// Split at actual crossings and endpoints, including retraced seams. Each
// directed edge borders one face. Walking the next turn traces that face
// exactly, so a dangling cut or the uncut extension of a line cannot enclose.
function cutFaces(lines){
 const nodes=[]
 function node(p){
  let v=nodes.find(v=>dist(v.p,p)<1e-5)
  if(!v){v={p,links:new Set(),seen:new Set()};nodes.push(v)}
  return v
 }
 for(let l of lines){
  node(l.a);node(l.b)
  for(let other of lines){
   const det=l.dx*other.dy-l.dy*other.dx
   if(abs(det)<1e-8)continue
   const p=l.pos(other.side(l.center)/det)
   if(inRange(l,p)&&inRange(other,p))node(p)
  }
 }
 for(let l of lines){
  const points=nodes.filter(v=>abs(l.side(v.p))<1e-5&&inRange(l,v.p))
   .sort((a,b)=>alongLine(l,a.p)-alongLine(l,b.p))
  for(let i=1;i<points.length;i++){
   points[i-1].links.add(points[i]);points[i].links.add(points[i-1])
  }
 }
 // Remove bridges, including the approach between two separate loops.
 let order=0
 function visit(v,parent){
  v.order=v.low=++order
  for(let w of v.links){
   if(w===parent)continue
   if(w.order){v.low=min(v.low,w.order);continue}
   visit(w,v)
   v.low=min(v.low,w.low)
   if(w.low>v.order){v.links.delete(w);w.links.delete(v)}
  }
 }
 for(let v of nodes)if(!v.order)visit(v)
 for(let v of nodes){
  const angle=w=>atan2(w.p[1]-v.p[1],w.p[0]-v.p[0])
  v.ring=[...v.links].sort((a,b)=>angle(a)-angle(b))
 }
 const faces=[]
 for(let a of nodes)for(let b of a.ring){
  if(a.seen.has(b))continue
  let u=a,v=b,poly=[],twice=0
  do{
   poly.push(u.p);u.seen.add(v)
   twice+=u.p[0]*v.p[1]-v.p[0]*u.p[1]
   const next=v.ring[(v.ring.indexOf(u)+v.ring.length-1)%v.ring.length]
   u=v;v=next
  }while(u!==a||v!==b)
  if(twice>1e-4)faces.push({poly,ids:[],holes:[],size:twice/2})
 }
 return faces.sort((a,b)=>a.size-b.size)
}
function partitionSegments(lines,{omni=false,damaged,points=organs}={}){
 const cells=cutFaces(lines)
 const outside={poly:tissueBounds,ids:[],holes:[]}
 // Nested loops remove material from their parent. Adjacent faces sharing
 // a seam have no containment relation.
 for(let cell of cells){
  const parent=cells.find(q=>q.size>cell.size&&cell.poly.every(p=>containsPoint(q.poly,p)))
  ;(parent||outside).holes.push(cell.poly)
 }
 const broken=damaged??targets.map(p=>lines.some(l=>touches(l,p)))
 const pieces=points.map((p,i)=>{
  if(broken[i])return
  const cell=cells.find(q=>containsPoint(q.poly,p))
  if(cell)cell.ids.push(i)
  return cell
 })
 const regions=pieces.map((cell,i)=>{
  if(broken[i])return {state:'broken'}
  if(!cell)return {state:'open'}
  const {poly,holes}=cell
  if(omni&&poly.some(([x,y])=>abs(x)>449.999||y<=-704.999||y>=29.999))return {state:'open'}
  const state=cell.ids.length>1?'shared':poly.every((p,k)=>edgeOnBody(p,poly[(k+1)%poly.length]))?'free':'outside'
  if(state==='free')cell.salvage=i
  const size=cell.size-holes.reduce((s,h)=>s+area(h),0)
  return {state,poly,fit:clamp(area(targets[i])/size)}
 })
 if(!omni)cells.push(outside)
 return {cells,regions,broken,ready:regions.every(q=>q.state==='free')}
}

// Waypoints in the alien's local frame. The next origin always comes
// from the same posed outline that drives the player's landing marker.
const routes=[
 [[-15,48],[2,-52],[95,-170],[-43,28],[57,-16]],
 [[-155,1],[8,-67],[-45,-282],[-80,180],[-14,70]],
 [[-91,40],[-32,-185],[-32,-64],[-16,74],[205,213],[-58,-159],[130,45]],
 [[145,-213],[15,-7],[-265,-377],[40,-108],[-140,75],[373,-260],[-107,351]],
 [[-43,50],[-121,-207],[-118,-50],[66,85],[214,231],[-7,6],[72,-31]],
 [[-21,199],[-15,-31],[131,62],[-40,14],[44,42],[121,-54],[-95,-84],[-26,236],[82,151]]
]
function aimedDemo(){
 if(mode==='live'){
  snapshotBody()
  exitsAtFocus=landingBounds(silhouette)
 }
 let a=originPoint()
 const path=harvesting()?selectedOffer().route||routes[stage]:routes[stage]
 return path.map((point,i)=>{
  // Veilwing's high first diagonal must reach the same wingtip from
  // either starting distance to leave space between its two organs.
  const goal=localPoint(point)
  const target=stage===3&&path===routes[3]&&!i?farPoint([385,a[1]],goal):goal
  const l=aimedLine(a,target)
  const pair=[a,l.pos(l.half*.14)]
  a=l.b
  return pair
 })
}
