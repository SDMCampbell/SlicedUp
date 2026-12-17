// Screen-space focus panel. The player can keep moving the pointer while
// the painted eyelids, iris, hair and scarf animate independently.
function gaze(t,exit){
 const w=canvas.width,h=canvas.height,tall=w/h<.98
 const enter=ease(t/.16),power=enter*(1-exit)
 if(power<.01)return
 const s=tall?min(w/592,h/1520):min(w/1270,h/865)
 c.save()
 c.translate(tall?w*.5:w-s*248,tall?h*.216:h*.269)
 c.scale(s,s)
 c.translate((1-enter)*165-exit*96,0)
 c.rotate(-.062)
 c.globalAlpha=power
 const open=smooth((t-.049)/.16),flash=1-smooth((t-.21)/.32)
 glow(31,0,428,'#ff0048',.42,179)
 // Broken vermilion brush edges
 for(let i=0;i<27;i++){
  let v=i%2?1:-1,x=-268+sin(i*672)*97,y=v*(88+19*sin(i*99))
  shape([x,y,425,y-8*v,315,y+13*v],i%4?'#de1034':'#ffb17f')
 }
 c.save()
 c.beginPath();c.rect(-380,-149,855*enter,298);c.clip()
 const panel=curve('M-355 -89 L-184 -94 -201 -102 228 -96 420 -101 415 87 -186 101 -160 93 -282 96 -225 77 -320 76 -208 52 -285 48 -222 32 -297 11 -234 2 -309 -19 -260 -32 -352 -55 -243 -56Z','#080817')
 c.clip(panel)
 rect(-380,-120,840,254,grad(-100,95,'#110920','#771434','#e72d43'))
 for(let i=0;i<36;i++){
  const x=340-((t*830+i*91)%757),y=sin(i*644)*109
  shape([x,y,x+52+i*5,y-4,x+65,y+1],i%3?'#2b0a25':'#fb4257')
 }
 c.translate((1-enter)*77-24*ease(t/.51),3)
 // Cheek planes and temple shadows
 curve('M-159 -114 L269 -116 200 95 -78 98 -194 66 -133 17Z','#ac3c48','#0d0918',5)
 curve('M-139 -70 L143 -75 172 5 48 38 -8 87 -143 49 -107 16Z','#f69272')
 curve('M-136 -4 L-90 20 -112 35 -182 61 -142 23Z','#ffe1ab')
 curve('M30 -104 L259 -100 67 84 109 2 24 34 85 -16Z','#78243c')
 curve('M-98 14 Q-52 60 67 2 Q44 42 -56 68 L-83 52 -64 41Z','#d45956')
 // A second animated clip opens the eye from a single ink stroke.
 c.save();c.translate(-18,5);c.scale(1,.022+.978*open)
 const eyeLine='M-83 2 Q-11 -20 104 -27 Q41 29 -36 21 Q-70 19 -83 2Z'
 const socket=curve(eyeLine,grad(-27,24,'#92566b','#ffe2bf','#fffbea'),'#110b1c',8)
 c.save();c.clip(socket)
 c.translate(6-24*ease(t/.26)+2*sin(t*7),-4)
 disk(0,0,29,'#160920')
 disk(0,0,25,grad(-22,23,'#2b0621','#de022c','#ff8034'))
 for(let j=0;j<28;j++){
  const a=j*TAU/28+t*.336
  line([11*cos(a),11*sin(a),23*cos(a),23*sin(a)],alpha('#ffe270',.34+.25*sin(j*72)),1.5)
 }
 disk(0,0,12,'#0a0714');ring(0,0,13.5,'#ffbe56',1)
 disk(-10,-8,5,rim);disk(8,8,2.6,'#ffecbb')
 c.restore();c.restore()
 curve('M-101 9 L-120 -22 Q-58 5 108 -26 L143 -32 114 -21 Q-11 -9 -101 9Z','#110816')
 curve('M-120 -29 Q-68 -13 118 -59 L61 -32 -90 -3Z','#1d0c1e')
 curve('M-49 35 Q27 28 79 8 Q46 30 -17 33Z','#491529')
 curve('M44 -41 L26 3 20 56 10 63 22 6Z','#7a2330')
 for(let j=0;j<11;j++)line([43+j*4,26-j*.93,35+j*4,37-j*.81],'#82223a',1.5)
 // Windblown locks, deep scarf and straw brim
 c.translate(0,-4*sin(t*7))
 curve('M71 -130 Q140 -61 68 62 L131 -2 107 59 Q163 17 170 -29 L153 84 210 14 202 64 Q299 18 408 6 L435 -148Z','#0a0819')
 curve('M119 -69 Q160 -42 103 33 L150 -81 M207 -71 Q252 -29 175 53 Q219 -35 178 -56Z','#3d2445')
 curve('M-183 -69 L-89 2 -119 -46 -65 -11 -84 -76Z','#110b1e')
 curve('M-263 39 Q-37 73 230 10 L436 52 426 144 -247 152Z','#98082d','#17091d',6)
 curve('M-243 40 Q-65 82 241 9 Q76 62 -16 75 L115 66 -30 108Z','#f5263d')
 curve('M-221 50 Q-25 66 130 34 Q-80 81 -172 59Z','#ff986f')
 curve('M-395 -112 L348 -158 417 -96 -339 -6Z','#080818')
 line([-336,-8,319,-87],'#ff4661',5)
 line([-298,-15,320,-91],'#ffb190',1.5)
 for(let i=0;i<37;i++)line([-281+i*17,-24-i*2,-252+i*17,-61-i*2],'#27213b',2)
 c.restore()
 if(open){
  glow(-61,8,346,'#ff0b35',open*(.32+flash*.66),11)
  glow(-61,8,117,'#ffb345',flash*open,3)
  const streak=sin(PI*smooth((t-.13)/.42))
  glow(-93+96*streak,3,220,'#ff2846',streak*.82,7)
  line([-150,7,-57,3,102,1],alpha('#fff8cd',streak),1.2)
  star(-61,8,open*flash*31,'#fff5bf',-.07)
 }
 c.restore()
}
// Live nameplate, dismissed by the first input with no extra game state.
function encounterTitle(t){
 if(t>2.65||t<.08)return
 const w=canvas.width,h=canvas.height,phone=w/h<.98
 const enter=ease((t-.08)/.34),exit=smooth((t-2.24)/.41)
 const s=phone?min(w/540,h/1200):min(w/1350,h/760)
 c.save()
 c.translate(phone?w*.5:w*.763,phone?h*.245:h*.423)
 c.scale(s,s);c.rotate(-.057)
 c.globalAlpha=enter*(1-exit)
 c.translate(118*(1-enter)-exit*160,0)
 c.beginPath();c.rect(-250,-100,530*enter,200);c.clip()
 for(let i=0;i<18;i++){
  const y=(i%2?1:-1)*(32+19*sin(i*381))
  const x=-170+sin(i*74)*61
  shape([x,y,128,y-3,223+cos(i*37)*33,y-6,132,y+4],i%4?'#0b0819':'#d90d35')
 }
 shape([-246,-26,-80,-49,190,-48,158,-34,250,-28,188,-13,222,8,133,20,205,38,-93,51,-230,32,-177,12,-210,1,-154,-7],'#0c0a18')
 shape([-248,42,228,19,136,51,-193,55],'#cd1032')
 c.textAlign='center'
 c.font='italic 1000 58px Arial'
 c.fillStyle='#ff224a';c.fillText(level().name.toUpperCase(),-1,14,378)
 c.fillStyle='#fff5e1';c.fillText(level().name.toUpperCase(),2,10,378)
 c.font='bold 17px Bahnschrift,Arial'
 c.fillText(fighting()?'FIGHT   /   DISABLE '+goals().length+' TARGETS':'BOUNTY   /   '+credits(baseScore()),-6,43)
 const x=-235+477*smooth((t-.16)/.45)
 glow(x,24,96,'#ff7132',1,6)
 star(x,24,19*sin(PI*smooth((t-.16)/.45)),rim,-.03)
 c.restore()
}
