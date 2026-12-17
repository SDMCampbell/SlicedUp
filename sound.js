// Layered Web Audio foley. All transients use the audio clock.
let ac,master,airBus,noiseBank,gameMix,muted=false,offline=false
function audioTime(){return offline?now:ac.currentTime}
function enableAudio(context){
 if(!ac){
  if(!context&&!window.AudioContext)return
  ac=context||new AudioContext({latencyHint:'interactive'})
  const limiter=gameMix=ac.createDynamicsCompressor()
  limiter.threshold.value=-11;limiter.ratio.value=7;limiter.attack.value=.002;limiter.release.value=.16
  master=ac.createGain();master.gain.value=.84;master.connect(limiter).connect(ac.destination)
  noiseBank=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate)
  let data=noiseBank.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  // Short, diffuse reflections and a looping bed of wind on the roof.
  let verb=ac.createConvolver(),ir=ac.createBuffer(2,Math.floor(ac.sampleRate*1.4),ac.sampleRate)
  for(let j=0;j<2;j++){
   let chan=ir.getChannelData(j)
   for(let i=0;i<chan.length;i++){
    let t=i/ac.sampleRate
    if(t>.016)chan[i]=(Math.random()*2-1)*Math.exp(-t*4.2)
   }
  }
  verb.buffer=ir
  let wet=ac.createGain();wet.gain.value=.245
  master.connect(verb).connect(wet).connect(limiter)
  airBus=ac.createGain();airBus.connect(master)
  for(let [hz,q,vol] of [[147,.78,.16],[870,1.7,.026],[5400,.46,.004]]){
   let o=ac.createBufferSource(),f=ac.createBiquadFilter(),v=ac.createGain()
   o.buffer=noiseBank;o.loop=true;f.type='bandpass';f.frequency.value=hz;f.Q.value=q
   v.gain.value=vol;o.connect(f).connect(v).connect(airBus);o.start()
  }
 }
 if(!offline&&ac.state==='suspended')ac.resume()
}
function toggleAudio(){
 enableAudio();muted=!muted
 $('#waves').setAttribute('d',muted?'M16 9l6 6M22 9l-6 6':'M16 9Q19 12 16 15M19 6Q25 12 19 18')
 $('#sound').ariaLabel=muted?'Enable audio':'Mute audio'
 if(master)master.gain.setTargetAtTime(muted?0:.84,audioTime(),.01)
 if(!muted)soundTone(700,920,.2,.12)
}
function envelope(source,d,v,delay,attack){
 let t=audioTime()+delay,g=ac.createGain()
 g.gain.setValueAtTime(.00001,t)
 g.gain.linearRampToValueAtTime(v,t+attack)
 g.gain.exponentialRampToValueAtTime(.00001,t+d)
 source.connect(g).connect(master)
 return t
}
function soundTone(a,b,d,v,delay=0,attack=.003,wave='sine'){
 if(!ac||muted)return
 let o=ac.createOscillator(),t=envelope(o,d,v,delay,attack)
 o.type=wave;o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+d)
 o.start(t);o.stop(t+d)
}
function noise(a,b,q,d,v,delay=0,attack=.002){
 if(!ac||muted)return
 let o=ac.createBufferSource(),f=ac.createBiquadFilter()
 o.buffer=noiseBank;f.type='bandpass';f.Q.value=q
 let t=envelope(f,d,v,delay,attack)
 f.frequency.setValueAtTime(a,t);f.frequency.exponentialRampToValueAtTime(b,t+d*.78)
 o.connect(f);o.start(t,Math.random()*.46);o.stop(t+d)
}
function steel(f,v,delay=0){
 ;[1,1.012,1.46,1.488,2.17,2.214,2.77,3.61,4.13].forEach((k,i)=>{
  let h=f*k
  soundTone(h*1.006,h,(1.36-i*.11),v*.41,delay+i*.001)
  noise(h*.986,h,18,1.26-i*.068,v*3.5,delay)
 })
 for(let i=0;i<8;i++){
  let t=delay+random()*.094
  noise(2000+random()*8000,4500,2,.064,v*1.81,t)
 }
}
function thud(v,delay=0){
 soundTone(122,30,.56,v*.8,delay)
 soundTone(79,41,.7,v*.58,delay,.008,'triangle')
 noise(349,80,.45,.55,v*1.26,delay)
 noise(814,106,1,.22,v*.37,delay)
}
function rush(d,v,delay=0){
 noise(490,2400,.9,d*.76,v,delay,d*.28)
 noise(3500,119,.63,d*1.3,v*1.25,delay+d*.19,d*.11)
 noise(640,59,.74,d*1.65,v*1.78,delay+d*.15,d*.13)
}
function alienCall(i){
 const f=[69,124,95,154,55,47][i]
 for(let k of [1,1.047,2.02,3.06]){
  soundTone(k*f*1.47,k*f*.55,1.52,.068/k,k*.013,.16,'triangle')
 }
 noise(f*7,f*1.2,3,1.42,.54,.02,.18)
 noise(f*16,f*3,5,.94,.22,.08,.11)
}
function pulseSound(){
 noise(2400,180,1.8,.64,.21,0,.08)
 soundTone(260,54,1.2,.087,.018,.063,'triangle')
 noise(340,2120,2,.61,.17,.072,.125)
 for(const delay of [0,.16]){
  let v=delay?.12:.19
  soundTone(98,34,.49,v,delay,.017)
  noise(230,70,.9,.32,v,delay,.012)
 }
}
function drawSound(){
 noise(6200,1800,1,.29,.43);noise(1853,6555,1,.23,.25,.013,.08)
 steel(1650,.144,.049);noise(6550,600,.49,.18,.64,.164);thud(.14,.007)
 soundTone(82,33,2.1,.18,.038,.03);noise(3400,6200,4,.07,.22,.15)
}
// Let the transient ring out as the world falls quiet.
function roofWind(freeze=false){
 if(!airBus)return
 const t=audioTime()
 airBus.gain.cancelScheduledValues(t)
 airBus.gain.setTargetAtTime(1,t,.025)
 if(freeze)airBus.gain.setTargetAtTime(.015,t+.17,.087)
}
function cutSound(l,bad,near){
 roofWind(true)
 if(review?.speed===1&&l.detail){rush(.16,.41);return}
 if(!l.rift){rush(.23,.54);return}
 if(l.shellHits?.length){
  const at=min(...l.shellHits.map(h=>h.at))
  const gain=min(1,.48+l.shellHits.length*.12)
  noise(8200,1280,1.8,.049,.53*gain,at)
  soundTone(2130,410,.064,.087*gain,at,.001,'triangle')
  noise(3480,1720,3.4,.033,.31*gain,at+.012)
 }
 let f=bad?505:[1070,1190,1355,1510,1240][l.index%5]
 rush(.26,.66);steel(f,.094,.073);thud(.58,.086);noise(1120,255,.44,.43,.82,.082,.013);noise(4900,901,1,.82,.32,.098,.026)
 noise(9300,1253,.68,.27,.56,.061);noise(4000,7100,.56,.13,.33,.01,.037)
 soundTone(645,54,.17,.17,.07,.007,'triangle')
 // Low, short tear under the steel, then two small upward liquid pops.
 const {at,strength}=l.rift
 noise(1730,156,1.6,.153,.82*strength,at,.001)
 noise(530,122,.86,.17,.62*strength,at+.009)
 for(const [dt,hz] of [[.037,390],[.078,625]]){
  soundTone(hz,hz*2.24,.058,.086*strength,at+dt,.0016)
  noise(2900,810,2,.063,.27*strength,at+dt)
 }
 if(near)steel(f*1.68,.063,.093)
 if(bad)noise(3000,150,.7,.84,.7,.11)
}
function slideSound(){
 if(!ac||muted)return
 let t=audioTime()
 airBus.gain.setTargetAtTime(.004,t,.05)
 airBus.gain.setTargetAtTime(1,t+1.23,.29)
 noise(8800,1270,4,.59,.42,.01,.168)
 noise(3300,6800,1.4,.58,.18,0,.22)
 noise(2860,1640,.5,.071,.52,.674,.001)
 soundTone(995,355,.055,.32,.674,.0006)
 soundTone(2070,1690,.49,.023,.034,.118)
 // The last few millimeters hang in silence.
}
function snapSound(){
 // Hard attack, a second smaller catch, then a pitched body and ringing tail.
 noise(9600,2870,.75,.064,1.24,0,.0006)
 soundTone(3170,1970,.064,.31,0,.0004,'triangle')
 soundTone(827,348,.082,.55,.001,.0004)
 noise(2150,490,.62,.137,.98,.006,.001)
 noise(6600,2300,.7,.071,1.09,.048,.0006)
 noise(1850,810,1.2,.155,1.16,.049,.0005)
 soundTone(526,138,.082,.61,.048,.0005,'triangle')
 noise(3370,1450,.6,.11,.7,.058,.001)
 soundTone(1280,732,.086,.27,.034,.001,'triangle')
 soundTone(183,54,.34,.76,.015,.004)
 soundTone(76,34,.74,.5,.025,.01)
 for(let [freq,gain] of [[2370,.029],[3581,.017],[4211,.012]]){
  soundTone(freq,freq*.997,.63,gain,.032,.001)
 }
}
function impactSound(n){
 noise(5300,670,.9,.29,.71);thud(.23);noise(1248,298,.7,.49,.74)
 steel(679+n*321,.043);rush(.17,.43)
}
function finalSound(){
 thud(.94);noise(6000,1374,.8,1.29,.77,.12,.063);noise(5000,438,.72,.33,.86);steel(1180,.13,.14)
 noise(1600,88,.53,1.37,.99,.152)
 soundTone(92,25,1.6,.66,.14,.017)
 rush(.58,.49,.086)
 for(let i=0;i<13;i++)noise(5600,620,.9,.21,.18,.17+Math.random()*.54)
}
function collectSound(){
 rush(.62,.43);steel(891,.09);steel(1340,.086,.104);steel(1782,.056,.65);thud(.49,.66);noise(7350,970,.48,.57,.42,.53,.11)
}

