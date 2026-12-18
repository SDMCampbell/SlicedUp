// All props use the same joint. The guard stops at x=0, the blade points
// right, and the sheath starts at x=0 when closed. Only the artwork changes.
const katana=(()=>{
 const black='#080b1a',pearl='#fff3d7',brass='#ffca71',azure='#27528d',jade='#48ffe4'
 const sets={
  classic:{light:'#ffce7d',flare:'#ff4923',glint:'#aeeaff',wrap:'#16192c',braid:'#ef344e',metal:['#9c4923','#ffe298','#fffbd4','#a95222','#efad59']},
  silver:{light:'#c8f7ff',flare:'#358bff',glint:'#91eaff',wrap:'#e6fbff',braid:'#28598b',metal:['#5183bd','#d9f8ff','#ffffff','#678bbe','#b2edff']},
  ink:{light:'#ff6870',flare:'#f60b35',glint:'#ff684b',wrap:'#0d0a18',braid:'#fff0cb',metal:['#631629','#ff5748','#ff2940','#7d071e','#f94139']},
  pressure:{light:jade,flare:'#06c5aa',glint:'#49ffdb',wrap:'#22334f',braid:jade,metal:['#267485','#7bffe2','#22cab9','#093c52','#15999b']}
 }
 let id,kit,handle,caseArt,straight,drawn
 const finish=(a,b)=>grad(a,b,...kit.metal)
 function gem(x,y,w,h,color){
  shape([x-w,y,x,y-h,x+w,y,x,y+h],color)
 }
 // Draw once at macro-shot resolution. The short belt view and afterimages
 // then need only a few texture draws, even for the ribbed alien shell.
 const density=12
 function paint(x,y,w,h,fn){
  const saved=c,tile=surface(w*density,h*density)
  c=tile.getContext('2d')
  c.setTransform(density,0,0,density,-x*density,-y*density)
  c.lineCap='round';c.lineJoin='round'
  fn()
  c=saved
  return tile
 }
 function guard(){
  const trim=finish(-11,11)
  for(const side of [-1,1]){
   c.save();c.scale(1,side)
   if(id==='classic'){
    // Rounded gilt guard with pierced diamonds.
    shape([-6,-.25,-5.6,8,-4.6,10,-2.3,10.6,-.8,9.3,-.6,-.25],trim,black,.42)
    shape([-5,.1,-4.6,8.4,-3,9.6,-1.6,8.9,-1.4,.1],'#231931')
    gem(-3.2,6.85,1.1,1.65,brass)
    line([-4.9,2,-4.6,8.7],'#ffebbc',.23)
   }else if(id==='silver'){
    // A swept wing and a gold spine taper to a single point.
    shape([-7,-.3,-7,5.1,-10,8.3,-6.4,7.6,-8.1,12.4,-3.9,10.1,-1.2,5.5,-.6,-.3],trim,black,.45)
    shape([-6,3.6,-4,5.3,-7,10.8,-3.15,7,-2,2],azure)
    line([-6.8,11,-2.9,6.4,-2.5,2],brass,.5)
    gem(-4.4,5.9,1.05,1.65,rim)
   }else if(id==='ink'){
    // Square iron guard, vermilion border and a little ivory seal.
    shape([-6.8,-.4,-6.8,10.6,-1.2,10.6,-1.2,-.4],black,'#da1b36',.53)
    line([-5.9,3,-5.9,9.6,-2,9.6,-2,4],pearl,.28)
    rect(-5.3,5.5,2.7,3.1,'#ee2636')
    line([-4.55,8,-4.55,6.1,-3.34,6.1,-3.34,7.2,-4,7.2],pearl,.36)
   }else{
    // Two swept mandibles curl up beside the flat of the blade.
    shape([-7.8,-.4,-8.4,4.1,-5,7.7,-5.1,11.7,-1.8,9.3,3.5,12.2,1.2,7.6,-2,5,-1,-.4],
     grad(0,12,'#060e28','#1a3851','#46c0af','#d6ffcc'),black,.5)
    shape([-6,3.6,-4.1,7.8,.1,8.4,2.8,11.5,.4,7.6,-3.9,4.4],'#092238')
    line([-6,3,-3.9,6.6,.1,7.7,2,10.2],jade,.56)
   }
   c.restore()
  }
  if(id==='classic'){
   rect(-5.8,-1.1,5,2.2,trim)
   rect(-4.8,-1.3,3.4,2.6,'#231931')
   line([-4.9,-4,-4.9,4],'#ffebbc',.23)
  }else if(id==='silver'){
   rect(-7,-1.6,6.2,3.2,trim)
   gem(-4.3,0,2.7,3.6,azure);gem(-4.3,0,1.8,2.5,brass)
   star(-4.3,0,2.5,rim,.03)
  }else if(id==='ink'){
   rect(-6.54,-1.5,5.1,3,black)
   disk(-4,0,1.56,'#fd2443')
  }
  rect(-1.55,-4.8,1.55,9.6,finish(-4.8,4.8))
  if(id==='pressure'){
   oval(-5,0,3.5,5.2,black)
   oval(-4.9,0,2.5,4.3,jade)
   oval(-5,0,.88,3.4,'#063044')
   disk(-4.2,-2,.83,rim)
  }
 }
 function grip(){
  rect(-37,-4,33,8,black)
  rect(-36.5,-3.5,31.5,7,kit.braid)
  for(let n=0;n<6;n++){
   const x=-36.6+n*4.9
   shape([x,-3.6,x+2.8,-3.6,x+6.8,3.6,x+3.8,3.6],kit.wrap)
   shape([x,3.6,x+2.8,3.6,x+6.8,-3.6,x+3.8,-3.6],kit.wrap)
   line([x+.6,3.5,x+4.5,-3.45],id==='silver'?azure:'#606284',.34)
   if(id==='ink'&&n%2===0)line([x+1,3.45,x+4.9,-3.45],'#ef1639',.67)
  }
  const cap=finish(-4,4)
  rect(-38,-4,2.4,8,cap);rect(-8,-4,3,8,cap)
  rect(-36.3,-4,.4,8,black);rect(-7.2,-4,.38,8,black)
  guard()
 }
 function scabbard(){
  const trim=finish(-5,5)
  rect(0,-5,110,10,black)
  if(id==='classic'){
   rect(1,-4.6,108,9.2,grad(-5,5,'#a5b4d9','#283350','#080d1e','#170a1f','#962947'))
   line([6,-3.2,103,-3.2],'#818fb3',.39)
   for(let j=0;j<8;j++){
    const x=28+2*j
    shape([x,-4.8,x+1.65,-4.8,x-.1,4.8,x-1.8,4.8],grad(-5,5,'#ff9891','#e51a37','#790f31','#ca233f'))
   }
   rect(44,-5,1.3,10,trim)
   gem(54,0,5.5,3.6,brass);gem(54,0,4,2.6,'#3d1b2b');gem(54,0,2.4,1.5,'#ff3847')
   line([61,0,100,0],'#de3447',.44)
   rect(101,-5,1.6,10,'#ec2945')
  }else if(id==='silver'){
   rect(1,-4.65,108,9.3,grad(-5,5,'#5083c8','#ffffff','#e5fbff','#83caee','#28448b'))
   for(const side of [-1,1]){
    c.save();c.scale(1,side)
    shape([3,0,18,4.6,6,4.6],azure)
    shape([28,4.65,35,.2,61,.2,46,1.65,37,1.9,34,4.65],azure)
    shape([63,0,92,1.1,99,4.6,103,4.6,97,0],'#4266a2')
    line([39,3.4,55,1.5,75,1.2,94,2.6],'#ce892f',.41)
    c.restore()
   }
   for(const x of [30,33,95,99]){
    rect(x,-4.85,1.4,9.7,azure);rect(x+.47,-4.8,.54,9.6,brass)
   }
   for(const x of [45,63,81]){
    gem(x,0,7,4.6,'#153867');gem(x,0,5.1,3.9,brass);star(x,0,5,rim,.06)
   }
  }else if(id==='ink'){
   rect(1,-4.65,108,9.3,grad(-5,5,'#513845','#130e19','#090815','#391021'))
   shape([28,-4.5,90,-4.5,80,-2,101,-1.4,91,0,95,1.1,77,4.5,26,4.5],
    grad(-5,5,'#9c7058','#fff3df','#f4deb1','#bb8562'))
   disk(48,0,4.25,'#e81832')
   shape([28,4.3,45,1,52,-2.6,56,-1.2,69,-4.2,58,1,53,.2,46,2.9,42,2.5,37,4.4],black)
   shape([50,4.4,66,.5,76,-4.5,73,-1,88,-3.6,71,2.8,67,1.1,61,4.4],black)
   for(let j=0;j<26;j++)disk(33+(j*7.19)%49,3.57*sin(j*51),.13+.39*sin(j*16)**4,black)
   for(const x of [6,25,28,96,101])rect(x,-5,1.7,10,trim)
   line([75,3.3,104,-1.2],'#fc213c',.74)
  }else{
   rect(1,-4.85,108,9.7,grad(-5,5,'#285877','#09112e','#132644','#061327','#276877'))
   for(let j=0;j<8;j++){
    const x=12+j*12
    for(const side of [-1,1]){
     c.save();c.scale(1,side)
     shape([x-6,4.7,x+1,6,x+4,3.8,x+9,.3,x+2,1.6],grad(1,6,'#112740','#1f777a','#8fe4cf'),black,.36)
     line([x-5,4.3,x+.6,2.1,x+4,1.1],jade,.68)
     c.restore()
    }
    oval(x-.7,0,2.15,1.28,jade)
    disk(x-1,-.22,.5,rim)
   }
   oval(43,0,9.4,5.65,'#072038',-.06)
   oval(43,0,7,3.56,jade)
   oval(43,0,1.54,3.55,black)
   disk(44.7,-1.15,1.08,rim)
  }
  rect(0,-5.35,3.8,10.7,trim);rect(1.1,-5.35,.62,10.7,black)
  rect(4.7,-4.8,.64,9.6,trim)
  rect(104,-5,1,10,trim);rect(106,-5,4,10,trim)
 }
 function steel(curved){
  const y=x=>curved?-.00043*x*x:0
  const colors={
   classic:['#fffdf1','#85a6c8','#263158','#c2eaff'],
   silver:['#ffffff','#8bcdfc','#eefeff','#4e8dd5'],
   ink:['#e82941','#2c162a','#090714','#2a2239'],
   pressure:['#99ffd8','#148b9a','#053344','#0cbf97']
  }[id]
  const upper=[],lower=[]
  for(let i=0;i<=22;i++){
   const x=5*i,h=y(x),tip=curved?max(0,i-19):0
   upper.push(x,h-3-.31*tip)
   lower.unshift(x,h+3-6.85*(tip/3)**2)
  }
  shape(upper.concat(lower),black,black,.65)
  c.save();c.clip()
  for(let j=0;j<22;j++){
   const x=j*5
   c.save();c.translate(x,y(x));c.rotate(atan2(y(x+5)-y(x),5))
   rect(-.25,-4,5.5,8,grad(-3,3,...colors))
   c.restore()
  }
  if(id==='classic'){
   for(let x=2;x<102;x+=6)line([x,y(x)+.87,x+3,y(x+3),x+6,y(x+6)+.87],'#d9faff',.49)
   line([0,-1.74,28,y(28)-1.74,44,y(44)-1.84],'#801d36',.49)
  }else if(id==='silver'){
   for(let x=6;x<99;x+=12){
    gem(x,y(x),4,1.3,azure);gem(x,y(x),2.5,.88,brass)
    line([x+4,y(x),x+8,y(x+8)],'#f5b34e',.44)
   }
  }else if(id==='ink'){
   for(let x=0;x<106;x+=6){
    const h=y(x)
    shape([x,h+2.8,x+8,h+.52+.8*sin(x),x+3,h+1.88,x+12,h+1.1,x+7,h+3],pearl)
   }
   rect(4,-1.8,3.2,3.2,'#ff2840')
   line([4.9,.71,4.9,-1,6.4,-1,6.4,0,5.7,0],pearl,.39)
  }else{
   for(let x=0;x<106;x+=10){
    line([x,y(x),x+3,y(x+3)-.63,x+6,y(x+6)+.22,x+10,y(x+10)],jade,.62)
    shape([x+5,y(x+5),x+1,y(x+1)+2.7,x+8,y(x+8)],'#42eec6')
    oval(x+2.8,y(x+3)-.56,.99,.77,'#eaffdf')
   }
  }
  c.restore()
  line(upper,id==='ink'?'#ff3348':id==='classic'?brass:kit.glint,.68)
  line(lower,id==='ink'?pearl:id==='pressure'?jade:rim,1.13)
 }
 const textures=new Map()
 function equip(value){
  if(value===id)return
  id=value;kit=sets[id]
  if(!textures.has(value))textures.set(value,{
   handle:paint(-39,-13,39,26,grip),
   caseArt:paint(0,-7,110,14,scabbard),
   straight:paint(0,-4,110,8,()=>steel(false)),
   drawn:paint(0,-10,110,14,()=>steel(true))
  })
  ;({handle,caseArt,straight,drawn}=textures.get(value))
 }
 function sheath(length=110,lip=false){
  if(lip)c.drawImage(caseArt,0,0,17*density,caseArt.height,0,-7,17,14)
  else c.drawImage(caseArt,0,-7,length,14)
 }
 function hilt(){c.drawImage(handle,-39,-13,39,26)}
 function blade(length,free=false){
  if(length<=0)return
  if(free)c.drawImage(drawn,0,-10,length,14)
  else c.drawImage(straight,0,0,length*density,straight.height,0,-4,length,8)
 }
 function preview(target){
  const saved=c
  c=target.getContext('2d')
  c.clearRect(0,0,target.width,target.height)
  c.save();c.scale(target.width/164,target.height/46)
  c.translate(44,15);c.rotate(-.043)
  blade(110,true);hilt()
  c.translate(-13,16);sheath()
  c.restore()
  c=saved
 }
 return {equip,preview,sheath,hilt,blade,get light(){return kit.light},get glint(){return kit.glint},get flare(){return kit.flare}}
})()
