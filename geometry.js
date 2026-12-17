// The contour is sampled once and reused for the sprite, HUD, and collision.
function contour(points){
 const out=[],n=points.length
 for(let i=0;i<n;i++){
  let a=points[(i+n-1)%n],b=points[i],d=points[(i+1)%n],e=points[(i+2)%n]
  for(let j=0;j<5;j++){
   let t=j/5
   out.push(b.map((v,k)=>v+.5*t*((d[k]-a[k])+t*((2*a[k]-5*v+4*d[k]-e[k])+t*(3*v-a[k]-3*d[k]+e[k])))))
  }
 }
 return out
}
const specimens={
 heart:{name:'Pulse heart',price:1800,light:'#ff9251',tint:'#ea3947',base:'#921740',
  shape:contour([[-31,-4],[-27,-19],[-19,-24],[-20,-32],[-14,-35],[-9,-26],[-4,-26],[-4,-38],[5,-38],[7,-25],[15,-30],[21,-26],[17,-18],[29,-13],[31,-1],[25,18],[9,35],[-2,37],[-17,25]])},
 brain:{name:'Dream cortex',price:3100,light:'#ff83d9',tint:'#dd3e9e',base:'#7f2073',
  shape:contour([[-37,-2],[-32,-17],[-22,-21],[-15,-30],[0,-28],[10,-33],[24,-26],[29,-16],[37,-10],[37,5],[26,14],[24,24],[12,27],[3,24],[-2,34],[-10,32],[-12,20],[-26,19],[-29,10]])},
 gland:{name:'Venom gland',price:2200,light:'#ffe63a',tint:'#ff9412',base:'#9c3d00',
  shape:contour([[-31,-1],[-22,-18],[-7,-27],[9,-27],[24,-18],[32,0],[37,7],[33,12],[23,9],[12,21],[-10,27],[-28,22]])},
 lung:{name:'Mist lung',price:2450,light:'#ff9982',tint:'#fa5054',base:'#931b48',
  shape:contour([[-29,-3],[-15,-22],[-5,-26],[-5,-36],[4,-36],[7,-23],[17,-19],[29,0],[34,23],[26,28],[10,21],[3,10],[-3,18],[-12,25],[-32,30],[-35,20]])},
 spindle:{name:'Silk gland',price:2800,light:'#ffda6d',tint:'#ff9732',base:'#ac3547',
  shape:contour([[-41,2],[-39,-3],[-28,-6],[-20,-16],[-7,-18],[1,-14],[14,-19],[32,-12],[38,-2],[29,11],[12,19],[-3,14],[-18,17],[-29,8]])},
 pearl:{name:'Gravity cyst',price:4600,light:'#ffee97',tint:'#ff8a18',base:'#ab2929',
  shape:contour([[-26,4],[-34,-7],[-22,-23],[-13,-24],[0,-33],[16,-26],[21,-20],[31,-13],[29,2],[32,15],[15,28],[2,28],[-6,34],[-20,28],[-24,16],[-34,10]])}
}
const levels=[
 {name:'Riftmaw',par:3,softness:.78,organs:[[0,0,'heart',1.04]]},
 {name:'Bellwraith',par:3,softness:.96,flying:true,organs:[[-46,-26,'brain',.94]]},
 {name:'Thornjaw',par:4,softness:.38,organs:[[-61,0,'gland',.84],[61,0,'lung',.76]]},
 {name:'Veilwing',par:5,softness:.66,flying:true,organs:[[-22,-60,'spindle',1.08],[40,47,'heart',.9]]},
 {name:'Abyssal',par:5,softness:.88,flying:true,organs:[[-68,-32,'lung',.94],[61,27,'brain',.94]]},
 {name:'Eclipse',par:6,softness:.53,organs:[[-77,-44,'heart',.82],[77,-44,'pearl',.9],[0,56,'brain',.86]]}
]
const specimen=i=>specimens[level().organs[i][2]]
const credits=n=>n.toLocaleString('en-US')+' CR'
const tissueBounds=[[-450,-705],[450,-705],[450,30],[-450,30]]
const mask=surface(900,735).getContext('2d',{willReadFrequently:true})
let silhouette,targets=[],carve,cutouts=[]
function snapshotBody(){
 mask.clearRect(0,0,900,735)
 mask.drawImage(alien,0,0,900,735)
 silhouette=mask.getImageData(0,0,900,735).data
}
function solid([x,y]){
 let u=floor(x+450),v=floor(y+705)
 return u>=0&&v>=0&&u<900&&v<735&&silhouette[(v*900+u)*4+3]>96
}
function area(p){
 let twice=0
 for(let i=0;i<p.length;i++){
  let [x,y]=p[i],[a,b]=p[(i+1)%p.length]
  twice+=x*b-y*a
 }
 return abs(twice)*.5
}
function touches(l,p){
 if(l.half)return segmentTouches(l,p)
 let d=p.map(l.side)
 return min(...d)<=1e-6&&max(...d)>=-1e-6
}
function edgeOnBody(a,b){
 let n=Math.ceil(dist(a,b))
 for(let i=0;i<n;i++){
  let t=i/n
  if(!solid([mix(a[0],b[0],t),mix(a[1],b[1],t)]))return false
 }
 return true
}
// Clip every piece against both half-planes. Intact targets follow their half.
// A region still touching the initial rectangle has at least one unclosed edge.
function partition(lines){
 if(injuryRig&&lines.length)return tissuePartition(lines)
 if(lines[0]?.half)return partitionSegments(lines)
 let cells=[{poly:tissueBounds,ids:organs.map((_,i)=>i)}]
 let broken=targets.map(p=>lines.some(l=>touches(l,p)))
 for(let l of lines){
  let next=[]
  for(let cell of cells){
   for(let sign of [1,-1]){
    let poly=clipSide(cell.poly,l,sign)
    if(poly.length<3||area(poly)<1e-5)continue
    let ids=cell.ids.filter(i=>!broken[i]&&sign*l.side(organs[i])>0)
    next.push({poly,ids})
   }
  }
  cells=next
 }
 let regions=organs.map((p,i)=>{
  if(broken[i])return {state:'broken'}
  let cell=cells.find(q=>q.ids.includes(i))
  if(!cell)return {state:'open'}
  let poly=cell.poly
  let open=poly.some(([x,y])=>abs(x)>449.999||y<=-704.999||y>=29.999)
  let state=open?'open':cell.ids.length>1?'shared':
   poly.every((a,k)=>edgeOnBody(a,poly[(k+1)%poly.length]))?'free':'outside'
  if(state==='free')cell.salvage=i
  return {state,poly,fit:area(targets[i])/area(poly)}
 })
 return {cells,regions,broken,ready:regions.every(q=>q.state==='free')}
}
function assess(){
 carve=partition(fighting()?[]:cuts)
 broken=carve.broken
}
function advice(plan){
 if(plan.broken.some(Boolean))return 'One of the organs was damaged. Keep your cuts outside its glowing edge.'
 if(plan.regions.some(q=>q.state==='shared'))return 'Separate the organs into individual pieces.'
 if(plan.regions.some(q=>q.state==='outside'))return 'Trim the red outline to fit inside the alien.'
 return 'Cross your cuts to enclose each organ.'
}
function drawRegions(plan,preview=false){
 let drawn=new Set()
 for(let {poly,state} of plan.regions){
  if(!poly||drawn.has(poly))continue
  drawn.add(poly)
  if(state==='open')continue
  let col=state==='free'?cyan:state==='outside'?'#ff5564':'#ffc452'
  c.save()
  if(preview)c.setLineDash([7,4])
 const shift=injuryRig?tissueShift():null
  const contour=shift?poly.map(p=>skinPoint(p,shift)):poly
  shape(contour.flat(),alpha(col,.16),col,preview?2:3)
  for(let a of contour){
   disk(...a,4,col)
   if(state==='outside'&&!solid(a))ring(...a,11,red,3)
  }
  c.restore()
 }
}

