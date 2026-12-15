// All positions are local to the moving torso. The same polygons drive art and collision.
const gems={
 diamond:[[0,-36],[36,0],[0,36],[-36,0]],
 prism:[[-32,-19],[0,-33],[32,-19],[32,19],[0,33],[-32,19]],
 shard:[[-32,-15],[18,-15],[33,0],[18,15],[-32,15],[-39,0]],
 star:Array.from({length:10},(_,j)=>[sin(j*PI/5)*(j%2?14:28),-cos(j*PI/5)*(j%2?14:28)])
}
const levels=[
 {name:'Atlas',par:3,cores:[[0,0,'diamond',1]]},
 {name:'Rampart',par:3,cores:[[-46,-26,'prism',1]]},
 {name:'Strider',par:4,cores:[[-61,0,'diamond',.68],[61,0,'diamond',.68]]},
 {name:'Helix',par:5,cores:[[-22,-60,'shard',1],[40,47,'star',1]]},
 {name:'Bastion',par:5,cores:[[-68,-32,'prism',.72],[61,27,'shard',.8]]},
 {name:'Onyx',par:6,cores:[[-77,-44,'diamond',.58],[77,-44,'star',.86],[0,56,'prism',.71]]}
]
const armorBounds=[[-375,-680],[375,-680],[375,45],[-375,45]]
const mask=surface(750,725).getContext('2d',{willReadFrequently:true})
let silhouette,targets=[],carve,cutouts=[]
function snapshotArmor(){
 mask.clearRect(0,0,750,725)
 mask.drawImage(mech,0,0,750,725)
 silhouette=mask.getImageData(0,0,750,725).data
}
function solid([x,y]){
 let u=floor(x+375),v=floor(y+680)
 return u>=0&&v>=0&&u<750&&v<725&&silhouette[(v*750+u)*4+3]>96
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
 let d=p.map(l.side)
 return min(...d)<=1e-6&&max(...d)>=-1e-6
}
function edgeOnArmor(a,b){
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
 let cells=[{poly:armorBounds,ids:cores.map((_,i)=>i)}]
 let broken=targets.map(p=>lines.some(l=>touches(l,p)))
 for(let l of lines){
  let next=[]
  for(let cell of cells){
   for(let sign of [1,-1]){
    let poly=clipSide(cell.poly,l,sign)
    if(poly.length<3||area(poly)<1e-5)continue
    let ids=cell.ids.filter(i=>!broken[i]&&sign*l.side(cores[i])>0)
    next.push({poly,ids})
   }
  }
  cells=next
 }
 let regions=cores.map((p,i)=>{
  if(broken[i])return {state:'broken'}
  let cell=cells.find(q=>q.ids.includes(i))
  if(!cell)return {state:'open'}
  let poly=cell.poly
  let open=poly.some(([x,y])=>abs(x)>374.999||y<=-679.999||y>=44.999)
  let state=open?'open':cell.ids.length>1?'shared':
   poly.every((a,k)=>edgeOnArmor(a,poly[(k+1)%poly.length]))?'free':'outside'
  if(state==='free')cell.salvage=i
  return {state,poly,fit:area(targets[i])/area(poly)}
 })
 return {cells,regions,broken,ready:regions.every(q=>q.state==='free')}
}
function assess(){
 carve=partition(cuts)
 broken=carve.broken
 autoAt=carve.ready?now+1.34:Infinity
}
function advice(plan){
 if(plan.broken.some(Boolean))return 'A cut crosses the amber crystal. Undo that slash.'
 if(plan.regions.some(q=>q.state==='shared'))return 'Separate the crystals into individual pieces.'
 if(plan.regions.some(q=>q.state==='outside'))return 'Trim the red outline to fit inside the armor.'
 return 'Cross your cuts to enclose each crystal.'
}
function drawRegions(plan,preview=false){
 let drawn=new Set()
 for(let {poly,state} of plan.regions){
  if(!poly||drawn.has(poly))continue
  drawn.add(poly)
  if(state==='open'){
   if(cuts.length||preview)shape(poly.flat(),'#ffc6510c')
   continue
  }
  let col=state==='free'?cyan:state==='outside'?'#ff5564':'#ffc452'
  c.save()
  if(preview)c.setLineDash([7,4])
  shape(poly.flat(),alpha(col,.16),col,preview?2:3)
  for(let a of poly){
   disk(...a,4,col)
   if(state==='outside'&&!solid(a))ring(...a,11,red,3)
  }
  c.restore()
 }
}

// Find the occupied ends of each scanline in a clipped cell. Empty parts of the
// texture must not make a fragment hover above the roof when it rotates.
function contactProfile(poly,top,bottom){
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
  while(l<=r&&!solid([l,y]))l++
  while(r>=l&&!solid([r,y]))r--
  if(l<=r)bounds.push([l,y],[r,y])
 }
 return bounds
}
function showCutouts(){
 let tray=document.createElement('div')
 tray.className='samples'
 for(let {w,h,tile,id} of cutouts){
  const swatch=surface(220,176),g=swatch.getContext('2d')
  let z=min(200/w,156/h)
  g.shadowColor='#ffac41';g.shadowBlur=11
  g.drawImage(tile,(220-w*z)/2,(176-h*z)/2,w*z,h*z)
  let item=document.createElement('div')
  item.append(swatch,round(carve.regions[id].fit*100)+'% crystal')
  tray.append(item)
 }
 $('#summary').prepend(tray)
}
