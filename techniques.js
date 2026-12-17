// Through counters. Each source is one of the marked, cuttable attachments.
// The committed geometry is shared by the ink, aim preview and damage test.
const techniques={
 chime:['RESONANCE','Change radius','#ec72ff',2.5,294,'M3 16a13 13 0 1 0 26 0a13 13 0 1 0-26 0M9 16a7 7 0 1 0 14 0a7 7 0 1 0-14 0'],
 lull:['SIREN','Cross the wave','#ee93fc',2.2,587,'M1 17Q7 1 16 16T31 15M1 24Q7 8 16 23T31 22'],
 shear:['PINCH','Exit the X','#aef74b',2.1,107,'M4 3Q12 19 28 29M28 3Q20 19 4 29M5 11L11 6M27 11L21 6'],
 spike:['BRIARS','Dodge the spikes','#c5fa51',2.42,68,'M2 28L6 13 10 28 16 3 22 28 26 13 30 28'],
 gale:['TEMPEST','Leave the fan','#73eaff',2.3,220,'M2 10H20Q27 10 23 5M2 16H25Q33 16 28 11M2 22H18Q26 22 20 28'],
 silk:['SILK NET','Find a gap','#ff95c8',2.25,704,'M4 10L10 4M3 21L21 3M8 28L28 8M20 29L29 20M4 5L27 28'],
 hook:['LASH','Exit the curve','#71ffd3',2.15,134,'M5 29Q1 4 20 4C34 4 28 24 19 20Q12 15 20 12'],
 tide:['RIPTIDE','Cross the tide','#59bbff',2.6,84,'M3 10Q9 4 16 10T29 10M3 17Q9 11 16 17T29 17M3 24Q9 18 16 24T29 24'],
 nova:['TWIN SUNS','Exit both circles','#ff9554',2.12,174,'M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0M12 20a9 9 0 1 0 18 0a9 9 0 1 0-18 0'],
 prism:['STARFALL','Exit the rays','#ff545d',2.05,523,'M16 1V31M3 8L29 24M3 24L29 8']
}
function armTechnique(l){
 const state=l.injury,avail=goals().filter(g=>disabledAt(state,g)===undefined)
 if(!avail.length)return
 const target=landingOf(l),left=target[0]<rig.x
 // Alternate attacks until the player removes every source of one kind.
 const other=avail.filter(g=>g.attack!==counter?.move)
 const pool=other.length?other:avail
 const g=pool.find(p=>p.id!==state.eye?.hand&&(p.side<0)===left)||pool.find(p=>p.id!==state.eye?.hand)||pool[0]
 const [name,hint,hue,delay,pitch,icon]=techniques[g.attack]
 const start=goalPoint(g,state,injuryPose(state))
 const q={g,name,hint,hue,delay,pitch,icon,move:g.attack,start,target,born:injuryTime,hits:counter?.hits||0,index:l.index}
 q.zone=attackZone(q)
 counter=q
}
function attackZone(q){
 const [x,y]=q.target,[a,b]=q.start
 const theta=atan2(y-b,x-a),side=q.g.side||1
 const band=(angle,d,r)=>{
  const u=cos(angle),v=sin(angle)
  return {x:x-v*d,y:y+u*d,u,v,r,angle}
 }
 const sample=(n,point)=>Array.from({length:n+1},(_,i)=>point(i/n))
 switch(q.move){
  case 'chime':return {center:[a,b],radius:dist(q.target,q.start),r:41}
  case 'lull':return {path:sample(84,t=>{
   const dx=(t-.5)*2200
   return [x+dx,y+55*sin(dx*.017)]
  }),r:44}
  case 'shear':return {bands:[band(-.74,0,38),band(.74,0,38)]}
  case 'spike':return {bands:[-168,0,168].map(d=>band(-PI/2,d,d?29:49))}
  case 'gale':return {theta,spread:.41}
  case 'silk':return {bands:[-173,0,173].map(d=>band(q.g.eye?-.96:.96,d,28))}
  case 'hook':{
   const dx=x-a,dy=y-b,k=side*min(.48,172/max(1,hypot(dx,dy)))
   return {path:sample(50,i=>{
    const t=i*1.25,f=4*k*t*(1-t)
    return [a+dx*t-f*dy,b+dy*t+f*dx]
   }),r:51}
  }
  case 'tide':{
   const sign=y<rig.y?-1:1
   return {sign,edge:rig.y+sign*Math.max(-38,abs(y-rig.y)-128)}
  }
  case 'nova':return {centers:[[x,y],[2*rig.x-x,2*rig.y-y]],r:114}
  case 'prism':return {bands:[0,1,2].map(i=>band(theta+i*PI/3,0,33))}
 }
}
function exposed(q,[x,y]){
 const z=q.zone
 if(z.bands)return z.bands.some(b=>abs((x-b.x)*b.v-(y-b.y)*b.u)<=b.r)
 if(z.centers)return z.centers.some(p=>dist([x,y],p)<=z.r)
 if(z.center)return abs(dist([x,y],z.center)-z.radius)<=z.r
 if(z.sign)return z.sign*(y-z.edge)>=0
 if(z.path){
  for(let i=1;i<z.path.length;i++){
   const [a,b]=z.path[i-1],u=z.path[i][0]-a,v=z.path[i][1]-b
   const t=clamp(((x-a)*u+(y-b)*v)/max(.0001,u*u+v*v))
   if(hypot(x-a-u*t,y-b-v*t)<=z.r)return true
  }
  return false
 }
 const dx=x-q.start[0],dy=y-q.start[1]
 return dx*cos(z.theta)+dy*sin(z.theta)>=hypot(dx,dy)*cos(z.spread)
}

