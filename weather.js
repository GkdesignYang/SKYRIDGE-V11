// Weather intensity and the visual flight conditions share the simulation clock.
export const skies=['晴空','黄昏','雷暴','流云','阵雨','飘雪','暴雪']
const {sin,cos,PI,abs,min,max}=Math
const clamp=x=>max(0,min(1,x))
const fract=x=>x-Math.floor(x)
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
export function conditions(id,t=0){
 const pulse=.5+.33*cos(t*.24)+.17*sin(t*.61)
 const snow=id===5?.5+.26*pulse:id===6?.83+.17*pulse:0
 const rain=id===2?.81+.19*cos(t*.12):id===4?.32+.48*pulse:0
 const wet=rain+snow*(id===5?.52:.88)
 let mist=0
 if(id===2)mist=.35*max(0,sin(.25*t))**2
 if(id===3)mist=max(0,sin(.225*t-.9))**2*.9
 if(id===4)mist=rain*.13
 if(snow)mist=snow*(id===6?.43:.21)
 return {snow,rain,wet,mist,sunset:+(id===1)}
}
// Same multi-stroke event on both render paths and in the sound mixer.
export function squall(t){
 const cycle=t%49
 const dt=cycle>=37?cycle-37:cycle>=18?cycle-18:cycle>=4?cycle-4:cycle+12
 const flash=Math.exp(-dt*13)+(dt>.175?.53*Math.exp(-17*(dt-.175)):0)
 const lag=dt-(cycle>=18&&cycle<37?2.3:1.32)
 const thunder=lag<0?0:Math.min(1,lag*31)*Math.exp(-lag*1.08)*(.82+.18*sin(lag*22)+.27*sin(lag*9))
 return {flash,thunder}
}
export function evolve(state,dt,t){
 const target=conditions(state.sky,t)
 for(const name of Object.keys(target)){
  const k=name==='mist'?1.8:1.3
  const value=state.weather[name]||0
  state.weather[name]=value+(target[name]-value)*(1-Math.exp(-k*dt))
 }
}
// A fixed seed keeps photo mode and pause deterministic.
let seed=41823
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const particles=Array.from({length:6540},()=>({
 x:random(),y:random(),z:random(),a:random(),b:random(),c:random(),phase:random()*2*PI
}))
function canvas(w,h=w){
 const el=document.createElement('canvas')
 el.width=w;el.height=h
 return el
}
function flake(index){
 const el=canvas(48),p=el.getContext('2d')
 const bloom=p.createRadialGradient(24,24,1,24,24,23)
 bloom.addColorStop(0,'#fffffffe');bloom.addColorStop(.48,'#f5faffc2');bloom.addColorStop(.72,'#7d94b453');bloom.addColorStop(1,'#51678300')
 p.fillStyle=bloom;p.fillRect(0,0,48,48)
 if(index===3)return el
 p.fillStyle='#fcfeffed'
 for(let j=0;j<12;j++){
  const a=random()*PI*2,r=random()*12
  p.beginPath();p.ellipse(24+cos(a)*r,24+sin(a)*r,2+random()*6,1+random()*4,a,0,2*PI);p.fill()
 }
 return el
}
function bead(index){
 const el=canvas(64),p=el.getContext('2d')
 const light=p.createLinearGradient(28,5,35,58)
 for(const [pos,color] of [[0,'#faffffde'],[.14,'#0c182679'],[.39,'#15273536'],[.66,'#daeaff22'],[.84,'#effaff9b'],[1,'#162a4199']])light.addColorStop(pos,color)
 p.beginPath()
 const skew=6*sin(index*1.5)
 p.moveTo(30+skew,4);p.bezierCurveTo(56-skew,2,65,35+skew,54,48)
 p.bezierCurveTo(44,64,16,62,7,45);p.bezierCurveTo(-1,27+skew,11+skew,6,30+skew,4)
 p.fillStyle=light;p.fill();p.strokeStyle='#10203993';p.lineWidth=2;p.stroke()
 p.strokeStyle='#ffffffed';p.lineCap='round';p.lineWidth=4
 p.beginPath();p.arc(32,32,23,3.82+skew*.04,4.14+index*.07);p.stroke()
 p.fillStyle='white';p.beginPath();p.arc(44,45,3,0,PI*2);p.fill()
 return el
}
function frostMask(){
 const el=canvas(1280,720),p=el.getContext('2d')
 function branch(x,y,a,len,level){
  p.beginPath();p.moveTo(x,y)
  for(let j=1;j<=7;j++){
   a+=.11*(random()-.5)
   x+=cos(a)*len/7;y+=sin(a)*len/7
   p.lineTo(x,y)
  }
  p.lineWidth=.45+level*.55;p.strokeStyle='rgba(224,246,255,'+(.13+.18*random())+')';p.stroke()
  if(level>0)for(let j=0;j<6;j++){
   const d=len*(.15+j*.13)
   branch(x-d*cos(a),y-d*sin(a),a+(j%2?1:-1)*1.04,len*(.2+random()*.29),level-1)
  }
 }
 for(let side of [-1,1]){
  const x=side>0?0:1280
  const g=p.createLinearGradient(x,0,x+side*238,0)
  g.addColorStop(0,'#e5f5ffba');g.addColorStop(1,'#c7e7ff00')
  p.fillStyle=g;p.fillRect(x,0,side*238,720)
  for(let j=0;j<83;j++){
   const y=random()*565
   branch(x,y,(side===1?0:PI)+random()*1.5-.75,35+random()*155,2)
  }
 }
 return el
}
export function precipitation(){
 let flakes,drop,frost,sample
 function glass(ctx,s,time,w,h,basis,graphics){
  const {rain,snow}=s.weather
  const icing=clamp(s.ice*1.7+snow*.27)
  if(icing>.01){
   frost??=frostMask()
   ctx.globalAlpha=icing
   ctx.drawImage(frost,0,0,w,h)
  }
  if(rain<.02&&snow<.1)return
  drop??=Array.from({length:5},(_,i)=>bead(i))
  sample??=canvas(256,144)
  const scene=sample.getContext('2d')
  scene.drawImage(graphics||ctx.canvas,0,0,256,144)
  const fast=clamp(s.speed/185)
  const gravityX=-basis[0][1],gravityY=basis[1][1]
  const water=rain+snow*.19
  const quality=ctx.canvas.width<w*.73?.69:1
  const scale=max(.56,min(1.8,h/840))
  for(let i=0;i<Math.floor((860+water*815)*min(1,w/970)*quality);i++){
   const q=particles[i]
   const bead=drop[i%5]
   // Small pinned droplets build up, large ones break free and leave satellite beads.
   const rate=.11+q.c*.39+fast*(.17+q.b*1.16)
   const lifetime=q.z+time*rate
   const age=fract(lifetime)
   const release=clamp((age-.12*q.c)/(.99-.12*q.c))
   const radius=scale*(.89+q.b**3.8*7.8)*(.65+.42*min(1,age*6))
   const speed=release**2*(.14+q.b*q.b)
   const born=Math.floor(lifetime),ox=fract(q.x+born*.732),oy=fract(q.y+born*.247)
   const dx=ox-.5,dy=oy-.35
   const run=h*speed*(.05+fast*.49)
   const vx=gravityX*(1-fast)+fast*dx*2.1
   const vy=gravityY*(1-fast)+fast*(dy*1.4-.35)
   const x=ox*w+run*vx+sin(q.phase+speed*16)*speed*6
   const y=oy*h*.81+run*vy
   if(x<0||x>w||y<0||y>h)continue
   const alpha=water*min(1,age*13,(1-age)*7)*(.65+q.a*.34)
   const stretch=.96+.15*q.a+fast*speed*1.24
   if(q.b>.72&&speed>.06){
    const length=min(run,scale*(10+speed*88))
    ctx.globalAlpha=alpha*.58
    ctx.lineWidth=radius*.74;ctx.strokeStyle='#172b4057'
    ctx.beginPath();ctx.moveTo(x,y)
    ctx.quadraticCurveTo(x-length*vx*.45+sin(q.phase)*2,y-length*vy*.46,x-length*vx,y-length*vy);ctx.stroke()
    ctx.lineWidth=radius*.39;ctx.strokeStyle='#e5f6ffcc';ctx.stroke()
    if(q.a>.43){
     const r=radius*.36
     ctx.drawImage(bead,x-length*vx*.72-r,y-length*vy*.72-r,2*r,2*r)
    }
   }
   ctx.globalAlpha=alpha
   if(radius>3.2){
    ctx.save();ctx.translate(x,y);ctx.rotate(-Math.atan2(vx,vy))
    ctx.scale(1,stretch);ctx.beginPath();ctx.arc(0,0,radius*.96,0,PI*2);ctx.clip()
    ctx.rotate(PI)
    const lens=24+q.c*54
    ctx.drawImage(sample,clamp(x/w)*(256-lens),clamp(y/h)*(144-lens),lens,lens,-radius,-radius,2*radius,2*radius)
    ctx.rotate(-PI)
    // Fresnel reflection at the lower rim of the bead.
    ctx.fillStyle='#f4fbffb5';ctx.beginPath()
    ctx.ellipse(radius*.15,radius*.56,radius*.32,radius*.079,-.24,0,2*PI);ctx.fill()
    ctx.drawImage(bead,-radius,-radius,2*radius,2*radius);ctx.restore()
    if(q.a>.54){
     for(let m=1;m<=3;m++){
      const theta=q.phase+m*2.1,r=radius*(.106+.095*q.c)
      ctx.drawImage(bead,x+cos(theta)*radius*(1.2+m*.5),y+sin(theta)*radius*1.55,2*r,2*r)
     }
    }
   }else ctx.drawImage(bead,x-radius,y-radius,radius*2,radius*2)
  }
 }
 return function draw(ctx,s,t,w,h,focus,eye,basis,graphics,detail){
  const {rain=0,snow=0}=s.weather
  if(rain+snow<.012){
   if(s.ice>.01&&s.cam===1){
    ctx.save();glass(ctx,s,t,w,h,basis,graphics);ctx.restore()
   }
   return
  }
  const [right,up,forward]=basis
  const gust=sin(t*.8)+.54*sin(t*2.4)
  const drift=(s.sky===6?10:3.5)+gust*2.5
  const movement=s.track||[sin(s.yaw),0,-cos(s.yaw)]
  const wind=s.groundWind||0
  const velocity=[drift-movement[0]*s.speed-wind,s.sink,-drift*.34-movement[2]*s.speed+wind*.44]
  const speedX=dot(right,velocity),speedY=dot(up,velocity),speedZ=dot(forward,velocity)
  const winter=snow>rain
  if(winter)flakes??=Array.from({length:4},(_,i)=>flake(i))
  ctx.save()
  ctx.lineCap='round'
  // Wrap a world-space volume around the observer. The exposure time follows
  // the relative airspeed so a parked aircraft sees gravity, not radial lines.
  const nearSpan=winter?58:48
  const quality=detail<.72?.58:w<740?.68:1
  const density=min(1,rain+snow)
  const count=Math.floor((winter?6410:5220)*quality*(.45+.55*density))
  const exposure=(winter?.019:.022)/(1+abs(s.speed)*.006)
  const unit=max(.64,min(1.6,h/800))
  const offset=(s.sky===6?10:3.5)*t-3.125*cos(.8*t)-.5625*cos(t*2.4)
  const sx=eye[0]-offset,sz=eye[2]+offset*.34
  const settle=t
  for(let pass=0;pass<3;pass++){
   ctx.strokeStyle=['#c0d3e4','#e3f2ff','#ffffff'][pass]
   ctx.lineWidth=unit*(winter?1.42: .77)*(1+pass*.51)
   const opacity=density*(winter?.63:.235)*(1+pass*.26)
   ctx.globalAlpha=opacity;ctx.beginPath()
   for(let i=pass;i<count;i+=3){
    const q=particles[i],fall=winter?1.3+q.a*2.2:7+q.a*5
    const far=q.b<.35,volume=far?nearSpan*3.2:nearSpan
    const sway=winter?sin(q.phase+t*(.9+q.b))*1.16:0
    const X=(fract(q.x+(sway-sx)/volume)-.5)*volume
    const Y=(fract(q.y-(eye[1]+settle*fall)/volume)-.5)*volume
    const Z=(fract(q.z+(sway*.7-sz)/volume)-.5)*volume
    const depth=X*forward[0]+Y*forward[1]+Z*forward[2]
    if(depth<1.1||depth>volume*.52)continue
    const k=focus/depth
    const u=(X*right[0]+Y*right[1]+Z*right[2])*k
    const v=(X*up[0]+Y*up[1]+Z*up[2])*k
    if(abs(u)>w*.53||abs(v)>h*.55)continue
    const x=w*.5+u,y=h*.5-v
    const dz=speedZ-fall*forward[1]
    const dx=(speedX-fall*right[1]-u*dz/focus)*k*exposure
    const dy=-(speedY-fall*up[1]-v*dz/focus)*k*exposure
    const len=Math.hypot(dx,dy)
    const factor=min(1,(winter?unit*18:unit*65)/max(1,len))
    if(winter){
     const visible=clamp((volume*.52-depth)*.18)*clamp((depth-1.1)*.44)
     const size=unit*min(36,(1.22+q.c**2*3.5)*(far?63:45)/depth)
     ctx.globalAlpha=min(.98,opacity*(.86+q.c))*visible
     ctx.drawImage(flakes[depth<3?3:pass],x-size*.5,y-size*.5,size,size)
     ctx.globalAlpha=opacity
     if(len<2)continue
    }
    ctx.moveTo(x,y);ctx.lineTo(x-dx*factor,y-dy*factor)
   }
   ctx.globalAlpha=winter?opacity*.42:opacity;ctx.stroke()
   if(!winter&&pass===2){
    ctx.globalAlpha=opacity*.32;ctx.lineWidth=.48*unit;ctx.stroke()
   }
  }
  if(s.cam===1)glass(ctx,s,t,w,h,basis,graphics)
  ctx.restore()
 }
}
