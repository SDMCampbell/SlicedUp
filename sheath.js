// Contact time shared by the hand animation, sound, camera kick and pulse.
const clickAt=1.29, igniteAt=clickAt+.73
function cutawayFinish(){
 return mode==='return'&&cuts.at(-1).cutaway
}
function gapAt(u){
 const slide=smooth((u-.52)/.51)
 return (366-323*slide)*(1-smooth((u-clickAt+.064)/.064))
}
function sleeve(flip){
 const black='#080b19',edge='#4d5972'
 c.save();c.scale(flip,1)
 // Folded sleeve and the seam of the cuff.
 shape([130,-61,265,-175,450,-247,670,-318,606,-138,350,-17,216,25],black)
 shape([155,-71,305,-197,446,-229,517,-247,291,-132,199,-25],'#b61232')
 shape([163,-65,300,-200,498,-284,279,-165,211,-78],'#f9374e')
 shape([190,-16,316,-101,390,-115,308,-68,241,-17],'#272a47')
 line([144,-62,270,-167,367,-192],'#ff7e82',4)
 shape([136,-80,204,-120,280,-10,224,30],black,edge,3)
 line([192,-103,251,-4,219,11],'#a42640',8)
 glove()
 c.restore()
}
function glove(){
 const black='#080b19'
 // Segmented glove around the grip.
 shape([49,-10,59,-65,100,-94,143,-88,191,-61,224,-12,208,36,101,37],black,black,6)
 shape([68,-51,111,-87,161,-80,204,-37,126,-54],'#333c59')
 for(let j=3;j>=0;j--){
  c.save();c.translate(65+j*37,-5+j*3);c.rotate(.16-j*.055)
  let len=[45,54,49,37][j]
  shape([-18,-34,-5,-58,16,-53,24,-26,18,len-7,6,len,-16,len-4,-22,17],grad(-49,46,'#333e57','#151a32','#080b1a'),black,4)
  shape([-18,-22,-12,-44,9,-53,16,-34,12,-6,-9,1],'#36405e')
  line([-18,-12,-14,-40,5,-53],'#73839d',2)
  line([-18,13,3,9,17,1],black,5)
  line([-10,len-4,6,len,14,len-8],'#772539',2)
  c.restore()
 }
 shape([151,-73,123,-86,76,-77,34,-48,26,-25,45,-15,96,-37,127,-39],black,black,4)
 shape([140,-73,111,-81,77,-72,36,-44,64,-39,110,-57],'#3b465e')
 line([36,-44,78,-74,110,-82],'#8994ab',2)
}

