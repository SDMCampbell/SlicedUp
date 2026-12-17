// Run after node build.cjs. Test committed attacks and the complete offline
// encounter, including every bounty, with the same input and anatomy as play.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const href=require('node:url').pathToFileURL(require('node:path').resolve('Kiru.html')).href

async function trial(browser,width,height){
 const phone=width<600
 const p=await browser.newPage({viewport:{width,height},isMobile:phone,hasTouch:phone})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.stack))
 p.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
 await p.addInitScript(()=>{
  const raf=requestAnimationFrame
  window.requestAnimationFrame=f=>f.name==='frame'?0:raf.call(window,f)
  window.tick=(n,hz=60)=>{while(n-->0)advance(1/hz);render()}
  window.boot=n=>{startMode('through',n);tick(99);focus()}
  window.clearFight=n=>{
   boot(n)
   for(let i=0;i<12&&fighting()&&!bout.wonAt;i++){
    strike(originPoint(),fightDemoTarget());tick(42)
   }
   tick(70)
   if(!scanning()||picker.hidden||counter)throw Error('No scan '+level().name)
  }
 })
 await p.goto(href)
 const techniques=await p.evaluate(()=>{
  const tested=new Set()
  for(let n=1;n<6;n++){
   const seen=new Set()
   const check=(ok,msg)=>{if(!ok)throw Error(level().name+' '+msg)}
   const start=j=>{
    boot(n)
    const state=injuryState(),pose=injuryPose(state)
    check(goals().every((g,i)=>dist(bout.live[i],goalPoint(g,state,pose))<.001),'marker drift')
    check(!$('#bounty').querySelector('.spec')&&!/\d CR\b/.test($('#bounty').textContent)&&picker.hidden,'early bounty')
    strike(originPoint(),[0,n===3?-530:-280]);tick(77)
    if(j)tick(Math.ceil(60*(counter.delay+.84)))
    return counter
   }
   for(let i=0;i<2;i++){
    const q=start(i),state=injuryState(),a=originPoint(),b=sourceOf(q)
    const move=q.move
    check(!seen.has(move)&&!tested.has(move),'duplicate attack '+move)
    seen.add(move);tested.add(move)
    check(!q.result&&inDanger(q,a)&&!threat.hidden&&threat.textContent.includes(q.name),'missing warning')
    const escape=Array.from({length:48},(_,j)=>localPoint([300*cos(j*TAU/48),230*sin(j*TAU/48)]))
     .find(p=>{const l=aimedLine(a,p);return l&&!inDanger(q,l.b)})
    check(escape,'no escape')
    const t=counterAge()
    aim={a,b:escape};tick(192)
    check(t===counterAge()&&threat.textContent.includes('Landing clear'),'hold or preview')
    aim=null
    const pose=injuryPose(state)
    const targets=[b,...Array.from({length:28},(_,j)=>[b[0]+45*cos(j*TAU/28),b[1]+45*sin(j*TAU/28)])]
    const point=targets.find(p=>{
     const line=aimedLine(a,p)
     if(!line)return false
     if(q.g.kind==='eye')return touches(line,state.eyes[q.g.eye].poly.map(x=>mapPoint(pose.body.multiply(pose.head),x)))
     const part=partFor(state,q.g)
     return !!splitLimb(part,line,limbFrame(part,pose)).piece
    })
    check(point,'uncuttable '+move)
    strike(a,point);tick(15)
    check(q.result==='interrupt'&&disabledAt(injuryState(),q.g)!==undefined,'failed interruption '+move)
    if(!bout.wonAt){
     undo();tick(1)
     check(counter.move===move&&!counter.stop&&!counter.result,'undo changed counter')
    }
    const live=start(i)
    tick(Math.ceil((live.delay-counterAge())*60)+5)
    check(live.result==='hit'&&live.hits===i+1,'missed landing '+move)
    tick(24)
    if(i){
     check(paused&&mode==='defeat'&&dialog.textContent.includes(level().name),'wrong defeat')
     document.activeElement.click()
     check(mode==='live'&&stage===n&&fighting()&&!counter,'retry')
    }
   }
   for(const hz of [30,60,120]){
    startMode('through',n);reset(n,true)
    for(let i=0;i<18*hz&&mode!=='return';i++)advance(1/hz)
    check(mode==='return'&&carve.ready&&cuts.length===par(),'demo at '+hz)
   }
  }
  return [...tested]
 })
 assert.equal(techniques.length,10)
 let offers=0
 for(let n=1;n<6;n++){
  const count=n===5?4:3
  for(let id=0;id<count;id++){
   await p.evaluate(n=>clearFight(n),n)
   const picks=p.locator('#picker button')
   assert.equal(await picks.count(),count)
   const button=picks.nth(id)
   if(phone)await button.tap({timeout:3000})
   else await button.click({timeout:3000})
   const score=await p.evaluate(id=>{
    const check=(ok,msg)=>{if(!ok)throw Error(level().name+' '+id+' '+msg)}
    check(harvesting()&&bout.choice===id&&!cuts.length&&disabledParts(injuryState()).every(Boolean),'selection or regenerated parts')
    check(organs.length===(id===choices().length-1?choices().length-1:1),'organ count')
    const value=baseScore()
    for(const pair of aimedDemo()){strike(...pair);tick(35)}
    check(carve.ready&&!counter&&par()===cuts.length,'missed extraction')
    sheathe();tick(470)
    check(mode==='done'&&result&&score>=value&&cutouts.length===organs.length,'payout')
    return score
   },id)
   if(id===count-1){
    const replay=await p.evaluate(()=>{
     document.querySelector('#actions button:nth-child(3)').click()
     tick(69)
     if(!review||!fighting())throw Error('Skipped fight')
     tick(1420)
     return [mode,score,bout.choice,review===null]
    })
    assert.deepEqual(replay,['done',score,id,true])
   }
   offers++
  }
  assert(await p.evaluate(n=>{
   startMode('omnislash',n);tick(99);focus()
   strike([-240,-265],[250,-265]);tick(158)
   return !bout&&!counter&&threat.hidden&&picker.hidden&&!timer.hidden&&organs.length===levels[n].organs.length
  },n))
 }
 assert.deepEqual(errors,[])
 console.log(width,techniques.join(', '),offers,'bounties, replays and Omnislash passed')
 await p.close()
}
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{for(const [w,h] of [[1280,800],[390,844]])await trial(b,w,h)}
 finally{await b.close()}
})()
