let stage=0,level=()=>levels[stage]
const compact=()=>viewW/viewH<.98, home=()=>compact()?385:650
let mode,now=0,started=0,clock=0,walk=0,step=0,bot=0,hero,cuts,cores,broken
let aim=null,focusAt,focusFrom,autoAt,finAt,result,score,chainAt,demo=false,demoAt,demoStep,demoMoves
let cam={x:245,y:-278,z:1,r:0},paused=false,keys=new Set(),facing=1,fall=0,pace=0
let fx=[],dusts=[],chips=[],chunks=[],trails=[],fragments,shake=0,flash=0,cutTime=0,breakAt=0,nextPulse=0
const dialog=$('dialog'),hud=$('main')
let review=null
const normalTip=()=>cores.length===1?'Cut a closed shape around the <em>amber crystal</em>':'Cut a separate shape around each <em>amber crystal</em>'
const dist=(a,b)=>hypot(b[0]-a[0],b[1]-a[1])
function reset(n=stage,playing=false){
 review=null
 stage=n%levels.length;demo=playing;demoAt=now;demoStep=0;mode='live';started=now;clock=0;walk=1;step=0;bot=-108
 aim=null;autoAt=Infinity;focusAt=Infinity;cutTime=-10;chainAt=-10;
 hero={x:home(),y:-61,face:1,blade:2.88,sheath:1,low:0,run:0,air:0}
 keys.clear();fall=0;pace=0;facing=1
 cam={x:compact()?55:243,y:-278,z:1,r:0};shake=flash=score=0
 cuts=[];fx=[];dusts=[];chips=[];trails=[];chunks=[];fragments=null
 if(dialog.open)dialog.close()
 paused=false;hud.classList.remove('hidden')
 $('#sector').innerHTML='<b>'+pad(stage+1)+'</b>'+level().name
 $('#chain').textContent='';$('#par').textContent='PAR  '+pad(level().par)
 updateRig();assess();ui()
}
function updateRig(){
 paintMech(clock,walk,step)
 cores=level().cores.map(localPoint)
 targets=level().cores.map(([x,y,kind,r])=>gems[kind].map(([u,v])=>localPoint([x+u*r,y+v*r])))
}
function ui(){
 let n=carve.regions.filter(q=>q.state==='free').length
 $('#progress').innerHTML=carve.regions.map(q=>'<i class="coin '+q.state+'"></i>').join('')+'<span class="small">'+n+' / '+cores.length+' CUT FREE</span>'
 $('#num').textContent=pad(cuts.length);$('#tally .small').textContent=cuts.length===1?'Slash':'Slashes'
 $('#finish').hidden=!cuts.length||demo
 $('#undo').hidden=!cuts.length||demo
 $('#watch').hidden=!!cuts.length&&!demo
 $('#watch').lastChild.textContent=demo?'Play':'Demo'
 $('#prompt').innerHTML=demo?'Demo · Click to play':broken.some(Boolean)?'<span class="bad">Crystal hit</span> · Undo the last slash':carve.ready?'<b>Cut free</b> · Sheathing…':cuts.length?advice(carve):normalTip()
}
function note(value){
 chainAt=now;$('#chain').textContent=value;$('#chain').style.opacity='1'
}
function slashLine(a,b){
 let len=dist(a,b),dx=(b[0]-a[0])/len,dy=(b[1]-a[1])/len
 let side=([x,y])=>dx*(y-a[1])-dy*(x-a[0])
 let k=side([0,-300])
 let center=[dy*k,-300-dx*k],pos=d=>[center[0]+dx*d,center[1]+dy*d]
 let from=-365,to=365
 for(let j=0;j<2;j++){
  let dl=j?dy:dx
  if(abs(dl)<.0001)continue
  let v=((j?-592:-340)-center[j])/dl,w=((j?-53:340)-center[j])/dl
  from=max(from,min(v,w));to=min(to,max(v,w))
 }
 return {side,dx,dy,center,pos,a:pos(from),b:pos(to),theta:atan2(dy,dx),valid:to-from>45&&abs(k)<299}
}
function intersect(l,m){
 let d=m.dx*l.dy-m.dy*l.dx
 if(abs(d)<.04)return null
 let p=l.pos(-m.side(l.center)/d)
 if(abs(p[0])<300&&p[1]>-585&&p[1]<-36)return p
}
function strike(a,b){
 if(dist(a,b)<15)return
 let l=slashLine(a,b)
 if(!l.valid){note('SWIPE ACROSS THE MACHINE');return}
 if(cuts.length>=10){note('SHEATHE OR UNDO');return}
 let breach=targets.some(p=>touches(l,p))
 let near=!breach&&targets.some(p=>min(...p.map(v=>abs(l.side(v))))<13)
 let crosses=cuts.map(m=>intersect(l,m)).filter(Boolean)
 let fast=now-cutTime<.91
 if(cuts.some(m=>abs(m.side(l.center))<5&&abs(m.dx*l.dy-m.dy*l.dx)<.032)){note('ALREADY CUT');return}
 if(mode==='live')focus()
 const old=hero
 if(!cuts.length)drawSound()
 l.gesture=[a,b]
 l.time=now;l.sign=cuts.length%3===2?1:-1;l.start=old;l.index=cuts.length;l.crosses=crosses
 l.bonus=breach?0:(fast?95:0)+(near?150:0)+min(3,crosses.length)*85
 l.title=breach?'CRYSTAL HIT':near?'CLOSE CUT':crosses.length?'CROSS CUT':fast?'QUICK DRAW':'CLEAN CUT'
 cuts.push(l);trails.push(l);cutTime=now;assess();ui()
 note(l.title+(l.bonus?'   +'+l.bonus:''))
 let end=l.b,face=l.dx>0?-1:1
 hero={x:end[0],y:end[1],face,blade:l.theta+l.sign*1.1,air:1,angle:.46*l.sign}
 cutSound(cuts.length,breach,near)
 puff(old.x,old.y,10,1)
}
function focus(){
 focusAt=now;mode='focus';focusFrom={...hero};pace=0;fall=0
 snapshotArmor()
}
function undo(){
 if(mode!=='focus'||demo)return
 aim=null
 if(!cuts.length)return reset()
 let l=cuts.pop();hero=l.start;cutTime=cuts.at(-1)?.time??-10
 trails=trails.filter(t=>t!==l);assess();ui();note('UNDO')
 soundTone(580,270,.14,.09)
}
const baseScore=()=>cores.length*1200
const fitBonus=()=>round(carve.regions.reduce((s,q)=>s+(q.fit||0)*900,0))
function sheathe(){
 if(mode!=='focus'||!cuts.length)return
 mode='return';finAt=now;aim=null;autoAt=Infinity;focusFrom={...hero}
 fragments=explode()
 hud.classList.add('hidden');nextPulse=0;breakAt=igniteAt+.08+min(1.1,cuts.length*.137)
 result=carve.ready
 score=max(0,baseScore()+fitBonus()+(level().par-cuts.length)*260+cuts.reduce((a,l)=>a+l.bonus,0))
 rush(.24,.26)
}
function landPose(u){
 let v=smooth(u/.34),p=focusFrom,h=sin(v*PI)
 let x=mix(p.x,home()-86,v)+68*ease((u-.31)/.34),y=mix(p.y,-61,v)-min(137,max(14,600+p.y))*h
 let crouch=smooth((u-.28)/.09)*(1-smooth((u-.39)/.35))
 return {x,y:y+20*crouch,face:1,angle:h*TAU,air:h,low:crouch,blade:2.85+v*TAU+1.09*h,sheath:1-gapAt(u)/366}
}
function striking(l,age){
 let s=clamp(age/.05),v=1-(1-clamp((age-.033)/.089))**2,q=smooth(age/.17),f=l.dx>0?-1:1
 let x=mix(mix(l.start.x,l.a[0],ease(s)),l.b[0],v),y=mix(mix(l.start.y,l.a[1],ease(s)),l.b[1],v)
 return {x,y,face:f,angle:l.sign*(.36+sin(q*PI)*1.15),air:1,blade:l.theta+l.sign*mix(-3.7,1.17,q)}
}
function controlHero(dt){
 let r=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)
 if(demo)r=now-demoAt>.29&&now-demoAt<(compact() ? .41 : .74)?-1:0
 if(r)facing=-r
 pace=mix(pace,r,1-Math.exp(-dt*19))
 hero.x=clamp(hero.x+pace*dt*495,-369,compact()?412:862)
 fall+=dt*1950;hero.y+=fall*dt
 if(hero.y>=-61){if(fall>500){puff(hero.x,-8,12);thud(.19)}hero.y=-61;fall=0}
 hero.face=facing;hero.run=abs(pace);hero.air=clamp((-61-hero.y)/90)
 hero.low=abs(pace)*.52;hero.angle=-.19*abs(pace);hero.blade=2.91+.15*sin(clock*2)+hero.run*.35
 if(hero.run>.45&&!hero.air&&random()<dt*22)puff(hero.x,-8,2,.54)
}
function advance(dt){
 if(paused)return
 now+=dt
 let elapsed=now-started
 if(mode==='live'){
  clock+=dt;walk=1-smooth((elapsed-.66)/.51);step=min(elapsed,1.1)*TAU
  bot=-108*(1-smooth(elapsed/1.14))
  if((elapsed>=.49&&elapsed-dt<.49)||(elapsed>=.99&&elapsed-dt<.99)){
   let x=elapsed<.9?103:-103
   puff(x,-12,18);thud(.3);shake=4
  }
  updateRig();controlHero(dt)
 }else if(mode==='focus'){
  if(cuts.length){
   let age=now-cutTime,l=cuts.at(-1)
   hero=striking(l,age)
   hero.y+=sin(max(0,age-.2)*3)*6-12*sin(ease((age-.12)/.57)*PI)
   hero.angle+=l.sign*.4*ease((age-.12)/.54)
   hero.blade+=l.sign*1.03*ease((age-.13)/.49)
   if(!aim&&now>autoAt)sheathe()
  }else{hero.low=ease((now-focusAt)/.2);hero.y=focusFrom.y+hero.low*20;hero.sheath=1}
 }else if(mode==='return'){
  let u=now-finAt
  hero=landPose(u)
  if(u>=.34&&u-dt<.34){puff(home()-86,-10,22,1.2);thud(.35);shock(home()-86,-25,124,'#fff4ef');shake=5}
  if(u>=.53&&u-dt<.53)slideSound()
  if(u>=clickAt&&u-dt<clickAt){
   snapSound();shake=12;flash=.25
   burst(home()-32,-59,47,1.45)
   for(let i=1;i<4;i++)shock(home()-32,-59,161*i,'#ff485d',.85)
  }
  if(u>.36&&fragments){
   let batches=max(1,Math.ceil(dt*72))
   while(batches-->0)if(fragments.next().done){fragments=null;break}
  }
  let interval=(breakAt-igniteAt-.08)/cuts.length
  while(nextPulse<cuts.length&&u>igniteAt+nextPulse*interval){
   let l=cuts[nextPulse];l.burn=now
   impactSound(nextPulse++);shake=9;flash=.13
   for(let p of [l.center,...l.crosses]){burst(...p,23,1);shock(...p,130,'#ff3446')}
  }
  if(u>=breakAt){mode='impact';flash=1;shake=17;finalSound();while(fragments&&!fragments.next().done){}}
 }else if(mode==='impact'&&now-finAt>breakAt+.151){
  mode='fall';shake=16;flash=.32
  for(let l of cuts)for(let i=0;i<5;i++){let p=l.pos(random()*395-197);burst(...p,13,1.6)}
 }else if(mode==='fall'){
  let u=now-finAt-breakAt
  debris(dt,u)
  if(u>=1.36&&u-dt<1.36){
   for(let {x,y} of cutouts){shock(x,y,140,'#ffbe43',.5);burst(x,y,47,1.2)}
   if(cutouts.length)collectSound();else thud(.44)
  }
  if(u>=2.05&&u-dt<2.05&&cutouts.length){burst(home()-33,-76,48,1);shock(home()-33,-76,130,'#ffce74');shake=4}
  if(u>(demo?3.2:2.53))finish()
 }
 if(demo||review)playDemo()
 for(let l of trails){
  if(!l.fired&&now-l.time>.077){
   l.fired=true;shake=10;flash=.105
   for(let d of [-133,133])burst(...l.pos(d),14,.82)
   for(let p of l.crosses){burst(...p,10,.85);shock(...p,53,'#ffafbd',.27)}
   burst(...l.b,13,.85)
  }
 }
 trails=trails.filter(l=>now-l.time<.8)
 if(now-chainAt>1.23)$('#chain').style.opacity='0'
 if(!aim)track(dt)
 shake*=Math.exp(-dt*17);flash*=Math.exp(-dt*20)
}
function track(dt){
 let x=246,y=-278,z=1,r=0,k=4
 let age=now-cutTime,l=cuts.at(-1)
 if(mode==='live'){
  x+=bot*.24+(hero.x-650)*.28;y+=min(0,hero.y+61)*.18
  z=1+.016*sin(clock*.76)
 }else if(mode==='focus'){
  x=185;y=-280;r=.025;z=1.08
  if(l){
   x=hero.x*.42;y=-302+.22*(hero.y+302);z=1.15+.13*(1-ease((age-.1)/.43))
   r=(l.index%2?-1:1)*(-.035-.063*(1-ease((age-.1)/.58)))
   k=age<.14?22:5
  }
 }else{
  let u=now-finAt,d=u-breakAt
  x=245;y=-283;k=9
  if(u<clickAt){x=337;r=.043;z=1.13;k=13}
  else if(d<0){x=195;r=-.036;z=1.045}
  else{
   let v=1-smooth((d-.56)/1.42)
   x=247-v*80;r=-.104*v;z=1+v*.098;k=12
  }
 }
 if(compact()){
  z*=mode==='focus'&&cuts.length?1.09:1
  x=mode==='focus'?x*.25:66+bot*.42+(hero.x-home())*.19
 }
 const m=1-Math.exp(-dt*k)
 cam.x=mix(cam.x,x,m);cam.y=mix(cam.y,y,m);cam.z=mix(cam.z,z,m);cam.r=mix(cam.r,r,m)
}
function playDemo(){
 let u=now-demoAt
 if(mode==='live'&&u>.74){
  focus()
  demoMoves=[
   [[260,65],[-260,35]],
   [[-255,36],[255,-135]],
   [[89,-230],[27,233]],
   [[-36,218],[-88,-222]]
  ].map(pair=>pair.map(localPoint))
 }
 if(mode!=='focus')return
 let at=review ? .62+demoStep*.68 : [1.56,2.26,2.96,3.68][demoStep]
 if(demoStep<demoMoves.length&&u>at-.165){
  let [a,b]=demoMoves[demoStep]
  aim={a,b:a.map((v,j)=>mix(v,b[j],smooth((u-at+.165)/.16)))}
  if(u>=at){aim=null;strike(a,b);demoStep++}
 }
 if(u>(review?demoMoves.length*.68+.49:4.29))sheathe()
}
// Keep the frozen rig and exact gestures. Compress only the pauses between cuts.
function replay(){
 review={cuts,score,result,carve,broken,cutouts}
 demoMoves=cuts.map(l=>l.gesture)
 demoStep=0;demoAt=now
 cuts=[];trails=[];chips=[];fx=[];chunks=[];dusts=[];cutTime=-10
 hero={x:home(),y:-61,face:1,blade:2.88,sheath:1}
 cam={x:compact()?55:243,y:-278,z:1,r:0}
 focus();assess();ui()
}
function showPanel(tag,title,html,buttons){
 paused=true
 $('#eyebrow').textContent=tag;$('h1').textContent=title;$('#summary').innerHTML=html
 $('#actions').replaceChildren()
 buttons.forEach(([s,f],i)=>{
  let b=document.createElement('button');b.textContent=s
  if(i===buttons.length-1)b.className='solid'
  b.onclick=()=>{if(ac&&!offline)ac.resume();dialog.close();paused=false;f()};$('#actions').append(b)
 })
 dialog.showModal();$('#actions').lastChild.focus()
}
function finish(){
 mode='done'
 if(demo){reset(0);return}
 if(review){
  cuts=review.cuts;score=review.score;result=review.result
  cutouts=review.cutouts;carve=review.carve;broken=review.broken;review=null;aim=null
 }
 let best=0,last=stage===levels.length-1
 if(result)try{
  let id='kiru:carve:'+stage
  best=max(score,+localStorage.getItem(id));localStorage.setItem(id,best)
 }catch{}
 let grade=score>=baseScore()+360?'S':score>=baseScore()?'A':score>=baseScore()*.84?'B':'C'
 showPanel(pad(stage+1)+'   /   '+level().name,
 result?(last?'All clear':cores.length>1?'Crystals secured':'Crystal secured'):broken.some(Boolean)?'Crystal fractured':'Incomplete cut',
 result?'<div class="flex"><span class="rank">'+grade+'</span><strong>'+score.toLocaleString()+' PTS</strong>  '+(best?' · Best '+best.toLocaleString():'')+'</div>'+cuts.length+' slashes &nbsp; / &nbsp; Par '+level().par+' &nbsp; / &nbsp; +'+cuts.reduce((s,l)=>s+l.bonus,0)+' style<br><br>+'+fitBonus()+' precision':
 '<p>'+advice(carve)+'</p>',
 result?[['Retry',()=>reset()],['Replay',replay],[last?'Play again':'Next target',()=>reset(stage+1)]]:[['Retry',()=>reset()]])
 if(result)showCutouts()
}
function pause(){
 if(paused)return
 if(ac&&!offline)ac.suspend()
 aim=null;keys.clear()
 showPanel('Kiru   /   Midnight Protocol','Paused',
 '<p><strong>Drag to slash.</strong> Your line extends across the machine. Use three or more cuts to enclose each amber crystal in its own piece. Keep every edge on the armor. A red slash would break a crystal.</p><p>A cyan outline means the piece is free. Sheathing starts automatically when all pieces are free. Cut closer for precision points or chain quick crossings for style.</p><p><strong>A / D</strong> Move &nbsp; <strong>W</strong> Jump &nbsp; <strong>Z</strong> Undo &nbsp; <strong>R</strong> Restart<br><strong>P</strong> Demo &nbsp; <strong>M</strong> Sound &nbsp; <strong>Esc</strong> Pause</p>',
 [['Restart',()=>reset()],['Resume',()=>{}]])
}
function togglePause(){
 if(!paused)pause()
 else if(mode!=='done'){if(ac&&!offline)ac.resume();dialog.close();paused=false}
}
function pos(e){
 let x=(e.clientX-viewW/2)/(scale*cam.z),y=(e.clientY-viewH/2)/(scale*cam.z)
 return [x*cos(cam.r)+y*sin(cam.r)+cam.x-bot,y*cos(cam.r)-x*sin(cam.r)+cam.y]
}
canvas.onpointerdown=e=>{
 if(paused||!e.isPrimary)return
 enableAudio()
 if(review){finish();return}
 if(demo){reset(0);return}
 if(e.button===2){sheathe();return}
 if(e.button||!['live','focus'].includes(mode))return
 canvas.setPointerCapture(e.pointerId)
 if(mode==='live')focus()
 aim={a:pos(e),b:pos(e)}
}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointermove=e=>{if(aim&&!demo&&!review&&e.isPrimary)aim.b=pos(e)}
canvas.onpointerup=e=>{
 if(!aim||!e.isPrimary||demo||review||e.button)return
 let a=aim.a;aim=null
 if(dist(a,pos(e))<15&&!cuts.length){hero=focusFrom;mode='live';focusAt=Infinity;return}
 strike(a,pos(e))
}
canvas.onpointercancel=()=>{aim=null}
dialog.oncancel=e=>{e.preventDefault();togglePause()}
function toggleDemo(){enableAudio();reset(0,!demo)}
$('#watch').onclick=toggleDemo
$('#help').onclick=togglePause
$('#finish').onclick=sheathe
$('#undo').onclick=undo
$('#reset').onclick=()=>reset()
$('#sound').onclick=toggleAudio
document.addEventListener('visibilitychange',()=>{
 if(!ac||offline)return
 if(document.hidden)ac.suspend()
 else if(!paused||mode==='done')ac.resume()
})
onblur=()=>{keys.clear();if(!demo)aim=null}
onkeydown=e=>{
 if(paused||e.repeat)return
 enableAudio()
 if(review&&e.code!=='KeyM'){
  if(e.code==='Escape'||e.code==='Space'){e.preventDefault();finish()}
  return
 }
 if(e.code==='Space'){e.preventDefault();sheathe()}
 if(e.code==='Escape')togglePause()
 if(e.code==='KeyZ')undo()
 if(e.code==='KeyR')reset()
 if(e.code==='KeyP')toggleDemo()
 if(e.code==='KeyM')toggleAudio()
 if(['KeyW','ArrowUp'].includes(e.code)&&mode==='live'&&fall===0){fall=-844;puff(hero.x,-10,10);rush(.15,.1)}
 keys.add(e.code)
}
onkeyup=e=>keys.delete(e.code)
