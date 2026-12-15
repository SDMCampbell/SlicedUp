// Contact time shared by the hand animation, sound, camera kick and pulse.
const clickAt=1.29, igniteAt=clickAt+.73
function gapAt(u){
 const slide=smooth((u-.52)/.51)
 return (366-323*slide)*(1-smooth((u-clickAt+.064)/.064))
}
function sleeve(flip){
 const black='#080b19',edge='#4d5972'
 c.save();c.scale(flip,1)
 // Folded sleeve and the seam of the cuff.
 shape([130,-61,265,-175,450,-247,670,-318,606,-138,350,-17,216,25],black)
 shape([155,-71,305,-197,446,-229,517,-247,291,-132,199,-25],'#b61232')
 shape([163,-65,300,-200,498,-284,279,-165,211,-78],'#f9374e')
 shape([190,-16,316,-101,390,-115,308,-68,241,-17],'#272a47')
 line([144,-62,270,-167,367,-192],'#ff7e82',4)
 shape([136,-80,204,-120,280,-10,224,30],black,edge,3)
 line([192,-103,251,-4,219,11],'#a42640',8)
 // Segmented glove around the grip.
 shape([49,-10,59,-65,100,-94,143,-88,191,-61,224,-12,208,36,101,37],black,black,6)
 shape([68,-51,111,-87,161,-80,204,-37,126,-54],'#333c59')
 for(let j=3;j>=0;j--){
  c.save();c.translate(65+j*37,-5+j*3);c.rotate(.16-j*.055)
  let len=[45,54,49,37][j]
  shape([-18,-34,-5,-58,16,-53,24,-26,18,len-7,6,len,-16,len-4,-22,17],grad(-49,46,'#333e57','#151a32','#080b1a'),black,4)
  shape([-18,-22,-12,-44,9,-53,16,-34,12,-6,-9,1],'#36405e')
  line([-18,-12,-14,-40,5,-53],'#73839d',2)
  line([-18,13,3,9,17,1],black,5)
  line([-10,len-4,6,len,14,len-8],'#772539',2)
  c.restore()
 }
 shape([151,-73,123,-86,76,-77,34,-48,26,-25,45,-15,96,-37,127,-39],black,black,4)
 shape([140,-73,111,-81,77,-72,36,-44,64,-39,110,-57],'#3b465e')
 line([36,-44,78,-74,110,-82],'#8994ab',2)
 c.restore()
}
function closeUp(u){
 if(u<.425||u>1.87)return
 let t=u-clickAt,d=gapAt(u),q=smooth((u-.425)/.115)*(1-smooth((u-1.67)/.2))
 const w=canvas.width,h=canvas.height,s=min(w/980,h/535)
 const kick=t<0?0:Math.exp(-t*14)
 c.save()
 rect(0,0,w,h,alpha('#040611',q*.9))
 c.translate(w*.5,h*.5)
 c.scale(s,s)
 // A diagonal wipe into the close shot, separated from the frozen wide shot.
 c.rotate(-.035)
 let span=w/s,band=min(204,h/s*.36)*q
 rect(-span,-band,2*span,band*2,grad(-band,band,'#07091c','#28283f','#090a18'))
 line([-span,-band,span,-band],'#8c1e38',2)
 line([-span,band,span,band],'#ff3756',1.8)
 c.beginPath();c.rect(-span,-band,2*span,2*band);c.clip()
 c.translate(13*kick*cos(t*109),-6*kick*sin(t*91))
 c.rotate(-.149+.018*u)
 let z=.92+.13*smooth((u-.44)/.83)+.095*kick
 c.scale(z,z)
 glow(0,-75,587,'#6378ab',.48,338)
 seed=186
 for(let i=0;i<47;i++){
  let x=rng()*1650-825-u*45,y=rng()*532-266
  line([x,y,x+rng()*143,y],alpha('#aabbfc',rng()*.16),1.5)
 }
 // Red coat, belt and motion lines behind the hands.
 shape([-598,-380,292,-333,57,-6,134,350,-274,229],'#170f23')
 shape([-291,-313,107,-319,-79,-84,-209,-12,-135,-139],'#640f26')
 shape([65,-277,221,-289,28,-3,-106,88],'#a81732')
 shape([-427,166,-47,68,270,81,416,216,-36,322],'#6a1028')
 shape([-207,102,-47,105,207,211,32,151,66,189],'#bd1632')
 shape([-384,127,-291,28,267,-17,222,71],'#060818')
 c.translate(d*.44,0)
 let gilt=grad(-38,38,'#6d3f26','#ffdc8f','#ffffed','#bc7840','#643326','#ffb95a')
 // Blade and wrapped hilt move left of the fixed mouth.
 c.save();c.translate(-d,0)
 rect(0,-16,d+12,32,grad(-16,16,'#ffffff','#8eb9df','#5c7194','#e3fdff'))
 rect(0,-16,d+12,3,'#fffefe')
 rect(0,9,d+12,4,'#bfccef')
 if(d>0){
  c.save();c.beginPath();c.rect(0,-16,d,32);c.clip()
  let gleam=d*(1-smooth((u-.54)/.52))
  shape([gleam-34,16,gleam-14,-16,gleam+29,-16,gleam+5,16],'#edfcffcc')
  c.restore()
 }
 rect(-505,-24,476,48,grad(-24,24,'#e75c54','#9d1d35','#3a0d22'))
 for(let i=0;i<15;i++){
  let x=-498+i*31
  shape([x,-24,x+12,-24,x+39,24,x+25,24],'#0c0c1b')
  shape([x,24,x+14,24,x+39,-24,x+25,-24],'#151a2e')
  line([x,22,x+25,-23],'#3e4054',2)
 }
 rect(-66,-26,30,52,gilt)
 rect(-55,-26,6,52,'#431d1b')
 // Guard in profile, lit by the sliding blade.
 shape([-47,-46,-39,-91,-17,-95,-6,-85,-3,76,-13,94,-42,90,-47,55],grad(-96,94,'#e1a55f','#384060','#090b19','#242941','#080910','#db8139'),'#060812',5)
 line([-32,-88,-30,87],'#ffb96e',3)
 line([-11,-80,-9,74],'#dfac61',2)
 for(let y of [-62,61])shape([-29,y,-20,y-9,-12,y,-20,y+9],'#ffce80')
 rect(-11,-29,11,58,gilt)
 c.translate(-24,0);sleeve(-1);c.restore()
 // Lacquered scabbard. Its rim meets the guard at x = 0.
 rect(1,-28,1015,56,grad(-28,28,'#91a5cb','#1e2848','#070a15','#050617','#652740'))
 rect(0,-31,25,62,gilt);rect(8,-31,4,62,'#61392c');rect(32,-28,5,56,gilt)
 for(let j=0;j<7;j++){
  let x=248+j*12
  shape([x,-28,x+10,-28,x-2,28,x-12,28],grad(-28,28,'#fe4255','#76132c','#3b1024'))
 }
 rect(340,-27,9,55,gilt)
 line([351,-18,742,-18],'#566784',1.5)
 sleeve(1)
 if(t<0){
  glow(-d,-14,64,'#73ceff',.8,18)
  star(-d,-14,17+18*smooth((u-.91)/.2),rim,.07)
 }else{
  const accent=1-smooth((t-.046)/.116)
  rect(-1300,-520,2600,1040,alpha('#090315',accent*.87))
  ring(0,0,13+ease(t/.19)*124,alpha('#ffe5b7',accent),3)
  ring(0,0,31+ease(t/.22)*165,alpha('#ff3451',accent),1.3)
  const power=1-smooth(t/.39)
  if(t<.036)rect(-1300,-500,2600,1000,'#fff5d24d')
  glow(0,0,318,'#ff4b1f',power)
  glow(0,0,970,'#ffd581',power,16)
  star(0,0,201*power,rim,.12)
  ring(0,0,16+540*ease(t/.52),alpha('#ffcb92',power),1+6*power)
  for(let i=0;i<61;i++){
   let a=rng()*TAU,r=(100+470*rng())*ease(t/.5),k=6+55*rng()*power
   let x=cos(a)*r,y=sin(a)*r+420*t*t
   line([x,y,x+cos(a)*k,y+sin(a)*k],alpha(i%2?'#ffac42':'#fff7da',power),1+rng()*2)
  }
 }
 c.restore()
}
