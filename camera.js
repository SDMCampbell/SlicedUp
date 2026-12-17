// Screen-space impulse in CSS pixels. A short push follows the cut and
// reverses once strongly, then falls away before the pose freezes.
function cameraOrigin(){
 let dx=0,dy=0
 if(!aim){
  const l=mode==='focus'&&cuts.at(-1)
  if(l){
   const u=(sceneTime-l.time-dash.hit)/.17
   if(u>0&&u<1){
    const kick=(compact()?4:7)*clamp(1.35*sin(3*PI*u)*(1-u)**2,-1,1)
    dx=kick*(l.dx*cos(cam.r)-l.dy*sin(cam.r))
    dy=kick*(l.dx*sin(cam.r)+l.dy*cos(cam.r))
   }
  }else{
   dx=sin(sceneTime*196)*shake
   dy=cos(sceneTime*247)*shake*.73
  }
 }
 // Remember the exact frame the player saw, including a mid-impact press.
 cam.kickX=dx;cam.kickY=dy
 return [canvas.width/2+dx*ratio,canvas.height/2+dy*ratio]
}

function pos(e){
 const s=ratio*scale*cam.z
 const x=((e.clientX/viewW-.5)*canvas.width-(cam.kickX||0)*ratio)/s
 const y=((e.clientY/viewH-.5)*canvas.height-(cam.kickY||0)*ratio)/s
 return [x*cos(cam.r)+y*sin(cam.r)+cam.x-offsetX,y*cos(cam.r)-x*sin(cam.r)+cam.y]
}

function pointerAim(e){
 // Fold the last impulse into the camera center before holding the view still.
 const x=(cam.kickX||0)/(scale*cam.z),y=(cam.kickY||0)/(scale*cam.z)
 cam.x-=x*cos(cam.r)+y*sin(cam.r)
 cam.y-=y*cos(cam.r)-x*sin(cam.r)
 cam.kickX=cam.kickY=0
 const a=pos(e)
 if(!freeAngle())return {a:nextOrigin(),b:a,anchor:a,pointer:true}
 return {a,b:a.slice(),pointer:true}
}

function updateAimCamera(dt){
 // Keyboard input edits the line in place. Demo and replay rebuild the
 // line each tick but retain the same starting point for the gesture.
 const key=aim.keyboard?aim:aim.anchor||aim.a
 if(cam.pull?.key!==key){
  const [x,y]=aim.keyboard?localPoint([0,0]):aim.anchor||aim.a
  const limit=cuts.length?1.34*(compact()?1.09:1):1.13
  cam.pull={key,x:x+offsetX,y,from:cam.z,to:max(cam.z,min(limit,cam.z*1.045)),age:0}
 }
 const p=cam.pull
 if(p.age>=.18)return
 p.age+=dt
 const z=mix(p.from,p.to,ease(p.age/.18)),k=cam.z/z
 // Zoom around the press. Scaling the pointer vector by the inverse
 // magnification keeps the cursor at its tip and the infinite cut unchanged.
 cam.x=mix(p.x,cam.x,k);cam.y=mix(p.y,cam.y,k);cam.z=z
 if(aim.pointer){
  if(aim.anchor)aim.b=pos(cursor)
  else for(let i=0;i<2;i++)aim.b[i]=mix(aim.a[i],aim.b[i],k)
 }
}