function counterTone(q,event){
 const pitch=q.pitch||(q.arm?117:392)
 if(event==='load'){
  soundTone(pitch*.52,pitch,.52,.069,0,.087,'triangle')
  noise(q.arm?141:800,q.arm?790:4200,3,.51,.18,0,.07)
 }else if(event==='warn'){
  for(const dt of [0,.125])soundTone(pitch*1.5,pitch*2,.19,.072,dt,.016,'triangle')
 }else if(event==='interrupt'){
  soundTone(1230,240,.29,.095,.027)
  noise(5400,650,2,.31,.18)
 }else{
  if(q.move){
   const high=pitch>200
   const voices={chime:4,lull:3,shear:2,spike:3,gale:5,silk:3,hook:2,tide:4,nova:2,prism:3}
   for(let i=0;i<voices[q.move];i++){
    const offset=i*(high?.052:.03)
    soundTone(pitch*(high?2:1.4)*(1+i*.28),pitch*(high?.84:.26),high?.56:.34,.075,offset,.009,high?'sine':'triangle')
    noise(high?5600:1260,high?940:120,1.3,.41,.14,offset)
   }
  }else if(q.arm)for(const dt of [0,.027,.054])noise(6130,195,.88,.29,.31,dt)
  else{
   soundTone(1810,91,.39,.096,0,.012,'triangle')
   noise(4710,284,1.4,.56,.42)
  }
  if(event==='hit'){
   thud(.49)
   for(const hz of [693,1143,2740])soundTone(hz,hz*.54,.32,.054,.014)
  }
 }
}
