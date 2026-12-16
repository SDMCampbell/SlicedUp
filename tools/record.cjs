const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs')
const finishes=process.argv.includes('--finishes'),only=!!process.argv[2]&&!finishes
const width=1600,height=900,fps=60,seconds=finishes?15:29,rate=48000
const output=finishes?'Kiru-Finishes.mp4':'Kiru-Preview.mp4'
const {mp4,u16,u32,cat,str}=require('./mp4.cjs')({width,height,fps,seconds,rate})
;(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true})
try{
let p=await b.newPage({viewport:{width,height}})
p.on('pageerror',console.log)
await p.addInitScript(()=>window.requestAnimationFrame=()=>{})
await p.goto(require('url').pathToFileURL(path.resolve('Kiru.html')).href)
let {v,a,wav}=await p.evaluate(async({width,height,fps,seconds,rate,only,finishes})=>{
 offline=true
 enableAudio(new OfflineAudioContext(1,seconds*rate,rate))
 // Full extractions bookend four short encounters. Keep a continuous audio
 // clock across the edits so impacts and the sheathing click stay in sync.
 const starts=[0,9.6,11.6,13.6,15.6,17.6].map(t=>Math.round(t*fps))
 // One five-cut hunt in real time. Show a magnified view of the live pose
 // alongside the playfield and pull the divider away for the closing shot.
 const reel=finishes?surface(width,height):canvas
 const releases=[105,210,315,420,525]
 let moves
 function perform(i){
  if(!i)reset(3)
  if(i===65){
   focus()
   moves=examples[stage].map(pair=>pair.map(localPoint))
  }
  if(!moves||mode!=='focus')return
  const next=cuts.length,remaining=releases[next]-i
  if(remaining<=17){
   const [a,b]=moves[next]
   if(!remaining){aim=null;strike(a,b)}
   else{
    aim={a,b:a.map((v,j)=>mix(v,b[j],smooth((17-remaining)/15)))}
   }
  }
 }
 function showcase(i){
  const u=smooth((i-84)/16)*(1-smooth((i-584)/19))
  const save=c
  c=reel.getContext('2d')
  c.drawImage(canvas,-260*u,0)
  if(u){
   c.save();c.translate(width-545*u,0)
   shape([43,0,655,0,655,900,-43,900],grad(0,900,'#090d1d','#1b2241','#080b18'))
   line([43,0,-43,900],'#ff254c',4)
   for(let j=0;j<11;j++)line([32+j*55,0,-54+j*55,900],'#a1acf309',1)
   const l=cuts.at(-1),age=l?sceneTime-l.time:1
   const power=1-smooth(age/.24)
   glow(265,448,284,'#ba2448',.38+power*.62)
   c.save();c.translate(267,453);c.scale(2.03,2.03)
   fighter({...hero,x:0,y:0},sceneTime)
   c.restore()
   label('// KIRU',273,102,37,rim,'center','italic 900')
   if(l){
    const name=['AIRBORNE','FULL FLIP','TWO-HANDED','SIDE GLIDE','INVERTED HOLD'][l.variant]
    label(pad(cuts.length)+'   /   05',269,727,21,'#ff536d','center')
    label(name,269,789,45,rim,'center','italic 900')
    rect(162,818,214,3,'#303754')
    rect(162,818,214*clamp(age/.58),3,'#ff2952')
   }
   c.restore()
  }
  c=save
 }
 let seed=29
 Math.random=()=> (seed=seed*16807%2147483647)/2147483647
 let err
 function handler(t){
  return {output:(q,info)=>{
   let data=new Uint8Array(q.byteLength);q.copyTo(data)
   if(info?.decoderConfig?.description)t.cfg=Array.from(new Uint8Array(info.decoderConfig.description))
   t.lens.push(data.length);if(q.type==='key')t.keys.push(t.lens.length)
   t.data.push(data)
  },error:e=>{err=e.message}}
 }
 let v={lens:[],keys:[],data:[]},a={lens:[],keys:[],data:[]}
 const enc=new VideoEncoder(handler(v))
 enc.configure({codec:'avc1.4d002a',width,height,framerate:fps,latencyMode:'realtime',bitrate:finishes?22500000:16500000})
 for(let i=0;i<fps*seconds;i++){
  const encounter=starts.indexOf(i)
  if(!finishes&&encounter>=0)reset(encounter,true)
  if(i)advance(1/fps)
  if(finishes)perform(i)
  if(only)continue
  render()
  const fade=smooth((i/fps-seconds+.45)/.44)
  if(fade)rect(0,0,width,height,alpha('#040511',fade))
  if(finishes)showcase(i)
  let frame=new VideoFrame(reel,{timestamp:Math.round(i*1e6/fps)})
  enc.encode(frame,{keyFrame:finishes?i===0||releases.includes(i-5):encounter>=0||i%(fps*2)===0});frame.close()
  if(enc.encodeQueueSize>4)await enc.flush()
  if(err)throw new Error(err)
 }
 if(finishes&&(!carve.ready||new Set(cuts.map(l=>l.variant)).size!==5))throw Error('Incomplete showcase')
 await enc.flush();enc.close()
 let buf=await ac.startRendering(),samples=buf.getChannelData(0)
 let audio=new AudioEncoder(handler(a))
 audio.configure({codec:'mp4a.40.2',sampleRate:rate,numberOfChannels:1,bitrate:128000})
 for(let i=0;i<samples.length;i+=1024){
  let q=samples.slice(i,i+1024)
  let d=new AudioData({format:'f32',sampleRate:rate,numberOfChannels:1,numberOfFrames:q.length,timestamp:Math.round(i*1e6/rate),data:q})
  audio.encode(d);d.close()
 }
 await audio.flush();audio.close()
 if(err)throw new Error(err)
 function base(data){
  let s=''
  for(let i=0;i<data.length;i+=24000)s+=String.fromCharCode(...data.subarray(i,i+24000))
  return btoa(s)
 }
 for(let t of [a,v]){
  let data=new Uint8Array(await new Blob(t.data).arrayBuffer())
  t.data=base(data)
 }
 return {a,v,wav:base(new Uint8Array(samples.buffer))}
},{width,height,fps,seconds,rate,only,finishes})
let samples=Buffer.from(wav,'base64'),pcm=Buffer.alloc(samples.length/4)
for(let i=0;i<pcm.length/2;i++) pcm.writeInt16LE(Math.max(-32767,Math.min(32767,Math.round(32767*samples.readFloatLE(i*8)))),i*2)
let le=n=>u32(n).reverse(),short=n=>u16(n).reverse()
if(only)fs.writeFileSync('test.wav',cat(str('RIFF'),le(36+pcm.length),str('WAVEfmt '),le(16),short(1),short(1),le(24000),le(48000),short(2),short(16),str('data'),le(pcm.length),pcm))
if(only)return
for(let t of [v,a]){t.data=Buffer.from(t.data,'base64');t.cfg=Buffer.from(t.cfg);console.log(t.lens.length,t.keys.length,t.cfg.length,t.data.length)}
fs.writeFileSync(output,mp4(v,a))
await p.goto(require('url').pathToFileURL(path.resolve(output)).href)
console.log(await p.evaluate(async()=>{
 let vid=document.querySelector('video');vid.muted=true
 await vid.play()
 vid.currentTime=5.5;await new Promise(r=>vid.onseeked=r)
 return [vid.videoWidth,vid.videoHeight,vid.duration,vid.webkitAudioDecodedByteCount,vid.error]
}))
}finally{await b.close()}
})()
