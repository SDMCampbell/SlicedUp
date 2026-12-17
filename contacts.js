// Sample the cut material once. A signed distance field preserves hollows
// between claws and the missing organ, even when a piece bends or rotates.
function collisionSkin(m,inside){
 const step=clamp(m.size/58,2,6)
 const cols=Math.ceil(m.cols*m.dx/step)+5,rows=Math.ceil(m.rows*m.dy/step)+5
 const mask=new Uint8Array(cols*rows),distance=new Float32Array(mask.length)
 const probes=[],triangles=[]
 let count=0
 for(let j=2;j<rows-2;j++)for(let i=2;i<cols-2;i++){
  const x=m.x0+(i-2)*step,y=m.y0+(j-2)*step
  if(inside(x,y)){mask[j*cols+i]=1;count++}
 }
 // Two chamfer sweeps. Opposite signs put the surface halfway between
 // samples. Bind edge crossings to the same triangles as the painted tile.
 distance.fill(1e4)
 function visit(k,neighbor,length){
  const d=mask[k]===mask[neighbor]?distance[neighbor]+length:length*.5
  if(d<distance[k])distance[k]=d
 }
 for(let j=1;j<rows-1;j++)for(let i=1;i<cols-1;i++){
  const k=j*cols+i,x=m.x0+(i-2)*step,y=m.y0+(j-2)*step
  visit(k,k-1,1);visit(k,k-cols,1)
  visit(k,k-cols-1,Math.SQRT2);visit(k,k-cols+1,Math.SQRT2)
  if(!(j%2)&&mask[k]!==mask[k-1])probes.push(bindPoint(m,x-step*.5,y))
  if(!(i%2)&&mask[k]!==mask[k-cols])probes.push(bindPoint(m,x,y-step*.5))
 }
 for(let j=rows-2;j>0;j--)for(let i=cols-2;i>0;i--){
  const k=j*cols+i
  visit(k,k+1,1);visit(k,k+cols,1)
  visit(k,k+cols+1,Math.SQRT2);visit(k,k+cols-1,Math.SQRT2)
 }
 for(let k=0;k<distance.length;k++)distance[k]*=mask[k]?step:-step
 for(const {a,b,c,d} of m.cells){
  triangles.push({a,b,c,sign:1},{a:d,b:c,c:b,sign:-1})
 }
 // Inverse mass per node. A sliver gives way more readily than a torso.
 m.mobility=clamp(1550*m.nodes.length/max(1,count*step*step),.38,4)
 m.skin={step,cols,distance,probes,triangles}
}

function updateSkin(m){
 let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity
 for(const q of m.skin.probes){
  const {a,b,c,u,v,w}=q
  q.x=a.x*u+b.x*v+c.x*w;q.y=a.y*u+b.y*v+c.y*w
  left=min(left,q.x);right=max(right,q.x)
  top=min(top,q.y);bottom=max(bottom,q.y)
 }
 const margin=m.skin.step
 m.left=left-margin;m.right=right+margin;m.top=top-margin;m.bottom=bottom+margin
 for(const f of m.skin.triangles){
  const {a,b,c}=f
  f.left=min(a.x,b.x,c.x);f.right=max(a.x,b.x,c.x)
  f.top=min(a.y,b.y,c.y);f.bottom=max(a.y,b.y,c.y)
  const s=b.x-a.x,t=b.y-a.y,u=c.x-a.x,v=c.y-a.y
  const inv=1/max(.01,s*v-t*u)
  f.bx=v*inv;f.by=-u*inv;f.cx=-t*inv;f.cy=s*inv
 }
}

// A painted forearm may start in front of the thigh. At the click, put
// that layer just outside the intact body before assigning it weight.
// A deep initial overlap would otherwise pin it inside the leg.
function clearTorso(body,m){
 updateSkin(m)
 const {step,cols,distance}=body.skin
 const side=m.left+m.right<0?-1:1
 function clear(dx,dy){
  for(const p of m.skin.probes){
   const i=round((p.x+dx-body.x0)/step)+2,j=round((p.y+dy-body.y0)/step)+2
   if(i>=0&&i<cols&&distance[j*cols+i]>step*.6)return false
  }
  return true
 }
 if(clear(0,0))return
 for(let d=step;d<=body.size*.5;d+=step){
  for(const angle of [0,.36,-.36,.72,-.72,1.08,-1.08]){
   const dx=d*cos(angle)*side,dy=min(d*sin(angle),step-m.bottom-1)
   if(!clear(dx,dy))continue
   for(const p of m.nodes){p.x+=dx;p.y+=dy}
   return
  }
 }
}

