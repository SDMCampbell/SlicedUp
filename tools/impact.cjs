// Check the contact animation independently of the sparks and camera kick.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const url=require('node:url').pathToFileURL(require('node:path').resolve('Kiru.html')).href
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{
  const p=await b.newPage({viewport:{width:1280,height:800}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>window.requestAnimationFrame=()=>0)
  await p.addInitScript(require('./fight-setup.cjs'))
 await p.goto(url)
  console.log(await p.evaluate(()=>{
   const check=(pass,label)=>{if(!pass)throw Error(style+' '+level().name+' '+label)}
   const tick=n=>{for(let j=0;j<n;j++)advance(1/60)}
   const g=surface(450,368).getContext('2d',{willReadFrequently:true})
   function pixels(draw){
    const save=c
    c=g;c.setTransform(.5,0,0,.5,225,353);c.clearRect(-450,-706,900,736)
    draw();c=save
    return g.getImageData(0,0,450,368).data
   }
   let count=0,jets=0
   for(const name of ['through','omnislash'])for(let n=0;n<levels.length;n++){
    startMode(name,n);tick(99);focus();enterHarvest()
    const mask=silhouette,original=pixels(drawAlien),rigData=JSON.stringify({targets,organs,rig})
    const route=freeAngle()?examples[n].map(pair=>pair.map(localPoint)):aimedDemo()
    for(const pair of route){
     // Detached parts and tilting bodies can occupy air in the original mask.
     const contact=currentContact()
     strike(...pair)
     const l=cuts.at(-1)
     check(l?.rift&&l.jets.length,'missing contact')
     for(const jet of l.jets){
      check(contact(l.pos(jet.x)),'spray started over empty space')
      check(jet.at>=dash.entry&&jet.at<=dash.entry+dash.cross,'spray mistimed')
      if(l.half){
       const pose=striking(l,jet.at)
       check(dist(l.pos(jet.x),[pose.x,pose.y])<.001,'spray ahead of actor')
      }
      jets++
     }
     check(!pixels(()=>spray(l)).some(Boolean),'early spray')
     tick(8);render()
     check(pixels(()=>spray(l)).some(Boolean),'invisible spray')
     tick(4);render()
     const peak=opening(l,l.rift)
     check(peak>0,'no opening')
     if(l.rift.b-l.rift.a>50){
      const moved=pixels(()=>struckBody(alien,l))
      check(original.some((v,i)=>abs(v-moved[i])>30),'no separation')
     }
     tick(40);render()
     const frozen=sceneTime,gap=opening(l,l.rift)
     tick(12)
     check(gap>0&&gap<peak&&opening(l,l.rift)===gap&&sceneTime===frozen,'settle or freeze failed')
     check(mask===silhouette&&JSON.stringify({targets,organs,rig})===rigData,'collision moved')
     count++
    }
    check(carve.ready,'route failed')
    check(pixels(drawAlien).every((v,i)=>v===original[i]),'source texture changed')
    const previous=cuts.at(-1)
    undo();render()
    check(!trails.includes(previous)&&!cuts.includes(previous),'undo left an effect')
   }
   startMode('through');tick(100);focus();strike(originPoint(),[734,-155]);tick(8);render()
   check(!cuts.length&&!trails.length,'outward aim produced a slash')
   const miss={spans:[],index:0}
   prepareImpact(miss)
   check(!miss.rift&&!miss.jets.length,'air slash produced liquid')
   return {count,jets,modes:2,aliens:levels.length}
  }))
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})()
