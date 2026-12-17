const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path')
const h=y=>[[-170,y],[170,y]],v=x=>[[x,-160],[x,160]]
const solve=[
 [h(52),[[-75,50],[0,-86]],[[0,-86],[75,50]]],
 [h(23),[[-125,23],[-46,-123]],[[-46,-123],[33,23]]],
 [v(-105),[[-132,-115],[132,115]],[[-132,115],[132,-115]],v(105)],
 [h(-103),h(-9),h(94),v(-97),v(97)],
 [v(-116),v(0),v(118),h(-84),h(78)],
 [v(-119),v(119),h(-95),h(95),h(2),[[-33,-104],[79,100]]]
]
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{
 const p=await b.newPage({viewport:{width:1440,height:900}})
 const errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto(require('url').pathToFileURL(path.resolve('Kiru.html')).href)
 await p.click('#omnislash')
 const plan=await p.evaluate(solve=>{
  return solve.map((pairs,i)=>{
   reset(i);step=7;walk=0;clock=1.6;updateRig();focus()
   const check=lines=>partition(lines.map(([a,b])=>slashLine(localPoint(a),localPoint(b))))
   const lines=pairs.map(([a,b])=>slashLine(localPoint(a),localPoint(b)))
   let q=partition(lines)
   let states=q.regions.map(r=>r.state)
   const sample=i===0&&[
    check(pairs.slice(0,2)).regions[0].state,
    check([[[-80,0],[80,0]]]).regions[0].state,
    check([[[-205,-175],[205,-175]],[[205,-175],[205,175]],[[205,175],[-205,175]],[[-205,175],[-205,-175]]]).regions[0].state,
    check([[[-51,-49],[59,-49]],[[59,-49],[59,60]],[[59,60],[-51,60]],[[-51,60],[-51,-49]]]).regions[0].state
   ]
   return {states,sample,shared:i===2?check([[[-110,-62],[110,-62]],[[110,-62],[110,62]],[[110,62],[-110,62]],[[-110,62],[-110,-62]]]).regions[0].state:''}
  })
 },solve)
 console.log(plan)
 assert.deepEqual(plan[0].sample,['open','broken','outside','free'])
 assert.equal(plan[2].shared,'shared')
 assert(plan.every(q=>q.states.every(s=>s==='free')))
 const harvest=await p.evaluate(()=>{
  reset(0);focus()
  // The heart tapers at the bottom. Two parallel cuts through its bounding
  // rectangle should give different outcomes at the actual contour.
  const graze=k=>touches(slashLine(localPoint([0,k]),localPoint([k,0])),targets[0])
  const trim=r=>{
   cuts=[[[-r,-r],[r,-r]],[[r,-r],[r,r]],[[r,r],[-r,r]],[[-r,r],[-r,-r]]]
    .map(([a,b])=>slashLine(localPoint(a),localPoint(b)))
   assess()
   return carve.ready?fitBonus():0
  }
  const sample=[graze(39),graze(58),trim(49),trim(74),baseScore()]
  reset(0)
  return sample
 })
 assert.deepEqual(harvest.slice(0,2),[true,false])
 assert(harvest[2]>harvest[3]&&harvest[3]>0)
 assert.equal(harvest[4],1800)
 const demos=await p.evaluate(()=>levels.map((_,i)=>{
  reset(i,true)
  for(let j=0;j<180&&mode!=='return';j++)advance(1/30)
  const passed=mode==='return'&&carve.ready
  finish()
  return [level().name,passed&&!demo&&stage===i&&!bestRun(i)]
 }))
 console.log('Demos',demos)
 assert(demos.every(([,passed])=>passed))
 if(process.argv[2])return
 await p.evaluate(()=>reset(0))
 async function drag(pair){
  const [a,b]=await p.evaluate(pair=>pair.map(p=>{
   let [x,y]=localPoint(p),dx=x+offsetX-cam.x,dy=y-cam.y
   return [viewW/2+scale*cam.z*(dx*cos(cam.r)-dy*sin(cam.r)),viewH/2+scale*cam.z*(dx*sin(cam.r)+dy*cos(cam.r))]
  }),pair)
  await p.mouse.move(...a);await p.mouse.down();await p.mouse.move(...b,{steps:3});await p.mouse.up()
 }
 await p.click('#help');await p.keyboard.press('Escape')
 await p.waitForTimeout(1250)
 assert(await p.evaluate(()=>hero.sheath===1))
 await p.mouse.move(240,420);await p.mouse.down();await p.waitForTimeout(320)
 assert(await p.evaluate(()=>hero.sheath===1))
 await p.mouse.up()
 await drag(h(0));assert.equal(await p.evaluate(()=>broken[0]),true)
 await p.keyboard.press('z');assert.equal(await p.evaluate(()=>cuts.length),0)
 await p.click('#reset')
 await p.keyboard.press('w');await p.waitForTimeout(160);assert(await p.evaluate(()=>hero.y<-80&&hero.sheath===1))
 await p.keyboard.press('r')
 for(let i=0;i<6;i++){
  await p.waitForTimeout(1250)
  for(let pair of solve[i]){
   await drag(pair)
   await p.waitForTimeout(540)
  }
  const run=await p.evaluate(()=>[stage,cuts.length,carve.regions.map(q=>q.state),broken,level().par])
  console.log(run)
  assert.equal(run[0],i);assert(run[1]<=run[4]);assert(run[2].every(s=>s==='free'));assert(!run[3].some(Boolean))
  if(i%2)await p.keyboard.press('Space')
  await p.waitForSelector('dialog[open]',{timeout:9000})
  console.log(await p.locator('h1').innerText())
  assert(await p.evaluate(()=>score===baseScore()+fitBonus()+styleBonus()+efficiency()&&
   score===bestRun(stage)&&document.querySelector('.earnings strong').textContent===credits(score)&&
   document.querySelectorAll('.samples canvas').length===organs.length))
  assert(await p.evaluate(()=>result&&hero.sheath===1&&cutouts.length===organs.length&&cutouts.every(b=>Math.abs(area(carve.regions[b.id].poly)-area(Array.from({length:b.poly.length/2},(_,j)=>b.poly.slice(2*j,2*j+2))))<.01)))
  if(!i){
   const grade=await p.locator('#summary').innerText()
   await p.getByText('Replay',{exact:true}).click()
   await p.waitForSelector('dialog[open]',{timeout:11000})
   assert.equal(await p.locator('#summary').innerText(),grade)
   console.log('Replay passed')
  }
  await p.click('dialog .solid')
 }
 assert.deepEqual(errors,[])
 console.log('All stages passed')
 }finally{await b.close()}
})()
