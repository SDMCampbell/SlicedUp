// Play the real limit path in both modes. Start with solved harvests so
// previously free organs cannot accidentally survive the automatic finish.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=require('node:url').pathToFileURL(require('node:path').resolve('Kiru.html')).href
async function verify(browser,width,height){
 const page=await browser.newPage({viewport:{width,height},hasTouch:width<600})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.addInitScript(()=>window.requestAnimationFrame=()=>0)
 await page.addInitScript(require('./fight-setup.cjs'))
 await page.goto(url)
 const checks=await page.evaluate(()=>{
  let count=0,smallest=Infinity,largest=0
  const check=(pass,label)=>{
   if(!pass)throw Error([style,level().name,mode,cuts.length,label].join(' '))
   count++
  }
  const tick=(n,hz=60)=>{for(let i=0;i<n;i++)advance(1/hz);render()}
  function start(name,stage){
   startMode(name,stage)
   tick(101);focus();tick(85);enterHarvest()
  }
  function playToWarning(){
   const route=freeAngle()?examples[stage].map(pair=>pair.map(localPoint)):aimedDemo()
   for(const pair of route){strike(...pair);tick(12)}
   check(carve.ready,'initial solution')
   for(let j=0;j<cutLimit()-route.length-1;j++){
    const y=-575+14*j,t=j*2.16+.61
    if(freeAngle())strike([-220,y],[220,y])
    else{
     // Walk around the perimeter, preserving all organs until the limit.
     const safe=Array.from({length:24},(_,i)=>localPoint([310*cos(t+i*TAU/24),242*sin(t+i*TAU/24)]))
      .find(p=>{
       const l=aimedLine(originPoint(),p)
       return l&&l.half>72&&partition(cuts.concat(l)).ready
      })
     check(safe,'missing safe approach')
     strike(originPoint(),safe)
    }
    tick(12)
   }
   check(cuts.length===cutLimit()-1&&carve.ready&&!storm,'solved before limit')
   check($('#prompt').textContent.includes('destroys all organs'),'missing warning')
  }
  for(const name of ['omnislash','through'])for(let i=0;i<levels.length;i++){
   start(name,i)
   const limit=freeAngle()?10:16,hz=[30,60,120][i%3]
   check(cutLimit()===limit,'wrong limit')
   localStorage.setItem(scoreKey(i),'4711')
   playToWarning()
   const last=cuts.at(-1)
   if(freeAngle())strike(...last.gesture)
   else strike(originPoint(),originPoint())
   check(cuts.length===limit-1&&!storm,'invalid gesture counted')
   undo();check(!storm&&cuts.length===limit-2,'undo')
   strike(...last.gesture);tick(12)
   strike([-201,-220],localPoint([-110,60]))
   check(mode==='barrage'&&cuts.length===limit&&storm&&timer.hidden,'automatic trigger')
   undo();sheathe();strike([0,-35],[0,-290])
   check(mode==='barrage'&&cuts.length===limit&&!buffered.length,'input during barrage')
   tick(Math.ceil(.17*hz),hz)
   check(cuts.at(-1).fired,'last contact')
   paused=true
   const stop=now;tick(10,hz)
   check(now===stop,'continued during pause');paused=false
   tick(hz,hz)
   check(storm.next>3&&storm.next<storm.passes.length,'no acceleration')
   check(!result&&!score&&!carve.ready&&broken.every(Boolean)&&!cutouts.length,'kept an organ')
   for(const p of organs)check(storm.planes.filter(l=>abs(l.side(p))<.001).length>=2,'whole organ')
   tick(hz,hz)
   check(mode==='return'&&storm.next===storm.passes.length,'missed return')
   check(!fragments&&chunks.length>150&&chunks.every(b=>b.tile===chunks[0].tile),'missing shards')
   smallest=min(smallest,chunks.length);largest=max(largest,chunks.length)
   tick(floor((clickAt-now+finAt)*hz),hz)
   check(hero.sheath<1,'early click')
   tick(2,hz);check(hero.sheath===1,'late click')
   tick(Math.ceil((breakAt-now+finAt+.05)*hz),hz)
   check(mode==='impact','missing release')
   tick(hz,hz)
   check(mode==='fall'&&!cutouts.length&&chunks.some(b=>b.r!==0),'no debris')
   tick(hz*2,hz)
   check(mode==='done'&&$('h1').textContent==='Thousand Cuts'&&$('#summary').innerText.includes('0 CR'),'bad result')
   check(bestRun(i)===4711&&!result&&!score,'changed best or awarded credit')
   if(i===0){
    $('#actions button:nth-child(2)').click();tick(80)
    finish()
    check($('h1').textContent==='Thousand Cuts','skipped replay result')
    $('#actions button:nth-child(2)').click();tick(60*24)
    check(mode==='done'&&!review&&!score&&storm&&bestRun(i)===4711,'replayed result')
   }
   $('#actions .solid').click()
   check(mode==='live'&&!storm&&!chunks.length&&!cuts.length&&!broken.some(Boolean),'retry leaked')
  }
  start('through',0)
  for(let i=0;i<24;i++)strike(originPoint(),localPoint([140*cos(i*2.4),155*sin(i*2.4)]))
  tick(155)
  check(mode==='barrage'&&cuts.length===16&&buffered.length===0,'rapid queue')
  start('omnislash',0);playToWarning();sheathe();tick(400)
  check(!storm&&result&&score>0&&cutouts.length===1,'ordinary sheathing at nine')
  return {count,smallest,largest}
 })
 assert.deepEqual(errors,[])
 console.log(width,checks)
 await page.close()
}
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{
  await verify(b,1280,800)
  await verify(b,390,844)
 }finally{await b.close()}
})()
