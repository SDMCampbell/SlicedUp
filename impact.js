// The cut, its spray and the exposed membrane share the frozen silhouette.
// Convert distance along the cut back into the samurai's eased dash clock.
function passage(l,x){
 const a=alongLine(l,l.a),b=alongLine(l,l.b)
 return dash.entry+dash.cross*(1-sqrt(1-clamp((x-a)/(b-a))))
}
function prepareImpact(l){
 let seed=2917+stage*3331+l.index*757
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 l.jets=[]
 l.wounds=[]
 let longest=0
 // Shallow nicks alternate with deeper openings. No random numbers are
 // consumed on redraw, so a stopped frame and a replay hold the same beads.
 for(const [a,b] of l.spans){
  const length=b-a,mid=(a+b)*.5
  const strength=(l.index%3===1?.65:1)*clamp(length/110,.24,1)
  const wound={a,b,mid,strength,at:passage(l,mid),phase:rand()*TAU}
  l.wounds.push(wound)
  if(length>longest){l.rift=wound;longest=length}
  if(length<9)continue
  const n=min(5,Math.ceil(length/80))
  for(let j=0;j<n;j++){
   // Sample the same pixel as the contact scan, even at a jagged edge.
   const x=a+floor(length*(j+.12+.72*rand())/n)
   const side=(j%2?-1:1)*l.sign
   const at=passage(l,x)
   const jet={x,at,beads:[]}
   const angle=l.theta+side*(.63+rand()*1.1)
   for(let i=0;i<4;i++){
    const t=angle+(rand()-.5)*1.05+(i===3?PI:0)
    const v=(230+rand()*350)*(i===0?.85:1)
    jet.beads.push({vx:v*cos(t),vy:v*sin(t)-96,r:i===0?3.8+1.6*rand():1.4+1.7*rand(),
     delay:.008*i,life:.43+.47*rand()})
   }
   l.jets.push(jet)
  }
 }
 if(l.material)seedLips(l)
}

// A brief elastic separation settles to a hairline displacement. Keep the
// final pull apart for the scabbard click, independent of real-time input.
function opening(l,w){
 const age=sceneTime-l.time-w.at
 const newer=cuts[l.index+1]
 const settle=newer?1-.66*smooth((sceneTime-newer.time)/.14):1
 const snap=mode==='return'?smooth((now-finAt-clickAt+.07)/.2):0
 return w.strength*smooth(age/.115)*(.76+.51*Math.exp(-((age-.133)**2)/.006)+.38*snap)*settle
}
function struckBody(image,l){
 const w=l?.rift
 const split=w?opening(l,w):0
 const draw=()=>c.drawImage(image,-450,-705,900,735)
 if(split<.04||w.b-w.a<35)return draw()
 // Heat and spray arrive with the edge. The two banks of skin then
 // creep apart on the same slow clock as limbs and body weight.
 const age=injuryTime-l.injuryTime-w.at*reactionRate
 const pull=.2+.8*ease(age/.14)
 const recoil=spill&&l.burn!==undefined?sin(PI*clamp((now-l.burn)/.24)):0
 const slip=split*(8.5+8*recoil)*l.sign*pull,gap=split*(3.8+5*recoil)*pull
 c.save()
 c.translate(...l.pos(w.mid));c.rotate(l.theta)
 function skin(){
  c.rotate(-l.theta)
  const [x,y]=l.pos(w.mid)
  c.translate(-x,-y)
  draw()
 }
 if(!l.half){
  // Full crossings carry the two banks of the cut in opposite directions.
  for(const side of [-1,1]){
   c.save()
   c.translate(side*slip,side*gap)
   c.rotate(side*l.sign*.006*split)
   c.beginPath();c.rect(-1300,0,2600,side*1300);c.clip()
   skin();c.restore()
  }
 }else{
  // A short cut only tugs the nearby skin. Four triangles share a moving
  // center on either lip, while their outer edges and both endpoints stay put.
  c.save();skin();c.restore()
  const r=(w.b-w.a)*.5,h=min(154,r*1.24)
  for(const side of [-1,1])for(const end of [-1,1]){
   const dx=side*slip,dy=side*gap
   c.save()
   c.transform(1-end*dx/r,-end*dy/r,-side*dx/h,1-side*dy/h,dx,dy)
   path([0,0,end*r,0,0,side*h]);c.clip()
   skin();c.restore()
  }
 }
 c.restore()
}

// A bead wells up along the lower edge and stretches downward under gravity.
// Counter-rotate so a diagonal or upward strike still leaves a vertical drip.
function seep(l,w,open){
 const age=sceneTime-l.time-w.at,n=min(4,Math.ceil((w.b-w.a)/195))
 const k=smooth((age-.078)/.21)*clamp(open*1.55)
 if(k<.05)return
 for(let i=0;i<n;i++){
  const f=sin(w.phase*4+i*34),x=mix(w.a,w.b,(i+.48+.29*f)/n)
  const r=(4.2+.9*f)*k,length=(8+(14+10*f)*smooth((age-.18)/.37))*k
  c.save()
  c.translate(x,(l.dx>0?1:-1)*open*5)
  c.rotate(-l.theta)
  c.beginPath()
  c.moveTo(-r*1.7,-r*.44)
  c.bezierCurveTo(r*.26,r,-r*.29,length*.52,-r,length)
  c.bezierCurveTo(-r,length+1.55*r,r,length+1.55*r,r,length)
  c.bezierCurveTo(.25*r,length*.53,-.23*r,r,r*1.7,-r*.44)
  c.closePath()
  c.strokeStyle=depth;c.lineWidth=1.8;c.stroke()
  c.fillStyle=bio;c.fill()
  oval(-r*.34,length-r*.13,r*.3,r*.56,rim,.19)
  line([-.12*r,r,-.14*r,length*.68],alpha(rim,.7),1.05)
  disk(1.55*r,r*.33,r*.66,bio)
  c.restore()
 }
}

