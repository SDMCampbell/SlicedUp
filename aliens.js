// Alien bodies are animated into a transparent layer. Freezing it on contact
// keeps every cut, visible contour and recovered specimen in the same pose.
const alien=surface(1440,1176)
const palettes=[
 ['#090e23','#172950','#225272','#3888a0','#a7f3f2','#42ffde','#0fd7af'],
 ['#190f32','#3a1b57','#682a78','#aa528c','#ffcbef','#ff70d4','#d63897'],
 ['#0b1826','#17383e','#356357','#91a157','#e5f2a0','#aaff44','#6cc72a'],
 ['#11102a','#282359','#453687','#826be2','#ecdfff','#7dfaff','#529de7'],
 ['#0b142d','#123451','#165e76','#24949f','#a7edff','#37d9ff','#13a2d6'],
 ['#150e24','#341733','#682540','#b54555','#ffd7a6','#ffa865','#f25332']
]
let depth,dark,scaleMid,crest,edge,bio,fluid,rig
const paths=new Map()
function curve(d,col,stroke,width=1){
 let p=paths.get(d)
 if(!p){p=new Path2D(d);paths.set(d,p)}
 if(col){c.fillStyle=col;c.fill(p)}
 if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke(p)}
 return p
}
function oval(x,y,w,h,col,tilt=0){
 c.beginPath();c.ellipse(x,y,w,h,tilt,0,TAU);c.fillStyle=col;c.fill()
}
function both(fn){
 for(let side of [-1,1]){
  c.save();c.scale(side,1);fn(side);c.restore()
 }
}
function lightSpot(x,y,r,power=1){
 if(c===limbMask)return
 disk(x,y,r+1,depth)
 glow(x,y,r*4,bio,.64*power)
 disk(x,y,r,bio);disk(x-r*.2,y-r*.22,r*.48,edge)
}
function horn(x,y,w,h,a,bone=false){
 c.save();c.translate(x,y);c.rotate(a);c.scale(w/60,h/100)
 curve('M0 0 Q9 -48 59 -100 Q40 -43 52 -4 Q27 13 0 0Z',bone?edge:scaleMid,depth,3)
 curve('M7 2 Q18 -40 56 -94 Q31 -36 48 -9 L36 1 34 -17 25 2Z',bone?crest:dark)
 curve('M4 -12 Q14 -51 59 -100 Q21 -48 16 -17Z',bone?rim:edge)
 curve('M13 -14 L32 -35 19 -10Z',bone?rim:bio)
 c.restore()
}
function eye(x,y,size,a,t,w=1,face){
 c.save();c.translate(x,y);c.rotate(a)
 let blink=1-.95*pow(max(0,cos(t*1.58+.08*sin(y))),142)
 if(face?.flinch)blink*=1-.6*face.flinch
 c.scale(size*w,size)
 if(face){
  face.trace?.(c.getTransform())
  const wince=face.eyes?.[face.index++]
  if(wince){
   blink*=1-.97*wince
   glow(0,0,96,red,.92*wince,44)
  }
 }
 curve('M-39 -7 Q-16 -19 4 -18 Q27 -15 39 -4 Q8 28 -19 12Z',depth,crest,2)
 c.scale(1,blink)
 glow(0,0,66,bio,.73,25)
 curve('M-34 -6 Q-6 -19 32 -4 Q1 22 -25 6Z',bio)
 const pupil=4+sin(t*.93)*3+1.6*sin(t*3),rise=sin(t*2)*1.2
 c.translate(pupil,rise)
 disk(0,0,11.8,dark)
 disk(0,0,10.8,grad(-12,12,depth,crest,bio,edge))
 for(let j=0;j<22;j++){
  let a=j*TAU/22
  line([5*cos(a),5*sin(a),10*cos(a),10*sin(a)],alpha(bio,.25+.22*sin(j*29)),.7)
 }
 oval(0,0,2.6+1.6*pow(sin(t*1.7),4),10.6,depth,.06)
 oval(-4,-5,4.4,1.9,rim,-.57)
 disk(5,-2,1.25,rim);disk(-6,3,.82,edge)
 curve('M-25 -3 Q-6 -15 19 -5 Q-3 -10 -25 -3Z',alpha(rim,.53))
 c.restore()
}
// Tapered appendages are cubic curves with a moving tip and a delayed wave.
function tendril(a,b,d,e,width,t,accent=false,trace){
 const row=[],under=[],stripe=[],points=[]
 for(let j=0;j<=32;j++){
  const u=j/32,v=1-u
  const at=k=>a[k]*v**3+3*b[k]*v*v*u+3*d[k]*v*u*u+e[k]*u**3
  const drag=level().flying?walk*22*u*u:0
  points.push([at(0)+18*u*u*sin(6*u-t),
   at(1)+23*u*u*cos(5*u-t)+drag*sin(step-u*2)])
 }
 trace?.(points,width)
 for(let j=0;j<=32;j++){
  const v=1-j/32,[x,y]=points[j],left=points[max(0,j-1)],right=points[min(32,j+1)]
  const angle=atan2(right[1]-left[1],right[0]-left[0])
  let r=width*pow(v,.74)+.55,nx=r*sin(angle),ny=-r*cos(angle)
  row.push(x+nx,y+ny);under.unshift(x-nx,y-ny);stripe.push(x+nx*.6,y+ny*.6)
 }
 shape([...row,...under],accent?scaleMid:dark,depth,3)
 if(trace&&!trace.live)return
 line(row,accent?edge:crest,1.8);line(stripe,accent?bio:scaleMid,1.7)
 if(width>25){
  for(let j=7;j<31;j+=2){
   let k=j*2,h=64-k,s=.38+.25*sin(t*1.6+j*.32)
   let x=mix(row[k],under[h],s),y=mix(row[k+1],under[h+1],s)
   const r=width*.31*pow(1-j/32,.72),a=atan2(row[k+1]-under[h+1],row[k]-under[h])
   oval(x,y,r*1.1,r*.83,depth,a)
   oval(x,y,r*.94,r*.72,grad(y-r,y+r,bio,crest,scaleMid),a)
   oval(x,y,r*.55,r*.37,dark,a)
   disk(x,y-r*.39,r*.13,edge)
  }
 }
 if(accent)for(let i=12;i<52;i+=6)disk(stripe[i],stripe[i+1],(55-i)*width*.004,bio)
}
function talon(x,y,w,a){
 c.save();c.translate(x,y);c.rotate(a);c.scale(w,w)
 curve('M-17 -8 Q15 -20 21 -1 Q14 34 -16 58 Q-6 32 -17 -8',edge,depth,3)
 curve('M18 1 Q15 28 -14 56 Q1 27 -3 6Z',crest)
 curve('M-14 -3 Q-4 12 -13 43 L-6 -4Z',rim)
 c.restore()
}
function haunch(x,y,side,t,lift){
 c.save();c.translate(x,y);c.scale(side,1)
 c.rotate(.03*sin(t*2+side)+lift*.17)
 c.transform(1,0,(x-rig.x-side*133)/217,1-(rig.y+317)*.003,0,0)
 curve('M-84 -201 Q-23 -244 38 -185 Q77 -153 56 -107 L28 -70 Q22 -44 46 -27 L64 -13 -46 -9 Q-63 -43 -50 -87 Q-90 -140 -84 -201',dark,depth,6)
 curve('M-44 -92 Q-39 -153 48 -171 L72 -184 Q67 -104 24 -79 L-11 -84 -27 -47Z',scaleMid,depth,4)
 curve('M-37 -104 Q6 -163 66 -174 Q41 -143 40 -127 L20 -114 25 -133Z',crest)
 curve('M-39 -84 Q-15 -66 -8 -32 L-25 -27Z',depth)
 for(let i=0;i<3;i++)line([-19+i*14,-106,2+i*14,-123],bio,3)
 curve('M-56 -63 Q-9 -59 2 -81 L46 -72 Q69 -40 51 -14 L-56 -13Z',dark,depth,3)
 c.restore()
 c.save();c.translate(x,y);c.scale(side,1)
 curve('M-65 -20 L-51 -51 Q13 -86 61 -43 L85 -17 63 -3 -48 -3Z',scaleMid,depth,4)
 curve('M-64 -20 L-26 -45 9 -37 34 -44 59 -35 72 -7 -53 -6Z',dark)
 for(let j=0;j<3;j++)talon(-32+j*46,-22,.78,-.96)
 c.restore()
}
function forelimb(t,side,pose){
 const swing=lag=>walk*side*sin(step-lag)
 c.translate(174+6*inhale(t-.12),-84-7*inhale(t-.12))
 pose?.joint?.(c.getTransform())
 if(pose)c.rotate(pose.shoulder)
 c.rotate(.075*sin(t*1.7+side*2)-.08+.092*swing(.18))
 if(pose?.lower){c.save();c.globalAlpha=0}
 curve('M-62 -10 Q-11 -106 71 -72 Q117 -55 108 21 L95 90 18 133 -31 34Z',dark,depth,5)
 curve('M16 45 Q74 4 92 -25 Q79 43 42 78 L33 111Z',scaleMid)
 horn(28,-43,65,127,.16)
 horn(64,-8,58,100,.63)
 curve('M-82 -19 Q-61 -96 3 -121 L6 -94 Q50 -131 80 -126 L61 -91 Q121 -62 119 6 L74 -3 55 38 28 18 -12 62 -41 9Z',scaleMid,depth,5)
 curve('M-58 -50 Q-19 -103 68 -118 L45 -83 Q96 -66 115 -5 L68 -18 54 5 Q22 -15 2 1 L-12 33Z',crest)
 curve('M-65 -40 Q-8 -107 65 -115 L-17 -63 17 -71Z',edge)
 curve('M-20 -44 Q45 -87 84 -50 L34 -50 6 -40 30 -32 -5 -25Z',scaleMid)
 for(let j=0;j<5;j++)lightSpot(-15+j*19,-20-j*7+j*j*1.8,5.6-j*.63)
 if(pose?.upper)return
 if(pose?.lower)c.restore()
 c.translate(58,87);c.rotate(.17*sin(t*2+side)+.11+.1*swing(.56))
 pose?.joint?.(c.getTransform())
 if(pose)c.rotate(pose.elbow)
 curve('M-40 -24 Q-4 -51 60 -11 Q95 89 38 173 L-47 160 Q-71 127 -64 54Z',dark,depth,5)
 curve('M-52 12 C-36 -60 30 -36 71 -13 C106 8 61 136 39 165 Q-44 182 -57 137 Q-74 81 -52 12Z',grad(-18,179,crest,scaleMid,dark),depth,4)
 for(let j=0;j<4;j++){
  c.save();c.translate(-43+j*27,27-j*9);c.rotate(.14)
  curve('M0 0 C-14 53 19 75 16 122 Q26 92 4 43 Q0 15 15 -8Z',alpha(depth,.61))
  curve('M-1 -4 Q-12 62 16 88 Q-5 36 9 -9Z',alpha(edge,.42))
  lightSpot(4,12,4.7-j*.64)
  c.restore()
 }
 for(let j=0;j<3;j++)horn(54-j*3,23+j*50,28,78-j*6,.48+j*.06)
 c.translate(-3,172);c.rotate(-.08)
 pose?.joint?.(c.getTransform())
 if(pose)c.rotate(pose.wrist)
 curve('M-50 19 L-68 -6 -45 -38 Q-15 -57 43 -26 L53 12 26 34 -5 17Z',dark,depth,5)
 for(let i=0;i<4;i++){
  c.save();c.translate(-55+i*31,5+sin(i)*15);c.rotate(.65-i*.24+.12*sin(t*3+i))
  oval(0,0,16,28,depth)
  oval(0,0,13,22,scaleMid)
  talon(0,15,1-i*.04,.14)
  c.restore()
 }
}
function feeler(t,side,i,trace){
 const a=t*1.85+side*.51+i*1.28
 tendril([122,-60],[240,-260],[380,-70+100*sin(a)],[364-26*i+36*cos(a),-175+i*24+56*cos(a)],18-i*3,a,i===0,trace)
}
function riftHead(t,face){
 c.save();c.translate(44+9*sin(t),-184+sin(t*1.83)*7-6*inhale(t-.24));c.rotate(.085+.045*sin(t*1.9))
 // Crown, nape and swept-back spines
 for(let j=0;j<5;j++)horn(-111+j*23,-6-j*13,49+j*5,126-j*5,-1.77+j*.098)
 curve('M-151 61 Q-178 -29 -88 -92 Q-17 -137 81 -81 L162 -26 133 17 50 11 -49 92Z',dark,depth,5)
 curve('M-112 47 Q-50 -51 81 -64 L155 -26 121 18 49 11Z',scaleMid)
 const roar=pow(.5+.5*sin(t*2.46-2.2),3)+.45*(face?.flinch||0)
 c.save();c.translate(-25,23);c.rotate(.045+.28*roar)
 curve('M-31 -64 C-10 10 60 -95 146 -33 Q114 24 174 34 Q26 104 -31 -64Z',grad(-41,58,depth,'#280e37','#97384f','#f37376'),depth,3)
 curve('M4 4 Q36 -31 101 -18 Q69 32 134 38 C49 61 53 0 4 4Z','#4f1837')
 curve('M26 16 Q73 7 95 27 Q117 37 157 33 Q63 70 26 16Z','#da5267')
 curve('M74 19 Q119 39 144 34',null,'#ffb296',2.6)
 glow(58,3,69,'#fe3544',.55+.35*roar)
 for(let j=0;j<4;j++){
  curve('M-3 -33 Q4 3 12 46 Q9 5 1 -29Z',alpha('#ffd1cd',.48))
  c.translate(28,0)
 }
 c.translate(-112,0)
 curve('M0 2 Q71 68 179 28 L142 62 Q47 116 -11 60Z',scaleMid,depth,5)
 curve('M10 6 Q92 50 179 27 L143 53 Q82 76 19 46Z',crest)
 curve('M0 12 Q57 45 148 39 L88 57 38 49Z',depth)
 for(let i=1;i<=11;i++){
  let x=i*13,y=34-((i-7)**2)*.54
  shape([x,y+5,x+10,y+8,x+14,y-8-i%4*3],edge)
 }
 shape([141,37,171,-4,159,38],rim)
 c.restore()
 curve('M-68 -13 Q19 -57 159 -22 L104 2 157 9 82 18 Q16 19 -30 0 Q-23 44 -80 68Z',depth)
 for(let i=0;i<11;i++){
  let x=135-i*13,y=12-i*i*.24
  shape([x,y-3,x-12,y-5,x-11,y+13+i%3*4],edge)
 }
 shape([133,2,150,-2,127,42],rim)
 shape([58,7,73,9,59,37],rim)
 curve('M-147 40 Q-99 -22 -119 -76 L-199 -126 Q-88 -125 -40 -94 Q64 -134 114 -68 L165 -32 157 9 119 1 98 19 51 6 22 -8 -28 6 -49 43 -68 20 -109 79Z',scaleMid,depth,5)
 curve('M-175 -119 L-52 -88 Q64 -124 106 -65 L159 -33 140 -20 154 2 112 -11 72 1 19 -22 -46 -6 -97 35 -73 -33Z',crest)
 curve('M-159 -113 L-46 -85 Q32 -119 89 -79 L128 -49 91 -62 58 -72 -22 -73 -8 -61Z',edge)
 curve('M-98 50 Q-58 -26 43 -60 L129 -38 111 -16 97 -28 17 -15 -21 -5Z',dark)
 curve('M-99 26 Q-80 -67 68 -69 L11 -54 -44 -20Z',scaleMid)
 curve('M122 -27 L147 -32 140 -18Z',depth)
 curve('M-42 1 Q-25 17 17 5 L-28 31 -62 65Z',scaleMid,depth,3)
 for(let j=0;j<4;j++){
  c.save();c.translate(-86+j*15,-43-4*j);c.rotate(.28)
  curve('M0 0 Q-6 14 -18 29 Q-2 25 0 0Z',depth)
  curve('M0 0 Q-3 17 -18 29',null,bio,2)
  c.restore()
 }
 curve('M-75 -83 Q12 -106 101 -61 Q15 -86 -34 -71Z',alpha(rim,.47))
 eye(44,-32,.94,.27,t,1.17,face)
 eye(-23,-30,.5,.14,t,1,face)
 eye(-58,-17,.28,-.26,t,1,face)
 for(let j=0;j<5;j++)line([-101+j*8,-54+j*3,-81+j*8,-31+j*3],bio,2.6)
 horn(10,-76,40,98,-1.73,true)
 c.restore()
}
function torso(t,armor){
 const breath=inhale(t)
 c.save()
 c.translate(0,56);c.scale(1+.034*breath,1+.025*breath);c.translate(0,-56)
 ribs(t,armor)
 c.restore()
}
function inhale(t){
 return .5+.5*sin(t*(1.36+stage*.08)-.54)
}
function drawRib(q){
 curve('M-65 5 C-16 9 14 -30 35 -51 C50 -33 26 3 4 16 Q-29 22 -65 5Z',grad(-42,22,dark,depth,scaleMid),depth,2)
 curve('M-78 4 Q-14 -2 13 -44 C37 -86 56 -54 39 -29 Q9 13 -78 4Z',grad(-64,9,edge,crest,scaleMid,dark),depth,2)
 curve('M-61 4 C25 0 15 -61 44 -55 Q24 -46 15 -20 Q0 -2 -61 4Z',alpha(edge,.49))
 curve('M-67 7 Q6 11 31 -16 Q5 23 -67 7Z',alpha(bio,.69))
 for(let j=0;j<5;j++)oval(16+6*sin(j*.65)-j*5,-35+j*7,2,4,alpha(edge,.37),.53)
 lightSpot(29,-38,3.4+q*1.5)
}
function ribs(t,armor){
 c.save()
 let breath=1+.02*sin(t*2)
 c.scale(breath,1)
 const body=curve('M0 -216 C-108 -218 -241 -172 -216 -54 Q-192 35 -159 103 Q-121 184 0 195 Q126 185 160 95 C226 -10 256 -166 124 -188Z',grad(-211,186,scaleMid,dark,depth),depth,6)
 c.save();c.clip(body)
 oval(0,-7,157,182,grad(-160,163,depth,dark,scaleMid))
 oval(0,0,142,167,grad(-166,160,dark,depth,dark))
 glow(0,0,181,bio,.13)
 // Branching vessels appear through the dark translucent skin.
 both(side=>{
  for(let i=0;i<6;i++){
   let y=-111+i*47,x=20+sin(i*47+side)*22
   const points=[15,y,64+x*.42,y-18,86,y+1,112+x*.44,y-7,154,y-33]
   line(points,alpha(bio,.12),3)
   line([86,y+1,104,y+9,142,y+17],alpha(bio,.16),1)
   let u=(t*.65+i*.37)%1
   disk(mix(86,112+x*.44,u),mix(y+1,y-7,u),1.9,alpha(bio,sin(u*PI)*.83))
  }
 })
 for(let i=0;i<170;i++){
  let x=sin(i*74)*191,y=cos(i*2.17)*186
  disk(x,y,1+i%3,alpha(bio,.08+.066*sin(t+i)))
 }
 c.restore()
 both(side=>{
  const tide=sin(t*2.3+.6*side)
  for(let i=5;i>=0;i--){
   const q=sin(t*2.35-i*.52+side*.33)
   c.save();c.translate(158-i*i*2.16,-105+i*44+tide*4)
   c.rotate(-.14+i*.076+q*.09)
   c.scale(.91+.085*q,.89+.12*q)
   if(armor)armorRib(q,armor,(side>0?6:0)+i)
   else drawRib(q)
   c.restore()
  }
 })
 c.restore()
 // The brightest capillaries run into the organ silhouettes.
 for(let [x,y,kind,r] of level().organs){
  const {light}=specimens[kind]
  c.save();c.translate(x,y)
  for(let i=0;i<7;i++){
   c.save()
   c.rotate(i*.9+.21*sin(x+i))
   c.scale(.72+sin(i*1.7+y)*.33,.88+.16*cos(x+i))
   const beat=.5+.5*sin(t*4-i)
   curve('M0 -9 C-26 -60 30 -37 11 -85 Q2 -101 24 -114',null,alpha(light,.19+beat*.22),2.7)
   curve('M9 -54 Q24 -61 34 -56 T59 -73 M10 -87 Q-3 -84 -11 -99 M33 -57 Q30 -67 42 -70',null,alpha(light,.29),1.25)
   const u=(t*.65+i*.37)%1
   const xx=11-7*cos(u*6),yy=-103+u*64
   glow(xx,yy,13,light,sin(PI*u)*.84)
   disk(xx,yy,1.6,alpha(light,sin(u*PI)))
   c.restore()
  }
  c.restore()
 }
}
function alienLayer(layer){
 const g=layer.getContext('2d')
 g.setTransform(1.6,0,0,1.6,720,1128)
 return g
}
// Motion on contact is drawn separately from the captured carving surface.
const recoilLayer=surface(alien.width,alien.height)
function drawReaction(state){
 let l
 for(let i=cuts.length-1;i>=0;i--){
  if(cuts[i].rift&&sceneTime>=cuts[i].time+dash.hit){l=cuts[i];break}
 }
 const dt=l?sceneTime-l.time-dash.hit:-1
 if(!l&&mode==='focus'&&(counter||harvesting()||scanning())&&state){
  paintInjured(recoilLayer,state,false)
  c.drawImage(recoilLayer,-450,-705,900,735)
  return
 }
 if(!l||!(mode==='focus'||mode==='return'||mode==='barrage')){
  drawAlien()
  if(state&&mode==='focus')drawCradles(state,injuryTime)
  return
 }
 if(!reacting(state))return struckBody(alien,l)
 paintInjured(recoilLayer,state,false)
 // A short ink-dark exposure makes the white edge pop against the skin.
 // Only the reaction layer is tinted. The frozen texture stays untouched.
 if(dt<.095){
  const g=recoilLayer.getContext('2d')
  g.save()
  g.resetTransform()
  g.globalCompositeOperation='source-atop'
  g.fillStyle=alpha('#070418',.6*(1-smooth(dt/.095)))
  g.fillRect(0,0,recoilLayer.width,recoilLayer.height)
  g.restore()
 }
 struckBody(recoilLayer,l)
}
function paintAlien(t,walk,step){
 const old=c
 c=alienLayer(alien)
 c.clearRect(-450,-705,900,735)
 c.lineJoin='round';c.lineCap='round'
 ;[depth,dark,scaleMid,crest,edge,bio,fluid]=palettes[stage]
 const {flying}=level()
 const sway=flying?0:walk*sin(step)
 const drop=at=>{
  const u=max(0,step/TAU-at)
  return 19*sin(u*20)*Math.exp(-u*10)*walk
 }
 const float=stage===1?14*sin(t*2.1-.67):stage===3?-12*sin(t*3.6-.75):17*sin(t*1.39)
 const bob=flying?float+walk*(11-19*cos(step-.45)):6*sin(t*1.87)+(
    -11*sway*sway+drop(.465)+drop(.965))
 rig={x:9*sin(t*1.28)-sway*17,y:-317+bob,a:sin(t*1.35)*.034-sway*.057+(flying?walk*.053*sin(step-.18):0)}
 if(!flying){
  for(let s of [-1,1]){
   const foot=footfall(s,step/TAU)
   haunch(foot.x-offsetX,-5-foot.lift*60,s,t,foot.lift)
   if(fighting()&&mode==='live'){
    const i=goals().findIndex(g=>g.kind==='leg'&&g.side===s)
    const x=foot.x-offsetX,y=-5-foot.lift*60
    if(i>=0)bout.live[i]=markOnLimb('leg',[[x-12*s,y-166],[x,y-29]])
   }
  }
 }
 const trace=fighting()&&mode==='live'
 if(trace)bout.inverse=c.getTransform().inverse()
 c.translate(rig.x,rig.y);c.rotate(rig.a)
 for(const part of anatomy[stage])if(part.kind!=='leg')paintPart(t,part,trace?liveLimb(part):undefined)
 torso(t);heads[stage](t,trace?liveEye():undefined)
 dapple()
 c=old
}
function localPoint([x,y]){return [rig.x+x*cos(rig.a)-y*sin(rig.a),rig.y+x*sin(rig.a)+y*cos(rig.a)]}
function drawAlien(){c.drawImage(alien,-450,-705,900,735)}
// Motion stops at the same instant as the cutting mask is captured.
function organPulse(kind,t,i){
 if(kind==='heart')return .975+.085*pow(max(0,sin(t*7+i)),6)
 if(kind==='lung')return .97+.065*sin(t*2+i)
 return 1+.023*cos(t*4+i)
}
function drawOrgan(i,t,bodyTime=injuryTime){
 if(fighting())return
 const {center:[x,y],poly}=organForm(i,bodyTime)
 const bad=broken[i]
 let {tint,base,light}=specimen(i),[,,kind,r]=level().organs[i]
 r*=organPulse(kind,clock,i)
 if(bad){light='#ff2036';tint='#94113b';base='#450225'}
 let beat=pow(max(0,sin(t*7+i)),7)+.5*pow(max(0,sin(t*7+i-1.47)),10)
 glow(x,y,117*r,light,.64+.25*beat)
 shape(poly.flat(),base,depth,7)
 c.save();c.clip();c.translate(x,y);c.rotate(rig.a);c.scale(r,r)
 c.lineCap='round'
 rect(-44,-45,88,90,grad(-38,38,light,tint,base))
 glow(0,0,42,light,.6+beat*.4)
 if(kind==='heart'){
  curve('M-4 -43 Q-16 -8 13 -7 Q35 -2 3 41',null,base,6)
  curve('M-3 -37 Q-11 -14 9 -10 Q32 -4 3 35',null,light,2)
  curve('M14 -36 Q22 -21 9 -11 M-10 -15 Q-25 -16 -25 4 M13 -9 Q-11 5 -7 30 M-4 4 L-20 2 -26 -5 M-7 17 L-16 11 -18 5 M0 0 Q9 11 9 21',null,base,2.5)
  oval(-17,-6,6,9,'#fff1a9',.6)
  oval(20,3,5,9,'#ffcd69',.26)
 }else if(kind==='brain'){
  curve('M-35 -8 Q-9 -3 -16 -17 Q-25 -29 -10 -33 M-3 -35 Q7 -15 -4 -8 Q-17 9 -5 25 M-25 17 Q-31 1 -14 3 M36 4 Q18 -8 18 -23 M9 28 Q-1 4 12 4 Q21 2 11 -8 M30 9 L19 14',null,base,4)
  curve('M-28 -11 Q-18 -8 -21 -15 M3 -19 Q4 -12 -4 -5 M24 -19 Q22 -13 29 -7 M1 11 Q-2 14 1 16',null,'#ffc9f8',3.7)
 }else if(kind==='lung'){
  curve('M1 -44 L1 -14 Q-16 -6 -21 18 M1 -14 Q19 -3 22 16 M-11 -3 L-26 4 M-13 6 L-10 13 M14 1 L31 4 M19 6 L10 12',null,base,4)
  curve('M-1 -43 L-1 -16 Q-20 2 -20 13 M1 -16 L14 -4',null,'#ffc891',1.7)
  oval(-19,-11,10,4,'#ffe2cd',-.92)
 }else{
  const lobes=kind==='spindle'?[[-21,2,10],[-2,-3,11],[17,1,14]]:kind==='pearl'?[[0,0,21],[18,17,6],[-21,-14,5]]:[[9,-1,18],[-16,4,11],[-7,-16,6]]
  for(let [a,b,size] of lobes){
   disk(a,b,size,base);disk(a,b-2,size*.86,tint)
   glow(a-2,b-3,size,light,1)
   oval(a-size*.27,b-size*.51,size*.36,size*.17,rim,-.37)
   disk(a+size*.34,b-size*.36,1.7,'#fff5ba')
  }
 }
 glow(-4,-4,28+beat*10,'#fff8a1',.12+beat*.55)
 c.restore()
 shape(poly.flat(),null,bad?'#ff4755':'#fff5ac',2.3)
 if(bad)line([x-17,y-14,x+3,y-3,x-4,y+5,x+17,y+13],depth,5)
}

