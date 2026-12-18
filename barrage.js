// Thousand Cuts is an automatic end to a hunt. Cinematic strokes live
// outside cuts so they never count as gestures, crossings or bonuses.
const cutLimit=()=>freeAngle()?10:16
const rushAt=.48
let storm=null
function beginBarrage(last){
 storm={last,start:now,passes:[],planes:[],next:0,nextBounce:0,skin:null}
 mode='barrage';result=false;score=0
 autoAt=Infinity;aim=null;buffered.length=0
 hud.classList.add('hidden');canvas.classList.remove('targeting')
 updateCountdown()
}

// Start at the player's actual landing. The sweeps share endpoints and
// shorten in time until the last, held diagonal crosses the entire frame.
function planBarrage(){
 const first=striking(storm.last,rushAt)
 let a=[first.x,first.y],start=first,at=rushAt
 let angle=atan2((a[1]+316)/245,a[0]/344)
 const turns=[2.51,3.54,2.14,4.32,3.3,2.07,3.72,4.56,2.86,4.03,2.25,3.51,2.32,4.38,3.04]
 for(const [i,turn] of turns.entries()){
  angle+=turn
  const final=i===turns.length-1
  if(final)at+=.115
  const b=[344*cos(angle),-316+245*sin(angle)]
  const dx=b[0]-a[0],dy=b[1]-a[1],length=hypot(dx,dy)
  const duration=final?.115:mix(.147,.045,ease(i/15))
  const pass={a,b,start,at,duration,dx:dx/length,dy:dy/length,theta:atan2(dy,dx),
   half:length*.5,variant:0,final,sign:i%2?-1:1}
  storm.passes.push(pass)
  // One direct crossing and two displaced echoes cut the frozen image.
  // At least two planes pass through every organ, even a freed one.
  for(const j of [0,-1,1]){
   const theta=pass.theta+j*(.047+.06*sin(i*1.7))
   const d=j*(130+119*sin(2.17*i+j*.8)+54)
   const target=organs[i]&&j?organs[i]:null
   const x=target?target[0]:(a[0]+b[0])*.5-sin(theta)*d
   const y=target?target[1]:(a[1]+b[1])*.5+cos(theta)*d
   const u=cos(theta),v=sin(theta)
   storm.planes.push({x,y,theta,echo:j,at:at+duration*(.19+.17*abs(j)),
    side:q=>u*(q[1]-y)-v*(q[0]-x)})
  }
  start=striking(pass,dash.entry+dash.cross)
  a=b;at+=duration
 }
 storm.end=at+.16
}
function barragePose(t){
 if(t<rushAt)return striking(storm.last,t)
 let pass=storm.passes[0]
 for(const p of storm.passes)if(p.at<=t)pass=p
 const fraction=clamp((t-pass.at)/pass.duration)
 const pose=striking(pass,fraction*(dash.entry+dash.cross))
 pose.angle-=.37*sin(PI*fraction)
 pose.settle=.4*fraction
 return pose
}
function advanceBarrage(dt){
 const t=now-storm.start
 if(!storm.skin&&t>=.19){
  planBarrage()
  freezeVictim()
  fragments=splitVictim()
  soundTone(120,1250,.34,.1,0,.19,'triangle')
  noise(340,7900,.65,.29,.34,0,.16)
 }
 hero=barragePose(t)
 if(fragments)prepareShards(dt)
 while(storm.next<storm.passes.length){
  const pass=storm.passes[storm.next]
  if(t<pass.at+pass.duration*.42)break
  const n=storm.next++,heavy=pass.final||n%4===0
  const x=mix(pass.a[0],pass.b[0],.64),y=mix(pass.a[1],pass.b[1],.64)
  burst(x,y,heavy?16:7,.69,bio)
  shake=pass.final?13:heavy?6:3
  noise(7800,1130+n*28,1.35,.088,heavy?.57:.33)
  soundTone(1530+n*110,380+n*44,.12,.084,0,.002,'triangle')
  if(heavy){thud(pass.final?.66:.24);rush(.106,.33)}
  if(pass.final){steel(1710,.062);shock(x,y,290,'#fff5ea',.28)}
 }
 if(t>=storm.end)startReturn()
}
function trackBarrage(dt){
 const t=now-storm.start,wind=smooth((t-.12)/.28)*(1-smooth((t-.4)/.25))
 const close=smooth((t-(storm.end||3)+.35)/.25)
 const k=1-Math.exp(-dt*12)
 cam.x=mix(cam.x,offsetX+hero.x*(compact()?.05:.18)*wind+close*(compact()?18:73),k)
 cam.y=mix(cam.y,-308+(hero.y+308)*.2*wind,k)
 cam.z=mix(cam.z,(compact()?1.07:1.03)+.19*wind+.069*close,k)
 cam.r=mix(cam.r,.08*wind-.058*sin(t*5),k)
}