// Warm inner folds contrast with the luminous fluid on the cold outer skin.
const cores=['#ff617e','#ffd68d','#ff993d','#ff79e0','#ffae56','#ff72a1']
function membrane(l,w,open){
 const {a,b,mid,phase}=w,len=b-a
 const h=10.8*open,steps=Math.ceil(len/7)
 const edgeAt=t=>h*pow(max(0,sin(PI*t)),.43)*(.85+.23*sin(t*len*.084+phase)+.16*cos(t*len*.242))
 let top=[],bottom=[]
 for(let i=0;i<=steps;i++){
  const t=i/steps,x=mix(a,b,t),y=edgeAt(t)
  top.push(x,-y);bottom.unshift(x,y*.91)
 }
 c.save()
 c.lineJoin='round'
 shape([...top,...bottom],'#180b24','#08091c',3.5)
 line(top,alpha(edge,.66),1.2)
 line(bottom,alpha(bio,.83),1.8)
 if(h>2){
  const lobes=Math.ceil(len/31)
  for(let i=0;i<lobes;i++){
   const t=(i+.5+.25*sin(i*12+phase))/lobes,x=mix(a,b,t),d=edgeAt(t)
   const side=sin(i*1.89+phase)>0?-1:1,y=d*.61*side
   // Glimpses of twisted folds disappear behind the near lip.
   const r=d*(.25+.5*abs(sin(i*2.4+phase))),width=min(r*2.8,x-a,b-x)
   c.beginPath()
   c.moveTo(x-width,y)
   c.bezierCurveTo(x-.41*width,y+side*r,x,y-2.5*side*r,x+width,y)
   c.bezierCurveTo(x,y-.81*side*r,x-width*.35,y+1.5*side*r,x-width,y)
   c.fillStyle=cores[stage];c.fill()
   c.strokeStyle='#901952';c.lineWidth=.85;c.stroke()
   oval(x+width*.3,y-side*r*.71,width*.32,r*.12,'#fff0ba',.11*side)
   if(i%3===0){
    const pull=d*.56*l.sign
    c.beginPath();c.moveTo(x-pull,-d);c.quadraticCurveTo(x,d*.32,x+pull,d)
    c.lineWidth=1.6;c.strokeStyle=alpha(bio,.87);c.stroke()
   }
  }
 }
 glow(mid,0,len*.69,bio,.17,9+2*h)
 seep(l,w,open)
 c.restore()
}

// Render the liquid from each local point of contact. Thin jets stretch,
// pinch off into droplets and travel under gravity as the world slows.
function spray(l){
 const age=sceneTime-l.time
 for(const jet of l.jets){
  const t=age-jet.at
  if(t<=0)continue
  const [x,y]=l.pos(jet.x)
  for(const bead of jet.beads){
   const u=t-bead.delay
   if(u<=0||u>=bead.life)continue
   const {vx,vy}=bead,s=.31*(1-Math.exp(-u*3.8))
   const dx=vx*s,dy=vy*s+495*s*s
   if(y+dy>0)continue
   const r=bead.r*(1-smooth((u/bead.life-.5)*2))
   const theta=atan2(vy+990*s,vx),stretch=1+1.1*Math.exp(-u*8)
   if(bead===jet.beads[0]&&u<.22){
    const a=smooth((u-.092)/.128)
    c.save();c.translate(x,y);c.rotate(atan2(dy,dx))
    const d=hypot(dx,dy),z=d*a,k=r*(1-a),bow=k*1.23
    c.beginPath();c.moveTo(z,-k*1.5)
    c.bezierCurveTo(mix(z,d,.21),bow-k*.27,mix(z,d,.64),bow-.43*k,d,-k)
    c.lineTo(d,k);c.bezierCurveTo(mix(z,d,.5),bow+k*.5,mix(z,d,.3),bow+k*.47,z,k*1.34)
    c.strokeStyle=depth;c.lineWidth=1.7;c.stroke()
    c.fillStyle=bio;c.fill()
    c.beginPath();c.moveTo(z,0);c.quadraticCurveTo(mix(z,d,.41),bow*1.44,d,0)
    c.lineWidth=k*.35;c.strokeStyle=rim;c.stroke()
    c.restore()
   }
   oval(x+dx,y+dy,r*stretch+.8,r+.8,depth,theta)
   oval(x+dx,y+dy,r*stretch,r,bio,theta)
   disk(x+dx-r*.25,y+dy-r*.33,r*.43,rim)
  }
 }
}