// The hands, guard, scabbard and light all move on one axis in torso space.
function raiseSword(p,u){
 const t=u-clickAt
 // The rear knee settles first. Lift the mouth before swinging the tip down.
 const knee=smooth((u-.34)/.245)*(1-smooth((t-.36)/.30))
 const lift=smooth((u-.36)/.24)*(1-smooth((t-.37)/.29))
 const up=smooth((u-.395)/.30)*(1-smooth((t-.29)/.31))
 const slide=smooth((u-.71)/.395),lock=smooth((t+.064)/.064)
 const recoil=t<0?0:sin(34*t)*Math.exp(-10*t)
 p.y=mix(p.y,-37+2.2*lock+1.4*recoil,knee)
 p.low*=1-knee
 p.angle*=1-knee
 p.coil=knee*(.26+.45*slide)
 // Leave a few millimetres of light, then drive the hilt home in one motion.
 const reach=mix(belt.length*drawFraction,24,up)
 p.sheath=1-mix(reach,6.5,slide)*(1-lock)/belt.length
 p.seal={
  t,up,knee,floor:-p.y,
  x:mix(belt.x,15,up),
  y:mix(belt.y,-69-4*slide+2*lock+recoil-p.y,lift),
  a:mix(belt.angle,PI/2,up),
  // The scabbard turns towards the camera as the samurai faces us.
  length:mix(belt.length,66,lift)
 }
}
function sealPoint(p){
 const {x,y}=p.seal
 return [p.x+x*cos(p.angle)-y*sin(p.angle),p.y+x*sin(p.angle)+y*cos(p.angle)]
}
// Follow the landing, move in on the raised sword, then open the frame
// before the first cut lights up. Frame size comes from the shorter axis.
function frameSheath(u){
 const from=cam.departure,t=u-clickAt
 const land=smooth(u/.34),push=smooth((u-.31)/.62)
 const hold=smooth((u-.77)/.52),out=smooth((t-.12)/.51)
 // Leave room above the brim for the raised hilt and below the knee for its reflection.
 const near=min(viewW/268,viewH/218)/scale
 const zoom=pow(near/1.1*(.87+.13*hold),push)
 const forward=mix(from.z,1.1,land)*zoom,end=review?1.055:1.045
 const z=forward*pow(end/forward,out)
 const wide=compact()?66:195
 const x=mix(from.x,home()-wide,land),y=mix(from.y,-224,land)
 const dx=mix(x-home(),-21,push)
 const cx=home()+dx/zoom-14*push
 const cy=mix(y,-67,push)
 const r=mix(mix(from.r,.042,land),0,push)
 // Scale the pan with the widening field of view so the hands remain in frame.
 const pan=out*end/z
 frameShot(mix(cx,review?26:wide,pan),mix(cy,review?-303:-283,pan),z,mix(r,review?-.092:-.036,out))
}
// Keep the silhouette readable against a claw or an illuminated cut on narrow screens.
function shadeSeal(p){
 const [x,y]=sealPoint(p),{up,t}=p.seal
 const shadow=up*(1-smooth((t+.035)/.28))
 glow(x,y-16,208,'#07091b',shadow*.83,182)
 glow(x+22,y-29,88,'#8652a1',shadow*.32,69)
 if(t>0){
  const spill=1-smooth((t-.11)/.31)
  glow(x,-1,178,katana.light,spill,15)
  glow(x,y,245,katana.flare,spill*.84,143)
 }
}
// The chest turns towards the camera as the weight settles on the rear knee.
function sealCoat(p,x,y){
 c.save();c.globalAlpha*=p.seal.knee;c.translate(x,y)
 const shadow='#090a1f'
 shape([-24,10,-18,2,-2,-5,17,0,25,9,20,20,19,33,-9,38,-12,24,-23,21],
  grad(1,35,'#f62b41','#ab1533','#56102d'),shadow,2)
 shape([-14,0,1,-5,15,0,-1,24],shadow)
 shape([-16,2,-11,0,5,21,2,26],'#fb4350')
 shape([14,0,19,3,-6,36,-10,29],'#6b1131')
 line([15,1,0,20,-6,32],'#ff795e',1.6)
 line([-21,8,-15,3,-9,2],'#ff976c',1.5)
 shape([-16,22,-9,31,-13,33,-22,22],'#651131')
 c.restore()
}
function drawSeal(p,gap){
 const {x,y,a,t,up,length}=p.seal
 c.save();c.translate(x,y);c.rotate(a)
 // Foreshorten the sheath, keeping the mouth and both wrists on the same axis.
 katana.sheath(length)
 c.save();c.translate(-gap,0)
 katana.blade(gap)
 katana.hilt()
 c.save();c.translate(-3,1.3);c.scale(-.084,.098);glove();c.restore()
 c.restore()
 c.save();c.translate(2,1.3);c.scale(.094,.098);glove();c.restore()
 if(t<0){
  const shine=up*(.38+.62*smooth((t+.34)/.26))
  glow(-gap*.5,0,32,katana.glint,shine,7)
  star(-gap,-2,(3+6*shine)*up,rim,.16)
  const charge=smooth((t+.18)/.175)
  glow(-gap*.5,0,5,'#fffad1',charge,24)
  if(charge){
   for(let i=0;i<12;i++){
    const a=i*2.4,r=(23+17*cos(i*13))*(1-charge)+4
    line([r*cos(a),r*sin(a),(r+4)*cos(a),(r+4)*sin(a)],alpha('#fff6c3',.84*sin(PI*charge)),.9)
   }
   glow(0,0,4,katana.light,charge,52)
  }
 }else if(!p.seal.ink&&t<.56){
  c.rotate(-a-p.angle)
  sealBurst(t)
 }
 c.restore()
}
// The opening flash sits on the join between the guard and the mouth.
// Carry it out of the ink frames as a broad wave, then let the sparks coast.
function sealBurst(t){
 const v=max(0,t-2*sealBeat),hot=1-smooth((v-.027)/.125),power=1-smooth(v/.32)
 const front=ease(v/.215)
 c.save()
 c.globalCompositeOperation='lighter'
 glow(0,0,262,katana.flare,power*.88,133)
 glow(0,0,127,katana.light,hot*.85,98)
 for(let j=0;j<35;j++){
  const a=TAU*j/35+.18*sin(j*43)
  const radius=(56+42*(1+cos(j*9.8)))*(1+front*.99)
  const base=front*radius*.92,w=(j%5?2.3:6.2)*(1-.75*front)
  c.save();c.rotate(a)
  shape([base,-w,radius,0,base,w],alpha(j%4?katana.light:'#ffffdb',hot*(j%3?.62:.92)))
  c.restore()
 }
 // The blast crosses the screen along the horizontal plane of the guard.
 const extent=268+238*front
 glow(0,0,extent,katana.light,power,6+hot*13)
 shape([-extent,0,-16,-2*power,0,-7*hot,19,-2*power,extent,0,23,2*power,0,6*hot,-16,2*power],alpha('#fffbd8',power))
 glow(0,0,66+hot*30,'#fff0b5',hot)
 star(0,0,142*hot+36*power,rim,.11)
 star(0,0,105*hot+26*power,katana.light,1.48)
 const wave=29+152*front
 if(hot){
  ring(0,0,wave,alpha('#ffe7ab',hot*.77),1.2+hot)
  ring(0,0,wave*1.08,alpha(katana.flare,hot*.67),.8)
 }
 for(let j=0;j<57;j++){
  const a=j*2.4,life=clamp((v+.02)/(.175+.05*(j%7)))
  if(life===1)continue
  const r=(89+85*(1+sin(j*19)))*(1-(1-life)**2)
  const tail=r-(4+14*hot)*(1-life),dx=cos(a),dy=sin(a),fall=life*life*48
  line([dx*tail,dy*tail+fall,dx*r,dy*r+fall],alpha(j%3?katana.light:'#fffde0',1-life),.75+.85*(1-life))
  if(j%6===0)star(dx*r,dy*r+fall,6*(1-life),rim,a)
 }
 c.restore()
}
// Two held drawings on the film clock. At 60 Hz each lasts three frames.
// Keep the physics clock and the release of the cuts running underneath.
const sealBeat=.05
function sealImpactBeat(){
 if(mode!=='return'||hero.sheath!==1||!hero.seal)return 0
 const t=hero.seal.t
 return t<0||t>=2*sealBeat?0:t<sealBeat?1:2
}
let sealMask,sealTake
function drawSealImpact(beat){
 const black='#090814',paper='#fff0d6',crimson='#ec1239',light=beat===2
 const pose=landPose(clickAt),time=sceneTime-hero.seal.t
 const [x,y]=sealPoint(pose)
 // Ink the actual contact pose once, including the scarf, hands and guard.
 if(!sealMask)sealMask=surface(1024,896)
 if(sealTake!==cam.departure){
  const saved=c
  c=sealMask.getContext('2d')
  c.clearRect(0,0,sealMask.width,sealMask.height)
  c.save();c.setTransform(4,0,0,4,352,568)
  pose.seal.ink=true
  fighter({...pose,x:0,y:0},time)
  c.restore()
  c=saved
  sealTake=cam.departure
 }
 c.save()
 c.translate(offsetX,0)
 const reach=hypot(viewW,viewH)/(scale*cam.z)*1.5
 rect(x-reach,y-reach,reach*2,reach*2,light?paper:black)
 if(light){
  disk(x-11,y+1,79,crimson)
  // Dry brush streaks on the roof flow back towards the point of contact.
  for(let i=0;i<25;i++){
   const d=x+sin(i*67)*193,h=i*i*.27
   shape([d-170,h,d+97,h-.6,d+123,h+1,d-16,h+2+i%6],i%7?black:crimson)
  }
 }
 c.save();c.translate(x,y)
 for(let i=0;i<62;i++){
  const a=TAU*i/62+.045*sin(i*24)
  const inner=(light?126:91)+sin(i*13)*34
  const thickness=reach*(i%6?.007:.032)
  c.save();c.rotate(a)
  shape([inner,0,reach,-thickness,reach,thickness*.65],light&&i%5?black:crimson)
  if(light&&i%3)disk(inner-5,1,i%4*.55,black)
  c.restore()
 }
 c.restore()
 function printPose(color,dx,dy){
  const g=sealMask.getContext('2d')
  g.save();g.globalCompositeOperation='source-in';g.fillStyle=color
  g.fillRect(0,0,sealMask.width,sealMask.height);g.restore()
  c.drawImage(sealMask,pose.x-88+dx,pose.y-142+dy,256,224)
 }
 printPose(light?paper:crimson,-2,-1.6)
 printPose(black,0,0)
 // Keep the eye under the brim as a second point of light.
 const {sx,sy}=joints(pose,time)
 c.save();c.translate(pose.x,pose.y);c.rotate(pose.angle)
 c.translate(sx-12,sy-13)
 if(!light)shape([-50,10,0,-1,8,-1,0,1],crimson)
 shape([-6,.5,6,-3,1,1,-4,1.5],rim)
 c.restore()
 c.translate(x,y)
 c.rotate(pose.angle+pose.seal.a)
 line([-37,-3.5,-4,-3.5,-4,-9,0,-9,0,9],paper,1.1)
 line([0,-4,pose.seal.length,-4],light?crimson:paper,.8)
 c.rotate(-PI/2)
 if(light){
  ring(0,0,31,paper,.8)
  for(let i=0;i<19;i++){
   c.save();c.rotate(i*2.4)
   const r=20+i%7*4
   shape([r,0,r+7+i%4*6,-.74,r+4,1.25],i%4?paper:black)
   c.restore()
  }
 }
 const width=light?3.4:.65
 shape([-reach,0,0,-width,reach,0,0,width],light?black:crimson)
 shape([-reach,0,0,-width*.45,reach,0,0,width*.45],rim)
 const radius=light?66:29
 glow(0,0,radius*1.5,light?'#ff9928':'#fa3122',.89)
 for(let i=0;i<13;i++){
  const a=i*2.4,r=radius*(1+.32*cos(i*35))
  c.save();c.rotate(a)
  shape([0,-2,r,0,0,2],i%3?paper:rim)
  c.restore()
 }
 star(0,0,radius*1.36,rim,.12)
 star(0,0,radius*1.07,rim,1.46)
 disk(0,0,light?12:5,rim)
 shape([0,-reach,-1.1,0,0,reach,1.1,0],rim)
 c.restore()
}
function closeUp(u){
 if(u<.425||u>1.87)return
 let t=u-clickAt,d=gapAt(u),q=smooth((u-.425)/.115)*(1-smooth((u-1.67)/.2))
 const w=canvas.width,h=canvas.height,s=min(w/980,h/535)
 const kick=t<0?0:Math.exp(-t*14)
 c.save()
 rect(0,0,w,h,alpha('#040611',q*.9))
 c.translate(w*.5,h*.5)
 c.scale(s,s)
 // A diagonal wipe into the close shot, separated from the frozen wide shot.
 c.rotate(-.035)
 let span=w/s,band=min(204,h/s*.36)*q
 rect(-span,-band,2*span,band*2,grad(-band,band,'#07091c','#28283f','#090a18'))
 line([-span,-band,span,-band],'#8c1e38',2)
 line([-span,band,span,band],'#ff3756',1.8)
 c.beginPath();c.rect(-span,-band,2*span,2*band);c.clip()
 c.translate(13*kick*cos(t*109),-6*kick*sin(t*91))
 c.rotate(-.149+.018*u)
 let z=.92+.13*smooth((u-.44)/.83)+.095*kick
 c.scale(z,z)
 glow(0,-75,587,'#6378ab',.48,338)
 seed=186
 for(let i=0;i<47;i++){
  let x=rng()*1650-825-u*45,y=rng()*532-266
  line([x,y,x+rng()*143,y],alpha('#aabbfc',rng()*.16),1.5)
 }
 // Red coat, belt and motion lines behind the hands.
 shape([-598,-380,292,-333,57,-6,134,350,-274,229],'#170f23')
 shape([-291,-313,107,-319,-79,-84,-209,-12,-135,-139],'#640f26')
 shape([65,-277,221,-289,28,-3,-106,88],'#a81732')
 shape([-427,166,-47,68,270,81,416,216,-36,322],'#6a1028')
 shape([-207,102,-47,105,207,211,32,151,66,189],'#bd1632')
 shape([-384,127,-291,28,267,-17,222,71],'#060818')
 c.translate(d*.44,0)
 // Keep both fittings on opposite sides of the original gap. This lens
 // shows 6 screen units of steel for every unit visible in the world.
 c.save();c.translate(-d,0)
 c.save();c.scale(6,5.4);katana.blade(d/6);c.restore()
 if(d>0){
  c.save();c.beginPath();c.rect(0,-16,d,32);c.clip()
  const gleam=d*(1-smooth((u-.54)/.52))
  shape([gleam-34,16,gleam-14,-16,gleam+29,-16,gleam+5,16],alpha(katana.glint,.63))
  c.restore()
 }
 c.save();c.scale(10.5,7.35);katana.hilt();c.restore()
 c.translate(-24,0);sleeve(-1);c.restore()
 c.save();c.scale(8.5,5.7);katana.sheath();c.restore()
 sleeve(1)
 if(t<0){
  glow(-d,-14,64,katana.glint,.8,18)
  star(-d,-14,17+18*smooth((u-.91)/.2),rim,.07)
 }else{
  const accent=1-smooth((t-.046)/.116)
  rect(-1300,-520,2600,1040,alpha('#090315',accent*.87))
  ring(0,0,13+ease(t/.19)*124,alpha('#ffe5b7',accent),3)
  ring(0,0,31+ease(t/.22)*165,alpha(katana.flare,accent),1.3)
  const power=1-smooth(t/.39)
  if(t<.036)rect(-1300,-500,2600,1000,'#fff5d24d')
  glow(0,0,318,katana.flare,power)
  glow(0,0,970,katana.light,power,16)
  star(0,0,201*power,rim,.12)
  ring(0,0,16+540*ease(t/.52),alpha(katana.light,power),1+6*power)
  for(let i=0;i<61;i++){
   let a=rng()*TAU,r=(100+470*rng())*ease(t/.5),k=6+55*rng()*power
   let x=cos(a)*r,y=sin(a)*r+420*t*t
   line([x,y,x+cos(a)*k,y+sin(a)*k],alpha(i%2?katana.light:'#fff7da',power),1+rng()*2)
  }
 }
 c.restore()
}
