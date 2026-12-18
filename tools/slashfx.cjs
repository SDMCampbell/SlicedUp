// Run against the same offline file as the player. No screenshots or clips.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=require('node:url').pathToFileURL(require('node:path').resolve('Kiru.html')).href
const effects=['classic','silver','ink','pressure']
async function test(browser,width,height){
 const phone=width<500
 const page=await browser.newPage({viewport:{width,height},hasTouch:phone})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.addInitScript(require('./fight-setup.cjs'))
 await page.addInitScript(()=>{
  const raf=requestAnimationFrame.bind(window)
  window.requestAnimationFrame=fn=>fn.name==='frame'?0:raf(fn)
  window.tick=n=>{for(let i=0;i<n;i++)advance(1/60)}
  window.check=(ok,label)=>{
   if(!ok)throw Error([label,slashEffect,style,level().name,mode].join(' '))
  }
  window.solve=(name,i)=>{
   muted=true
   startMode(name,i);tick(99);focus();enterHarvest()
   for(const pair of freeAngle()?examples[i].map(pair=>pair.map(localPoint)):aimedDemo()){
    strike(...pair);tick(30)
   }
   check(carve.ready,'setup failed')
   sheathe()
  }
 })
 await page.goto(url)
 const menu='#menu .slashEffect button',panel='dialog .slashEffect button'
 const tap=selector=>phone?page.tap(selector):page.click(selector)
 const current=selector=>page.textContent(selector+' span')
 async function equip(selector,effect){
  await tap(selector)
  await tap('#rack button[value="'+effect+'"]')
  assert.equal(await page.locator('#rack [aria-checked=true]').getAttribute('value'),effect)
  await tap('#testSlash')
  await tap('#doneArmory')
  assert.equal(await page.evaluate(()=>slashEffect),effect)
 }
 assert.deepEqual(await page.locator('#rack button').evaluateAll(nodes=>nodes.map(o=>o.value)),effects)
 assert.equal(await current(menu),'Classic red')
 // The modal owns all keyboard input, including the title screen's Enter.
 await tap(menu)
 await page.keyboard.press('ArrowLeft')
 assert.equal(await page.evaluate(()=>document.activeElement.value),'pressure')
 await page.keyboard.press('Enter')
 assert(await page.evaluate(()=>mode==='menu'&&armory.open))
 if(phone){
  const cdp=await page.context().newCDPSession(page)
  const {x,y,width,height}=await page.locator('#showcase').boundingBox()
  for(const [type,position] of [['touchStart',.8],['touchMove',.5],['touchMove',.25],['touchEnd',0]]){
   await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:position?[{x:x+position*width,y:y+height/2}]:[]})
  }
 }else await page.keyboard.press('ArrowRight')
 assert.equal(await current(menu),'Classic red')
 await page.keyboard.press('Escape')
 assert(await page.evaluate(()=>!armory.open&&mode==='menu'))
 await equip(menu,'silver')
 await page.reload()
 assert.equal(await current(menu),'Silver flash')
 await page.evaluate(()=>{startMode('omnislash');pause()})
 assert.equal(await current(panel),'Silver flash')
 await equip(panel,'pressure')
 await tap(panel)
 await page.keyboard.press('Escape')
 assert(await page.evaluate(()=>paused&&dialog.open&&!armory.open))
 await page.evaluate(()=>{togglePause();openMenu()})
 assert.equal(await current(menu),'Pressure split')
 const runs=await page.evaluate(({effects,phone})=>{
  const sample=surface(160,100).getContext('2d',{willReadFrequently:true})
  // Same pose and light for each set. The steel and sheath must differ
  // independently, and both menus must preview the equipped artwork.
  const prop=surface(360,86).getContext('2d')
  function pixels(draw){
   const old=c
   c=prop;c.save();c.clearRect(0,0,360,86)
   c.translate(100,44);c.scale(2.25,2.25)
   draw()
   c.restore();c=old
   return prop.canvas.toDataURL()
  }
  const previews=new Set(),blades=new Set(),sheaths=new Set(),hilts=new Set(),seals=new Set()
  for(const effect of effects){
   chooseEffect(effect)
   const preview=menuEffect.querySelector('canvas').toDataURL()
   check(preview===panelEffect.querySelector('canvas').toDataURL(),'weapon preview drift')
   previews.add(preview)
   blades.add(pixels(()=>katana.blade(110,true)))
   sheaths.add(pixels(()=>katana.sheath()))
   hilts.add(pixels(()=>katana.hilt()))
   seals.add(pixels(()=>drawSeal({seal:{x:28,y:0,a:0,t:-.5,up:1,length:66}},20)))
   const closed=pixels(()=>katana.blade(0))
   check(closed===pixels(()=>{}),'blade remains visible at closure')
   pixels(()=>katana.blade(21))
   check(!prop.getImageData(150,0,210,86).data.some(Boolean),'exposed steel beyond the sheath')
  }
  for(const samples of [previews,blades,sheaths,hilts,seals])check(samples.size===4,'duplicate weapon artwork')
  let count=0
  for(const name of ['omnislash','through'])for(const i of phone?[0,5]:levels.keys()){
   const colors=new Set(),outcomes=new Set()
   for(const effect of effects){
    chooseEffect(effect)
    solve(name,i)
    const at=t=>tick(Math.ceil((finAt+t-now)*60))
    at(igniteAt+.052);render()
    check(nextPulse===1&&mode==='return','first pulse')
    if(effect!=='classic'){
     check(spill.strokes.length===cuts.length,'missing cut')
     for(const l of spill.strokes)for(const [a,b] of l.spans){
      check(cuts[l.index].spans.some(([u,v])=>a>=u&&b<=v),'flash outside recorded stroke')
     }
    }
    at(breakAt+.04);render()
    check(mode==='impact'&&nextPulse===cuts.length,'missing impact')
    sample.drawImage(canvas,0,0,160,100)
    const pixels=sample.getImageData(0,0,160,100).data
    let paper=0,silver=0
    for(let k=0;k<pixels.length;k+=4){
     if(pixels[k]>190&&pixels[k+1]>180&&pixels[k+2]<235)paper++
     if(pixels[k]>163&&pixels[k+1]>186&&pixels[k+2]>215)silver++
    }
    check((effect==='ink')===(paper>2000),'ink plate')
    colors.add(paper+','+silver)
    at(breakAt+.37);render()
    check(mode==='fall'&&cutouts.length===organs.length,'incorrect separation')
    outcomes.add(JSON.stringify([score,breakAt,cuts.map(l=>l.gesture),chunks.length,cutouts.length]))
    tick(170)
    check(mode==='done'&&result&&dialog.open,'result')
    count++
   }
   check(outcomes.size===1,'treatment changed a cut, score, timer or fragment count')
   check(colors.size===4,'duplicate impact')
  }
  return count
 },{effects,phone})
 console.log(width,runs,'finishes, matching geometry, score and timing')
 // Change only the treatment on the results screen, then play the same hunt.
 for(const [i,effect] of effects.entries()){
  const state=()=>page.evaluate(()=>[now,score,mode,cuts.map(l=>l.gesture)])
  const before=await state()
  await equip(panel,effect)
  assert.deepEqual(await state(),before)
  await page.evaluate(({effect,i})=>{
   const points=score,original=cuts
   $('#actions button:nth-child(3)').click()
   if(i%2)$('#spotFilm').click()
   let saw=0
   for(let j=0;j<1800&&review;j++){
    tick(1)
    if(mode==='impact'&&!saw){
     check(slashEffect===effect&&score===points,'replay effect or payout')
     render();saw++
    }
   }
   check(!review&&saw&&cuts===original&&score===points,'replay did not restore result')
  },{effect,i})
 }
 await page.evaluate(effects=>{
  for(const effect of effects){
   chooseEffect(effect);startMode('omnislash');tick(99);focus()
   for(let i=0;i<9;i++){const y=-508+i*47;strike([-265,y],[269,y]);tick(16)}
   strike([-2,-556],[0,-53])
   check(mode==='barrage','limit')
   for(let j=0;j<240&&mode==='barrage';j++)tick(1)
   check(mode==='return','barrage ending')
   tick(99);render()
   check(storm.lit&&mode==='return','barrage release')
   if(effect!=='classic')check(storm.strokes.length===15,'planes')
   tick(22);render()
   check(mode==='impact'&&chunks.length>150,'shatter')
   tick(15);render()
   check(mode==='fall','barrage debris')
   tick(175)
   check(!result&&!score&&!cutouts.length&&dialog.open,'barrage bounty')
  }
 },effects)
 await page.evaluate(()=>localStorage.setItem(effectKey,'unknown'))
 await page.reload()
 assert.equal(await current(menu),'Classic red')
 await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('disabled')}}))
 await page.reload()
 await equip(menu,'ink')
 assert.equal(await page.evaluate(()=>slashEffect),'ink')
 assert.deepEqual(errors,[])
 console.log(width,'replay, Thousand Cuts and storage fallback passed')
 await page.close()
}
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{await test(browser,1280,800);await test(browser,390,844)}
 finally{await browser.close()}
})()