function bell(t,face){
 c.save();c.translate(0,-109+5*cos(t*2))
 c.scale(1+.084*sin(t*2.1),1-.082*sin(t*2.1))
 curve('M-277 23 C-260 -41 -204 -46 -159 -111 C-88 -230 61 -270 156 -130 Q184 -83 224 -67 Q278 -32 280 38 Q222 -31 169 60 Q102 -19 42 30 L0 6 -31 34 Q-99 -9 -171 54 Q-212 -26 -277 23Z',grad(-220,36,edge,crest,scaleMid,dark),depth,6)
 both(side=>{
  curve('M8 -211 Q139 -189 189 -76 Q211 -54 239 -45 Q191 -51 154 -85 Q128 -177 8 -211Z',edge)
  curve('M22 -198 Q116 -171 138 -62 Q124 -80 65 -97Z',alpha(edge,.48))
  curve('M20 -200 Q41 -133 50 -101 L11 -84Z',alpha(rim,.5))
  for(let j=0;j<3;j++){
   c.save();c.translate(j*43,-207+j*24);c.rotate(-.12-j*.21)
   curve('M1 -2 Q65 20 55 126 C47 168 10 93 5 57Z',grad(0,128,alpha(edge,.8),alpha(crest,.19),alpha(bio,.44)),alpha(edge,.34),1.7)
   for(let k=0;k<8;k++){
    let u=(k*.123+t*.25)%1
    oval(24+6*sin(u*6),12+u*95,2+k%3,5,alpha(rim,sin(PI*u)*.62))
   }
   c.restore()
  }
  curve('M178 -72 Q262 -42 270 13 Q224 -45 158 35 Q144 -21 66 -15Z',scaleMid,depth,3)
  for(let i=0;i<6;i++){
   let v=(i+1)/7
   lightSpot(111+v*125,-19-46*v*(1-v)-v*13,7-4*v)
  }
  for(let i=0;i<5;i++){
   let a=t*1.54+i*1.52+side
   let x=184+i*18
   tendril([x,6-i*4],[x+41,99],[x+87+38*sin(a),83],[x+107+41*cos(a),182+22*sin(a)],4.7,a,i%3===0)
  }
 })
 curve('M-145 -54 Q-72 -102 0 -101 Q84 -97 146 -54 Q88 15 0 26 Q-100 8 -145 -54',depth,crest,4)
 eye(0,-45,2.38,0,t,1.17,face)
 both(()=>{
  eye(111,-58,.5,-.46,t,1,face)
  for(let i=0;i<3;i++)talon(29+i*27,23-i*7,.6+i*.12,-.29)
 })
 c.restore()
}
function skirt(t,side,i,trace){
 const a=t*1.92+i*1.74+side*.57,x=37*i
 tendril([x,95],[x+119*cos(a),172],[x+5+58*sin(a),242],[x+47*cos(a),267+12*cos(a)],27-i*2,a,i===1||i===4,trace)
}
function seaArm(t,side,i,trace){
 c.rotate(.044*sin(t*1.7+side))
 const a=t*1.62+side
 if(i===0)tendril([122,18],[344,171],[361,-18],[355,-211+43*cos(a)],67,a,true,trace)
 else if(i===1)tendril([115,55],[287,30],[423,220],[292+50*sin(a),229],39,a+1,true,trace)
 else if(i===2)tendril([190,18],[320,16],[200,-230],[318+30*sin(a),-236],31,a+1,false,trace)
 else{
  const q=a+(i-2)*1.47
  tendril([151,35],[320,215],[382+27*sin(q),198],[278+75*sin(q),252+21*cos(q)],6,q,i===4,trace)
 }
}
function insectArm(t,side,joint){
 let a=t*1.8+side*2
 c.rotate(.08*sin(a)+.079*side*walk*sin(step-.31))
 joint?.(c.getTransform(),[160,-58])
 curve('M109 -92 Q247 -157 282 12 L299 105 251 132 Q207 12 146 18Z',dark,depth,5)
 curve('M144 -83 Q211 -117 257 -27 L248 -74 278 -26 251 44 213 -14 171 9Z',scaleMid,depth,5)
 curve('M144 -67 Q207 -110 252 -23 L191 -56Z',crest)
 c.translate(264,91);c.rotate(.11*sin(a+1))
 joint?.(c.getTransform(),[0,0])
 joint?.(c.getTransform(),[17,-296])
 curve('M-20 25 Q-48 -5 -13 -92 L36 -209 Q48 -136 84 -82 L45 5 Q23 52 -20 25Z',scaleMid,depth,5)
 curve('M-7 16 L47 -140 53 -82 19 -12Z',crest)
 curve('M37 -34 Q136 -206 -30 -379 Q49 -265 6 -216 L-1 -249 -2 -193 -25 -155 -18 -124 -45 -94Z',grad(-355,-66,edge,crest,scaleMid,dark),depth,4)
 curve('M23 -53 Q118 -223 -24 -375 Q83 -216 21 -111Z',edge)
 curve('M-30 -379 Q43 -274 12 -208 L-1 -238 -2 -192 -22 -156 -13 -125 24 -175 Q55 -272 -30 -379Z',bio)
 for(let i=0;i<4;i++)lightSpot(23-i*7,-155+i*20,5-i*.78)
}
function scarab(t,face){
 c.save();c.translate(5+8*sin(t),-174+4*cos(t));c.rotate(.07*sin(t*1.51))
 curve('M-118 -39 Q-140 -102 -49 -109 Q0 -130 57 -106 Q136 -98 123 -21 L58 37 0 68 -56 41Z',dark,depth,5)
 both(side=>{
  let q=sin(t*3.12+side)
  tendril([62,-64],[141,-122],[193,-168+32*q],[251+23*q,-92+32*sin(t*2+side)],9,t*3+side,true)
  curve('M22 3 C44 12 31 48 2 58 Q-11 23 22 3Z',grad(0,65,depth,'#6d304c',depth))
  for(let j=0;j<5;j++)oval(14+sin(j*.69)*12,14+j*7,4,2,bio,-.62)
  curve('M0 -44 Q33 -110 146 -122 L118 -69 161 -84 124 -39 Q119 -14 57 -5 L22 8Z',scaleMid,depth,4)
  curve('M21 -37 Q33 -106 134 -114 L81 -83 47 -25Z',crest)
  horn(48,-71,37,93,.48,true)
  eye(70,-43,1.23,-.55,t,1.23,face)
  c.rotate(-.38*pow(.5+.5*sin(4*t+side*.34),4)+.075+.29*(face?.guard||0))
  curve('M38 -15 C106 1 108 82 -12 69 Q45 61 28 49 L49 38 27 33 42 14 13 7Z',edge,depth,5)
  curve('M65 1 Q100 37 20 67 L56 44 48 30Z',scaleMid)
  for(let i=0;i<3;i++)lightSpot(105+i*12,-15-i*10,4)
 })
 curve('M-34 -64 Q-31 -118 0 -181 Q39 -93 38 -59 L0 36Z',scaleMid,depth,5)
 curve('M0 -174 L26 -66 0 15Z',crest)
 lightSpot(0,-56,12)
 c.restore()
}
function wingSpan(t,side){
 c.scale(.833+.149*sin(t*3.6+side*.1),1+.04*cos(t*3.6))
 c.rotate(.058*cos(t*3.6))
}
function mothWings(t,side,joint){
 wingSpan(t,side)
 joint?.(c.getTransform(),[98,-42])
 joint?.(c.getTransform(),[324,-184])
 curve('M34 -43 C130 -269 240 -300 414 -315 C348 -218 437 -176 379 -81 L399 -57 Q355 14 295 18 Q383 88 329 161 L348 214 Q296 233 268 174 Q267 223 280 272 Q152 191 67 22Z',dark,depth,6)
 curve('M70 -51 C149 -253 291 -293 404 -308 Q366 -239 387 -165 Q317 -90 217 -51 Q318 -113 346 -223 Q266 -106 154 -84Z',grad(-300,-60,edge,crest,scaleMid))
 curve('M123 -104 Q232 -256 375 -284 L259 -211 191 -130 203 -168Z',dark)
 curve('M82 -18 Q243 -27 366 -132 Q367 -50 333 -26 L281 -14 Q205 -35 173 64 Q259 89 259 215 Q186 137 82 -18Z',scaleMid)
 curve('M323 47 Q236 9 193 60 L272 68 326 163Z',crest)
 for(let i=0;i<9;i++){
  let u=i*.108
  oval(173+185*u,-178-101*u,9+4*u,15,edge,.63)
  lightSpot(278+56*u,131-79*u,3.2)
 }
 for(let j=0;j<8;j++){
  const u=j/7,beat=.5+.5*cos(t*3.6-u*6)
  c.beginPath();c.moveTo(130,-29)
  c.bezierCurveTo(224,-63+u*60,256+u*83,-81-u*51,380-17*sin(u*4),-80-u*197)
  c.strokeStyle=alpha(bio,.13+.6*beat);c.lineWidth=1.7;c.stroke()
  oval(294+40*u,60+u*101,9-4*u,13,alpha(edge,.6),.5)
 }
 for(let [x,y,r] of [[298,-113,43],[234,57,25]]){
  oval(x,y,r,r*1.55,edge,.6)
  oval(x,y,r-3,r*1.5,dark,.6)
  oval(x,y,r*.7,r*1.18,crest,.6)
  oval(x,y,r*.55,r*.97,depth,.6)
  oval(x,y,r*.27,r*.76,bio,.6)
  glow(x,y,r,bio,.52)
 }
}
function mothHead(t,face){
 c.save();c.translate(0,-152+7*sin(t*2))
 oval(0,-27,113,91,dark)
 both(side=>{
  c.save();c.rotate(.074*sin(t*2+side))
  curve('M17 -78 Q63 -158 183 -183 Q152 -163 148 -122 L134 -142 129 -112 112 -134 101 -99 86 -114 46 -58Z',crest,depth,4)
  curve('M47 -85 Q80 -144 171 -178 L99 -134Z',edge)
  c.restore()
  curve('M7 -64 Q59 -123 130 -60 Q113 51 60 37 L46 64 31 24Z',scaleMid,depth,4)
  oval(72,-26,39,58,depth,.66)
  c.save();c.translate(72,-26);c.rotate(.66)
  face?.trace?.(c.getTransform(),33,53,0)
  const wince=face?.eyes?.[face.index++]
  if(wince){
   glow(0,0,85,red,.8*wince)
   c.scale(1-.96*wince,1)
  }
  c.rotate(-.66);c.translate(-72,26)
  oval(72,-26,33,53,bio,.66)
  glow(72,-26,72,bio,.47)
  for(let j=0;j<21;j++){
   let v=j*2.4,r=7*sqrt(j)
   oval(72+(cos(v)-.6*sin(v))*r*.78,-26+sin(v)*r*1.17,4,6,crest,.57)
  }
  c.restore()
  tendril([19,16],[51,99],[123,13],[211+20*sin(t),28],9,t*2+side,true)
 })
 curve('M-42 -86 L0 -131 42 -86 0 42Z',crest,depth,4)
 curve('M-18 -73 L0 -128 17 -72 0 -14Z',edge)
 c.restore()
}
function deepHead(t,face){
 c.save();c.translate(8,-170+sin(t*1.7)*8)
 both(side=>{
  c.save();c.rotate(.09*sin(t+side)-.24*(face?.wince||0))
  curve('M21 -54 Q155 -15 284 -160 Q308 -62 167 5 L243 -16 Q198 69 99 37 L159 85 Q57 73 32 18Z',scaleMid,depth,4)
  curve('M85 -16 Q164 -38 277 -145 Q227 -57 157 -33 L239 -71 148 -16Z',crest)
  for(let j=0;j<4;j++)lightSpot(143+j*19,-23-j*9,6-j*.7)
  c.restore()
 })
 curve('M-132 -24 Q-87 -137 -15 -142 Q85 -151 133 -17 L79 23 0 46 -79 24Z',grad(-145,27,edge,crest,scaleMid,depth),depth,5)
 for(let i=-2;i<=2;i++)eye(i*42,-49+5*i*i,.51,sin(t)*.05*i,t,.79,face)
 both(side=>{
  horn(66,-69,38,91,.73)
  for(let j=0;j<3;j++){
   let v=t*2+j+side
   tendril([18+j*26,11],[58,133],[147,43],[161+22*cos(v),81+23*sin(v)],16,v,j===1)
  }
 })
 eye(0,-32,1.6,0,t,1,face)
 c.restore()
}
function duskHead(t,face){
 c.save();c.translate(0,-191+6*cos(t*1.7))
 both(side=>{
  for(let j=0;j<6;j++){
   c.save();c.translate(26,-16)
   c.rotate(.24+j*.27+.17*sin(t*2.44-j*.48)-.17*(face?.wince||0))
   c.scale(.92,1.19+.19*sin(t*2.2+side*.5+j*.41))
   curve('M-15 0 C-31 -56 -14 -105 0 -119 C16 -94 45 -41 8 -3Z',grad(-118,0,bio,crest,dark),depth,3)
   curve('M0 -115 Q-11 -38 3 -8',null,edge,1.8)
   for(let k=0;k<5;k++)oval(1,-91+k*13,3+k,2,alpha(depth,.58))
   c.restore()
  }
  curve('M3 -64 Q129 -63 168 -158 Q173 -61 90 -37 L167 -59 83 16 16 40Z',crest,depth,5)
  horn(39,-74,49,92,.21,true)
  curve('M9 -32 Q88 -58 133 -99 Q104 -29 51 9 L17 48Z',scaleMid,depth,4)
  curve('M0 -137 Q10 -67 80 -67 L86 -17 0 83Z',dark,depth,4)
  for(let j=0;j<3;j++)eye(50-j*9,-33+24*j,.59-j*.08,-.29,t,1.11,face)
  for(let j=0;j<3;j++)talon(50+j*21,9-j*13,.92-j*.13,.14)
 })
 curve('M0 -153 L26 -50 0 66 -26 -50Z',crest,depth,4)
 eye(0,-54,1.03,PI/2,t,1.13,face)
 c.restore()
}
// These are the same pieces in the live walk, the hit masks and the
// suspended pose. Order matters where the arms or wing lobes overlap.
const heads=[riftHead,bell,scarab,mothHead,deepHead,duskHead]
const anatomy=[
 {leg:1,feeler:3,arm:1},
 {frond:5,feeler:3},
 {leg:1,feeler:3,claw:1},
 {wing:1,frond:5},
 {tentacle:8,frond:5},
 {leg:1,feeler:3,arm:2}
].map(parts=>[-1,1].flatMap(side=>Object.entries(parts).flatMap(([kind,count])=>
 Array.from({length:count},(_,index)=>({kind,side,index,id:kind+':'+side+':'+index}))
)).sort((a,b)=>(b.kind==='leg')-(a.kind==='leg')))
function paintPart(t,{kind,side,index},pose){
 c.save();c.scale(side,1)
 switch(kind){
  case 'arm':
   if(stage===5){
    if(index===0){c.translate(41,5);c.rotate(-.49);c.scale(.91,.91)}
    else{c.translate(-19,65);c.scale(.94,.94);t+=2}
   }
   forelimb(t,side,pose)
   break
  case 'claw':insectArm(t,side,pose?.joint);break
  case 'wing':mothWings(t,side,pose?.joint);break
  case 'frond':
   if(stage===3)wingSpan(t,side)
   skirt(t,side,index,pose?.trace)
   break
  case 'feeler':feeler(t,side,index,pose?.trace);break
  case 'tentacle':seaArm(t,side,index,pose?.trace);break
 }
 c.restore()
}
// Tile the skin in body space. The alpha mask still comes from the original limbs.
let skinTile
function dapple(){
 if(!skinTile){
  const tile=surface(340,340),saved=c
  c=tile.getContext('2d')
  let state=32
  const roll=()=> (state=state*16807%2147483647)/2147483647
  for(let i=0;i<340;i++){
   const x=roll()*340,y=roll()*340,r=2+12*roll()**4
   for(let u of [x,x<17?x+340:x-340])for(let v of [y,y<17?y+340:y-340]){
    oval(u,v,r*.64,r,'#04021745',.5)
    oval(u-r*.24,v-r*.3,r*.46,r*.53,'#050c1c2e',.5)
    oval(u-r*.24,v+r*.65,r*.35,r*.14,'#b8f5ff63',.32)
   }
  }
  c=saved;skinTile=c.createPattern(tile,'repeat')
 }
 c.save();c.globalCompositeOperation='source-atop';c.globalAlpha=.57
 c.scale(.68,.68);rect(-800,-700,1600,1400,skinTile)
 c.restore()
}
// The rooftop is stationary in world space. Cancel the entrance translation
// until the supporting foot leaves the ground.
function footfall(side,elapsed){
 const u=clamp((elapsed-(side>0?.06:.56))/.43)
 return {x:side*133-108*(1-smooth(u)),lift:16*(u*(1-u))**2}
}
