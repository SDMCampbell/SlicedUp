// Cut the frozen alien texture into convex bodies, retaining the cut boundaries.
function clipSide(p,l,s){
 let out=[]
 for(let i=0;i<p.length;i++){
  let a=p[i],b=p[(i+1)%p.length],u=l.side(a)*s,v=l.side(b)*s
  if(u>=0)out.push(a)
  if((u<0)!=(v<0))out.push(a.map((x,j)=>mix(x,b[j],u/(u-v))))
 }
 return out
}
// Paint the heated seams once for all fragments. Masking the whole layer
// avoids repeating every slash and organ for each individual piece.
function cutTexture(){
 const saved=c
 const seams=surface(alien.width,alien.height)
 c=alienLayer(seams)
 for(let l of cuts){
  let a=l.material?[...l.material[0].a,...l.material.flatMap(m=>m.b)]:l.half?[...l.a,...l.b]:[...l.pos(-800),...l.pos(800)]
  if(spill)paintCutEdge(l,a)
  else{
   line(a,'#ff6a0e55',44);line(a,'#ff8e35',13);line(a,'#ffdf9b',8);line(a,'#fffadc',4)
  }
 }
 const layers=surface(alien.width,alien.height)
 c=alienLayer(layers)
 const state=injuryState()
 if(reacting(state)){
  paintInjured(injuryLayer,state,false,injuryTime+1)
  c.drawImage(injuryLayer,-450,-705,900,735)
 }else drawAlien()
 organs.forEach((_,i)=>drawOrgan(i,sceneTime,injuryTime+1))
 if(slashEffect==='ink')spill.print=slashFX.print(layers)
 c.globalCompositeOperation='source-atop'
 c.drawImage(seams,-450,-705,900,735)
 c=saved
 return layers
}
function* explode(){
 // Use the exact regions tested during aim. Never add decorative fractures.
 cutouts=[]
 const texture=cutTexture()
 if(slashEffect==='ink'){
  spill.inkLimbs=new Map()
  for(const p of injuryState().loose){
   yield
   spill.inkLimbs.set(p,slashFX.print(p.tile,p.tile.width,p.tile.height))
  }
 }
 const centers=organs.map((_,i)=>organForm(i,injuryTime+1).center)
 let occupiedAt=solid
 if(reacting(injuryState())){
  mask.clearRect(0,0,900,735)
  mask.drawImage(texture,0,0,900,735)
  const image=mask.getImageData(0,0,900,735).data
  occupiedAt=([x,y])=>x>=-450&&x<450&&y>=-705&&y<30&&image[(floor(x+450)+floor(y+705)*900)*4+3]>96
 }
 if(spill)bindSpill(occupiedAt)
 if(slashEffect!=='classic')spill.strokes=cuts.map(l=>slashFX.stroke(l,occupiedAt))
 if(softness()&&injuryState()?.loose.length)prepareTorso(texture,occupiedAt)
 yield
 for(let cell of spill?spill.cells:carve.cells){
  const {poly:p,holes=[],salvage}=cell
  let xs=p.map(a=>a[0]),ys=p.map(a=>a[1])
  let x=min(...xs),y=min(...ys),w=max(...xs)-x,h=max(...ys)-y
  if(w*h<1)continue
  const occupied=contactProfile(p,y,y+h,occupiedAt)
  if(!occupied.length)continue
  let tile=surface(w*1.4,h*1.4),g=tile.getContext('2d')
  g.scale(1.4,1.4);g.translate(-x,-y)
  g.beginPath();for(let [a,b] of p)g.lineTo(a,b)
  for(const hole of holes){
   g.moveTo(...hole[0]);for(const p of hole)g.lineTo(...p)
   g.closePath()
  }
  g.clip('evenodd');g.drawImage(texture,-450,-705,900,735)
  let u=occupied.reduce((a,b)=>a+b[0],0)/occupied.length,v=occupied.reduce((a,b)=>a+b[1],0)/occupied.length
  if(salvage!==undefined){
   let [cx,cy]=centers[salvage]
   cutouts.push({tile,w,h,dx:x-cx,dy:y-cy,x:cx,y:cy,poly:p.map(([a,b])=>[a-cx,b-cy]).flat(),id:salvage})
   if(spill)spill.bodies.set(cell,{piece:cutouts.at(-1),u:cx,v:cy})
  }else{
   const impulse=breakImpulse(p,u,v)
   const piece={tile,w,h,dx:x-u,dy:y-v,x:u,y:v,bounds:occupied.map(([a,b])=>[a-u,b-v]),...impulse,r:0,rest:false,bounces:0}
   if(softness()){
    const columns=contactProfile(p.map(([x,y])=>[y,x]),x,x+w,([y,x])=>occupiedAt([x,y]))
    const outline=piece.bounds.concat(columns.map(([y,x])=>[x-u,y-v]))
    makeMesh(piece,outline,(x,y)=>{
     const point=[x+u,y+v]
     return occupiedAt(point)&&containsPoint(p,point)&&!holes.some(h=>containsPoint(h,point))
    })
   }
   if(spill)spill.bodies.set(cell,{piece,u,v})
   chunks.push(piece)
  }
  yield
 }
}
function debris(dt,u){
 let d=dt*mix(.22,1.28,smooth((u-.27)/.79))
 for(let b of chunks){
  if(b.rest||b.mesh)continue
  b.x+=b.vx*d;b.vy+=1610*d;b.y+=b.vy*d;b.r+=b.spin*d
  let low=-Infinity,lever,cs=cos(b.r),sn=sin(b.r)
  for(let [x,y] of b.bounds){
   let v=x*sn+y*cs
   if(v>low){low=v;lever=x*cs-y*sn}
  }
  if(b.y+low>0){
   b.y=-low
   if(b.vy+lever*b.spin>90&&b.bounces<3){
    // Group impacts from the hundreds of shards landing together.
    if(b.vy>360&&(!storm||now>=storm.nextBounce)){
     if(storm)storm.nextBounce=now+.048
     puff(b.x+lever,-3,10,.65);burst(b.x+lever,-8,10,.52);thud(.055)
    }
    b.spin=.5*b.spin-clamp(lever*.033,-2,2)
    b.vy=-abs(b.vy)*.26;b.vx*=.63;b.bounces++
   }else b.rest=true
  }
 }
}
function shock(x,y,r,col,d=.42){fx.push({x,y,r,col,t:sceneTime,d})}
function burst(x,y,n,m=1,fluid){
 const speed=mode==='focus'||mode==='impact'?.48:.88
 for(let i=0;i<n;i++){
  let a=random()*TAU,s=(80+random()*980)*m
  if(fluid&&i%3===0){
   chips.push({x,y,speed,t:sceneTime,d:.52+random()*.54,vx:cos(a)*s*.58,vy:sin(a)*s*.42-188,r:2+random()*5,col:fluid})
   continue
  }
  chips.push({x,y,speed,t:sceneTime,d:.19+random()*.61,vx:cos(a)*s,vy:sin(a)*s-99,length:.012+random()*.045,col:i%4===0?'#ff8447':i%3===0?'#fffce9':'#ffd179'})
 }
}
function puff(x,y,n,m=1){
 for(let i=0;i<n;i++)dusts.push({t:sceneTime,d:.39+random()*.71,x,y,vx:(random()-.5)*481*m,vy:-random()*80*m,r:(16+random()*46)*m})
}
function particles(){
 dusts=dusts.filter(p=>sceneTime-p.t<p.d)
 const hazeAlpha=mode==='return'&&hero.seal?1-.8*hero.seal.knee:1
 for(let p of dusts){
  let v=(sceneTime-p.t)/p.d,x=p.x+p.vx*(1-(1-v)**3)*.38,y=p.y+p.vy*v,a=p.r*(.29+v)
  glow(x,y,a*1.9,'#c4d3fd',.3*(1-v)*hazeAlpha,a*1.4)
  disk(x,y,a*.72,alpha('#c7d4f9',.23*(1-v)**2*hazeAlpha))
 }
 fx=fx.filter(p=>sceneTime-p.t<p.d)
 for(let p of fx){
  let v=(sceneTime-p.t)/p.d,r=p.r*(1-(1-v)**2)
  ring(p.x,p.y,r,alpha(p.col,1-v),1+6*(1-v)**3)
  ring(p.x,p.y,r*.97,alpha('#fffafa',1-v),2)
  ring(p.x,p.y,r*.99,alpha(p.col,(1-v)*.26),13)
 }
 chips=chips.filter(p=>sceneTime-p.t<p.d)
 for(let p of chips){
  let v=sceneTime-p.t,f=1-v/p.d,s=v*p.speed*(1-.37*v)
  let x=p.x+p.vx*s,y=p.y+p.vy*s+630*s*s
  if(y>0)continue
  if(p.r){
   let r=p.r*f
   oval(x,y,r*1.65,r,p.col,atan2(p.vy+1260*s,p.vx))
   disk(x,y,r*.49,rim)
   continue
  }
  let a=p.length*f*1.35
  line([x,y,x-p.vx*a,y-(p.vy+1260*s)*a],alpha(p.col,f*1.7),1+f)
 }
}
// Project the actual crossing onto the cut, then constrain the flare to
// occupied spans. A gap between an arm and the chest stays dark.
function contactAt(l,age){
 const p=striking(l,age)
 const head=(p.x-l.center[0])*l.dx+(p.y-l.center[1])*l.dy
 let along,nearest=Infinity
 for(const [a,b] of l.spans){
  const d=clamp(head,a,b-1)
  if(abs(d-head)<nearest){nearest=abs(d-head);along=d}
 }
 return {head,along}
}
function strikeSparks(l){
 if(!l.spans.length)return
 const {along}=contactAt(l,dash.hit)
 const [x,y]=l.pos(along)
 burst(x,y,8,.79)
 burst(...l.pos(l.spans[0][0]),5,.63)
 // A fast spray follows the swipe. A few longer-lived flecks hang in the air.
 for(let i=0;i<15;i++){
  const a=l.theta+(random()-.5)*1.36+(i%5===0?PI:0)
  const v=280+random()*1150
  chips.push({x,y,speed:.54,t:l.time+dash.hit,d:.27+random()*.71,
   vx:cos(a)*v,vy:sin(a)*v-103,length:.027+random()*.036,
   col:i%3===0?bio:i%2?'#ffcc85':'#fff8df'})
 }
}
function contactLight(l,age,along){
 if(along===undefined)return
 const fade=smooth((age-dash.entry)/.025)*(1-smooth((age-.09)/.12))
 if(!fade)return
 const pulse=1-smooth(abs(age-dash.hit)/.05)
 c.save();c.translate(...l.pos(along));c.rotate(l.theta);c.globalAlpha=fade
 glow(0,0,175,bio,.87,70)
 glow(0,0,210,'#ff3c58',1,21)
 const w=3+6*pulse
 shape([-207,0,-8,-w,66,0,1,w],'#ffd699')
 shape([-148,0,-4,-w*.54,56,0,0,w*.54],rim)
 star(0,0,36+61*pulse,rim,l.sign*.29)
 c.restore()
}
function beam(l,age,fire=false){
 let a=fire?-1770:-368,b=fire?1770:368,fade=fire?1-smooth(age/.56):1-smooth(age/.37)
 if(l.half){a=-l.half;b=l.half}
 let bright=fire?fade:.08+.92*fade
 if(fire&&fade<.01)return
 c.save();c.translate(...l.center);c.rotate(l.theta)
 let w=fire?7+fade*15:1.4+7*fade
 if(fire){c.globalAlpha=fade;glow(0,0,1350,'#ff3341',.9,275*fade);rect(a,-w*.5-3,b-a,w+6,'#ff4d43')}
 glow(0,0,b,fire?'#ff3323':'#ff7382',bright*.8,24+fade*33)
 rect(a,-w*2,b-a,w*4,alpha('#ff838a',.16+.18*bright))
 rect(a,-w*.5,b-a,w,alpha('#fffafa',.83+.17*bright))
 for(let x of [a,b])rect(x,-6,1.6,12,'#fff3f3')
 c.restore()
}
function scars(woundsOnly,state){
 let u=now-finAt
 for(let l of cuts){
  const age=sceneTime-l.time
  if(age<.045)continue
  const contact=age<.21?contactAt(l,min(age,dash.entry+dash.cross)):null
  const clipping=age<dash.entry+dash.cross
  if(clipping){
   c.save();c.translate(...l.center);c.rotate(l.theta)
   c.beginPath();c.rect(-980,-1050,contact.head+995,2100);c.clip()
   c.rotate(-l.theta);c.translate(-l.center[0],-l.center[1])
  }
  if(l.material&&age>.071&&woundsOnly!==false){
   for(const w of l.wounds)lips(l,w,opening(l,w))
  }else if(age>.102&&woundsOnly!==false){
   c.save();c.translate(...l.center);c.rotate(l.theta)
   const heat=1-smooth((age-.19)/.46)
   for(const w of l.wounds){
    const {a,b}=w,len=b-a,open=opening(l,w),wide=smooth((open-.23)/.35)
    if(open>.28&&len>22)membrane(l,w,open)
    else rect(a,-2.7,len,5.4,'#180e27')
    glow(w.mid,0,len*.66,bio,.52-.35*wide,8+heat*11)
    rect(a,-1.25,len,2.5,alpha(bio,1-.78*wide))
    rect(a,-.67,len,1.34,alpha(rim,1-.57*wide))
    const t=(sceneTime*.63+l.index*.21)%1
    if(len>84)glow(mix(a,b,t),0,27,rim,sin(PI*t),4)
   }
   c.restore()
  }
  if(woundsOnly){
   if(clipping)c.restore()
   if(l.index===state.eye?.index)shieldScars(state)
   continue
  }
  if(slashEffect!=='classic'&&((mode==='return'&&u>clickAt)||mode==='impact')){
   if(l.burn!==undefined)slashFX.pulse(spill.strokes[l.index],now-l.burn,mode==='impact'?u-breakAt:-1)
   if(clipping)c.restore()
   continue
  }
  if(mode==='return'&&u>clickAt){
   line(l.half?[...l.a,...l.b]:[...l.pos(-395),...l.pos(395)],'#ff1d41',2)
   if(l.burn!==undefined)beam(l,now-l.burn,true)
  }else if(age<.23){
   c.save();c.globalAlpha=1-smooth((age-.115)/.115)
   beam(l,age)
   c.restore()
  }
  for(let p of l.crosses){glow(...p,48,'#ffbbb5',.73);star(...p,11+39*(1-ease(age/.51)),rim,l.theta)}
  if(clipping)c.restore()
  if(contact)contactLight(l,age,contact.along)
 }
}
function drawAim(){
 const {a,b}=aim
 let col=rim
 if(dist(a,b)>8){
  const l=slashLine(a,b)
  if(l.valid){
   const plan=partition(cuts.concat(l))
   col=plan.broken.some(Boolean)?'#ff364d':plan.ready?cyan:'#fff3c9'
   const edge=plan.broken.some(Boolean)?null:skim(l)
   if(edge){
    if(!plan.ready)col='#ffbc45'
    const d=l.side(edge),x=edge[0]+l.dy*d,y=edge[1]-l.dx*d
    glow(x,y,62,'#ff9c24',.9)
    star(x,y,17+4*sin(sceneTime*14),'#fff8c0',l.theta)
   }
   drawRegions(plan,true)
   for(const outline of targetOutlines())if(touches(l,outline))shape(outline.flat(),'#ff203aa8',red,4)
   c.save();c.translate(...l.center);c.rotate(l.theta)
   const run=(sceneTime*1.7%1)*680-340
   glow(0,0,466,col,.28,9)
   rect(-416,-1,832,2,alpha(col,.92))
   for(let j=0;j<3;j++){
    const x=run-j*11
    line([x-5,-4,x,0,x-5,4],col,1.8)
   }
   glow(run,0,51,col,.89,8)
   c.restore()
  }else col='#ff7180'
 }
 line([...a,...b],col,2.3);disk(...a,4,col)
 const r=compact()?23:17
 for(let j=0;j<4;j++){
  let angle=sceneTime*2.4+j*PI/2
  ring(...b,r,col,2,angle,angle+1.05)
 }
 disk(...b,3,col)
}
// The light trail sweeps independently of the sheathed sword.
function sweep(l){
 const age=sceneTime-l.time
 if(age>.69)return
 const fade=1-smooth((age-.105)/.51),v=smooth(age/.173)
 c.save()
 const lead=striking(l,age)
 for(let j=4;j>=1;j--){
  const lag=j*.013
  if(lag>=age)continue
  const p=striking(l,age-lag)
  const intensity=clamp(hypot(p.x-lead.x,p.y-lead.y)/67)
  if(intensity<.035)continue
  c.globalAlpha=(.39-.066*j)*intensity
  fighter(p,sceneTime-lag,true)
 }
 c.globalAlpha=fade
 let out=[],inside=[],edge=[],hot=[],core=[],hair=[],tip
 for(let i=0;i<=74;i++){
  let q=i/74,t=mix(smooth((age-.19)/.49)*.79,v,q)
  let travel=smooth(t*1.7+.013)
  let cx=mix(l.a[0],l.b[0],travel),cy=mix(l.a[1],l.b[1],travel)
  let theta=l.theta+l.sign*(-3.72+4.97*t)
  let radius=(98+238*sin(PI*t)**.7+42*travel)*(.5+.5*ease(q*4))
  if(l.half)radius*=clamp(l.half/224,.47,1)
  let wide=(.19+.73*sin(PI*t)**.82)*ease(q*4)
  let point=(d,offset=0)=>[cx+cos(theta+offset)*d,cy+sin(theta+offset)*d]
  tip=point(radius)
  out.push(...tip);inside.unshift(...point(radius*(1-wide)))
  edge.unshift(...point(radius*(1-.32*wide)))
  hot.unshift(...point(radius*(1-.11*wide)))
  core.unshift(...point(radius*(1-.031*wide)))
  hair.push(...point(radius+9+6*sin(t*7)))
 }
 shape([...out,...inside],'#bd003548')
 shape([...out,...edge],'#fe0026a8')
 shape([...out,...hot],'#ff3152')
 shape([...out,...core],'#ffd787')
 line(out,'#fffbee',3.4);line(hair,'#ff2444',2.3)
 c.save();c.translate(...l.center);c.rotate(l.theta)
 for(let j=0;j<18;j++){
  const x=(j*137%520)-260+age*310,z=(j%2?1:-1)*(8+age*(55+j*12))
  shape([x,z,x-9,z+2,x-44-j*3,z*1.18],j%3?'#ff395d':'#ffeca1')
 }
 c.restore()
 for(let j=0;j<32;j++){
  const i=2*(8+j*31%62),x=out[i],y=out[i+1]
  const tx=out[i+2]-x,ty=out[i+3]-y,len=max(1,hypot(tx,ty))
  const k=(4+abs(sin(j*31.7))*27+age*72)*l.sign/len
  const d=3+(j%4)*.55
  shape([x-k*ty,y+k*tx,x-ty*k*.93-tx*d,y+tx*k*.93-ty*d,x-ty*k*1.19+.1*tx,y+tx*k*1.19+.1*ty],j%3?'#ff2245cf':'#fff4be')
 }
 const strength=1-smooth((age-.12)/.13)
 if(strength>0){
  glow(...tip,82,'#ff233a',strength*.93)
  star(...tip,52*strength,rim,l.theta)
 }
 c.restore()
}
function speedLines(x,y,k){
 if(k<=0)return
 seed=162
 for(let i=0;i<83;i++){
  let a=rng()*TAU,d=180+rng()*1200,w=rng()*.009
  shape([x+d*cos(a),y+d*sin(a),x+1795*cos(a+w),y+1795*sin(a+w),x+1795*cos(a-w),y+1795*sin(a-w)],alpha(i%8?'#fffafa':'#ff2b4a',k*(.05+rng()*.35)))
 }
}
function atmosphere(){
 let parallax=cam.x-245,x=245+parallax*.84
 rect(-3750,-4600,7800,4600,'#030614')
 c.drawImage(sky,x-1500,-1200)
 skyPulse(x)
 for(let j=0;j<3;j++)c.drawImage(city[j],x-1500-parallax*(.14+j*.18),-760)
 for(let j=0;j<3;j++){
  const t=clock*(19+j*6)
  const x=750-j*254-t%1540,y=-242-j*48+14*sin(t*.046+j)
  c.save();c.translate(x,y);c.scale(1-j*.17,1-j*.17)
  const sweep=95*sin(t*.07+j)
  shape([-4,3,5,3,-11+sweep,230,-109+sweep,230],grad(3,230,'#cbfaff37','#c7eeff00'))
  shape([-31,0,-11,-10,8,-10,14,-5,36,-9,29,-3,11,2,6,6,-13,5],'#13132a')
  rect(-16,-6,11,2,'#75ceec');rect(1,-5,6,1,'#e1ecfd')
  glow(22,-6,17,'#f83161',.61+.39*sin(t*.6))
  disk(22,-6,1.3,'#fb6591')
  glow(-5,5,16,'#b0faff',.51)
  c.restore()
 }
 c.drawImage(haze,245-1500,-740)
 let factor=mode==='focus'?ease((now-focusAt)/.28):mode==='barrage'?1:mode==='return'?1-smooth((now-finAt-clickAt+.13)/.15):0
 if(factor)rect(-1510,-1400,3400,1400,alpha('#05040d',factor*.68))
 const suspended=mode==='focus',stroke=cuts.at(-1)
 let t=clock+sceneTime*.22
 for(let i=0;i<165;i++){
  let y=-((i*177.49-t*(490+i%19)+100000)%880),x=i*103.3%2250-880+y*.27
  line([x,y,x-3.4,y-16],i%3?'#c3dcff23':'#d5e5ff11',1)
 }
 for(let i=0;i<84;i++){
  const x=((i*79.36+t*43)%2085)-822,y=-((i*129.47+t*(161+i%12))%823)
  const q=suspended?smooth((now-focusAt)/.184):0
  if(suspended&&stroke){
   const l=stroke,d=sceneTime-l.time
   const k=1-smooth(d/.24)
   if(k>0)line([x,y,x+l.dx*k*117,y+l.dy*k*117],alpha(bio,k*.49),1.6)
  }
  oval(x,y,1.28,2+(1-q)*4,alpha(bio,.3+q*.5),-.26)
  if(i%4===0)glow(x,y,13,bio,.64)
 }
 for(let j=0;j<48;j++){
  let x=(j*199.4+t*54)%1910-681,y=-((j*31.7+t*24)%500)
  disk(x,y,1.3,'#ff96a591')
 }
}
function ground(w,h,s){
 let gy=round(h/2-cam.y*s)
 c.setTransform(1,0,0,1,0,0)
 if(gy>=h)return
 c.save()
 c.translate(0,gy);c.scale(1,-.91)
 c.globalAlpha=.68
 c.drawImage(world,0,0,w,gy,0,-gy,w,gy)
 c.restore()
 rect(0,gy,w,h-gy,grad(gy,gy+s*206,'#11163050','#080c20bc','#040711fb'))
 c.setTransform(s,0,0,s,w/2-cam.x*s,gy)
 rect(-1520,0,3470,1.8,'#cdd8f0ae')
 seed=111
 for(let i=0;i<308;i++){
  let x=rng()*2085-804,y=rng()**2*205
  rect(x,y,rng()*120,1+rng()*1.4,i%2?'#060a1a65':'#a2adf028')
 }
 for(let j=0;j<60;j++){
  let q=(sceneTime*.92+j*.133)%1
  c.beginPath();c.ellipse(rng()*1834-684,rng()*136,21*q,3*q,0,0,TAU);c.lineWidth=.9;c.strokeStyle=alpha('#94a5cc',.32*(1-q));c.stroke()
 }
}
function collected(u){
 for(let {tile,w,h,dx,dy,x,y,poly,id,tilt=0} of cutouts){
  let lift=smooth((u-.19)/.93),peel=smooth((u-.94)/.42),v=smooth((u-1.36-id*.077)/(.69-id*.077))
  if(result&&u>1.12&&u<2.24){
   const t=(u-1.12)/1.12
   const size=compact()?29:21
   c.save()
   c.globalAlpha=smooth(t/.12)*(1-smooth((t-.56)/.44))
   c.translate(x,y-(id===2&&organs.length===3?-70:113)-32*ease(t))
   const q=.8+.2*ease(t*6)+.15*sin(PI*clamp(t*5))
   c.scale(q,q)
   glow(0,-5,120,'#130820',1,43)
   const text='+'+credits(specimen(id).price)
   for(let [dx,dy] of [[-2,0],[2,0],[0,2],[0,-2]])label(text,dx,dy,size,'#160e22','center')
   label(text,0,0,size,'#ffe390','center','italic 900')
   c.restore()
  }
  if(v===1)continue
  let {light,tint}=specimen(id)
  y-=lift*43
  function at(t){
   const h=[201,89,298][id]
   return [mix(x,home()-35,t),mix(y,-74,t)-sin(PI*t)*h]
  }
  if(v){
   const ribbon=[]
   for(let j=0;j<21;j++){
    const k=j/20,a=at(max(0,v-k*.31))
    if(j%3===0)glow(...a,64,tint,.65*(1-k),37)
    ribbon.push(a)
   }
   for(let j=1;j<ribbon.length;j++){
    const k=1-j/21,seg=[...ribbon[j-1],...ribbon[j]]
    line(seg,alpha(tint,k*.91),18*k)
    line(seg,alpha(light,k),8*k)
    line(seg,alpha(rim,k*.84),2*k)
    const [a,b]=ribbon[j]
    disk(a,b+22*sin(j*2.24+u*22),2.5*k,light)
   }
  }
  c.save();c.translate(...at(v));c.rotate(tilt*(1-lift)+(id%2?-1:1)*(.16*lift+v*TAU))
  let size=(1+lift*.22+peel*.18)*(1-v*.92)
  c.scale(size,size)
  glow(0,0,142,light,.6)
  // Hold the actual carved piece until the seal fades, then shed its outer layer.
  if(peel<1){
   c.globalAlpha=1-peel
   c.drawImage(tile,dx,dy,w,h)
   shape(poly,null,'#ffce61',3)
   shape(poly,null,'#fffef0',1.2)
  }
  if(peel>0){
   c.globalAlpha=peel
   const origin=organForm(id).center
   c.translate(-origin[0],-origin[1])
   drawOrgan(id,sceneTime)
  }
  c.restore()
 }
}
function stamp(u){
 if(u>.95)return
 c.save();c.translate(0,-306);c.rotate(-.03)
 let v=smooth(u/.14)
 c.scale(1.24-v*.24,1.24-v*.24)
 c.globalAlpha=1-smooth((u-.52)/.43)
 // Stroked vermilion seal for the finishing beat
 let color='#df0b29'
 line([-118,-116,-118,114,71,114],color,2)
 line([-83,-116,103,-116,103,67],color,2)
 c.font='bold 194px "MS Mincho","Yu Mincho",serif';c.textAlign='center';c.fillStyle=color
 c.fillText('斬',-5,67)
 c.restore()
}
// Retain the last exposure when the scene stops. The countdown lives in the
// HUD, so even rain, reflections and afterimages can stay pixel-still.
let heldFrame=null
function render(){
 counterHud()
 if(mode==='menu'){menuScene();return}
 const current=cuts.at(-1)
 if(mode==='focus'&&current&&!aim&&now-current.releasedAt>=.82&&!counter&&!injuryMoving()){
  if(heldFrame?.stroke===current&&heldFrame.world===world&&heldFrame.cursor===cursor)return
  heldFrame={stroke:current,world,cursor}
 }else heldFrame=null
 const w=world.width,h=world.height,s=ratio*scale*cam.z
 c=world.getContext('2d',{alpha:false})
 c.setTransform(s,0,0,s,w/2-cam.x*s,h/2-cam.y*s)
 let u=now-finAt,post=u-breakAt,age=current?sceneTime-current.time:Infinity
 const state=visibleInjury(),hurt=reacting(state)&&!storm?.skin
 const entrance=arriving()
 const lowLanding=!entrance&&!freeAngle()&&hero.y>-102&&(mode==='focus'||mode==='return'&&u<.34)
 const detail=studyFrame()
 const beat=sealImpactBeat()
 if(beat)drawSealImpact(beat)
 else if(detail)detailBackdrop(detail,state)
 else if(mode==='impact'&&!storm&&slashEffect!=='classic')slashFX.impact(state,hurt,post)
 else if(mode==='impact'&&!storm){
  rect(-3500,-2200,7500,4400,'#050409')
  c.save();c.translate(offsetX,0)
  c.save()
  const u=smooth(post/.15)
  c.translate(0,-310)
  for(let j=0;j<116;j++){
   c.rotate(2.399)
   let x=220+sin(j*356)*87+65*u,y=10+j%27
   shape([x,0,1800,y,1800,-y-.2],j%7?'#c3012b':'#fff3e4')
  }
  c.restore()
  if(hurt)drawLoose(state,injuryPose(state),injuryTime)
  c.save()
  if(hurt){
   useMatrix(collapseFrame(state))
   paintInjured(recoilLayer,state,false)
   c.drawImage(recoilLayer,-450,-705,900,735)
  }else drawAlien()
  for(let l of cuts){
   c.save();c.translate(...l.center);c.rotate(l.theta)
   const length=l.half||1700
   shape([-length,0,-22,-24,l.half||1600,0,0,24],'#fb1639')
   rect(-length,-6,2*length,12,rim)
   for(const [a,b] of l.spans)if(b-a>52){
    star(a,0,55*(1-u),rim,.33)
    star(b,0,64*(1-u),rim,.12)
   }
   c.restore()
  }
  c.restore()
  if(hurt)drawLoose(state,injuryPose(state),injuryTime,true)
  fighter(hero,sceneTime);stamp(post);c.restore()
 }else{
  atmosphere()
  c.save();c.translate(offsetX,0)
  if(hurt)drawLoose(state,injuryPose(state),injuryTime)
  if(mode==='fall'||mode==='done'){
   if(spill)drawTethers()
   for(let b of chunks){
    if(b.mesh?.active){drawMesh(b);continue}
    c.save();c.translate(b.x,b.y)
    c.rotate(b.r)
    if(storm)c.drawImage(b.tile,b.sx,b.sy,b.w,b.h,b.dx,b.dy,b.w,b.h)
    else c.drawImage(b.tile,b.dx,b.dy,b.w,b.h)
    c.restore()
   }
   if(hurt)drawLoose(state,injuryPose(state),injuryTime,true)
   if(spill)drawFluid()
   if(mode==='fall'&&post<.51&&slashEffect==='pressure')slashFX.sprayTail(post)
   collected(post)
   if(storm)speedLines(0,-310,1-smooth((post-.15)/.53))
   else if(post<.52&&slashEffect==='classic')beam(cuts.at(-1),post,true)
  }else if(storm?.skin){
   drawBarrage()
  }else{
   c.save()
   if(hurt&&mode==='return')useMatrix(collapseFrame(state))
   drawReaction(state)
   c.restore()
   if(hurt)drawLoose(state,injuryPose(state),injuryTime,true)
   c.save()
   if(hurt&&mode==='return')useMatrix(collapseFrame(state))
   if(scanning())c.globalAlpha*=smooth((now-bout.scanAt-.28)/.4)
   organs.forEach((_,i)=>{
    if(review&&scanning()&&!choices()[review.choice].organs.includes(level().organs[i])){
     c.save();c.globalAlpha*=.19;drawOrgan(i,sceneTime);c.restore()
    }else drawOrgan(i,sceneTime)
   })
   if(hurt)drawInjuryScars(state)
   else scars()
   c.restore()
   if(!review&&!fighting()&&mode==='focus'&&current&&age>.09&&(!aim||dist(aim.a,aim.b)<=8))drawRegions(carve)
  }
  if(entrance)drawEntrance(review.entrance,now-review.started)
  else if(mode==='focus'){
   speedLines(hero.x,hero.y,max(1-ease((now-focusAt)/.32),1-ease(age/.24)))
   if(!cuts.length&&!scanning()){
    drawPressure(now-focusAt)
   }
  }
  if(mode==='return'){
   if(u<.34){
    const wake=[]
    for(let i=8;i>=0;i--){
     const lag=min(u,i*.009),p=landPose(u-lag)
     wake.push(p.x,p.y-9)
     if(i%2||!i)continue
     c.globalAlpha=(1-i/10)*.32*sin(u/.34*PI)
     fighter(p,sceneTime-lag,true)
    }
    c.globalAlpha=1
    line(wake,alpha(red,.64*sin(u/.34*PI)),3.5)
   }
   if(u>clickAt+.38)speedLines(home()-30,-61,1-ease((u-clickAt-.38)/.34))
  }
  if(!review&&fighting()&&(mode==='live'||mode==='focus'))drawMarks(state)
  if(scanning())scanLight()
  if(counter&&mode==='focus')drawCounter()
  for(let l of trails)sweep(l)
  for(let l of trails){spray(l);if(l.shellHits)shellDust(l)}
  if(mode==='return'&&hero.seal)shadeSeal(hero)
  if(!lowLanding&&!entrance)fighter(hero,sceneTime)
  particles()
  if(mode==='fall'&&slashEffect==='classic')stamp(post)
  if(freeAngle()&&aim)drawAim()
  c.restore()
 }
 if(!beat)ground(w,h,s)
 // At a low exit the samurai is in front of the wet roof. Keep the
 // rendered pose and next stroke anchored at the same point.
 if(detail||lowLanding){
  c.setTransform(s,0,0,s,w/2+(offsetX-cam.x)*s,h/2-cam.y*s)
  if(detail)drawDetail(detail)
  else fighter(hero,sceneTime)
 }
 c=screen2d
 c.setTransform(1,0,0,1,0,0)
 rect(0,0,canvas.width,canvas.height,'#040716')
 c.save()
 if(detail)c.translate(canvas.width/2,canvas.height/2)
 else c.translate(...cameraOrigin())
 c.rotate(cam.r)
 c.drawImage(world,-w/2,-h/2)
 c.restore()
 rect(0,0,canvas.width,canvas.height,shade)
 if(!detail&&!beat&&flash>.025&&mode!=='impact')rect(0,0,canvas.width,canvas.height,alpha('#fff1e9',flash))
 hud.classList.toggle('portraitShot',!bout&&mode==='focus'&&cuts.length<2&&now-focusAt<1.47&&(!cuts.length||age<.25))
 if(!review&&!scanning()&&!harvesting()&&mode==='focus'&&cuts.length<2&&(!aim||!cuts.length)){
  const t=now-focusAt
  const fast=cuts.length&&cuts[0].releasedAt-focusAt<.18
  gaze(fast?t+age:t,max(smooth((t-1.14)/.35),cuts.length?smooth((age-(fast?.072:0))/.19):0))
 }
 if(mode==='live')encounterTitle(now-started)
 if(!review&&!betweenPhases()&&!freeAngle()&&(mode==='live'||mode==='focus'))drawTarget(age)
 if(cutawayFinish())closeUp(u)
 if(mode==='barrage')barrageTitle()
 let letter=mode==='return'||mode==='impact'?1:mode==='barrage'?.4+.6*smooth((now-storm.start)/.3):mode==='fall'?1-smooth((post-1)/1.21):mode==='focus'?.4*ease((now-focusAt)/.27):0
 if(review)letter=compact()?1.95:1.34
 if(letter){
  rect(0,0,canvas.width,canvas.height*.055*letter,'#050509')
  rect(0,canvas.height,canvas.width,-canvas.height*.055*letter,'#050509')
 }
 if(review)filmTitles()
}
let lastTime=0
function frame(ms){
 let dt=min(.05,(ms-lastTime)*.001)
 lastTime=ms
 if(!paused&&!review?.held&&!armory.open){advance(dt);render()}
 requestAnimationFrame(frame)
}
function prepareEffects(){
 // Compile the clipped gradients and translucent layers at startup so their
 // first use doesn't hitch during the close-up or the extraction.
 const saved=c,buffer=surface(320,180)
 c=buffer.getContext('2d',{alpha:false})
 c.scale(buffer.width/canvas.width,buffer.height/canvas.height)
 // The narrow opening wipe uses a different clip from the wide shot.
 // Prime both before the first hunt so the return stays in motion.
 closeUp(.445)
 gaze(.05,0)
 closeUp(.84)
 gaze(.28,.19)
 c.setTransform(.24,0,0,.24,160,160)
 c.globalAlpha=.5;c.rotate(.3)
 drawOrgan(0,0);drawAlien()
 c.getImageData(0,0,1,1)
 c=saved
}
onresize=()=>{if(viewW!==innerWidth||viewH!==innerHeight)interruptClip();resize();render()}
surroundings();resize();openMenu();prepareEffects();requestAnimationFrame(frame)
function drawPressure(t){
 const q=ease(t/.25),hand=hero.x-15*hero.face,y=hero.y+2
 c.save();c.translate(hand,y)
 c.globalAlpha=q
 for(let i=0;i<55;i++){
  let v=(t*(1.28+i%6*.1)+i*.61803)%1,k=1-v
  let a=i*6.84+1.41*v,r=20+(150+i%7*23)*k*k
  let x=r*cos(a),z=r*sin(a)*.6-42*k
  if(z>-y+1)continue
  line([x,z,(r+5+k*38)*cos(a-.096),(r+5+k*38)*sin(a-.096)*.6-42*k],alpha(i%4?'#ff304e':'#ffde8a',sin(v*PI)*.93),1.2+v)
 }
 glow(0,0,149,'#ff083a',.88,75)
 glow(0,0,133,'#ff443e',.95,5)
 const pulse=.5+.5*sin(t*19)
 star(0,0,17+11*pulse,'#fff3b7',-.15)
 if(!hero.air){
  c.translate(0,-y-5);c.scale(1,.107)
  for(let i=0;i<3;i++){
   let v=(i/3+t*1.45)%1
   ring(0,0,36+v*138,alpha('#ff4359',1-v),7,PI+.12,TAU-.12)
  }
 }
 c.restore()
}
function skyPulse(x){
 const t=clock+sceneTime*.15
 c.save()
 c.translate(x+380,-452)
 const color=['#67ffde','#ff80d9','#afff68','#ac98ff','#59ddff','#ff5346'][stage]
 glow(-79,31,830,color,.27,400)
 for(let j=0;j<6;j++){
  const v=j/6
  c.beginPath();c.moveTo(-1720,72)
  c.bezierCurveTo(-710,-430+100*v,-336,157+110*v+53*sin(t*.35+j*.4),830,-405+v*263)
  c.bezierCurveTo(-156,-15,-770,-448+100*v,-1720,140)
  c.fillStyle=alpha(color,.036+.013*cos(j+t));c.fill()
 }
 c.rotate(-.27-.075*stage+.034*sin(t*.37))
 c.save();c.scale(1,.16)
 for(let r of [265,272,283,308]){
  ring(0,0,r,alpha(color,.66),r===272?13:3.6,PI+.88,TAU-.88)
 }
 c.restore()
 if(stage===5){
  disk(0,0,151,'#ef3522b5');glow(0,0,302,'#ff5117',.89)
  disk(0,-10,144,grad(-150,148,'#150920','#210e31','#651233'))
  ring(0,-10,144,'#ffad73',2)
  glow(-15,136,191,'#ff591a',.93,71)
 }else{
  disk(0,0,151,alpha(color,.105))
  ring(0,0,151,alpha(color,.58),2.6)
 }
 c.save();c.scale(1,.16)
 for(let r of [265,272,283,308]){
  ring(0,0,r,alpha(color,.62),r===272?13:3.6,0,PI)
 }
 c.restore()
 for(let i=0;i<75;i++){
  let a=(t*(.05+i%5*.009)+i*33.87)%PI,r=274+14*sin(i*12)
  disk(r*cos(a),r*.16*sin(a),.5+i%3*.51,rim)
 }
 c.restore()
}
