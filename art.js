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
const enamel=()=>['#e7effc','#f1ddc2','#c4d4eb','#d9cced','#e9adb2','#909cbd'][stage]
const ink='#11182c',joint='#28324c',white='#e7effc',rim='#ffffff',shadow='#7786a8',red='#fd3048',cyan='#50faff'
function plate(x,y,w,h,bevel=9,color=white,side=shadow,depth=7){
 if(color===white)color=enamel()
 let b=min(bevel,w*.38,h*.32)
 let p=[x,y+b,x+b,y,x+w-b,y,x+w,y+b,x+w,y+h-b,x+w-b,y+h,x+b,y+h,x,y+h-b]
 shape(p,side,ink,2)
 shape([x,y+b,x+b,y,x+w-b,y,x+w-3,y+b,x+w-depth,y+h-b-depth,x+w-b-depth,y+h-depth,x+b,y+h-depth,x,y+h-b-depth],color)
 line([x+1,y+b,x+b,y+1,x+w-b,y+1],color===joint?'#5d6783':'#ffffffbf',2)
 shape([x+w-depth,y+b,x+w-b,y,x+b,y,x,y+b],rim+'21')
}
function pivot(x,y,r){
 disk(x,y,r+2,ink);disk(x,y,r,joint);ring(x,y,r-4,'#535e7b',2);disk(x,y,r*.6,ink);disk(x,y,r*.35,'#535f78')
 line([x-r*.22,y,x+r*.22,y],ink,2)
}
function grille(x,y,w,n,step=6){
 for(let j=0;j<n;j++){rect(x,y+j*step,w,step*.67,ink);rect(x,y+j*step,w,1,'#5c6a85')}
}
function jack(a,b,w){
 line([...a,...b],ink,w+6);line([...a,...b],'#64748d',w)
 line([...a,...b],'#becfe5',w*.5)
 let end=b.map((v,i)=>mix(a[i],v,.56))
 line([...a,...end],joint,w*1.6);line([...a,...end],'#374667',w)
}
function leg(foot,knee,hip,side){
 let [x,y]=foot,[u,v]=knee
 jack([hip[0]-24,hip[1]],foot,19)
 jack(hip,knee,48);jack(knee,foot,41)
 c.save();c.translate(x,y)
 plate(-49,-35,133,39,10,joint,ink)
 plate(-42,-48,80,35,9,'#bbc9e2')
 shape([32,-33,65,-31,80,-19,80,-13,42,-13],white,ink)
 for(let i=-37;i<70;i+=19)rect(i,-6,12,6,'#080e20')
 c.rotate(atan2(u-x,y-v))
 plate(-38,-125,77,80,12,white)
 shape([-34,-111,-16,-111,-16,-52,-34,-57],shadow)
 grille(9,-96,19,4)
 rect(-35,-75,68,6,stage%2?red:'#354465')
 c.restore()
 pivot(u,v,39);plate(u-24,v-25,59,56,12,'#adbdd9')
 c.save();c.translate(...hip);c.rotate(atan2(hip[0]-u,v-hip[1]))
 plate(-42,-38,87,82,12);plate(-26,11,65,39,6,joint,ink)
 rect(-36,-5,14,24,'#ce344e');c.restore()
 if(side<0){c.save();c.globalAlpha=.18;line([x,y-45,u,v,...hip],'#1c274c',45);c.restore()}
}
function gauntlet(side,t,variant){
 c.save();c.scale(side,1)
 let angle=sin(t*1.6+side)*.085+.08+(variant===1?.28:0)
 c.translate(159,-67);c.rotate(-angle)
 jack([0,0],[58,128],35);jack([44,-17],[86,104],20)
 pivot(56,109,41)
 plate(23,26,61,80,9,'#b3bed8')
 c.translate(61,100);c.rotate(.21+.12*sin(t*1.45+side*.7)+(variant===2?.38:0))
 plate(-57,10,109,146,15,joint,ink)
 for(let i=0;i<4;i++)plate(-45+i*23,140,22,30-i*2,5,'#444e69',ink,5)
 plate(-44,-4,107,126,12)
 plate(-6,6,77,108,11,'#c4d2ea')
 shape([-39,9,-26,3,-20,105,-35,111],shadow)
 rect(-42,68,103,13,variant===1?red:'#384360')
 grille(20,26,31,4)
 for(let i=0;i<3;i++)rect(12+i*12,94,6,4,'#646e87')
 if(stage>=3){
  plate(31,-16,48,155,11,joint,ink)
  rect(52,-5,5,103,red);glow(55,45,13,'#ff102f',.87,83)
 }
 else if(variant===2)plate(50,-20,36,145,9,joint)
 c.restore()
}
const mech=surface(1500,1450), density=2
let rig
function paintMech(t,walk,step){
 const old=c
 c=mech.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,mech.width,mech.height)
 c.setTransform(density,0,0,density,750,1360)
 let variant=stage%3,bob=sin(t*2.15)*6+walk*13*cos(step*2),lean=sin(t*1.12)*.02+.029+walk*.066
 rig={x:6*sin(t*1.1),y:-313+bob,a:lean}
 for(let s of [-1,1]){
  let p=step+(s<0?PI:0),d=walk*max(0,sin(p)),x=103*s+walk*(s>0?54-108*(1-smooth(step/PI)):-54+54*smooth((step-PI)/PI))
  leg([x,-d*67-4],[x*.84+36+d*36,-116+bob*.5-d*34],[s*68,-200+bob],s)
 }
 c.translate(rig.x,rig.y);c.rotate(lean)
 plate(-111,55,227,92,16,joint,ink)
 plate(-107,83,206,54,8,'#adb8d3')
 for(let s of [-1,1]){
  gauntlet(s,t,variant)
  c.save();c.scale(s,1)
  c.translate(111,-88);c.rotate(.16+variant*.14)
  plate(-32,-122,72,149,13,joint,ink)
  if(variant!==1){
   plate(-26,-138,52,115,7,'#99a9c7')
   grille(-17,-125,32,6);rect(-19,-84,38,8,red)
   rect(-9,-179,6,44,ink);rect(-9,-179,6,8,red)
  }else{
   plate(-27,-128,107,149,12,'#b2bdd6')
   grille(-18,-109,67,11,8);rect(-19,-118,75,6,red)
  }
  c.restore()
 }
 // Collar and tracking optic
 plate(-80,-175,154,84,13,joint,ink)
 c.save();c.translate(20+sin(t)*7,-174+sin(t*1.5)*4);c.rotate(.06+.045*sin(t*1.5))
 rect(-30,-114,5,82,joint);disk(-27,-113,3,red)
 if(stage>=3){
  for(let s of [-1,1])shape([31*s,-45,70*s,-90,47*s,-31],stage===5?red:ink,ink,2)
 }
 if(variant===2)shape([-48,-12,-77,-109,-54,-100,-13,-28],white,ink,3)
 plate(-60,-54,125,95,14,white)
 plate(-65,-36,32,67,6,'#a8b6cf')
 shape([-27,-24,68,-24,67,4,52,12,-14,10],ink)
 plate(4,16,52,28,6,'#a0acc3')
 grille(10,23,30,2);rect(-55,-18,6,24,ink)
 rect(0,-15,63,9,red);rect(8,-13,49,4,'#ffedef')
 glow(34,-11,91,'#ff002e',.78,34);glow(38,-11,164,'#ff2140',.59,6);star(33,-11,12)
 c.restore()
 // Ceramic chest and shoulder shells
 plate(-140,-123,280,222,24,'#a1b1d0')
 plate(-104,-134,211,178,17,joint,ink)
 for(let s of [-1,1]){
  c.save();c.scale(s,1)
  plate(102,-135,104,102,16,joint,ink)
  shape([91,-115,112,-156,195,-156,240,-123,249,-59,224,-38,127,-53],shadow,ink,3)
  shape([92,-116,115,-155,193,-155,232,-125,233,-63,117,-76],enamel())
  shape([196,-153,232,-125,235,-66,221,-67,215,-122],variant===2?red:'#9baed1')
  line([112,-150,190,-153,221,-130],'#ffffff',3)
  for(let i=0;i<3;i++)shape([122+11*i,-144,129+11*i,-144,124+11*i,-134,117+11*i,-134],red)
  grille(195,-99,19,4,5)
  pivot(116,-66,18)
  shape([61,-104,134,-86,144,23,119,71,70,89,29,71,33,-66],enamel(),ink,2)
  shape([134,-78,140,23,116,66,91,78,100,35,121,13],shadow)
  line([53,-62,104,-48,112,-21],'#9ba8bd',2)
  grille(84,27,22,3,5)
  pivot(119,61,24);plate(77,81,86,61,9,white)
  c.restore()
 }
 plate(-89,-137,187,54,11,white)
 rect(-82,-121,47,6,'#2b364c');rect(-82,-113,16,6,red)
 label('0'+(stage+1),48,-101,32,'#445172','left','900')
 grille(-35,-110,59,3,5)
 plate(-62,71,134,54,8,joint,ink);grille(-42,82,87,4)
 // Recessed metal surrounds. Only the amber polygon is fragile.
 for(let [x,y,kind,size] of level().cores){
  let bezel=gems[kind].map(([u,v])=>[x+u*size,y+v*size]).flat()
  c.lineJoin='round'
  shape(bezel,ink,ink,37)
  shape(bezel,ink,'#647391',29)
  shape(bezel,ink,'#aab6cc',22)
  shape(bezel,ink,ink,18)
 }
 c=old
}
function localPoint([x,y]){return [rig.x+x*cos(rig.a)-y*sin(rig.a),rig.y+x*sin(rig.a)+y*cos(rig.a)]}
function drawArmor(){c.drawImage(mech,-375,-680,750,725)}
function crystal(i,t){
 const [x,y]=cores[i],poly=targets[i],bad=broken[i]
 let col=bad?'#ff243d':'#ffa30d'
 glow(x,y,114,col,.64+.15*sin(t*4))
 // Every lit facet ends at precisely the edge tested against the slash.
 shape(poly.flat(),col)
 let inner=poly.map(([a,b])=>[mix(x,a,.52),mix(y,b,.52)])
 for(let j=0;j<poly.length;j++){
  let k=(j+1)%poly.length
  let paint=bad?'#fb3349':['#ffcd4a','#ff8711','#ffaf19','#ffdb61','#fff5bc'][j%5]
  shape([...poly[j],...poly[k],...inner[k],...inner[j]],paint)
 }
 shape(inner.flat(),bad?'#ff8793':'#fff4b4')
 shape(poly.flat(),null,bad?red:'#fff0bb',1.5)
 star(x,y,10+4*sin(t*4),rim,.23)
 glow(x,y,96,col,.5,6)
 if(bad)line([x-8,y-12,x+3,y-3,x-4,y+5,x+9,y+13],ink,4)
}
// A jointed silhouette. Angles are in world space so the tip follows the arc.
function fighter(p,t,ghost=false){
 let {x,y,angle=0,face=1,blade=PI+.18,run=0,low=0,air=0,sheath=0}=p
 c.save();c.translate(x,y);c.scale(face,1);c.rotate(angle)
 let k=ghost?'#bc1738':'#090d20',r=ghost?'#ff5062':'#e8193b',hi=ghost?'#ff9199':'#ff5261'
 let swing=sin(t*18)*run,b=sin(t*3)*2,shoulder=-8-low*21-air*12,sy=-35+b+low*11
 // Trailing scarf strips
 for(let j=0;j<(ghost?1:2);j++){
  let top=[],bottom=[]
  for(let i=0;i<=25;i++){
   let u=i/25,a=shoulder+u*(ghost?52:149-j*38+air*62),v=sy-3+sin(u*7-t*6+j)*u*12-28*u+u*j*36-22*air*u
   top.push(a,v);bottom.unshift(a,v+(13-j*5)*(1-u**3)*(1+.18*cos(u*12+t*4)))
  }
  shape(top.concat(bottom),j?'#b51235':r);if(!j)line(top,hi,1.5)
 }
 for(let j of [-1,1]){
  let kx= j<0?-24-18*air:22+9*low,ky=22-14*low-21*air
  let fx=j*(30+17*low)+swing*j*40,fy=61-low*21-26*air-max(0,cos(t*18)*j)*run*30
  if(j>0)fy-=air*40
  kx+=swing*j*24
  line([0,-6,kx,ky,fx,fy-5],k,16)
  line([kx-4,ky,fx-5,fy-8],'#3f4561',3)
  shape([fx-8,fy-10,fx+7,fy-9,fx+10,fy,fx-18,fy],k)
  line([fx-17,fy,fx+9,fy],'#909db4',1.5)
  line([kx-7,ky+2,kx+7,ky-1],hi,3)
 }
 line([-10,2,99,-22],k,9);line([15,-7,96,-25],'#848da1',1.6)
 line([95,-25,97,-18],'#f4c783',4)
 shape([shoulder-12,sy,shoulder+13,sy-3,22,-8,55+12*air,12,30,12,37,23,6,12,-18,19,-13,-5],r,k,2)
 shape([shoulder-12,sy,shoulder-1,sy+5,3,1,-15,6],k);line([shoulder+10,sy,16,-11],hi,3)
 line([-15,0,19,-6],k,8);line([-13,-2,15,-7],'#f38b80',1.5)
 let hx=shoulder-3,hy=sy-17
 disk(hx,hy,14,k);line([hx-14,hy+3,hx-5,hy+2],rim,2.5);if(!ghost)glow(hx-11,hy+3,20,red,.64,3)
 shape([hx-36,hy-1,hx-4,hy-21,hx+38,hy-5,hx+23,hy+1,hx-8,hy-2],k)
 line([hx-36,hy-1,hx-4,hy-21,hx+38,hy-5],'#a3b4d3',1.5)
 line([hx-34,hy-1,hx+34,hy-5],hi,2)
 line([hx-11,hy+14,hx+15,hy+9],r,8)
 let handX=mix(shoulder-25-air*7,-22,sheath),handY=mix(-9-9*air,5,sheath)
 line([shoulder+1,sy+8,shoulder-8,-14,handX,handY],k,11)
 line([shoulder,sy+6,shoulder-9,-16],hi,6)
 if(sheath>=.999){
  // The grip continues along the sheath axis. No exposed blade or tip glow.
  c.translate(-13,3);c.rotate(-.22)
  rect(-37,-3.5,36,7,k)
  for(let j=0;j<5;j++)line([-35+j*6,2,-31+j*6,-3],hi,2)
  rect(-4,-10,4,20,'#ffce89');rect(1,-5,4,10,'#d2985d')
  c.restore();return
 }
 c.translate(handX,handY);c.rotate((face===1?blade:PI-blade)-angle)
 line([-23,0,5,0],k,6);line([-20,0,4,0],'#aab1c8',2)
 line([6,-9,6,9],k,5);line([7,-8,7,8],'#ffbe92',2)
 c.scale(1-sheath,1)
 shape([8,-2,73,-2,105,-7,96,-3,75,1,8,3],ghost?'#ff6175':'#f6fbff')
 if(!ghost){glow(66,0,69,'#9cfbff',.38,8);star(93,-4,8+4*sin(t*5))}
 c.restore()
}
