// Run after node build.cjs. Exercise the public offline build without saving media.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=require('node:url').pathToFileURL(require('node:path').resolve('Kiru.html')).href
async function trial(browser,width,height){
 const phone=width<600
 const page=await browser.newPage({viewport:{width,height},hasTouch:phone,isMobile:phone})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.addInitScript(()=>{
  const raf=requestAnimationFrame
  window.requestAnimationFrame=f=>f.name==='frame'?0:raf.call(window,f)
  window.tick=(frames,hz=60)=>{
   for(let i=0;i<frames;i++)advance(1/hz)
   render()
  }
 })
 await page.addInitScript(require('./fight-setup.cjs'))
 await page.goto(url)
 const button=page.locator('#through')
 if(phone)await button.tap()
 else await button.click()
 await page.evaluate(()=>tick(99))
 const cdp=await page.context().newCDPSession(page)
 const touch=(type,down)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,
  touchPoints:down?[{x:width*.47,y:height*.48}]:[]})
 async function down(){
  if(phone)return touch('Start',true)
  await page.mouse.move(width*.47,height*.48)
  await page.mouse.down()
 }
 const up=()=>phone?touch('End',false):page.mouse.up()
 await down()
 await up()
 const before=await page.evaluate(()=>{tick(79);return counterAge()})
 await down()
 assert(await page.evaluate(age=>{
  tick(255)
  return !!aim&&counterAge()===age&&!threat.hidden&&timer.hidden&&fighting()
 },before))
 await up()
 await page.keyboard.press('r')
 await page.evaluate(()=>tick(100))
 await page.keyboard.press('f')
 await page.keyboard.press('ArrowUp')
 await page.keyboard.press('Enter')
 await page.evaluate(()=>tick(91))
 await page.keyboard.press('f')
 assert(await page.evaluate(()=>{
  const t=injuryTime;tick(222)
  return t===injuryTime&&aim.keyboard&&!threat.hidden&&!!projectedExit()
 }))
 await page.keyboard.press('f')
 await page.keyboard.press('z')
 assert(await page.evaluate(()=>{tick(1);return !counter&&threat.hidden&&!cuts.length}))
 const result=await page.evaluate(()=>{
  let checks=0
  const check=(ok,label)=>{if(!ok)throw Error(label);checks++}
  function start(name='through',id=0){
   startMode(name,id);tick(99)
   const live=bout?.live
   focus()
   check(!counter&&threat.hidden,'state leaked into next hunt')
   if(fighting()&&stage===0){
    const posed=injuryRig.limbs.filter(p=>p.kind==='arm').map(p=>p.joints[1])
    check(posed.every((p,i)=>dist(p,live[i])<.001)&&dist(eyePoint(),live[2])<.001,'marker drift')
   }
  }
  function swing(p,n=48){strike(originPoint(),p);tick(n)}
  for(const hz of [30,60,120]){
   start();swing([0,-85],0)
   tick(Math.floor(windup*hz)-1,hz)
   check(!counter.result&&counter.arm,'early claw '+hz)
   tick(3,hz)
   check(counter.result==='hit'&&counter.hits===1,'no guard break '+hz)
   tick(hz,hz)
   check(flash<.001&&shake<.01,'stuck flash')
   start();swing([0,-85],0);tick(Math.floor(windup*hz)-1,hz)
   swing([0,-150],0);tick(Math.ceil(.17*hz),hz)
   check(counter.result==='dodge'&&counter.hits===0,'late escape '+hz)
  }
  start();swing([0,-85],117)
  const target=counter.target.slice(),wrist=sourceOf(counter)
  check(dist(wrist,counter.arm.joints[2])>70,'missing arm windup')
  swing(armMark(counter.arm,injuryPose(injuryState())),16)
  check(counter.result==='interrupt','severed arm still attacked')
  undo();render()
  check(!counter.result&&!counter.stop&&!dist(counter.target,target)&&dist(wrist,sourceOf(counter))<.001,'undo did not rewind attack')
  swing([0,-150],17)
  check(!dist(counter.target,target)&&threat.textContent.includes('Clear'),'moving lock')
  tick(30)
  check(counter.result==='dodge','claw dodge')
  start();swing(eyePoint())
  check(disabledParts(injuryState())[2]&&!$('#prompt').textContent.includes('eye'),'eye-first progress')
  start();swing([0,-159],116)
  swing(armMark(counter.arm,injuryPose(injuryState())),18)
  check(counter.result==='interrupt'&&disabledParts(injuryState()).join()==='true,true,false','remaining arm')
  tick(65)
  check(!counter.arm&&!counter.result&&threat.classList.contains('eye'),'no beam after losing arms')
  const {a,u,v}=lance(counter)
  check(inDanger(counter,[a[0]+800*u,a[1]+800*v]),'beam too short')
  check(!inDanger(counter,[a[0]+800*u-55*v,a[1]+800*v+55*u]),'beam too wide')
  const eye=eyePoint(),at=injuryTime
  aim={a:originPoint(),b:eye};tick(245)
  check(at===injuryTime,'aim did not freeze danger')
  aim=null;swing(eye,1);swing([0,-320],1)
  check(fighting()&&bout.wonAt&&!buffered.length&&counter.stop!==undefined,'did not stop combat inputs')
  tick(10)
  check(counter.result==='interrupt','final blow missed beam')
  tick(20)
  check(scanning()&&picker.hidden&&!cuts.length,'early picker or stray harvest slash')
  tick(45)
  check(!picker.hidden&&organs.length===2&&!counter,'no bounty choice')
  check(disabledParts(injuryState()).every(Boolean)&&injuryState().loose.length>1,'regrown arms')
  chooseBounty(1)
  check(harvesting()&&organs.length===1&&specimen(0).name==='Venom gland'&&baseScore()===2200,'wrong bounty')
  revisitScan()
  check(!picker.hidden&&organs.length===2,'cannot change selection')
  chooseBounty(2)
  swing(organs[0],25)
  check(broken[0]&&!counter,'harvest damage disabled')
  undo();tick(1)
  check(!broken.some(Boolean)&&disabledParts(injuryState()).every(Boolean),'harvest undo restored enemy')
  for(let choice=0;choice<3;choice++){
   start()
   check(!$('#bounty').innerText.includes('CR')&&picker.hidden,'early organ reveal')
   swing(organs[0],42);sheathe()
   check(!broken.some(Boolean)&&!carve.ready&&timer.hidden&&mode==='focus','early harvest damage or sheath')
   undo()
   enterHarvest(choice)
   check(!cuts.length&&!counter&&disabledParts(injuryState()).every(Boolean),'fight did not carry over')
   check(baseScore()===[1800,2200,4000][choice],'wrong price')
   for(const pair of aimedDemo()){strike(...pair);tick(36)}
   check(!counter&&threat.hidden&&carve.ready&&cuts.length===par(),'harvest route '+choice)
   tick(430)
   const earnings=score
   check(mode==='done'&&result&&score>baseScore()&&cutouts.length===organs.length,'failed payout')
   document.querySelector('#actions button:nth-child(3)').click();tick(62)
   check(fighting()&&review,'missing replay fight')
   tick(900)
   check(mode==='done'&&!review&&result&&score===earnings&&bout.choice===choice,'changed replay')
  }
  for(const name of ['through','omnislash']){
   start(name)
   if(!freeAngle())enterHarvest()
   else check(!bout&&$('#bounty').textContent.includes('Pulse heart'),'no immediate harvest')
   const path=freeAngle()?examples[0].map(pair=>pair.map(localPoint)):aimedDemo()
   for(const pair of path){strike(...pair);tick(2)}
   tick(49)
   check(!buffered.length&&carve.ready&&!counter&&cuts.length===par(),name+' fast par')
   tick(80)
   check(mode==='return'&&result&&score>0,name+' secured payout')
   for(let i=1;i<levels.length;i++){
    start(name,i)
    const first=freeAngle()?examples[i][0].map(localPoint):aimedDemo()[0]
    strike(...first);tick(155)
    check(cuts.length===1&&(freeAngle()?!counter&&!bout&&threat.hidden:fighting()&&!!counter),name+' encounter '+i)
   }
  }
  start('omnislash')
  strike([-245,-75],[260,-75]);tick(185)
  check(!counter&&!bout&&!timer.hidden&&mode==='focus','Omnislash started a fight')
  start();swing([0,-85],360)
  check(mode==='defeat'&&paused&&score===0&&dialog.open,'no loss')
  return checks
 })
 await page.keyboard.press('Escape')
 assert(await page.evaluate(()=>dialog.open&&mode==='defeat'&&paused))
 await page.keyboard.press('Enter')
 assert(await page.evaluate(()=>!paused&&mode==='live'&&!counter&&style==='through'&&fighting()))
 assert.deepEqual(errors,[])
 console.log(width,result,'combat checks plus input, loss and retry passed')
 await page.close()
}
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{for(const [w,h] of [[1280,800],[390,844]])await trial(browser,w,h)}
 finally{await browser.close()}
})()