// Pull a query back into the moving triangle, then transform its distance
// gradient into the world normal. The same weights transfer the load back.
function skinContact(a,q,b,h,out){
 const {step,cols,distance,triangles}=b.skin
 for(const f of triangles){
  if(q.x<f.left||q.x>f.right||q.y<f.top||q.y>f.bottom)continue
  const x=q.x-f.a.x,y=q.y-f.a.y
  const v=f.bx*x+f.by*y,w=f.cx*x+f.cy*y,u=1-v-w
  if(min(u,v,w)<-1e-6)continue
  const sx=2+(b.cx+f.a.u+v*f.sign*b.dx-b.x0)/step
  const sy=2+(b.cy+f.a.v+w*f.sign*b.dy-b.y0)/step
  const i=floor(sx),j=floor(sy),k=j*cols+i
  const l=distance[k],r=distance[k+1],p=distance[k+cols],s=distance[k+cols+1]
  const tx=sx-i,ty=sy-j
  const depth=mix(mix(l,r,tx),mix(p,s,tx),ty)
  if(depth<=0)return
  const gx=mix(l-r,p-s,ty)*f.sign*b.dx/step
  const gy=mix(l-p,r-s,tx)*f.sign*b.dy/step
  const dx=f.bx*gx+f.cx*gy,dy=f.by*gx+f.cy*gy
  const len=hypot(dx,dy)
  if(len<.16)return
  const nx=dx/len,ny=dy/len
  const prevX=q.a.px*q.u+q.b.px*q.v+q.c.px*q.w-(f.a.px*u+f.b.px*v+f.c.px*w)
  const prevY=q.a.py*q.u+q.b.py*q.v+q.c.py*q.w-(f.a.py*u+f.b.py*v+f.c.py*w)
  // Layers that overlapped at the click need to separate gently. Never
  // convert a whole pre-existing overlap into a one-step launch impulse.
  const closing=prevX*nx+prevY*ny
  const correction=mix(60,300,smooth((min(a.step,b.step)-11)/47))
  const gap=min(depth/len,max(0,closing)+h*correction)
  const mass=a.mobility*(q.u*q.u+q.v*q.v+q.w*q.w)+b.mobility*(u*u+v*v+w*w)
  out.push({q,f,u,v,w,nx,ny,gap,prevX,prevY,wa:a.mobility/mass,wb:b.mobility/mass})
  return
 }
}
function findContacts(bodies,h){
 const contacts=[]
 for(const b of bodies)updateSkin(b.mesh)
 for(let i=0;i<bodies.length;i++)for(let j=0;j<i;j++){
  const a=bodies[i].mesh,b=bodies[j].mesh
  const left=max(a.left,b.left),right=min(a.right,b.right)
  const top=max(a.top,b.top),bottom=min(a.bottom,b.bottom)
  if(left>right||top>bottom)continue
  for(const q of a.skin.probes)if(q.x>=left&&q.x<=right&&q.y>=top&&q.y<=bottom)skinContact(a,q,b,h,contacts)
  for(const q of b.skin.probes)if(q.x>=left&&q.x<=right&&q.y>=top&&q.y<=bottom)skinContact(b,q,a,h,contacts)
 }
 return contacts
}

// Project normal pressure and tangential friction onto both sets of
// nodes. Resting contact passes weight down the stack to the roof.
function pressTogether(contacts){
 for(const {q,f,u,v,w,nx,ny,gap,prevX,prevY,wa,wb} of contacts){
  const x=q.a.x*q.u+q.b.x*q.v+q.c.x*q.w-(f.a.x*u+f.b.x*v+f.c.x*w)
  const y=q.a.y*q.u+q.b.y*q.v+q.c.y*q.w-(f.a.y*u+f.b.y*v+f.c.y*w)
  const push=(gap-x*nx-y*ny)*.82
  if(push<=0)continue
  // Wet faces slide more readily than the roof as the pile compresses.
  const drag=clamp((x-prevX)*ny-(y-prevY)*nx,-.24*push,.24*push)
  const dx=nx*push-ny*drag,dy=ny*push+nx*drag
  q.a.x+=dx*wa*q.u;q.a.y+=dy*wa*q.u
  q.b.x+=dx*wa*q.v;q.b.y+=dy*wa*q.v
  q.c.x+=dx*wa*q.w;q.c.y+=dy*wa*q.w
  f.a.x-=dx*wb*u;f.a.y-=dy*wb*u
  f.b.x-=dx*wb*v;f.b.y-=dy*wb*v
  f.c.x-=dx*wb*w;f.c.y-=dy*wb*w
 }
}

// One small wet impact at the fastest closing seam. Resting pressure
// alone should never produce another splash.
function contactSplash(contacts,h){
 if(now<spill.nextSplash)return
 let fastest=420*h,hit
 for(const q of contacts){
  const speed=q.prevX*q.nx+q.prevY*q.ny
  if(speed>fastest){fastest=speed;hit=q}
 }
 if(!hit)return
 spill.nextSplash=now+.14
 const k=clamp(fastest/h/1000)
 spurt(hit.q.x,hit.q.y,atan2(hit.ny,hit.nx)+PI/2,4,300*k)
 thud(.048*k)
}
