const {chromium}=require('playwright'),path=require('node:path')
;(async()=>{
let browser=await chromium.launch({channel:'chrome',headless:true})
try{
let p=await browser.newPage({viewport:{width:1600,height:900}})
p.on('pageerror',console.log)
await p.goto(require('url').pathToFileURL(path.resolve('Kiru.html')).href)
console.log(await p.evaluate(async()=>[!!window.VideoEncoder,!!window.AudioEncoder,await AudioEncoder.isConfigSupported({codec:'mp4a.40.2',sampleRate:48000,numberOfChannels:1,bitrate:128000}),await VideoEncoder.isConfigSupported({codec:'avc1.4d002a',width:1280,height:720,bitrate:6000000,framerate:60})]))
await p.click('#through')
await p.click('#watch')
console.log(await p.evaluate(async()=>{
 let data={},t=performance.now(),last=t
 while(performance.now()-t<9500){
  let cur=await new Promise(requestAnimationFrame)
  ;(data[mode]??=[]).push(cur-last);last=cur
 }
 return Object.fromEntries(Object.entries(data).map(([k,q])=>[k,[q.length,Math.round(q.length*1000/q.reduce((a,b)=>a+b)),q.sort((a,b)=>a-b)[Math.floor(q.length*.95)],q.at(-1)]]))
}))
}finally{await browser.close()}
})()
