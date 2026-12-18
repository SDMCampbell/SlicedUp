// Run from the project root after node build.cjs. Check the actual offline gallery.
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict')
const href=f=>require('node:url').pathToFileURL(require('node:path').resolve(f)).href
const history=require('../versions/timeline.json')
const list=history.versions.filter(v=>v.featured||v.version===history.current_best)
const cases=process.argv.includes('--all')?history.versions:list
async function verify(browser,viewport){
 const phone=viewport.width<600
 const p=await browser.newPage({viewport,hasTouch:phone})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.addInitScript(()=>{
  const raf=requestAnimationFrame
  window.requestAnimationFrame=fn=>fn.name==='frame'?0:raf.call(window,fn)
  window.tick=seconds=>{
   for(let j=0;j<Math.round(seconds*30);j++)advance(1/30)
   render()
  }
 })
 await p.goto(href('Kiru-History.html'))
 const press=k=>p.keyboard.press(k)
 await press('Tab')
 assert.equal(await p.evaluate(()=>document.activeElement.id),'best')
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 assert.equal(await p.locator('select option').count(),history.versions.length)
 await p.selectOption('select','0')
 for(let i=0;i<cases.length;i++){
  const v=cases[i]
  if(i&&list.includes(v))await p.click('#next')
  else if(i)await p.selectOption('select',String(v.version))
  assert.equal(await p.inputValue('select'),String(v.version))
  assert.equal(await p.locator('h2').innerText().then(t=>t.toUpperCase()),v.title.toUpperCase())
  if(v.path)await p.locator('#shot').evaluate(img=>img.decode())
  else if(v.version!==history.current_best){
   assert(await p.locator('#play').isHidden())
   continue
  }
  await p.locator('#play').focus()
  const url=v.version>=38&&v.version<=54?'about:srcdoc':href(v.path||'Kiru.html')
  const loading=p.waitForEvent('framenavigated',{predicate:f=>f.url()===url,timeout:5000})
  await press('Enter')
  const frame=await loading
  assert(frame,'Open '+v.version)
  await frame.waitForFunction(()=>typeof window.render==='function')
  const stage=(v.tested?.stage||1)-1
  await frame.evaluate(n=>{reset(n);tick(1.7)},stage)
  const bounds=await p.locator('iframe').boundingBox()
  const x=bounds.x+bounds.width*.31,y=bounds.y+bounds.height*.47
  await p.mouse.move(x,y);await p.mouse.down()
  if(v.version>=37)await frame.evaluate(()=>tick(.08))
  await p.mouse.move(x+bounds.width*.21,y+12)
  assert(await frame.evaluate(()=>{tick(.34);return mode==='focus'&&!!aim&&hero.sheath===1}),'Hold '+v.version)
  await p.mouse.up()
  assert(await frame.evaluate(()=>{tick(.135);return cuts.length===1}),'Swipe '+v.version)
  if(v.version===34){
   await press('r');await press('f');await press('ArrowDown');await press('Enter')
   assert(await frame.evaluate(()=>cuts.length===1))
  }
  if(v.tested?.scene==='pause'){
   await frame.evaluate(()=>pause())
   assert(await frame.locator('dialog[open]').isVisible())
   await press('Escape')
  }
  await press('p')
  assert(await frame.evaluate(()=>{tick(1);tick(.8);return demo&&cuts.length===1}),'Demo '+v.version)
  if(['results','demo'].includes(v.tested?.scene)){
   assert(await frame.evaluate(scene=>{
    tick(7.6)
    if(scene==='results'){demo=false;finish()}
    return result&&cutouts.length===organs.length
   },v.tested.scene))
  }
  await p.click('#play')
 }
 for(let i=list.length-2;i>=0;i--){
  await p.locator('#prev').focus();await press('Enter')
  assert.equal(+await p.inputValue('select'),list[i].version)
 }
 await p.click('#links button:last-child')
 assert.equal(+await p.inputValue('select'),history.current_best)
 await p.click('#best')
 await p.waitForURL(href('Kiru.html'))
 await p.click('#through')
 await p.evaluate(()=>pause())
 await p.getByText('History',{exact:true}).click()
 await p.waitForURL(href('Kiru-History.html'))
 assert.deepEqual(errors,[])
 await p.close()
 console.log(viewport.width,cases.length,'versions passed')
}
;(async()=>{
 for(const v of history.versions){
  if(!v.path){assert(v.note?.length>0);continue}
  assert(fs.existsSync(v.path))
  for(const img of ['mobile','desktop'])assert(fs.statSync(v.path.replace('index.html',img+'.jpg')).size>5000)
 }
 const current=history.versions[history.current_best]
 if(current.path)assert(fs.readFileSync('Kiru.html').equals(fs.readFileSync(current.path)))
 else assert(fs.existsSync('Kiru.html'))
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  await Promise.all([{width:1280,height:800},{width:390,height:844}].map(size=>verify(browser,size)))
 }finally{await browser.close()}
})()
