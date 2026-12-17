// Cinematic replay. Keep original events separate from the simulated cuts.
function openTake(speed){
 setFilmSpeed(speed)
 holdFilm(false)
 cinema.hidden=false
 review.started=now
 soundTone(65,39,.75,.22,0,.075)
 noise(340,1700,.74,.53,.065,.24,.18)
 review.times=cueSheet(review.cuts,entranceDuration)
 mapFilm()
 hero={...review.cuts[0].start}
}
function cueSheet(lines,lead){
 let at=lead
 return lines.map((l,i)=>{
  if(i)at+=clamp(.165+.21*(l.releasedAt-lines[i-1].releasedAt),.205,.405)
  return at
 })
}
function frameShot(x,y,z,r=0){
 cam.x=x+offsetX;cam.y=y;cam.z=z
 // Limit roll to the overscan available at this aspect ratio.
 const edge=min(.117,.158*viewW/viewH,.213*viewH/viewW)
 cam.r=clamp(r,-edge,edge)
}
function directShot(){
 updateFilm()
 const detail=studyFrame()
 if(detail)return followDetail(detail)
 // The full-speed and half-speed edits use the continuous gameplay camera.
 if(mode==='return'&&review.speed!==1)return
 if(mode==='return'||mode==='impact'||mode==='fall'){
  const u=now-finAt,d=u-breakAt
  if(u<.56){
   const q=smooth(u/.47)
   frameShot(mix(140,home()-117,q),mix(-266,-92,q),mix(1,2.17,q),.057)
  }else{
   const pull=smooth((u-clickAt)/.77)
   const settle=ease((d-.12)/1.1)
   frameShot(mix(26,compact()?55:204,settle),mix(-303,-236,settle),mix(2.05,1.055,pull)+.155*settle,-.092*(1-settle))
  }
  return
 }
 if(mode!=='focus')return
 if(arriving())return frameEntrance(review.entrance,now-review.started)
 if(scanning()){
  const t=now-bout.scanAt,q=smooth((t-.21)/.83)
  const chosen=choices()[review.choice].organs
  let x=0,y=0
  for(const entry of chosen){
   const p=localPoint(entry)
   x+=p[0]/chosen.length;y+=p[1]/chosen.length
  }
  frameShot(mix(110,x,q),mix(-292,y,q),mix(1.08,chosen.length>1?1.61:2.32,q),.047*(1-q))
  return
 }
 const l=cuts.at(-1)
 if(l){
  const age=sceneTime-l.time,follow=smooth((age-.018)/.18)
  const [x,y]=l.center
  const key=review.cuts[l.index]===review.signature.peak
  const tight=key||l.index%2||l.index===review.cuts.length-1
  const push=follow*(key?.81:tight?.71:.46)
  const cx=mix(x,l.b[0],push),cy=mix(y,l.b[1],push)
  const reachX=abs(l.b[0]-cx)+105,reachY=abs(l.b[1]-cy)+105
  const z=min((tight?1.42:1.04)+push*.7,viewW*.46/(scale*reachX),viewH*.39/(scale*reachY))
  frameShot(cx,cy,z,-l.dx*.082+l.dy*.045)
 }else{
  const q=smooth((now-demoAt)/review.times[0])
  frameShot(hero.x-(compact()?55:118),hero.y-25,mix(2.05,3.06,q),mix(-.059,.026,q))
 }
}
const filmMark=[...document.querySelectorAll('header .logo path')].map(p=>new Path2D(p.getAttribute('d')))
function filmLogo(x,y,w){
 c.save();c.translate(x,y);c.scale(w/160,w/160)
 c.fillStyle='#ff2948';c.fill(filmMark[0])
 c.fillStyle='#fff';c.fill(filmMark[1],'evenodd')
 c.restore()
}
function filmTitles(){
 const w=canvas.width,h=canvas.height,t=now-review.started
 const s=min(w/1000,h/620),phone=compact()
 c.save()
 const detail=studyFrame()
 if(!detail&&filmStroke()&&(cuts.length===review.cuts.length||review.cuts[cuts.length-1]===review.signature.peak)){
  const l=cuts.at(-1),age=sceneTime-l.time-dash.hit
  if(age>=0&&age<.19)inkImpact(l,age/.19)
 }
 if(!detail&&review.speed===1&&filmRate()<.99){
  const size=phone?w*.055:s*30
  c.translate(w*.5,h*(phone?.76:.82));c.scale(size,size)
  glow(0,0,8,'#020318',1,2.5)
  label(review.signature.peak.title,0,0,1,'#ffe0a1','center','italic 900')
 }else if(mode==='fall'&&now-finAt-breakAt>2.06){
  const u=now-finAt-breakAt-2.06,q=ease(u/.29)
  rect(0,0,w,h,alpha('#02040f',q*.76))
  c.globalAlpha=q
  const size=phone?w*.077:s*59
  c.translate(w*.5,h*.51+size*(1-q)*.43);c.scale(size,size)
  filmLogo(-1.12,-1.86,2.24)
  c.letterSpacing='.025em'
  label(review.signature.lead.name.toUpperCase(),0,0,1,'#fff9ed','center','italic 900')
  c.letterSpacing='.13em'
  label(pad((review.finishedBout?.spent||0)+review.cuts.length)+' SLASHES   /   '+credits(review.score),0,.68,.28,'#ff6378','center')
 }else if(scanning()){
  const u=now-bout.scanAt,q=ease((u-.32)/.27)
  c.globalAlpha=q*(1-smooth((u-1.24)/.18))
  const size=phone?w*.062:s*36
  c.translate(w*.5,h*(phone?.72:.762)+size*.42*(1-q));c.scale(size,size)
  glow(0,0,8,'#020316',1,2.85)
  c.letterSpacing='.18em'
  label('02   /   HARVEST',0,-.62,.36,cyan,'center')
  c.letterSpacing='0px'
  label(choices()[review.choice].name.toUpperCase(),0,.54,1,'#ffffff','center','italic 900')
 }else if(t<entranceDuration){
  const q=ease(t/.27),out=smooth((t-.662)/.175)
  const size=phone?w*.073:s*49
  c.translate(w*(phone?.093:review.entrance.side<0?.61:.072),h*(phone?.282:.515))
  c.scale(size,size)
  c.globalAlpha=1-out
  glow(2.3,-.5,7,'#030610',.99,3.4)
  c.translate(-.74*(1-q)+out*.47,0)
  path([-1,-3,10*q,-3,10*q-2,2,-1,2]);c.clip()
  filmLogo(.06,-1.54,1.97)
  c.letterSpacing='.035em'
  label(level().name.toUpperCase(),0,0,1,'#fff8ef','left','italic 900')
  c.letterSpacing='.145em'
  label('HUNT '+pad(stage+1)+'   /   '+style.toUpperCase(),.54,.54,.266,'#ffd9dc')
  shape([-.035,.56,.1,.24,.45,.24,.29,.56],'#ff2847')
 }
 c.restore()
}
function inkImpact(l,q){
 const w=canvas.width,h=canvas.height
 c.save()
 const bar=h*(compact()?.10725:.0737)
 c.beginPath();c.rect(0,bar,w,h-2*bar);c.clip()
 c.translate(w/2,h/2)
 c.rotate(l.theta+cam.r)
 const reach=hypot(w,h)
 const inner=min(w,h)*(.255+.43*ease(q))
 c.globalAlpha=(1-q)*.87
 for(let i=0;i<54;i++){
  const a=TAU*i/54+.054*sin(i*17)
  const x=cos(a),y=sin(a),k=reach*.006*(2+sin(i*41))
  const d=inner*(1.28+.34*sin(i*4.2))
  shape([x*d,y*d,x*reach-y*k,y*reach+x*k,x*reach+y*k,y*reach-x*k],i%7?'#02030c':'#ff2545')
 }
 c.restore()
}
// Read the original take before swapping in combat or retiming any cut.
function readStyle(){
 const traits=[]
 const earn=(name,why)=>traits.push({name,why})
 if(cuts.length===cutLimit())earn('Thousand Cuts','All organs destroyed')
 else if(result){
  if(organs.length>1)earn('Eclipse','All '+organs.length+' organs recovered')
  if(harvesting()&&!bout.battle.some(l=>l.responses?.some(q=>q.result==='hit')))earn('Untouchable','Fight won without a hit')
  const gaps=cuts.slice(1).map((l,i)=>l.releasedAt-cuts[i].releasedAt)
  if(gaps.length>=2&&max(...gaps)<=.55+1e-6)earn('Ghost','Every harvest gap ≤ 550 ms')
  if(cuts.length<=par())earn('Surgeon',cuts.length+' harvest cuts · Par '+par())
 }
 if(!traits.length)earn('Reaper',cuts.length+' cuts')
 const battle=harvesting()?bout.battle:[]
 let peak=cuts.at(-1),best=-1
 for(const l of [...battle,...cuts]){
  const previous=battle[l.index-1]?.injury
  const removed=battle.includes(l)?goals().filter(g=>disabledAt(l.injury,g)!==undefined&&
   (!previous||disabledAt(previous,g)===undefined)).length:0
  const weight=l.crosses.length*2+(l.title==='CLOSE CUT'?6:0)+removed*5+(l.shellHits?.length?1:0)
  if(weight>best||weight===best&&!battle.includes(peak)){peak=l;best=weight}
 }
 return {traits,lead:traits[0],peak,shots:chooseDetails(battle,cuts,peak)}
}
const cinema=$('#cinema')
function mapFilm(){
 const {times,harvest,cuts:opening,signature}=review
 const tail=harvest||opening,barrage=tail.length===cutLimit()
 const second=harvest?cueSheet(harvest,times.at(-1)+.39+1.42+.32):times
 const end=barrage?2.14+clickAt+.68:.52+igniteAt+.08+min(1.1,tail.length*.137)
 review.duration=second.at(-1)+end+3.28
 const markers=$('#filmLine')
 markers.querySelectorAll('b').forEach(el=>el.remove())
 review.peakAt=Infinity
 const moments=signature.shots.size?[...signature.shots.keys()]:[signature.peak]
 for(const l of moments){
  const start=(opening.includes(l)?times:second)[l.index]
  const at=start+(signature.shots.get(l)?.enter??dash.hit)
  review.peakAt=min(review.peakAt,at)
  const marker=document.createElement('b')
  marker.style.left=100*at/review.duration+'%'
  markers.append(marker)
 }
}
function updateFilm(){
 const progress=mode==='fall'?1-(3.28-(now-finAt-breakAt))/review.duration:(now-review.started)/review.duration
 $('#filmLine i').style.transform='scaleX('+clamp(progress)+')'
 const label=mode==='barrage'?'Barrage':mode==='return'?'Sheathe':
  mode!=='focus'?'Release':arriving()?'Approach':scanning()?'Scan':fighting()?'Fight':'Harvest'
 if($('#chapter').textContent!==label)$('#chapter').textContent=label
}
$('#leaveFilm').onclick=()=>finish()
function holdFilm(held){
 review.held=held
 const btn=$('#holdFilm')
 btn.setAttribute('aria-label',held?'Play replay':'Pause replay')
 btn.querySelector('path').setAttribute('d',held?'M5 4L15 10L5 16Z':'M6 3v14M14 3v14')
 if(ac&&!offline)(held?ac.suspend():ac.resume())
}
$('#holdFilm').onclick=()=>holdFilm(!review.held)
function rewindFilm(){
 const speed=review.speed
 restoreTake()
 replay(speed,{sameTake:true})
}
$('#againFilm').onclick=rewindFilm
function setFilmSpeed(n){
 review.speed=n
 $('#filmSpeed').textContent=n===2?'½×':'1×'
 $('#spotFilm').setAttribute('aria-pressed',String(n===1))
}
function filmStroke(){
 // The limit stroke enters barrage on release, before the automatic passes.
 return cuts.length&&(mode==='focus'||mode==='barrage'&&now-storm.start<rushAt)
}
function filmRate(){
 if(review.speed===2)return .5
 const d=activeDetail()
 if(d)return detailRate(d,sceneTime-cuts.at(-1).time)
 if(review.speed!==1||!filmStroke()||review.cuts[cuts.length-1]!==review.signature.peak)return 1
 const age=now-cuts.at(-1).releasedAt
 return 1-.55*smooth(age/.036)*(1-smooth((age-.125)/.095))
}
$('#filmSpeed').onclick=()=>setFilmSpeed(review.speed===2?0:2)
$('#spotFilm').onclick=()=>{
 const next=review.speed===1?0:1
 if(next===1&&now-review.started>review.peakAt)rewindFilm()
 setFilmSpeed(next)
}
