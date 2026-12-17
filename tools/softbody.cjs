// Run from the project root after node build.cjs. All trials are in memory.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=require('node:url').pathToFileURL(require('node:path').resolve('Kiru.html')).href

async function trial(browser,width,height){
 const page=await browser.newPage({viewport:{width,height},hasTouch:width<600})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.addInitScript(()=>window.requestAnimationFrame=()=>0)
 await page.addInitScript(require('./fight-setup.cjs'))
 await page.goto(url)
 const stats=await page.evaluate(()=>{
  const check=(ok,message)=>{if(!ok)throw Error(message)}
  function tick(n,hz=60){for(let i=0;i<n;i++)advance(1/hz)}
  function begin(name='omnislash',id=0){
   startMode(name,id);tick(99);focus()
   check(!limbBodies.size&&!chunks.length&&!joinedTorso&&!flexClock,'Previous mesh survived retry')
  }
  const height=m=>{
   let bottom=-Infinity,top=Infinity
   for(const {a,b,c,u,v,w} of m.contacts){
    const y=a.y*u+b.y*v+c.y*w
    bottom=max(bottom,y);top=min(top,y)
   }
   check(bottom<=.001,'A contact point crossed the roof')
   return bottom-top
  }
  function inspect(m){
   function area(a,b,c){return (b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x)}
   for(const {a,b,c,d} of m.cells){
    const lo=min(area(a,b,c),area(d,c,b))/(m.dx*m.dy)
    check(Number.isFinite(lo)&&lo>.12,'Collapsed or inverted triangle')
   }
  }
  const material=levels[0].softness
  check(levels.every(l=>l.softness>0&&l.softness<=1),'Missing species material')
  // The sides drape around a supporting piece. Measure the material
  // through its center, since the lowest tip may still reach the roof.
  function thickness(m){
   const a=flexPoint(bindPoint(m,m.cx,m.y0))
   const b=flexPoint(bindPoint(m,m.cx,m.y0+m.rows*m.dy))
   return dist(a,b)
  }
  // A visibly folded rib can still pass the triangle inversion check.
  // Measure the sharpest turn along any row of the painted mesh.
  function crease(m){
   let worst=0
   for(let i=2;i<m.nodes.length;i++){
    if(i%(m.cols+1)<2)continue
    const a=m.nodes[i-2],b=m.nodes[i-1],c=m.nodes[i]
    const x=b.x-a.x,y=b.y-a.y,u=c.x-b.x,v=c.y-b.y
    worst=max(worst,abs(atan2(x*v-y*u,x*u+y*v)))
   }
   return worst*180/PI
  }
  // A horizontal cut makes the bow measurable independently of rotation.
  function drop(s,hz){
   begin();level().softness=s
   strike([-265,-265],[269,-265]);tick(54);sheathe()
   tick(Math.ceil(clickAt*hz)-1,hz)
   check(!limbBodies.size,'Limbs activated before click')
   const start=breakAt+.151
   let bow=0,initial,flatten=1,rebound=0,fold=0,pausedOnce=false
   while(now-finAt<start+2){
    tick(1,hz)
    if(mode!=='fall')continue
    check(score===0&&!carve.ready,'Deformation changed extraction')
    if(!s){
     check(!limbBodies.size&&!chunks.some(p=>p.mesh),'Rigid material created a mesh')
     continue
    }
    check(limbBodies.size===2,'Missing arm')
    const age=now-finAt-start
    const m=chunks[1].mesh,rows=m.nodes.slice(-m.cols-1)
    const a=rows[0],b=rows.at(-1),p=rows[floor(m.cols/2)]
    const h=thickness(m)
    initial??=h
    if(age<.58){
     const bend=abs((a.y-b.y)*(p.x-a.x)+(b.x-a.x)*(p.y-a.y))/hypot(a.y-b.y,b.x-a.x)
     bow=max(bow,bend)
    }
    if(age>.86&&age<1.5){
     flatten=min(flatten,h/initial)
     fold=max(fold,crease(m))
    }
    if(age>1.5)rebound=max(rebound,h/initial)
    for(const part of [...limbBodies.values(),...chunks]){
     inspect(part.mesh);height(part.mesh)
    }
    if(!pausedOnce&&age>.31){
     const frame=m.step
     paused=true;tick(12,hz);render();paused=false
     check(m.step===frame,'Motion while paused')
     for(const l of spill.lumps)for(let i=0;i<2;i++){
      const p=l.chain[i*10],e=l.ends[i]
      check(e.binding&&dist([p.x,p.y],flexPoint(e.binding))<.001,'Strand lost its moving edge')
     }
     pausedOnce=true
    }
   }
   render()
   return {bow:round(bow),squash:round((1-flatten)*100),rebound:round(rebound*100),fold:round(fold)}
  }
  drop(0,60)
  const firm=drop(.15,60),goo=drop(1,60)
  const samples=[30,60,120].map(hz=>drop(material,hz))
  for(const sample of samples){
   check(sample.bow>35&&sample.squash>27&&sample.rebound>84,'Missing bow, impact or recovery')
   check(sample.squash<37&&sample.fold<35,'Torso buckled on landing')
   check(firm.bow<sample.bow&&sample.bow<goo.bow&&firm.squash<sample.squash&&sample.squash<goo.squash,'Softness did not change response')
   check(abs(sample.squash-samples[0].squash)<4,'Frame rate changed squash')
  }
  // Two parallel strokes leave three layers. Check that weight passes
  // through the middle piece, rather than all three hitting the roof.
  function stack(hz){
   begin()
   for(const y of [-405,-213]){strike([-265,y],[269,y]);tick(54)}
   sheathe()
   const start=breakAt+.151
   let layers,rest,compressed=1,supported=0,clear=false,fold=0
   // Count steps where both seams support weight, before projection
   // resolves the contact. A cleanly resolved seam has no overlap left.
   const detect=findContacts,owner=new Map()
   findContacts=(bodies,h)=>{
    const contacts=detect(bodies,h)
    if(layers&&now-finAt-start>1.4){
     let above=false,below=false
     for(const {q,f,ny,gap} of contacts){
      if(gap<=0||abs(ny)<.5)continue
      const upper=owner.get(ny<0?q.a:f.a),lower=owner.get(ny<0?f.a:q.a)
      if(upper===0&&lower===1)above=true
      if(upper===1&&lower===2)below=true
     }
     if(above&&below)supported++
    }
    return contacts
   }
   while(now-finAt<start+2.26){
    tick(1,hz)
    if(mode!=='fall')continue
    if(!layers){
     check(chunks.length===3,'Expected three cut pieces')
     layers=chunks.slice().sort((a,b)=>a.y-b.y)
     layers.forEach((b,i)=>b.mesh.nodes.forEach(p=>owner.set(p,i)))
     rest=thickness(layers[1].mesh)
    }
    const age=now-finAt-start,[head,middle,base]=layers
    if(age>.32&&age<.6&&!detect(layers,1/flexHz).length)clear=true
    if(age<.95)continue
    compressed=min(compressed,thickness(middle.mesh)/rest)
    fold=max(fold,crease(middle.mesh))
    check(head.y<middle.y&&middle.y<base.y,'Layers passed through one another')
    for(const b of [...layers,...limbBodies.values()]){
     height(b.mesh);inspect(b.mesh)
    }
   }
   findContacts=detect
   const [head,middle,base]=layers
   const bottom=m=>max(...m.skin.probes.map(q=>flexPoint(q)[1]))
   check(clear&&supported/flexHz>.5,'No sustained three-piece stack')
   check(compressed>.58&&fold<35,'Middle layer crushed or creased')
   check(compressed<.8&&bottom(head.mesh)<-90&&bottom(base.mesh)>-10,'Missing compression or support')
   check(!findContacts([head,base],1/flexHz).length,'False contact across middle layer')
   check(spill.nextSplash>0,'No wet contact on landing')
   render()
   return {hz,supported:round(supported*1000/flexHz),compression:round(100*(1-compressed)),fold:round(fold)}
  }
  const stacks=[30,60,120].map(stack)
  // Compare the same pair of broad cuts on every species. A wing can
  // support the torso at one point without folding the rib cage in half.
  function settle(id){
   begin('omnislash',id)
   for(const y of [-430,-210]){strike([-265,y],[269,y]);tick(54)}
   sheathe()
   let middle,fold=0,compressed=1
   while(now-finAt<breakAt+.151+2.27){
    tick(1)
    if(mode!=='fall')continue
    middle??=chunks.slice().sort((a,b)=>a.y-b.y)[1].mesh
    if(now-finAt<breakAt+.851)continue
    fold=max(fold,crease(middle))
    compressed=min(compressed,thickness(middle)/(middle.rows*middle.dy))
   }
   check(chunks.length===3&&compressed<.95&&compressed>.4&&fold<45,level().name+' folded on landing')
   return round(100*(1-compressed))
  }
  const squeeze=levels.map((_,id)=>settle(id))
  // Compare materials on the same body. A loose wing or a tentacle can
  // change which section of the real stack carries the most weight.
  const profiles=levels.map(l=>l.softness).map(s=>drop(s,60))
  level().softness=material
  const order=[2,5,3,0,4,1]
  for(let i=1;i<order.length;i++){
   const stiff=profiles[order[i-1]],soft=profiles[order[i]]
   check(stiff.bow<soft.bow&&stiff.squash<soft.squash,'Species lost its material response')
  }
  // Many tiny pieces are the most likely to invert on a high-speed hit.
  function stress(id){
   begin('through',id);enterHarvest()
   for(let i=0;i<15;i++){
    strike(originPoint(),[sin(i*31.3)*191,-313+cos(77.3*i)*178]);tick(18)
   }
   check(cuts.length===15,'Missing stress cuts')
   sheathe()
   while(mode!=='fall'&&now-finAt<5)tick(1)
   check(mode==='fall'&&chunks.length>20,'Missing small fragments')
   for(let i=0;i<130;i++){
    tick(1)
    for(const piece of [...chunks,...limbBodies.values()]){height(piece.mesh);inspect(piece.mesh)}
    if(i%30===0)render()
   }
   check(chunks.every(b=>b.mesh.soft===level().softness),'Wrong material for '+level().name)
   return [level().name,chunks.length,limbBodies.size]
  }
  return {firm,goo,samples,stacks,squeeze,profiles,fragments:levels.map((_,id)=>stress(id))}
 })
 assert.deepEqual(errors,[])
 console.log(width,stats)
 await page.close()
}
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{await trial(browser,1280,800);await trial(browser,390,844)}
 finally{await browser.close()}
})()
