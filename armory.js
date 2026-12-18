// Equip immediately, just like the original selector. The display and
// test strokes have their own clock and never enter the recorded hunt.
;(()=>{
 const rack=$('#rack'),view=$('#showcase'),ctx=view.getContext('2d',{alpha:false})
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const keys=Object.keys(loadouts)
 const cards=keys.map(key=>{
  const card=document.createElement('button')
  card.type='button';card.value=key;card.setAttribute('role','radio')
  const art=surface(656,184)
  art.setAttribute('aria-hidden','true')
  card.append(art,loadouts[key][0])
  card.onclick=()=>key===slashEffect?show(true):select(key)
  rack.append(card)
  return card
 })
 // Paint each thumbnail once, on first use, with the same textures as
 // the close-ups. Restore the worn set before returning to the game.
 function fillRack(){
  try{
   for(const card of cards){
    katana.equip(card.value)
    katana.preview(card.firstChild)
    card.style.setProperty('--tone',katana.light)
   }
  }finally{katana.equip(slashEffect)}
 }
 function select(key){
  if(slashEffect!==key){
   chooseEffect(key)
   try{localStorage.setItem(effectKey,key)}catch{}
  }
  for(const card of cards){
   const active=card.value===key
   card.setAttribute('aria-checked',active)
   card.tabIndex=active?0:-1
   if(active)card.focus({preventScroll:true})
  }
  armory.style.setProperty('--weapon',katana.light)
  const [name,description]=loadouts[key]
  $('#armoryInfo h3').textContent=name
  $('#armoryInfo p').textContent=description
  show()
 }
 function cycle(n){select(keys[(keys.indexOf(slashEffect)+n+keys.length)%keys.length])}
 function open(){
  if(!rack.firstChild.hasAttribute('aria-checked'))fillRack()
  armory.showModal()
  select(slashEffect)
 }
 for(const entry of [menuEffect,panelEffect])entry.querySelector('button').onclick=open
 $('#closeArmory').onclick=$('#doneArmory').onclick=()=>armory.close()
 $('#testSlash').onclick=()=>show(true)
 armory.onkeydown=e=>{
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
   e.preventDefault()
   const vertical=e.key==='ArrowUp'||e.key==='ArrowDown'
   const twoRows=cards[2].offsetTop!==cards[0].offsetTop
   cycle((vertical&&twoRows?2:1)*(e.key==='ArrowLeft'||e.key==='ArrowUp'?-1:1))
  }
 }
 let startX
 view.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  startX=e.clientX;view.setPointerCapture(e.pointerId)
 }
 view.onpointerup=e=>{
  if(!e.isPrimary||startX==null)return
  const dx=e.clientX-startX
  if(abs(dx)>34)cycle(dx<0?1:-1)
  else if(abs(dx)<9)show(true)
  startX=null
 }
 view.onpointercancel=()=>{startX=null}
 armory.onclick=e=>{
  if(e.target!==armory)return
  const box=armory.getBoundingClientRect()
  if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)armory.close()
 }
 armory.onclose=()=>{
  if(armory.open)return
  cancelAnimationFrame(animation)
  startX=null
  if(mode==='menu')render()
 }
 window.addEventListener('resize',()=>{if(armory.open)show()})

 // The silhouette of the pass stays fixed as the player changes swords.
 // Use a local pattern so browsing never advances the world's random seed.
 function landscape(h){
  const flare=katana.flare,light=katana.light
  const mx=595,my=h*.46,r=min(h*.42,170)
  rect(0,0,1000,h,grad(0,h,'#060919','#172441','#313552','#090d1e'))
  glow(mx,my,735,flare,.62,h*1.27)
  glow(mx,my,428,light,.29,h*.77)
  ring(mx,my,r+11,alpha(light,.43),1.35)
  ring(mx,my,r+19,alpha(light,.24),2.1,-.8,2.4)
  ring(mx,my,r+25,alpha(light,.37),.8,3.5,5.6)
  disk(mx,my,r,grad(my-r,my+r,light,flare,alpha(flare,.08)))
  for(let i=0;i<47;i++){
   const x=500+sin(9.67*i+3)*478,y=(.12+(i*37%83)*.009)*h,w=45+127*(1+cos(4.23*i))
   shape([x-w,y,x+w,y-1,x+.35*w,y+(i%6)*.85],i%4===0?alpha(light,.17):'#17163238')
  }
  for(let j=0;j<3;j++){
   const ridge=[0,h]
   for(let x=0;x<=1000;x+=5){
    const a=x*.007+j*5
    const y=.67+.112*j-.25*abs(x-535)/535+.075*sin(a*2)+.04*cos(a*7)+.025*sin(a*17)+.012*cos(x+j)
    ridge.push(x,y*h)
   }
   shape(ridge.concat(1000,h),['#181c3a70','#10162db0','#0c1126'][j])
  }
  // A distant gate on the ridge to the right of the scabbard.
  c.save();c.translate(877,h*.77);c.scale(h/334,h/334)
  const ink='#0a1023'
  for(const side of [-1,1]){
   c.save();c.scale(side,1)
   shape([31,-97,39,-97,45,36,32,36],ink)
   c.restore()
  }
  rect(-55,-70,110,7,ink);rect(-4,-91,8,24,ink)
  shape([-75,-105,-42,-98,42,-98,75,-105,63,-93,24,-87,-24,-87,-63,-93],ink)
  c.restore()
  const shade=c.createLinearGradient(0,0,1000,0)
  shade.addColorStop(0,'#060919cd');shade.addColorStop(.42,'#080b1c00');shade.addColorStop(.77,'#080b1c00');shade.addColorStop(1,'#060919ad')
  rect(0,0,1000,h,shade)
  rect(0,h*.58,1000,h*.42,grad(h*.58,h,'#090d1e00','#090d1e5a','#090d1e'))
  for(let i=0;i<92;i++){
   const x=(i*377.71)%1000,y=(i*i*41.7)%(.87*h)+h*.06,s=1+i%6
   if(i%8===0)glow(x,y,15,flare,.8)
   shape([x-s,y+s*.35,x+s,y-s*.61,x+s*.38,y],alpha(light,.32+.1*(i%6)))
  }
 }
 function display(h,t){
  const size=min(5.65,h/49),draw=1-ease(t/.32)
  c.save();c.translate(500,h*.53+3);c.rotate(-min(.265,h*.00041))
  c.scale(size,size);c.translate(-36,-5)
  c.save();c.translate(-16+13*draw,16+2*draw)
  katana.sheath();c.restore()
  c.translate(-12*draw,0)
  katana.blade(110,true);katana.hilt()
  const shine=sin(PI*clamp((t-.1)/.52)),x=7+96*clamp((t-.1)/.52)
  if(shine>0){
   const y=2.1-7*(x/110)**2
   c.globalCompositeOperation='lighter'
   glow(x,y,18,katana.glint,shine*.86,7)
   star(x,y,12*shine,'#ffffff',-.05)
   star(x,y,5*shine,katana.light,.72)
  }
  c.restore()
 }
 // Sample the actual release renderers in isolation, slowing the two
 // short strokes down so the different edges and debris are readable.
 function demoSlash(h,t){
  const age=t*.53,post=age-.225
  if(slashEffect==='ink'&&age<.21){
   rect(0,0,1000,h,alpha('#fff1d3',.88*(1-smooth((age-.14)/.07))))
  }else if(slashEffect==='silver'||slashEffect==='pressure'){
   rect(0,0,1000,h,alpha('#05081b',.54*(1-smooth(post/.31))))
  }
  for(let i=0;i<2;i++){
   const a=age-i*.112
   if(a<0)continue
   const theta=(i?.62:-.95)*h/1000
   const cut={theta,index:i,center:[500,h*.53],spans:[[-310,310]],dx:cos(theta),dy:sin(theta),crosses:[]}
   if(slashEffect==='classic')beam(cut,a,true)
   else if(slashEffect==='pressure'||(slashEffect==='silver'&&post<.2))slashFX.pulse(cut,a,post)
   else slashFX.pulse(cut,a)
  }
 }
 let animation
 function show(test=false){
  cancelAnimationFrame(animation)
  const w=round(view.clientWidth*min(devicePixelRatio,2)),height=round(view.clientHeight*min(devicePixelRatio,2))
  if(!w||!height)return
  if(view.width!==w||view.height!==height){view.width=w;view.height=height}
  const h=height*1000/w,back=surface(w,height),saved=c
  try{
   c=back.getContext('2d',{alpha:false});c.scale(w/1000,w/1000)
   landscape(h)
  }finally{c=saved}
  const start=performance.now()
  function draw(ms){
   if(!armory.open)return
   const t=max(0,(ms-start)/1000),old=c
   c=ctx;c.save()
   try{
    c.drawImage(back,0,0);c.scale(w/1000,w/1000)
    display(h,test||reduced.matches?1:t)
    if(test)demoSlash(h,t)
   }finally{c.restore();c=old}
   if(t<(test?1.3:reduced.matches?0:.63))animation=requestAnimationFrame(draw)
  }
  draw(start)
 }
})()
