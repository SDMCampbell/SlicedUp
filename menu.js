// Use the live actors, skyline and wet roof for the title screen.
const menu=$('#menu')
const effectKey='kiru.slashEffect'
const menuEffect=menu.querySelector('.slashEffect'),panelEffect=menuEffect.cloneNode(true)
$('#clipRow').before(panelEffect)
const armory=$('#armory')
const loadouts={
 classic:['Classic red','Crimson beams flare along every cut.'],
 silver:['Silver flash','A white edge scatters sparks of gold.'],
 ink:['Ink strike','Black ink tears across a flash of ivory.'],
 pressure:['Pressure split','The cut bursts into strands of alien fluid.']
}
let slashEffect='classic'
function chooseEffect(value){
 slashEffect=Object.hasOwn(loadouts,value)?value:'classic'
 katana.equip(slashEffect)
 for(const entry of [menuEffect,panelEffect]){
  const name=loadouts[slashEffect][0]
  entry.querySelector('span').textContent=name
  entry.querySelector('button').setAttribute('aria-label','Change katana, '+name+' equipped')
  entry.style.setProperty('--weapon',katana.light)
  katana.preview(entry.querySelector('canvas'))
 }
}
try{chooseEffect(localStorage.getItem(effectKey))}catch{chooseEffect('classic')}
$('#brand').prepend($('header .logo').cloneNode(true))
for(const button of menu.querySelectorAll('#through,#omnislash')){
 button.onclick=e=>{
  enableAudio()
  startMode(button.id,0,e.pointerType==='mouse'?pointerLocation(e):null)
 }
}
function openMenu(){
 reset(0)
 mode='menu';hud.hidden=true;menu.hidden=false
 canvas.classList.remove('targeting')
 clock=0;offsetX=walk=0;step=TAU
 paintAlien(0,0,step)
 render()
}
function startMode(name,n=0,point=null){
 style=name==='omnislash'?'omnislash':'through'
 reset(n)
 if(!freeAngle())cursor=point
 render()
}
function menuScene(){
 const w=world.width,h=world.height,phone=viewW<=viewH
 const s=ratio*(phone?min(viewW/665,viewH/1300):min(viewW/1210,viewH/780))
 const span=canvas.width/s
 cam.x=130;cam.y=-canvas.height*(phone?.154:.36)/s
 c=world.getContext('2d',{alpha:false})
 c.setTransform(s,0,0,s,w/2-cam.x*s,h/2-cam.y*s)
 atmosphere()
 c.save()
 const x=cam.x+span*(phone?.065:.238)
 c.translate(x,0)
 glow(0,-282,523,'#95124c',.41,436)
 drawAlien()
 const size=phone?1.65:2.16
 c.translate(-min(330,span*(phone?.32:.237)),0)
 c.scale(size,size)
 fighter({x:0,y:-58+1.1*sin(clock*2.5),face:-1,low:.2,sheath:1,air:0,run:0,angle:-.075},sceneTime)
 c.restore()
 ground(w,h,s)
 c=screen2d;c.setTransform(1,0,0,1,0,0)
 c.drawImage(world,(canvas.width-w)*.5,(canvas.height-h)*.5)
 rect(0,0,canvas.width,canvas.height,shade)
}
