const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs')
const width=1600,height=900,fps=60,seconds=29,rate=48000
// ISO BMFF, two contiguous tracks of fixed duration samples, no B-frames.
const bytes=(...a)=>Buffer.from(a),zeros=n=>Buffer.alloc(n),str=s=>Buffer.from(s,'ascii')
const u16=n=>bytes(n>>8,n),u32=n=>bytes(n>>24,n>>16,n>>8,n)
const cat=(...a)=>Buffer.concat(a)
function box(k,...a){let b=cat(str(k),...a);return cat(u32(b.length+4),b)}
const full=(k,...a)=>box(k,u32(0),...a)
const matrix=cat(u32(65536),zeros(12),u32(65536),zeros(12),u32(0x40000000))
function track(video,t,start){
 const id=video?1:2,dur=seconds*1000
 const header=box('tkhd',u32(7),zeros(8),u32(id),zeros(4),u32(dur),zeros(12),u16(video?0:256),u16(0),matrix,u32(video?width*65536:0),u32(video?height*65536:0))
 const media=full('mdhd',zeros(8),u32(video?fps:rate),u32(video?t.lens.length:1024*t.lens.length),u16(0x55c4),u16(0))
 const handler=full('hdlr',u32(0),str(video?'vide':'soun'),zeros(12),str(video?'Video\0':'Sound\0'))
 const dinf=box('dinf',full('dref',u32(1),box('url ',u32(1))))
 let codec
 if(video)codec=box('avc1',zeros(6),u16(1),zeros(16),u16(width),u16(height),u32(72*65536),u32(72*65536),zeros(4),u16(1),zeros(32),u16(24),u16(65535),box('avcC',t.cfg))
 else{
  const desc=(n,...a)=>cat(bytes(n,cat(...a).length),...a)
  const cfg=desc(4,bytes(64,21,0,6,0),u32(160000),u32(128000),desc(5,t.cfg))
  const esds=full('esds',desc(3,u16(2),bytes(0),cfg,desc(6,bytes(2))))
  codec=box('mp4a',zeros(6),u16(1),zeros(8),u16(1),u16(16),u32(0),u32(rate*65536),esds)
 }
 const stbl=box('stbl',full('stsd',u32(1),codec),full('stts',u32(1),u32(t.lens.length),u32(video?1:1024)),
 video?full('stss',u32(t.keys.length),...t.keys.map(u32)):zeros(0),
 full('stsc',u32(1),u32(1),u32(t.lens.length),u32(1)),
 full('stsz',u32(0),u32(t.lens.length),...t.lens.map(u32)),full('stco',u32(1),u32(start)))
 const minf=box('minf',video?box('vmhd',u32(1),zeros(8)):full('smhd',zeros(4)),dinf,stbl)
 return box('trak',header,box('mdia',media,handler,minf))
}
function mp4(v,a){
 let f=box('ftyp',str('isom'),u32(512),str('isomiso2avc1mp41'))
 let m=full('mvhd',zeros(8),u32(1000),u32(seconds*1000),u32(65536),u16(256),zeros(10),matrix,zeros(24),u32(3))
 let data=box('mdat',v.data,a.data)
 return cat(f,data,box('moov',m,track(true,v,f.length+8),track(false,a,f.length+8+v.data.length)))
}
;(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true})
try{
let p=await b.newPage({viewport:{width,height}})
p.on('pageerror',console.log)
await p.addInitScript(()=>window.requestAnimationFrame=()=>{})
await p.goto(require('url').pathToFileURL(path.resolve('Kiru.html')).href)
let {v,a,wav}=await p.evaluate(async({width,height,fps,seconds,rate,only})=>{
 offline=true
 enableAudio(new OfflineAudioContext(1,seconds*rate,rate))
 // Full extractions bookend four short encounters. Keep a continuous audio
 // clock across the edits so impacts and the sheathing click stay in sync.
 const starts=[0,9.6,11.6,13.6,15.6,17.6].map(t=>Math.round(t*fps))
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
 enc.configure({codec:'avc1.4d002a',width,height,framerate:fps,latencyMode:'realtime',bitrate:12500000})
 for(let i=0;i<fps*seconds;i++){
  const encounter=starts.indexOf(i)
  if(encounter>=0)reset(encounter,true)
  if(i)advance(1/fps)
  if(only)continue
  render()
  const fade=smooth((i/fps-seconds+.45)/.44)
  if(fade)rect(0,0,width,height,alpha('#040511',fade))
  let frame=new VideoFrame(canvas,{timestamp:Math.round(i*1e6/fps)})
  enc.encode(frame,{keyFrame:encounter>=0||i%(fps*2)===0});frame.close()
  if(enc.encodeQueueSize>4)await enc.flush()
  if(err)throw new Error(err)
 }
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
},{width,height,fps,seconds,rate,only:!!process.argv[2]})
let samples=Buffer.from(wav,'base64'),pcm=Buffer.alloc(samples.length/4)
for(let i=0;i<pcm.length/2;i++) pcm.writeInt16LE(Math.max(-32767,Math.min(32767,Math.round(32767*samples.readFloatLE(i*8)))),i*2)
let le=n=>u32(n).reverse(),short=n=>u16(n).reverse()
if(process.argv[2])fs.writeFileSync('test.wav',cat(str('RIFF'),le(36+pcm.length),str('WAVEfmt '),le(16),short(1),short(1),le(24000),le(48000),short(2),short(16),str('data'),le(pcm.length),pcm))
if(process.argv[2])return
for(let t of [v,a]){t.data=Buffer.from(t.data,'base64');t.cfg=Buffer.from(t.cfg);console.log(t.lens.length,t.keys.length,t.cfg.length,t.data.length)}
fs.writeFileSync('Kiru-Preview.mp4',mp4(v,a))
await p.goto(require('url').pathToFileURL(path.resolve('Kiru-Preview.mp4')).href)
console.log(await p.evaluate(async()=>{
 let vid=document.querySelector('video');vid.muted=true
 await vid.play()
 vid.currentTime=5.5;await new Promise(r=>vid.onseeked=r)
 return [vid.videoWidth,vid.videoHeight,vid.duration,vid.webkitAudioDecodedByteCount,vid.error]
}))
}finally{await b.close()}
})()
