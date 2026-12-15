// Cut the frozen armor texture into convex bodies, retaining the cut boundaries.
function clipSide(p,l,s){
 let out=[]
 for(let i=0;i<p.length;i++){
  let a=p[i],b=p[(i+1)%p.length],u=l.side(a)*s,v=l.side(b)*s
  if(u>=0)out.push(a)
  if((u<0)!=(v<0))out.push(a.map((x,j)=>mix(x,b[j],u/(u-v))))
 }
 return out
}
function* explode(){
 // Use the exact regions tested during aim. Never add decorative fractures.
 cutouts=[]
 const saved=c
 for(let {poly:p,salvage} of carve.cells){
  let xs=p.map(a=>a[0]),ys=p.map(a=>a[1])
  let x=min(...xs),y=min(...ys),w=max(...xs)-x,h=max(...ys)-y
  if(w*h<1)continue
  const occupied=contactProfile(p,y,y+h)
  if(!occupied.length)continue
  let tile=surface(w*1.4,h*1.4);c=tile.getContext('2d')
  c.scale(1.4,1.4);c.translate(-x,-y);path(p.flat());c.clip()
  drawArmor()
  cores.forEach((_,i)=>crystal(i,now))
  c.globalCompositeOperation='source-atop'
  for(let l of cuts){
   let a=[...l.pos(-800),...l.pos(800)]
   line(a,'#ff6a0e55',44);line(a,'#ff8e35',13);line(a,'#ffdf9b',8);line(a,'#fffadc',4)
  }
  let u=occupied.reduce((a,b)=>a+b[0],0)/occupied.length,v=occupied.reduce((a,b)=>a+b[1],0)/occupied.length
  if(salvage!==undefined){
   let [cx,cy]=cores[salvage]
   cutouts.push({tile,w,h,dx:x-cx,dy:y-cy,x:cx,y:cy,poly:p.map(([a,b])=>[a-cx,b-cy]).flat(),id:salvage})
  }else chunks.push({tile,w,h,dx:x-u,dy:y-v,x:u,y:v,bounds:occupied.map(([a,b])=>[a-u,b-v]),
    vx:u*1.63+random()*220-110,vy:(v+320)*.71-114-random()*295,r:0,spin:(random()-.5)*7,rest:false,bounces:0})
  c=saved;yield
 }
 c=saved
}
function debris(dt,u){
 let d=dt*mix(.22,1.28,smooth((u-.27)/.79))
 for(let b of chunks){
  if(b.rest)continue
  b.x+=b.vx*d;b.vy+=1610*d;b.y+=b.vy*d;b.r+=b.spin*d
  let low=-Infinity,lever,cs=cos(b.r),sn=sin(b.r)
  for(let [x,y] of b.bounds){
   let v=x*sn+y*cs
   if(v>low){low=v;lever=x*cs-y*sn}
  }
  if(b.y+low>0){
   b.y=-low
   if(b.vy+lever*b.spin>90&&b.bounces<3){
    if(b.vy>360){puff(b.x+lever,-3,10,.65);burst(b.x+lever,-8,10,.52);thud(.055)}
    b.spin=.5*b.spin-clamp(lever*.033,-2,2)
    b.vy=-abs(b.vy)*.26;b.vx*=.63;b.bounces++
   }else b.rest=true
  }
 }
}
function shock(x,y,r,col,d=.42){fx.push({x,y,r,col,t:now,d})}
function burst(x,y,n,m=1){
 for(let i=0;i<n;i++){
  let a=random()*TAU,s=(80+random()*980)*m
  chips.push({x,y,t:now,d:.19+random()*.61,vx:cos(a)*s,vy:sin(a)*s-99,length:.012+random()*.045,col:i%4===0?'#ff8447':i%3===0?'#fffce9':'#ffd179'})
 }
}
function puff(x,y,n,m=1){
 for(let i=0;i<n;i++)dusts.push({t:now,d:.39+random()*.71,x,y,vx:(random()-.5)*481*m,vy:-random()*80*m,r:(16+random()*46)*m})
}
function particles(){
 let slow=mode==='focus'||mode==='impact'
 dusts=dusts.filter(p=>now-p.t<p.d)
 for(let p of dusts){
  let v=(now-p.t)/p.d,x=p.x+p.vx*(1-(1-v)**3)*.38,y=p.y+p.vy*v,a=p.r*(.29+v)
  glow(x,y,a*1.9,'#c4d3fd',.3*(1-v),a*1.4)
  disk(x,y,a*.72,alpha('#c7d4f9',.23*(1-v)**2))
 }
 fx=fx.filter(p=>now-p.t<p.d)
 for(let p of fx){
  let v=(now-p.t)/p.d,r=p.r*(1-(1-v)**2)
  ring(p.x,p.y,r,alpha(p.col,1-v),1+6*(1-v)**3)
  ring(p.x,p.y,r*.97,alpha('#fffafa',1-v),2)
  ring(p.x,p.y,r*.99,alpha(p.col,(1-v)*.26),13)
 }
 chips=chips.filter(p=>now-p.t<p.d)
 for(let p of chips){
  let v=now-p.t,f=1-v/p.d,s=v*(slow?.48:.88)*(1-.37*v)
  let x=p.x+p.vx*s,y=p.y+p.vy*s+630*s*s
  if(y>0)continue
  let a=p.length*f*1.35
  line([x,y,x-p.vx*a,y-(p.vy+1260*s)*a],alpha(p.col,f*1.7),1+f)
 }
}
function beam(l,age,fire=false){
 let a=fire?-1770:-368,b=fire?1770:368,fade=fire?1-smooth(age/.56):1-smooth(age/.37)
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
function scars(){
 let u=now-finAt
 for(let l of cuts){
  let age=now-l.time
  if(age<.045)continue
  if(mode==='return'&&u>clickAt){
   line([...l.pos(-395),...l.pos(395)],'#ff1d41',2)
   if(l.burn!==undefined)beam(l,now-l.burn,true)
  }else beam(l,age)
  for(let p of l.crosses){glow(...p,48,'#ffbbb5',.73);star(...p,11+39*(1-ease(age/.51)),rim,l.theta)}
 }
}
function drawAim(){
 let {a,b}=aim
 if(dist(a,b)>8){
  let l=slashLine(a,b)
  if(l.valid){
   let candidate=partition(cuts.concat(l))
   let col=candidate.broken.some(Boolean)?'#ff3749':candidate.ready?cyan:'#edfdff'
   drawRegions(candidate,true)
   line([...l.pos(-395),...l.pos(395)],alpha(col,.88),2.2)
   for(let i=0;i<targets.length;i++)if(touches(l,targets[i]))shape(targets[i].flat(),'#ff203aa8',red,4)
  }
 }
 line([...a,...b],rim,2);disk(...a,4,rim);ring(...b,19,'#ffffffba',2);disk(...b,3,rim)
}
// Sweep strip between the moving hand and the outer cutting edge. Each sample
// follows the dash, so the crescent unwinds behind the character as they travel.
function sweep(l){
 let age=now-l.time
 if(age>.69)return
 let fade=1-smooth((age-.105)/.51),v=smooth(age/.173)
 c.save();c.globalAlpha=fade
 for(let j=0;j<=7;j++){
  let t=.026+j*.012
  if(age<t)continue
  c.globalAlpha=.38*fade*(.46+j/12);fighter(striking(l,t),now,true)
 }
 c.globalAlpha=fade
 let out=[],inside=[],edge=[],hair=[],tip
 for(let i=0;i<=74;i++){
  let q=i/74,t=mix(smooth((age-.19)/.49)*.79,v,q)
  let travel=smooth(t*1.7+.013)
  let cx=mix(l.a[0],l.b[0],travel),cy=mix(l.a[1],l.b[1],travel)
  let theta=l.theta+l.sign*(-3.72+4.97*t)
  let radius=(98+238*sin(PI*t)**.7+42*travel)*(.5+.5*ease(q*4))
  let wide=(.19+.73*sin(PI*t)**.82)*ease(q*4)
  let point=(d,offset=0)=>[cx+cos(theta+offset)*d,cy+sin(theta+offset)*d]
  tip=point(radius)
  out.push(...tip);inside.unshift(...point(radius*(1-wide)))
  edge.unshift(...point(radius*(1-.07*wide)))
  hair.push(...point(radius+9+6*sin(t*7)))
 }
 let head=striking(l,min(.154,age))
 shape([...out,...inside],'#ed002ba3')
 shape([...out,...edge],'#ff334c')
 line(out,'#ff989e',2.2);line(hair,'#ff344a',1.4)
 if(age<.25){line([head.x,head.y,...tip],alpha('#ffe2dc',1-smooth((age-.1)/.15)),3);star(head.x,head.y,54,rim,l.theta)}
 let angle=l.theta+l.sign*1.18
 let hx=l.b[0]+cos(angle)*79,hy=l.b[1]+sin(angle)*79
 if(age>.12){glow(hx,hy,73,'#ff203e',.74);star(hx,hy,33,rim,angle)}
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
 for(let j=0;j<3;j++)c.drawImage(city[j],x-1500-parallax*(.14+j*.18),-760)
 c.drawImage(haze,245-1500,-740)
 let factor=mode==='focus'?ease((now-focusAt)/.28):mode==='return'?1-smooth((now-finAt-clickAt+.13)/.15):0
 if(factor)rect(-1510,-1400,3400,1400,alpha('#05040d',factor*.68))
 let t=clock+now*.22
 for(let i=0;i<165;i++){
  let y=-((i*177.49-t*(490+i%19)+100000)%880),x=i*103.3%2250-880+y*.27
  line([x,y,x-3.4,y-16],i%3?'#c3dcff23':'#d5e5ff11',1)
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
  let q=(now*.92+j*.133)%1
  c.beginPath();c.ellipse(rng()*1834-684,rng()*136,21*q,3*q,0,0,TAU);c.lineWidth=.9;c.strokeStyle=alpha('#94a5cc',.32*(1-q));c.stroke()
 }
}
function collected(u){
 for(let {tile,w,h,dx,dy,x,y,poly,id} of cutouts){
  let lift=smooth((u-.19)/.93),v=smooth((u-1.36)/.69)
  if(v===1)continue
  y-=lift*43
  function at(t){return [mix(x,home()-35,t),mix(y,-74,t)-sin(PI*t)*(164+id*69)]}
  if(v)for(let j=1;j<14;j++){
   let a=at(max(0,v-.022*j));glow(...a,57,'#ff9039',.59-j*.036);disk(...a,13-j*.91,'#ffe595')
  }
  c.save();c.translate(...at(v));c.rotate((id%2?-1:1)*(.16*lift+v*TAU))
  let size=(1+lift*.22)*(1-v*.92)
  c.scale(size,size)
  glow(0,0,142,'#feb832',.6)
  c.drawImage(tile,dx,dy,w,h)
  shape(poly,null,'#ffce61',3)
  shape(poly,null,'#fffef0',1.2)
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
function render(){
 const w=world.width,h=world.height,s=ratio*scale*cam.z
 c=world.getContext('2d',{alpha:false})
 c.setTransform(s,0,0,s,w/2-cam.x*s,h/2-cam.y*s)
 let u=now-finAt,post=u-breakAt,age=now-cutTime
 if(mode==='impact'){
  rect(-3500,-2200,7500,4400,'#050409')
  c.save();c.translate(bot,0)
  drawArmor();c.globalCompositeOperation='lighter';for(let i=0;i<4;i++)drawArmor();c.globalCompositeOperation='source-over'
  for(let l of cuts)line([...l.pos(-1610),...l.pos(1610)],'#ffffff',20)
  fighter(hero,now);stamp(post);c.restore()
 }else{
  atmosphere()
  c.save();c.translate(bot,0)
  if(mode==='fall'||mode==='done'){
   for(let b of chunks){
    c.save();c.translate(b.x,b.y);c.rotate(b.r);c.drawImage(b.tile,b.dx,b.dy,b.w,b.h);c.restore()
   }
   collected(post)
   if(post<.52)beam(cuts.at(-1),post,true)
  }else{
   drawArmor()
   cores.forEach((_,i)=>crystal(i,now))
   scars()
   if(mode==='focus'&&(!aim||dist(aim.a,aim.b)<=8)&&now-cutTime>.09)drawRegions(carve)
  }
  if(mode==='focus'){
   speedLines(hero.x,hero.y,max(1-ease((now-focusAt)/.32),1-ease(age/.24)))
   if(!cuts.length){
    label('居合',hero.x,hero.y-132,51,'#ff364a','center','normal')
    glow(hero.x-37,hero.y-11,88,'#ed143e',.81)
   }
  }
  if(mode==='return'){
   if(u<.34){
    for(let i=1;i<8;i++){
     c.globalAlpha=(1-i/8)*.48
     fighter(landPose(max(0,u-.021*i)),now,true)
    }
    c.globalAlpha=1
    let from=landPose(max(0,u-.149))
    line([from.x,from.y,hero.x,hero.y],red,6)
   }
   if(u>clickAt&&u<clickAt+.62){
    let q=sin((u-clickAt)/.62*PI)
    glow(home()-32,-63,160,'#ffbe7f',q,22);star(home()-32,-63,q*86,rim,.22)
   }
   if(u>clickAt+.38)speedLines(home()-30,-61,1-ease((u-clickAt-.38)/.34))
  }
  for(let l of trails)sweep(l)
  fighter(hero,now)
  particles()
  if(mode==='fall')stamp(post)
  if(aim)drawAim()
  c.restore()
 }
 ground(w,h,s)
 c=screen2d
 c.setTransform(1,0,0,1,0,0)
 rect(0,0,canvas.width,canvas.height,'#040716')
 c.save()
 c.translate(canvas.width/2+sin(now*196)*shake*ratio,canvas.height/2+cos(now*247)*shake*ratio*.73)
 c.rotate(cam.r)
 c.drawImage(world,-w/2,-h/2)
 c.restore()
 rect(0,0,canvas.width,canvas.height,shade)
 if(flash>.025&&mode!=='impact')rect(0,0,canvas.width,canvas.height,alpha('#fff1e9',flash))
 if(mode==='return')closeUp(u)
 let letter=mode==='return'||mode==='impact'?1:mode==='fall'?1-smooth((post-1)/1.21):mode==='focus'?.4*ease((now-focusAt)/.27):0
 if(letter){
  rect(0,0,canvas.width,canvas.height*.055*letter,'#050509')
  rect(0,canvas.height,canvas.width,-canvas.height*.055*letter,'#050509')
 }
}
let lastTime=0
function frame(ms){
 let dt=min(.05,(ms-lastTime)*.001)
 lastTime=ms
 if(!paused){advance(dt);render()}
 requestAnimationFrame(frame)
}
onresize=()=>{resize();render()}
surroundings();resize();reset();requestAnimationFrame(frame)
