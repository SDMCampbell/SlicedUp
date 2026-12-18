// World units are CSS pixels at 1600 x 900. The wet roof is y = 0.
const $=s=>document.querySelector(s),canvas=$('canvas'),screen2d=canvas.getContext('2d',{alpha:false})
const {sin,cos,atan2,hypot,PI,abs,min,max,sqrt,pow,floor,round,random}=Math,TAU=2*PI
const clamp=(x,a=0,b=1)=>min(b,max(a,x)), mix=(a,b,t)=>a+(b-a)*t, ease=t=>1-(1-clamp(t))**3
const smooth=t=>(t=clamp(t),t*t*(3-2*t)), alpha=(color,a)=>color+round(clamp(a)*255).toString(16).padStart(2,'0')
const pad=n=>String(n).padStart(2,'0')
let c=screen2d,seed=555,viewW,viewH,ratio,scale,roof,world,sky,city,haze,shade
function rng(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function surface(w,h){let s=document.createElement('canvas');s.width=Math.ceil(w);s.height=Math.ceil(h);return s}
function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
function path(p){c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])}
function shape(p,col,edge,w=1){path(p);c.closePath();if(col){c.fillStyle=col;c.fill()}if(edge){c.lineWidth=w;c.strokeStyle=edge;c.stroke()}}
function line(p,col,w=1){path(p);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
function disk(x,y,r,col){c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=col;c.fill()}
function ring(x,y,r,col,w=1,a=0,b=TAU){c.beginPath();c.arc(x,y,r,a,b);c.lineWidth=w;c.strokeStyle=col;c.stroke()}
function grad(a,b,...colors){let g=c.createLinearGradient(0,a,0,b);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
const lights=new Map()
function glow(x,y,r,col,f=1,ry=r){
 if(!lights.has(col)){
  let s=surface(192,192),g=s.getContext('2d'),p=g.createRadialGradient(96,96,0,96,96,96)
  ;[1,.53,.22,.092,.031,0].forEach((v,i)=>p.addColorStop(i/5,alpha(col,v)))
  g.fillStyle=p;g.fillRect(0,0,192,192);lights.set(col,s)
 }
 let old=c.globalAlpha;c.globalAlpha=old*clamp(f);c.drawImage(lights.get(col),x-r,y-ry,2*r,2*ry);c.globalAlpha=old
}
function star(x,y,r,col='#ffffff',angle=0){
 c.save();c.translate(x,y);c.rotate(angle)
 for(let i=0;i<2;i++){shape([-r,0,-r*.08,-r*.035,0,-r*.08,r*.08,-r*.035,r,0,0,r*.07],col);c.rotate(PI/2);r*=.65}
 c.restore()
}
function label(s,x,y,size,col,align='left',font='bold'){
 c.font=font+' '+size+'px Bahnschrift, Arial';c.textAlign=align;c.fillStyle=col;c.fillText(s,x,y)
}
function surroundings(){
 const saved=c
 seed=4764
 sky=surface(3000,1200);c=sky.getContext('2d');c.translate(1500,1200)
 rect(-1500,-1200,3000,1200,grad(-900,0,'#030614','#10162f','#242d54','#715378','#df7e8e'))
 glow(388,-452,596,'#698aff',.5)
 for(let i=0;i<1700;i++)disk(rng()*3000-1500,-rng()*1000,rng()*1.3,alpha('#fff9f1',rng()*.64))
 for(let i=0;i<290;i++)glow(rng()*3000-1500,-rng()*540,150+rng()*400,i%2?'#34335c':'#ef81a7',.08,30+rng()*90)
 // Lunar halo and irregular bands of cloud.
 c.save();c.translate(380,-452)
 glow(0,0,376,'#a2d6ff',.6);glow(0,0,214,'#c0e7ff',.95)
 disk(0,0,151,grad(-150,155,'#f5faff','#ccdbef','#95a6d9'))
 c.save();c.clip()
 for(let i=0;i<95;i++){
  let x=rng()*300-150,y=rng()*300-135,r=rng()*26
  for(let j=0;j<20;j++)disk(x+r*(rng()-.5)*2,y+r*(rng()-.5)*2,rng()*r,'#5766a507')
 }
 rect(-155,-155,310,310,grad(-155,155,'#ffffff33','#8996db00','#655e9c91'))
 c.restore();ring(0,0,151,'#dce8ff',1.4);c.restore()
 for(let i=0;i<68;i++){
  let x=rng()*2000-1000,y=-170-rng()*380,r=40+rng()*240
  shape([x-r,y+2,x-r*.55,y,x-r*.38,y-4,x-r*.15,y-5,x-r*.08,y-10,x+r*.25,y-6,x+r,y-3,x+r*.44,y+2],alpha('#504b78',.05+rng()*.18))
 }
 city=[]
 for(let j=0;j<3;j++){
  let layer=surface(3000,760);city.push(layer);c=layer.getContext('2d');c.translate(1500,760)
  for(let x=-1500;x<1500;){
   let w=floor(23+rng()*52+j*18),y=-floor(65+rng()*192+109*(1-j*.46)+60*cos(x/137+2*j))
   if(abs(x-380)<170)y=max(y,-290)
   if(j===2&&abs(x)>530&&rng()>.4)y-=170
   let base=['#4a4670','#282949','#131931'][j],side=['#5b537d','#34385a','#202643'][j]
   rect(x,y,w,-y,base);rect(x,y,w*.22,-y,side)
   rect(x+w*.23,y-9,w*.54,10,base);rect(x+w*.4,y-15,w*.22,7,base)
   if(rng()<.48){
    let h=rng()*77+20
    rect(x+w*.4,y-h,2,h,base);rect(x+w*.4+5,y-h*.7,1,h*.7,base)
    disk(x+w*.4,y-h,2,'#ff728b');glow(x+w*.4,y-h,16,'#ff184a',.98)
   }
   let section=rng(),a=5+j*3,b=7+j*4
   for(let v=y+7;v<-5;v+=b){
    for(let u=x+4;u<x+w-a;u+=a){
     if(rng()>.38)continue
     let col=rng()>.55?'#ffbd95':rng()>.3?'#8ebeff':'#fff5fc'
     rect(u,v,section>.68?a-1:floor(a*.46),section<.35?b*.51:2,alpha(col,rng()*(.3+.12*j)))
    }
   }
   if(j&&rng()>.77){
    let col=rng()>.54?'#ff486c':'#5eacff'
    rect(x+5,y+6,3,-y*.55,col);glow(x+6,y-y*.27,19,col,.35,-y*.46)
   }
   x+=w+rng()*9
  }
  rect(-1500,-480,3000,480,grad(-480,0,'#413b6000','#69568410',j<2?'#b7779899':'#201f3b66'))
 }
 haze=surface(3000,740);c=haze.getContext('2d');c.translate(1500,740)
 // Closest silhouettes, neon and rooftop utility lines
 for(let side of [-1,1]){
  c.save();c.scale(side,1)
  let k='#0b1024'
  rect(607,-305,358,305,k);rect(668,-369,195,70,k)
  for(let i=0;i<9;i++){
   let y=-297-i*10
   rect(648,y,135,3,k)
  }
  for(let i=0;i<5;i++)rect(620,-284+i*22,114,5,'#313559')
  for(let i=0;i<10;i++)rect(615+i*16,-311,3,-36,k)
  rect(710,-526,8,256,k);rect(669,-478,102,5,k);rect(687,-465,57,4,k)
  for(let i=0;i<4;i++){
   c.beginPath();c.moveTo(673+i*18,-476);c.quadraticCurveTo(528,-250+i*10,145,-169+i*12);c.strokeStyle=alpha(k,.7);c.lineWidth=i===2?3:1.4;c.stroke()
  }
  rect(716,-494,5,10,'#ff596a');glow(717,-488,27,'#ff1734')
  c.restore()
 }
 for(let x=-1500;x<1500;x+=91){
  rect(x,-58,3,58,'#0a1021')
  rect(x,-59,91,3,'#11162d');rect(x,-33,91,2,'#11162d')
 }
 rect(-1500,-112,3000,115,grad(-112,0,'#11142900','#0b1024d9'))
 rect(-1500,-8,3000,8,'#0a1021')
 for(let i=0;i<80;i++)glow(rng()*3000-1500,-rng()*40,160+rng()*140,'#a098ce',.15,40+rng()*90)
 for(let x=-1420;x<1500;x+=290){
  rect(x,-13,33,6,'#e83154');rect(x+2,-13,28,2,'#ffbdba');glow(x+16,-10,65,'#ff143b',.74,36)
 }
 c=saved
}
function resize(){
 viewW=innerWidth;viewH=innerHeight
 ratio=min(2,devicePixelRatio,Math.sqrt(2900000/(viewW*viewH)))
 canvas.width=round(viewW*ratio);canvas.height=round(viewH*ratio)
 scale=min(viewW/(compact()?1000:1470),viewH/900)
 roof=viewH*.5+scale*278
 if(viewW/viewH>1.95)scale=min(viewW/2000,viewH/820)
 // The oversized offscreen frame provides room for camera roll and reflections.
 world=surface(canvas.width*1.18,canvas.height*1.25)
 let g=screen2d.createRadialGradient(canvas.width*.5,canvas.height*.47,canvas.height*.25,canvas.width*.5,canvas.height*.48,hypot(canvas.width,canvas.height)*.55)
 g.addColorStop(0,'#03041400');g.addColorStop(.68,'#0205133b');g.addColorStop(1,'#010312be');shade=g
}
const ink='#11182c',rim='#ffffff',red='#fd3048',cyan='#50faff'
// The dash crescent stays independent of the held prop, even during a flip.
function fighter(p,t,ghost=false){
 let {x,y,angle=0,face=1,low=0,air=0,roll=0,guard=0}=p
 c.save();c.translate(x,y);c.rotate(roll);c.scale(face,1);c.rotate(angle)
 let k=ghost?'#bc1738':'#090d20',r=ghost?'#ff5062':'#e8193b',hi=ghost?'#ff9199':'#ff5261'
 const coil=p.coil||0,side=p.side??1
 const {sx:shoulder,sy,twist,handX,handY,backX,backY,blade,gap,width}=joints(p,t)
 if(!ghost){
  if(!p.seal?.ink)glow(4,1,113,'#ec1e4b',.31,88)
  for(let j=0;j<2;j++){
   let end=(59+12*j+13*sin(4*t+j))*(.39+.61*side)
   let lift=7*sin(6*t+j)+14*air+12*coil+18*(p.swing||0)+22*(1-side)
   shape([-7,-14,24,-11,end*.8,10-lift,end+15,14-lift,end-4,21-lift,end+8,28-lift,34,24-lift*.44,8,18],j?'#a3092a':'#4f0b29','#0b081a',2)
   line([14,8,end*.68,20-lift*.67,end+7,25-lift],j?'#ffb579':'#fa2942',1.45)
  }
 }
 scarf(p,t,shoulder,sy,ghost)
 boots(p,t,ghost)
 if(!p.seal){
  sleevePose(shoulder+7+8*twist,sy+7-6*twist,backX,backY,true,ghost)
  c.save();c.scale(width,1);c.translate(belt.x,belt.y);c.rotate(belt.angle)
  rect(0,-4.5,belt.length,9,k)
  rect(24,-4,belt.length-24,1.6,'#848da1')
  rect(belt.length-3,-4.5,4,9,'#f4c783')
  c.restore()
 }
 shape([shoulder-12,sy,shoulder+13+8*twist,sy-3-6*twist,22,-8,(39+12*air)*side,12,30,12,37,23,6,12,-18,19,-13,-5],r,k,2)
 shape([shoulder-12,sy,shoulder-1,sy+5,3,1,-15,6],k);line([shoulder+10+8*twist,sy-6*twist,16,-11],hi,3)
 if(!ghost){
  line([shoulder+5,sy+8,6+twist*6,-14,13,-11],'#9c1236',3.2)
  line([shoulder+12,sy+7-5*twist,10,-15],'#ff826e',1.35)
 }
 if(p.seal)sealCoat(p,shoulder,sy)
 line([-15,0,19,-6],k,8);line([-13,-2,15,-7],'#f38b80',1.5)
 let hx=shoulder-3*side,hy=sy-17
 c.save()
 const bow=p.seal?p.seal.knee*(.13+.1*smooth((p.seal.t+.1)/.1)-.12*smooth((p.seal.t-.05)/.27)):0
 c.translate(hx,hy);c.rotate(-angle*.74+.11*coil-.12*(p.swing||0)-bow)
 c.translate(-hx,-hy)
 if(coil&&!p.seal?.ink){
  c.save();c.translate(hx,hy)
  glow(0,3,80,'#ff0f35',coil*.7,7)
  line([-57,5,-6,2,24,2],alpha('#ff3f52',coil*.85),1.4)
  c.restore()
 }
 disk(hx,hy,14,k);line([hx-5-9*side,hy+3,hx+5-10*side,hy+2],rim,2.5);if(!ghost)glow(hx-11*side,hy+3,20,red,.64,3)
 if(p.grip||p.seal){
  shape([hx-14,hy+1,hx-4,hy+1,hx+4,hy-1,hx-4,hy+4],rim)
  line([hx-14,hy+5,hx-6,hy+7,hx+7,hy+4],'#bd2e45',1.3)
  glow(hx-10,hy+3,27,'#ff2433',.65,2)
 }
 c.save();c.translate(hx,hy)
 c.rotate(.055*sin(t*3)+air*.084*sin((p.pass||0)*PI*2))
 c.translate(-hx,-hy)
 shape([hx-36,hy-1,hx-4,hy-21,hx+38,hy-5,hx+23,hy+1,hx-8,hy-2],k)
 line([hx-36,hy-1,hx-4,hy-21,hx+38,hy-5],'#a3b4d3',1.5)
 line([hx-34,hy-1,hx+34,hy-5],hi,2)
 if(p.grip||p.seal)hatDetail(hx,hy)
 c.restore()
 line([hx-11,hy+14,hx+15,hy+9],r,8)
 if(!ghost){
  line([hx-3,hy+9,hx+7,hy+5],r,4)
  line([hx-8,hy+11,hx+13,hy+7],'#ff9a76',1.7)
 }
 c.restore()
 if(!ghost){
  const pin=shoulder*.4+9*side,py=sy*.43
  line([shoulder+8,sy+1,pin,py,17*side,-5],'#ffc393',1.6)
  disk(pin,py,4.6,k);ring(pin,py,3.6,'#ffc587',1.2)
  line([pin-2,py+2,pin+2,py-2],rim,1.2)
 }
 // Keep the short glint readable when the elbow crosses the waist.
 if(p.seal){
  // Project the forward elbow across the chest while the other hand
  // braces the scabbard. Both wrists stay anchored to the shared axis.
  const {up,knee}=p.seal
  const brace=[mix(shoulder+27,35,knee),mix(sy+21,-7,knee)]
  const lead=[mix(shoulder-7,-26,knee),mix(sy+27,handY*.5+9,up)]
  sleevePose(shoulder+16,sy+5,backX,backY,true,false,-1,brace)
  sleevePose(shoulder-4-10*knee,sy+6,handX,handY,false,false,-1,lead)
  drawSeal(p,gap)
  c.restore()
  return
 }
 sleevePose(shoulder-4,sy+6,handX,handY,false,ghost,1.8*guard-1)
 c.save();c.scale(width,1);c.translate(belt.x,belt.y);c.rotate(belt.angle)
 rect(0,-5,17,10,k)
 rect(0,-5,3,10,'#d2985d')
 c.restore()
 // Anchor the art to the leading glove, including the on-edge turn.
 c.save();c.translate(handX,handY);c.scale(width,1);c.rotate(blade);c.translate(11,0)
 if(p.grip)closeSteel(p)
 else if(gap>0){
  const tip=guard*7
  shape([0,-2.6,gap*.7,-2.6,gap,-2.6-tip,gap-tip,2.6-tip*.4,gap*.7,2.6,0,2.6],ghost?'#ff6175':'#a9c4e4')
  line([0,-1.7,gap*.7,-1.7,gap,-1.7-tip],rim,1.7)
  if(!ghost){
   glow(gap*.5,0,gap+5,'#b6edff',.4,6)
   if(guard>.7)star(gap-4,-tip,17*smooth((guard-.7)/.3),rim,.13)
  }
 }
 rect(-37,-3.5,36,7,k)
 for(let j=0;j<5;j++)line([-35+j*6,2,-31+j*6,-3],hi,2)
 rect(-4,-10,4,20,'#ffce89')
 c.restore()
 if(guard>0){
  const size=smooth(guard)*6.6
  disk(backX,backY,size,k)
  disk(backX-1,backY-size*.39,size*.43,'#565575')
 }
 disk(handX,handY,5.7,k)
 c.restore()
}
