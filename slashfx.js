// Only the release after the click uses these effects. Work in the stroke's
// local coordinates, using the same occupied intervals as the original dash.
const slashFX=(()=>{
 const black='#070919',paper='#fff1d3',scarlet='#ef1939',ice='#acf1ff',gold='#ffbc62'
 const grain=k=>{const x=sin(k*73.164+87.7)*14113.2;return x-floor(x)}
 // A severed arm may have left the original contact interval by the
 // time the sheath closes. Clip the flash to the remaining skin once.
 function stroke({center,theta,index,spans,crosses=[]},solidAt){
  const dx=cos(theta),dy=sin(theta),visible=[]
  for(const [a,b] of spans){
   let start
   for(let k=a;;k=min(b,k+2)){
    const hit=k<b&&solidAt([round(center[0]+dx*k),round(center[1]+dy*k)])
    if(hit&&start===undefined)start=k
    if(!hit&&start!==undefined){
     if(k-start>4)visible.push([start,k])
     start=undefined
    }
    if(k>=b)break
   }
  }
  return {index,center,dx,dy,theta,spans:visible,crosses}
 }
 function taper(x,y,u,v,w,col,peak=.64){
  const dx=u-x,dy=v-y,k=w/(hypot(dx,dy)||1),a=x+dx*peak,b=y+dy*peak
  shape([x,y,a-dy*k,b+dx*k,u,v,a+dy*k,b-dx*k],col)
 }
 // Render the print once while the scabbard closes. A small repeating dot
 // screen brings out the middle tones without reading back on impact.
 function print(source,w=900,h=735){
  const out=surface(w,h),g=out.getContext('2d',{willReadFrequently:true})
  g.drawImage(source,0,0,w,h)
  const pixels=g.getImageData(0,0,w,h),d=pixels.data
  const raster=Array.from({length:6},(_,i)=>cos(i*TAU/6)*20)
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){
   if(!d[i+3])continue
   const v=.3*d[i]+.58*d[i+1]+.12*d[i+2]
   const hot=d[i]>135&&d[i+1]<135,light=v>83+raster[x%6]+raster[y%6]
   d[i]=hot?239:light?255:7
   d[i+1]=hot?25:light?241:9
   d[i+2]=hot?57:light?211:25
  }
  g.putImageData(pixels,0,0)
  return out
 }
 // Leave space for the organ on dense harvests and the fifteen direct
 // Thousand Cuts planes. Keep the leading edge bright on every pass.
 const weight=()=>storm?.5:clamp(sqrt(4/cuts.length),.53,1)
 function sparks(origin,age,count,seed){
  if(age<=0||age>.35)return
  for(let j=0;j<count;j++){
   const h=seed+7*j,t=age/(.132+grain(h)*.214)
   if(t>=1)continue
   const a=(grain(h+1)-.5)*2.8+(j%5===2?PI:0),d=(55+grain(h+2)*153)*ease(t)
   const x=origin+cos(a)*d,y=sin(a)*d+31*t*t,len=(1-t)*(7+34*grain(h+3))
   taper(x-cos(a)*len,y-sin(a)*len,x,y,(1-t)*2.5,j%3?gold:rim,.82)
   if(j%6===0)star(x,y,11*(1-t),rim,a)
  }
 }
 function silver(a,b,age,post,seed,hits){
  const fade=1-smooth((age-.066)/.131)
  if(fade>0){
   const x=mix(a-60,b+60,clamp(age/.087)),tail=max(a-420,x-680)
   c.save();c.globalAlpha*=fade
   taper(tail,0,x+151,0,6,black,.74)
   taper(tail-60,0,x+151,0,3.9,ice,.76)
   taper(tail-40,0,x+134,0,2.5,rim,.78)
   for(let i=0;i<5;i++){
    const f=grain(i+seed),h=(i%2?1:-1)*(5+17*f)
    taper(x-488*f-165,h*2,x-22-190*f,h*.4,1.45,i%2?gold:ice)
   }
   c.globalCompositeOperation='lighter'
   glow(x,0,150,ice,.95,49);star(x,0,132,rim,.022);star(x,0,58,gold,1.02)
   c.restore()
  }
  for(const x of hits){
   const t=age-.087*(x-a+60)/(b-a+120)
   if(t<=0||t>.35)continue
   sparks(x,t,storm?4:x===b?17:9,seed+x)
   const glint=1-smooth(t/.127)
   glow(x,0,76,gold,.9*glint,48);star(x,0,58*glint,rim,-.24)
  }
  if(post<0)return
  c.save();c.globalAlpha*=1-smooth(post/.197)
  const w=7*weight()
  taper(a-300,0,b+300,0,w,ice)
  taper(a-300,0,b+300,0,w*.65,rim)
  for(const x of hits){
   const size=(57+grain(x)*48)*(1-post/.218)*weight()
   glow(x,0,size*1.34,gold,.9,size);star(x,0,size,rim,.34*grain(seed+x))
   sparks(x,post,storm?3:11,seed+3*x)
  }
  c.restore()
 }
 function brush(a,b,age,post,seed){
  const stamp=post>=0,fade=stamp?1:1-smooth((age-.058)/.2)
  if(!fade)return
  const pct=clamp(age/.062),end=stamp?b+470:mix(a-155,b+245,pct)
  const start=a-(stamp?470:272)
  c.save();c.globalAlpha*=fade
  if(stamp||storm)c.scale(1,weight())
  taper(start,7,end,-5,stamp?11:9,black,.39+grain(seed)*.24)
  for(let j=0;j<(storm?10:34);j++){
   const h=j*7+seed,u=grain(h),side=j%2?1:-1
   const y=(3+pow(u,2.6)*48)*side
   const x=mix(start,end,.8*grain(h+2)),z=min(end,x+92+grain(h+3)*455)
   taper(x,y,z,y*.32+side*2,1+3.5*(1-u),j%7===0?scarlet:black,.35)
  }
  taper(start+53,-2,end+90,1,3.3,scarlet,.68)
  taper(start+53,0,end+95,0,stamp?1.8:2.1,stamp?scarlet:paper,.57)
  for(let j=0;j<(storm?12:56);j++){
   const h=4*j+seed,x=mix(a-72,b+128,grain(h+56)),sign=j%2?1:-1
   if(x>end)continue
   const u=ease((stamp?post+.063:age-.062*(x-a)/(b-a))/.213)
   const y=sign*u*(10+143*pow(grain(h+6),2.55)),r=(1.4+6*grain(h+7)**4)*(1-.61*u)
   const pos=x+u*94*grain(h+8)
   oval(pos,y,r*(1.3+3*grain(h+9)),r,j%3===1?scarlet:black,sign*.42)
   if(j%5===0)taper(pos-51,y*.48,pos,y,r*.82,black)
  }
  if(!stamp&&pct<1)star(end-65,0,69,paper,-.21)
  c.restore()
 }
 function pressure(l,a,b,age,post,seed,hits){
  const tip=mix(a-22,b+26,clamp(age/.076))
  if(age<.083){glow(tip,0,73,bio,.85,38);star(tip,0,44,rim,.08)}
  if(age<.56)for(const [k,[from,to]] of l.spans.entries()){
   if(tip<from||to-from<10)continue
   const n=storm?3:Math.ceil((to-from)/25)+4
   for(let j=0;j<n;j++){
    const h=seed+k*77+j*11,exit=j<(storm?2:4)
    const x=exit?(j%2?from:to):mix(from,to,grain(h))
    const t=(age-.076*(x-a+22)/(b-a+48)-grain(h+33)*.023)/(.217+grain(h+8)*.226)
    if(t<=0||t>=1)continue
    const v=1-(1-t)**2,side=grain(h+6)>.5?1:-1
    const vx=(exit?104:51)*(grain(h+1)*2-1)+29,vy=side*(42+grain(h+2)*115)*(exit?1.26:1)
    const u=x+vx*v+l.dy*56*t*t,y=vy*v+l.dx*56*t*t
    const r=((exit?5.5:2)+grain(h+3)*3.4)*(1-t*t)
    const angle=atan2(vy*(1-t)+l.dx*56*t,vx*(1-t)+l.dy*56*t)
    if(t<.38&&j%3!==1){
     c.beginPath();c.moveTo(x+vx*v*t,y*t);c.quadraticCurveTo(x+vx*v*.42,vy*v*.67,u,y)
     c.lineWidth=r*(1-t/.38);c.strokeStyle=bio;c.stroke()
    }
    oval(u,y,r*(2.35-1.34*t),r,fluid,angle)
    oval(u,y,r*(2-.97*t),r*.8,bio,angle)
    oval(u-1,y-1,r*.8,r*.35,rim,angle)
   }
  }
  if(post<0)return
  for(let x of hits){
   star(x,0,42*(1-smooth(post/.135)),rim)
   for(let j=0;j<(storm?3:9);j++){
    const h=j*64+seed+x,t=clamp((post-.094*grain(h+6))/(.274+grain(h)*.139))
    if(!t)continue
    const r=(1-t*t)*(1.6+4.9*grain(h+1))
    const u=(j%2?-1:1)*ease(t)*(50+116*grain(h+2)),v=(grain(h+4)-.35)*139*ease(t)
    oval(x+v+l.dy*61*t*t,u+l.dx*61*t*t,r*(1.9-t),r,j%3?bio:edge,atan2(u,v))
   }
  }
 }
 // Freeze the dust pattern on pause. Strong hits are limited to entry,
 // exit and the real crossings that are on the body, even on a long chain.
 function pulse(l,age,post=-1){
  if(!l.spans.length||age<0||(post<0&&age>.56))return
  const a=l.spans[0][0],b=l.spans.at(-1)[1],seed=22+l.index*119
  const hits=[a,b]
  for(const p of l.crosses){
   const d=alongLine(l,p)
   if(hits.length<6&&l.spans.some(([u,v])=>d>=u&&d<=v)&&hits.every(x=>abs(x-d)>20))hits.push(d)
  }
  c.save();c.translate(...l.center);c.rotate(l.theta)
  if(slashEffect==='silver')silver(a,b,age,post,seed,hits)
  else if(slashEffect==='ink')brush(a,b,age,post,seed)
  else pressure(l,a,b,age,post,seed,hits)
  c.restore()
 }
 // Let the last airborne beads clear the separating skin. The new pieces
 // own the wet edges and tethers, so only the spray carries across the cut.
 function sprayTail(post){
  c.save()
  if(spill?.releaseFrame)useMatrix(spill.releaseFrame)
  const strokes=storm?storm.strokes:spill.strokes
  for(const l of strokes){
   const age=storm?post+breakAt-clickAt-.54*l.index/strokes.length:now-cuts[l.index].burn
   pulse(l,age,post)
  }
  c.restore()
 }
 function rays(post){
  const inked=slashEffect==='ink'
  c.save();c.translate(0,-310)
  c.globalAlpha*=inked?.93:.51*(1-smooth(post/.15))
  for(let j=0;j<92;j++){
   c.rotate(2.399)
   const r=(inked?358:419)+(grain(j)-.33)*245
   taper(r,0,1480,36,1.8+grain(j+17)**2*30,inked?black:ice,.76)
  }
  c.restore()
 }
 function impact(state,hurt,post){
  const inked=slashEffect==='ink'
  if(inked)rect(-3500,-2200,7500,4400,paper)
  else atmosphere()
  c.save();c.translate(offsetX,0)
  if(slashEffect!=='pressure')rays(post)
  if(hurt)drawLoose(state,injuryPose(state),injuryTime,false,spill.inkLimbs)
  c.save()
  if(hurt)useMatrix(collapseFrame(state))
  if(inked){
   c.drawImage(spill.print,-450,-705,900,735)
   for(const l of cuts)pulse(spill.strokes[l.index],now-l.burn,post)
  }else{
   if(hurt){
    paintInjured(recoilLayer,state,false)
    c.drawImage(recoilLayer,-450,-705,900,735)
   }else drawAlien()
   organs.forEach((_,i)=>drawOrgan(i,sceneTime))
   if(slashEffect==='silver')rect(-1800,-1500,3600,2000,'#07091a6a')
   if(hurt)drawInjuryScars(state)
   else scars()
  }
  c.restore()
  if(hurt)drawLoose(state,injuryPose(state),injuryTime,true,spill.inkLimbs)
  fighter(hero,sceneTime);c.restore()
 }
 const edgeColor=()=>slashEffect==='ink'?scarlet:slashEffect==='silver'?ice:bio
 return {pulse,impact,print,rays,edgeColor,stroke,sprayTail,paper}
})()