// Bake all visible tissue, loose limbs and organs together. Nothing
// passes through the ordinary cutout or payout path after the limit.
function freezeVictim(){
 const state=injuryState(),saved=c
 const skin=storm.skin=surface(alien.width,alien.height)
 storm.seams=surface(skin.width,skin.height);storm.etched=0
 if(reacting(state))paintInjured(skin,state)
 c=alienLayer(skin)
 if(!reacting(state))drawAlien()
 organs.forEach((_,i)=>drawOrgan(i,sceneTime))
 c.globalCompositeOperation='source-atop'
 for(const l of cuts){
  for(const [a,b] of l.spans){
   const segment=[...l.pos(a),...l.pos(b)]
   line(segment,'#27061e',4);line(segment,bio,1)
  }
 }
 c.globalCompositeOperation='source-over';c=saved
 broken=organs.map(()=>true)
 carve={broken,ready:false,regions:organs.map(()=>({state:'broken'})),cells:[]}
 cutouts=[];chunks=[]
}
function prepareShards(dt){
 let batches=max(1,Math.ceil(dt*60))
 while(batches-->0)if(fragments.next().done){fragments=null;break}
}
function planeLine(p){
 const x=cos(p.theta)*1024,y=sin(p.theta)*1024
 return [p.x-x,p.y-y,p.x+x,p.y+y]
}
function* splitVictim(){
 const {skin,planes}=storm
 const saved=c
 if(slashEffect==='ink')storm.print=slashFX.print(skin)
 const lit=storm.lit=surface(skin.width,skin.height)
 c=alienLayer(lit);c.drawImage(skin,-450,-705,900,735)
 c.globalCompositeOperation='source-atop'
 const edges=slashEffect==='classic'?[['#fc153e73',9],['#ff773c',3.6],['#fff4b0',1.6]]:
  [['#07091a',4],[slashFX.edgeColor(),1.7]]
 for(const [color,width] of edges){
  for(const p of planes)line(planeLine(p),color,width)
 }
 c.globalCompositeOperation='source-over';c=saved
 yield
 mask.clearRect(0,0,900,735);mask.drawImage(skin,0,0,900,735)
 const pixels=mask.getImageData(0,0,900,735).data
 const solidAt=([x,y])=>x>=-450&&x<450&&y>=-705&&y<30&&pixels[((y+705)*900+x+450)*4+3]>35
 // Only the direct cuts emit jets and flashes. Echoes still divide the
 // texture and remain visible on the same shards as in the classic finish.
 if(slashEffect!=='classic'){
  storm.strokes=planes.filter(p=>!p.echo).map(({x,y,theta},index)=>
   slashFX.stroke({index,center:[x,y],theta,spans:[[-1024,1024]]},solidAt))
 }
 let cells=[tissueBounds]
 // Every flash has a corresponding cut plane. Skip cells completely
 // outside each plane instead of cloning every polygon at every pass.
 for(const [i,p] of planes.entries()){
  const next=[]
  for(const poly of cells){
   if(poly.some(q=>p.side(q)<-.001)&&poly.some(q=>p.side(q)>.001)){
    next.push(clipSide(poly,p,1),clipSide(poly,p,-1))
   }else next.push(poly)
  }
  cells=next
  if(i%6===5)yield
 }
 const pieces=[]
 for(const [i,poly] of cells.entries()){
  if(i%80===79)yield
  if(area(poly)<.35)continue
  const xs=poly.map(q=>q[0]),ys=poly.map(q=>q[1])
  const left=floor(min(...xs)),top=floor(min(...ys))
  const right=Math.ceil(max(...xs)),bottom=Math.ceil(max(...ys))
  const bounds=contactProfile(poly,top,bottom,solidAt)
  if(!bounds.length)continue
  pieces.push({poly,left,top,w:right-left,h:bottom-top,bounds})
 }
 // Pack the clipped shards once. Hundreds of independently moving
 // fragments then share one texture and the normal roof physics.
 const width=1600
 let x=0,y=0,row=0
 pieces.sort((a,b)=>b.h-a.h)
 for(const p of pieces){
  if(x+p.w>width){x=0;y+=row+2;row=0}
  p.sx=x;p.sy=y
  x+=p.w+2;row=max(row,p.h)
 }
 const atlas=surface(width,y+row),g=atlas.getContext('2d')
 for(const [i,p] of pieces.entries()){
  const {left,top,w,h,sx,sy,bounds}=p
  g.save();g.translate(sx-left,sy-top)
  g.beginPath();for(const q of p.poly)g.lineTo(...q)
  g.closePath();g.clip()
  g.drawImage(lit,left*1.6+720,top*1.6+1128,w*1.6,h*1.6,left,top,w,h)
  g.restore()
  const cx=left+w/2,cy=top+h/2,angle=atan2(cy+312,cx)
  const speed=150+265*(.5+.5*sin(i*34.75))
  chunks.push({tile:atlas,sx,sy,x:cx,y:cy,w,h,dx:-w/2,dy:-h/2,
   bounds:bounds.map(([a,b])=>[a-cx,b-cy]),r:0,
   vx:cos(angle)*speed+93*sin(i*71),vy:sin(angle)*speed-165-112*cos(i*23),
   spin:sin(i*44.6)*8,bounces:0,rest:false})
  if(i%18===17)yield
 }
}
function shatterBurst(){
 for(const [x,y] of organs){
  shock(x,y,420,'#fff2cb',.38)
  burst(x,y,46,1.32,bio)
 }
 for(let i=0;i<12;i++){
  const b=chunks[floor(i*chunks.length/12)]
  if(b)burst(b.x,b.y,8,1.07)
 }
}

