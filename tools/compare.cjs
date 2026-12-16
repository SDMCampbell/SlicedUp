// Render the same local gestures in two archived games, with a fixed camera.
// The last shot isolates fighter() at the same scale and frame times.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path')
const assert=require('node:assert/strict')
const settings={width:1600,height:900,fps:60,seconds:13}
const {mp4}=require('./mp4.cjs')(settings)
const runTwo=process.argv.includes('--run2')
const output=runTwo?'Kiru-Motion.mp4':'Kiru-Dash.mp4'
const versions=runTwo?[36,72]:[72,73]
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const p=await browser.newPage({viewport:{width:1600,height:900}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>window.requestAnimationFrame=()=>{})
  await p.goto(require('node:url').pathToFileURL(path.resolve('Kiru.html')).href)
  const games=versions.map(v=>fs.readFileSync('versions/v'+v+'/index.html','utf8'))
  const video=await p.evaluate(async({games,width,height,fps,seconds,versions})=>{
   function setup(){
    window.requestAnimationFrame=()=>{}
    const portrait=surface(1100,900)
    let start,plan,next
    window.take=(frame,scene)=>{
     const slow=scene!==0,dt=1/(slow?240:60)
     if(!frame){
      let seed=882
      Math.random=()=> (seed=seed*16807%2147483647)/2147483647
      reset(0)
      for(let j=0;j<96;j++)advance(1/60)
      focus()
      start=now;next=0
      plan=[[[-185,52],[185,52]], [[-75,50],[0,-86]], [[0,-86],[75,50]]]
       .map(pair=>pair.map(localPoint))
      if(slow)for(let j=0;j<12;j++)advance(1/60)
     }else advance(dt)
     const time=now-start
     if(next<plan.length&&(!slow||next===0)){
      const at=(slow?.4:.64)+next*.76
      const [a,b]=plan[next]
      const f=smooth((time-at+.34)/.27)
      aim={a,b:a.map((x,i)=>mix(x,b[i],f))}
      if(time>=at-1e-6){aim=null;strike(a,b);next++}
     }
     if(!slow&&time>2.97&&mode==='focus')sheathe()
     if(scene===2){
      const old=c
      c=portrait.getContext('2d')
      c.setTransform(1,0,0,1,0,0)
      rect(0,0,1100,900,grad(0,900,'#0c0e22','#212c45','#0b1121'))
      for(let i=0;i<1100;i+=50)line([i,0,i,900],'#7384aa1a',1)
      for(let i=0;i<900;i+=50)line([0,i,1100,i],'#7384aa1a',1)
      c.save();c.translate(550,499);c.scale(3.25,3.25)
      fighter({...hero,x:0,y:0},now)
      c.restore();c=old
      return portrait
     }
     cam={x:151,y:-303,z:1.08,r:0};shake=0
     render()
     return canvas
    }
   }
   const views=await Promise.all(games.map(html=>new Promise(resolve=>{
    const frame=document.createElement('iframe')
    frame.style.cssText='position:fixed;left:0;top:0;width:1100px;height:900px;border:0'
    frame.onload=()=>resolve(frame.contentWindow)
    frame.srcdoc=html+'<script>('+setup.toString()+')()<\/script>'
    document.body.append(frame)
   })))
   const out=surface(width,height),ctx=out.getContext('2d')
   let chunks=[],v={lens:[],keys:[]},failed
   const enc=new VideoEncoder({output:(q,info)=>{
    if(info?.decoderConfig?.description)v.cfg=Array.from(new Uint8Array(info.decoderConfig.description))
    const data=new Uint8Array(q.byteLength);q.copyTo(data);chunks.push(data)
    v.lens.push(data.length)
    if(q.type==='key')v.keys.push(v.lens.length)
   },error:e=>failed=e.message})
   enc.configure({codec:'avc1.4d002a',width,height,framerate:fps,bitrate:24000000,latencyMode:'realtime'})
   ctx.imageSmoothingQuality='high'
   for(let i=0;i<seconds*fps;i++){
    const scene=i<5*fps?0:i<9*fps?1:2,n=i-[0,5,9][scene]*fps
    ctx.fillStyle='#080c18';ctx.fillRect(0,0,width,height)
    for(let j=0;j<2;j++){
     const x=800*j
     ctx.drawImage(views[j].take(n,scene),x+4,111,792,648)
     ctx.fillStyle=j?'#ff3356':'#818da7';ctx.fillRect(x+36,37,7,39)
     ctx.font='italic 900 39px Arial';ctx.fillStyle='#f6f8ff'
     ctx.fillText(j?'AFTER':'BEFORE',x+62,72)
     ctx.font='bold 25px Arial';ctx.fillStyle=j?'#ff5c77':'#a8b4ca'
     ctx.fillText('v'+versions[j],x+695,69)
    }
    ctx.fillStyle='#ff3558';ctx.fillRect(4,759,1592*(n+1)/(fps*(scene?4:5)),4)
    ctx.font='italic 900 33px Arial';ctx.fillStyle='#fafbff'
    ctx.fillText(['Same three cuts','First swipe','Samurai close-up'][scene],37,843)
    ctx.font='bold 27px Arial';ctx.fillStyle='#afbcd4'
    ctx.fillText(scene?'0.25×   SLOW MOTION':'1×   REAL TIME',scene?1260:1350,840)
    const frame=new VideoFrame(out,{timestamp:Math.round(i*1e6/fps)})
    // The flash affects both halves of the frame. Give each contact a clean sample.
    const impact=scene===0?[44,90,135].includes(n):scene===1&&n===67
    enc.encode(frame,{keyFrame:impact||n%(fps*2)===0});frame.close()
    if(enc.encodeQueueSize>4)await enc.flush()
    if(failed)throw Error(failed)
   }
   await enc.flush();enc.close()
   const data=new Uint8Array(await new Blob(chunks).arrayBuffer())
   let s=''
   for(let i=0;i<data.length;i+=24000)s+=String.fromCharCode(...data.subarray(i,i+24000))
   return {...v,data:btoa(s)}
  },{...settings,games,versions})
  assert.deepEqual(errors,[])
  assert.equal(video.lens.length,settings.fps*settings.seconds)
  video.cfg=Buffer.from(video.cfg);video.data=Buffer.from(video.data,'base64')
  fs.writeFileSync(output,mp4(video))
  await p.goto(require('node:url').pathToFileURL(path.resolve(output)).href)
  console.log(await p.evaluate(async()=>{
   const v=document.querySelector('video');v.muted=true;await v.play()
   v.currentTime=10;await new Promise(r=>v.onseeked=r)
   return [v.videoWidth,v.videoHeight,v.duration,v.error]
  }))
 }finally{await browser.close()}
})()