function drawTechnique(q,release){
 const z=q.zone,col=q.hue,fire=release!==undefined
 const f=fire?release:clamp(counterAge()/q.delay)
 const [x,y]=q.target,src=q.from||sourceOf(q)
 const strength=fire?1-smooth((f-.25)/.75):.14+.10*f+.032*sin(f*19)
 const ink=alpha(col,strength),rail=fire?rim:alpha(col,.73+.25*f)
 const flow=fire?ease(f*3):f
 c.save()
 c.lineJoin='round';c.lineCap='round'
 if(fire)c.globalAlpha*=1-smooth((f-.27)/.73)
 else c.globalAlpha*=aim?1:smooth((counterAge()-.11)/.24)
 if(z.bands)for(const b of z.bands){
  c.save();c.translate(b.x,b.y);c.rotate(b.angle)
  const r=b.r
  rect(-1400,-r,2800,2*r,ink)
  for(const d of [-r,r])line([-1400,d,1400,d],rail,2.4)
  if(q.move==='spike'){
   // The upward lunge travels from the roof, with shorter subsidiary thorns.
   const height=fire?1100:-b.y-130+60*f
   for(let i=-1;i<=1;i++){
    const s=r*i*.6,h=height-abs(i)*57
    shape([b.y-10,s-r*.36,h+b.y,s,b.y-10,s+r*.36],fire?rim:alpha(col,.45),col,2)
   }
  }else if(q.move==='silk'){
   for(let i=-8;i<=8;i++){
    const u=82*i
    line([u,-r,u+41,r,u+82,-r],rail,1.7)
    disk(u+41,r,4+3*sin(i+f*14),rim)
   }
   if(fire)line([-1000,0,1000,0],rim,11)
  }else{
   const cross=q.move==='shear'
   for(let j of [-1,1]){
    const d=fire?-460*flow:545-490*smooth(f)
    const h=j*d
    shape([h,0,h+j*90,-r,h+j*232,0,h+j*90,r],alpha(col,.66),rail,2)
    if(cross)shape([h,0,h+j*135,-r*.4,h+j*62,0,h+j*100,r*.4],rim)
    else for(let i=0;i<8;i++){
     const p=j*((i+f*3)%8)*100
     shape([p-10,0,p,-10,p+10,0,p,10],col)
    }
   }
   if(fire)line([-1200,0,1200,0],rim,24+12*cos(f*11))
  }
  c.restore()
 }
 if(z.center){
  const [a,b]=z.center
  ring(a,b,z.radius,ink,2*z.r)
  for(const r of [max(.1,z.radius-z.r),z.radius+z.r])ring(a,b,r,rail,3)
  for(let i=0;i<4;i++){
   const t=(flow*3+i)%4/4
   ring(a,b,max(.1,z.radius*t),alpha(col,.22+.55*t),3)
  }
  for(let i=0;i<96;i++){
   const h=i*TAU/96,u=cos(h),v=sin(h),r=z.radius,l=9+23*abs(sin(i*1.7+f*20))
   line([a+(r-l)*u,b+(r-l)*v,a+(r+l)*u,b+(r+l)*v],rail,2.3)
  }
  if(fire)ring(a,b,z.radius,rim,16)
 }
 if(z.path){
  const hook=q.move==='hook',path=z.path.flat()
  line(path,ink,2*z.r)
  for(const sign of [-1,1]){
   const railPath=z.path.flatMap(([x,y],i)=>{
    const a=z.path[max(0,i-1)],b=z.path[min(z.path.length-1,i+1)]
    const k=z.r*sign/max(1,dist(a,b))
    return [x-(b[1]-a[1])*k,y+(b[0]-a[0])*k]
   })
   line(railPath,rail,2.5)
  }
  if(hook){
   const n=Math.ceil((fire?1:.1+.8*f)*z.path.length)
   const curl=path.slice(0,n*2)
   line(curl,fire?rim:col,fire?55:13)
   for(let j=2;j<n;j+=3){
    const [a,b]=z.path[j]
    disk(a,b,fire?18:8,'#053a45')
    ring(a,b,fire?15:6,rail,3)
   }
  }else{
   for(const side of [-1,1]){
    const wave=z.path.flatMap(([u,v],i)=>[u,v+side*27*sin(i*.53-f*29)])
    line(wave,rail,fire?10:3)
   }
   for(let i=3;i<z.path.length;i+=6)disk(...z.path[i],5,col)
  }
  if(fire)line(path,rim,10)
 }
 if(z.spread){
  c.save();c.translate(...q.start);c.rotate(z.theta)
  const r=1350*Math.tan(z.spread)
  shape([0,0,1350,-r,1350,r],ink,rail,2.6)
  for(let i=-2;i<=2;i++){
   c.save();c.rotate(i*z.spread*.32)
   for(let j=0;j<4;j++){
    const p=68+((j*.25+flow*1.9+abs(i)*.2)%1)*810
    shape([p+88,0,p-60,9,p-117,1,p,4,p-12,-6],fire?rim:alpha(col,.86))
   }
   c.restore()
  }
  for(let i=0;i<4;i++)ring(0,0,60+((flow*2+i/4)%1)*870,rail,fire?19:3,-z.spread,z.spread)
  c.restore()
 }
 if(z.sign){
  c.save();c.translate(0,z.edge);c.scale(1,z.sign)
  rect(-1000,0,2000,1400,ink)
  line([-1000,0,1000,0],rail,3)
  for(let j=0;j<7;j++){
   const points=[]
   for(let i=-60;i<=60;i++){
    const u=i*16
    points.push(u,18+58*j+12*sin(.045*u+f*23+j)+5*cos(.079*u-j*6+f*16))
   }
   line(points,j===0?rim:alpha(col,.74),fire?13:2)
  }
  for(let i=0;i<45;i++){
   const p=-550+i*25,v=16+((i*.51+1-flow*2)%1+1)%1*320
   ring(p,v,3+i%7,rail,1.7)
  }
  c.restore()
 }
 if(z.centers)for(const [a,b] of z.centers){
  disk(a,b,z.r,ink);ring(a,b,z.r,rail,3)
  glow(a,b,144,col,fire?.97:.45)
  const size=fire?z.r*.91:12+53*f
  disk(a,b,size,'#1b061b');ring(a,b,size,col,5)
  for(let i=0;i<14;i++){
   const t=i*TAU/14+f*3
   ring(a,b,size+5+11*abs(cos(i*7+f*8)),i%3?col:rim,3,t,t+.34)
  }
  if(fire)star(a,b,205,rim,f)
 }
 if(!fire){
  // Leave the full danger area visible when the player has escaped.
  c.setLineDash([5,9])
  line([...src,x,y],alpha(col,.7),2.3)
  c.setLineDash([])
  glow(...src,88,col,.91)
  ring(...src,23+9*sin(PI*f),col,3)
  star(...src,36+18*f+9*sin(18*f),rim,3*f)
  ring(x,y,21,'#1a0a24',5);ring(x,y,21,col,3)
  ring(x,y,28,rim,4,-PI/2,-PI/2+TAU*f)
 }else{
  glow(x,y,163,col,.7)
  star(x,y,112*(1-f),rim,f)
  for(let i=0;i<19;i++){
   const t=TAU*i/19,r=28+(i%5*25+71)*ease(f)
   line([x+r*cos(t),y+r*sin(t),x+(r+34)*cos(t),y+(r+34)*sin(t)],i%2?col:rim,3)
  }
 }
 c.restore()
}