// Find the occupied ends of each scanline in a clipped cell. Empty parts of the
// texture must not make a fragment hover above the roof when it rotates.
function contactProfile(poly,top,bottom,occupied=solid){
 let bounds=[]
 for(let y=Math.ceil(top);y<bottom;y+=2){
  let left=Infinity,right=-Infinity
  for(let i=0;i<poly.length;i++){
   let a=poly[i],b=poly[(i+1)%poly.length]
   if((a[1]>y)===(b[1]>y))continue
   let x=mix(a[0],b[0],(y-a[1])/(b[1]-a[1]))
   left=min(left,x);right=max(right,x)
  }
  let l=Math.ceil(left),r=floor(right)
  while(l<=r&&!occupied([l,y]))l++
  while(r>=l&&!occupied([r,y]))r--
  if(l<=r)bounds.push([l,y],[r,y])
 }
 return bounds
}
function showCutouts(){
 let tray=document.createElement('div')
 tray.className='samples'
 for(let {w,h,tile,id} of cutouts.slice().sort((a,b)=>a.id-b.id)){
  const swatch=surface(220,176),g=swatch.getContext('2d')
  let z=min(200/w,156/h)
  g.shadowColor='#ffac41';g.shadowBlur=11
  g.drawImage(tile,(220-w*z)/2,(176-h*z)/2,w*z,h*z)
  let item=document.createElement('div')
  let name=document.createElement('strong')
  name.textContent=specimen(id).name
  item.append(swatch,name,credits(specimen(id).price))
  tray.append(item)
 }
 $('#summary').prepend(tray)
}