function barrageStreak(p,t){
 const age=t-p.at
 if(age<0||age>.39)return
 const echo=p.echo,hot=!echo
 const v=ease(age/(hot?.11:.07)),fade=1-smooth((age-.045)/.31)
 const end=mix(-610,930,v)
 c.save();c.translate(p.x,p.y);c.rotate(p.theta)
 c.globalAlpha=fade*(hot?1:.61)
 const w=hot?12:4
 const color=echo<0?'#38ecff':echo>0?'#9268ff':'#ff1648'
 glow(0,0,768,color,.68,hot?49:18)
 shape([-1150,0,-90,-w*fade,end,0,41,w*.43*fade],color)
 shape([-950,0,-127,-w*.24*fade,end,0,145,w*.22*fade],rim)
 line([-630,-w*.98,end-60,-w*.98],color,1)
 if(hot){
  const x=mix(-383,470,v)
  star(x,0,73*fade,rim,.068)
  for(let i=0;i<8;i++){
   const y=(i%2?1:-1)*(5+i*1.5+age*56)
   const dx=190*sin(i*176+p.x)+x-180
   shape([dx,y,dx-8,y-2,dx-97-i*4,y*1.18],i%3?rim:color)
  }
 }
 c.restore()
}
function drawBarrage(){
 const t=now-storm.start,u=now-finAt
 const active=mode==='barrage',impact=mode==='impact'
 const ignition=impact?1:active?0:smooth((u-clickAt)/.46)
 const tension=smooth((t-.19)/.26)
 const cold='#73efff'
 c.save()
 rect(-1800,-1550,3600,1850,alpha('#040313',.84*tension))
 if(!impact){
  // Thin arcs converge on the target as the world drops into darkness.
  c.save();c.translate(0,-318)
  const r=392-57*tension+ignition*160
  glow(0,0,535,'#70128d',.52*tension,444)
  c.globalAlpha=tension*(1-ignition)
  for(let i=0;i<3;i++){
   const angle=t*(i%2?-1.56:.76)+i*TAU/3
   ring(0,0,r+11*i,i%2?'#fe357288':'#b996ff96',1.35,angle,angle+1.8)
   star(cos(angle)*(r+11*i),sin(angle)*(r+11*i),12,rim,angle)
  }
  c.restore()
 }
 const custom=!active&&slashEffect!=='classic'&&u>=clickAt
 if(impact&&custom){
  if(slashEffect==='ink')rect(-1800,-1550,3600,1850,slashFX.paper)
  if(slashEffect!=='pressure')slashFX.rays(u-breakAt)
 }else if(impact){
  c.save();c.translate(0,-304)
  for(let i=0;i<97;i++){
   c.rotate(2.399)
   const d=185+97*sin(i*36)
   shape([d,0,1500,-26,1500,41],i%5?'#f70839':rim)
  }
  c.restore()
 }
 c.drawImage(impact&&storm.print?storm.print:storm.skin,-450,-705,900,735)
 if(active){
  const wind=sin(PI*clamp((t-.19)/(rushAt-.19)))
  if(wind){
   glow(hero.x,hero.y,270,'#e90b3f',wind,22)
   star(hero.x,hero.y,90*wind,rim,-.15)
  }
  speedLines(0,-316,.42*tension)
  // Print each cooled seam onto one transparent sheet, once per plane.
  const g=alienLayer(storm.seams),before=storm.etched
  while(storm.etched<storm.planes.length&&t>storm.planes[storm.etched].at+.05){
   const p=storm.planes[storm.etched++]
   const saved=c;c=g
   line(planeLine(p),p.echo?'#94e5ffe0':'#ff324d',p.echo?1.1:2.4)
   c=saved
  }
  if(before!==storm.etched){
   g.globalCompositeOperation='destination-in'
   g.drawImage(storm.skin,-450,-705,900,735)
   g.globalCompositeOperation='source-over'
  }
  for(let i=5;i>=1;i--){
   const lag=.033*i
   if(t<rushAt+lag)continue
   const p=barragePose(t-lag)
   c.globalAlpha=(.4-i*.057)*clamp(hypot(p.x-hero.x,p.y-hero.y)/107)
   fighter(p,sceneTime-lag,true)
  }
  c.globalAlpha=1
 }
 if(storm.seams&&!custom)c.drawImage(storm.seams,-450,-705,900,735)
 if(active){
  for(const p of storm.planes)barrageStreak(p,t)
 }else if(custom){
  if(!impact||!storm.print){
   c.globalAlpha=.24+.76*ignition
   c.drawImage(storm.lit,-450,-705,900,735)
   c.globalAlpha=1
  }
  for(const l of storm.strokes){
   const age=u-clickAt-.54*l.index/storm.strokes.length
   slashFX.pulse(l,age,u-breakAt)
  }
 }else if(storm.lit){
  c.globalAlpha=.24+.76*ignition
  c.drawImage(storm.lit,-450,-705,900,735)
  c.globalAlpha=1
  if(ignition){
   for(let i=0;i<storm.planes.length;i+=3){
    const p=storm.planes[i]
    c.save();c.translate(p.x,p.y);c.rotate(p.theta)
    const w=(impact?11:4)*ignition
    glow(0,0,860,i%2?cold:'#ff0839',ignition*.56,29)
    shape([-960,0,0,-w,960,0,0,w],i%2?cold:'#ff174a')
    rect(-780,-w*.17,1560,w*.34,rim)
    c.restore()
   }
  }
 }
 c.restore()
}
function barrageTitle(){
 const t=now-storm.start
 const q=smooth((t-.16)/.15)*(1-smooth((t-1.19)/.31))
 if(!q)return
 const w=canvas.width,h=canvas.height,s=min(w/695,h/825)
 c.save();c.translate(w*.5,h*(compact()?.236:.13))
 c.scale(s,s);c.globalAlpha=q
 c.transform(1,0,-.19,1,0,0)
 glow(0,0,314,'#040614',1,61)
 for(const side of [-1,1]){
  const x=side*(214-21*q)
  line([x,0,x+side*77*q,0],'#f93858',2)
  for(let i=0;i<3;i++){
   const a=x+side*(9*i+6)
   rect(a,-10,4,20,i===2?rim:'#ff204b')
  }
 }
 const title='THOUSAND CUTS'
 c.font='900 38px Arial';c.textAlign='center'
 c.lineWidth=5;c.strokeStyle='#070817';c.strokeText(title,0,13)
 c.fillStyle='#fe1345';c.fillText(title,3+(1-q)*34,15)
 c.fillStyle=rim;c.fillText(title,0,12)
 c.restore()
}
