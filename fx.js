import {station,bore,muzzle as tipOf} from './stations.js'
// Deterministic cinema-grade ordnance & pyrotechnics FX.
// Simulation owns ages, trajectories, and decoy physics; FX renders strictly from simulation state.
const {min,max,sin,cos,PI,hypot,exp,sqrt,floor,abs,atan2}=Math
const TAU=PI*2, sat=x=>max(0,min(1,x)), lerp=(a,b,f)=>a+(b-a)*f
const rnd=i=>{let n=Math.imul((i|0)^0x65917aef,0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);return ((n^(n>>>16))>>>0)/4294967296}
const smooth=x=>x*x*(3-2*x)
function noise(x,y){
 const i=floor(x),j=floor(y),u=smooth(x-i),v=smooth(y-j),n=i+j*379
 return lerp(lerp(rnd(n),rnd(n+1),u),lerp(rnd(n+379),rnd(n+380),u),v)
}
const surface=(w,h=w)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c}
// Higher-resolution 144x144 volumetric ridged-turbulence sprite atlas with 6 scattering palettes.
function atlas(){
 const tiles={},n=144
 for(let variant=0;variant<4;variant++){
  const f=new Float32Array(n*n)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const i=y*n+x,u=(x+.5)/n*2-1,v=(y+.5)/n*2-1
   const r=sqrt(u*u+v*v)
   if(r>=1)continue
   let a=3.4*u+variant*18+13,b=3.4*v-7,s=0
   const warp=noise(a*.72,b*.72)*1.68;a+=warp;b-=warp*.68
   for(let j=0,w=.52;j<5;j++,w*=.56){
    const nv=noise(a,b)
    // Subtle ridged billowing for crisper rolling fire/smoke pockets
    s+=w*(nv*.68+(1-abs(nv*2-1))*.32)
    const t=a;a=a*1.69+b*1.21;b=b*1.69-t*1.21
   }
   f[i]=sat((1-r)*.98+(s-.64)*1.38)*smooth(sat((1-r)*4.2))
  }
  for(const type of ['fire','coal','dust','mist','vapor','white']){
   const c=surface(n),p=c.getContext('2d'),im=p.createImageData(n,n),d=im.data
   for(let i=n+1;i<n*n-n-1;i++){
    const v=f[i];if(!v)continue
    const y=floor(i/n)/n
    const gx=(f[i+1]-f[i-1])*1.9,gy=(f[i+n]-f[i-n])*1.9
    const L=sat(.62+gx+gy-.48*y+.20*v)
    let r,g,b,alpha=sat(v*2.7)
    if(type==='fire'){
     const h=sat(v*.96+L*.34-.045)
     r=165+380*h;g=22+310*h*h;b=8+255*h**4.6;alpha=sat(v*3.4)
    }else if(type==='coal'){
     r=18+L*82;g=18+L*76;b=22+L*74
    }else if(type==='dust'){
     r=94+L*154;g=72+L*146;b=54+L*132
    }else if(type==='mist'){
     r=118+L*178;g=156+L*148;b=176+L*112
    }else if(type==='white'){
     r=188+L*88;g=194+L*84;b=204+L*74
    }else{
     r=126+L*152;g=138+L*146;b=156+L*124
    }
    d.set([r,g,b,alpha*255],i*4)
   }
   p.putImageData(im,0,0);(tiles[type]??=[]).push(c)
  }
 }
 return tiles
}
export function ordnanceFX(sheet){
 let mask,playerMask,tiles,lens,ctx,project,W,H,unit,detail,reduced,wind,graphics,basis,focal
 function withPlaneClip(z,fn){
  if(!playerMask||z<=playerMask.z+9)return fn()
  const pts=playerMask.pts
  ctx.save()
  ctx.beginPath()
  ctx.rect(0,0,W,H)
  ctx.moveTo(pts[0][0],pts[0][1])
  for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1])
  ctx.closePath()
  ctx.clip('evenodd')
  fn()
  ctx.restore()
 }
 function dot(x,y,r,core,edge,a=1){
  if(r<.28||a<.01)return
  const g=ctx.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,core);g.addColorStop(.28,edge);g.addColorStop(1,'rgba(40,10,0,0)')
  ctx.fillStyle=g;ctx.globalAlpha=sat(a);ctx.fillRect(x-r,y-r,2*r,2*r)
 }
 function sprite(kind,id,x,y,r,a,angle=0,aspect=1){
  if(a<.01||r<.5||x<-r||y<-r||x>W+r||y>H+r)return
  ctx.save();ctx.globalAlpha=sat(a);ctx.translate(x,y);if(angle)ctx.rotate(angle)
  if(sheet&&sheet.height===2240&&(kind==='coal'||kind==='dust')&&r>4){
   const n=(kind==='dust'?64:48)+(id&15)
   ctx.drawImage(sheet,n%8*224+1,floor(n/8)*224+1,222,222,-r,-r*aspect,2*r,2*r*aspect)
  }else ctx.drawImage(tiles[kind][id&3],-r,-r*aspect,2*r,2*r*aspect)
  ctx.restore()
 }
 function line(x,y,X,Y,width,color,alpha){
  if(width<.08||alpha<=0)return
  ctx.globalAlpha=sat(alpha);ctx.strokeStyle=color;ctx.lineWidth=width
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.stroke()
 }
 function streak(x,y,X,Y,width,hot,a){
  const mx=lerp(x,X,.56),my=lerp(y,Y,.56)
  line(x,y,X,Y,width*5.2,hot,a*.17)
  line(x,y,X,Y,width*2.05,hot,a*.78)
  line(mx,my,X,Y,width,'#ffffea',a)
 }
 function barrel(q,s){
  if(!q.mount)return q.source||q.pos
  if(q.hostile)return q.emitter?station(q.emitter,q.mount):q.source
  return station(s,s.craft===1?tipOf(s,q.mode):q.mount)
 }
 // Ballistic tracers with crisp hot core, outer halo, and thin cordite vapor wake
 function gun(q,s){
  if(q.velocity){
   // Draw the last physical samples rather than a line tethered to the plane.
   const [x,y,z]=project(q.pos)
   if(z<.35)return
   const size=unit*(q.hostile?1.08:1.4),heat=q.hostile?'#ff532b':'#ffad39'
   let X=x,Y=y
   for(let i=q.trail.length-1;i>=max(0,q.trail.length-4);i--){
    const [tx,ty,tz]=project(q.trail[i])
    if(tz<.35||hypot(tx-X,ty-Y)>max(W,H))break
    streak(tx,ty,X,Y,size,heat,(1-(q.trail.length-1-i)*.25)*.92)
    X=tx;Y=ty
   }
   dot(x,y,size*3.1,'#fff7df',heat,.82)
   return
  }
  const u=q.age/q.duration,heavy=q.mode==='shell'
  let start=barrel(q,s)
  const inside=!q.hostile&&(s.cam===1||s.cam===2)
  if(mask&&!q.hostile){
   const skip=mask(q.mode)
   if(skip>0){
    const tip=tipOf(s,q.mode),axis=bore(s,tip)
    start=station(s,tip.map((v,i)=>v+axis[i]*skip))
   }
  }
  let [x,y,z]=project(start),[X,Y,Z]=project(q.pos)
  if(z<.25&&Z<.25)return
  if(z<.25){
   const h=(.25-z)/(Z-z)
   ;[x,y,z]=project(start.map((v,i)=>lerp(v,q.pos[i],h)))
  }
  if(!inside&&!q.hostile&&z>.25){
   const tip=tipOf(s,q.mode),axis=bore(s,tip)
   const fwd=station(s,tip.map((v,i)=>v+axis[i]))
   const origin=barrel(q,s),axisEnd=start.map((v,i)=>v+fwd[i]-origin[i])
   const [px,py,pz]=project(axisEnd)
   const dx=px-x,dy=py-y,d=hypot(dx,dy)
   if(pz>.25&&d>2&&(Z<.25||X<0||X>W||Y<0||Y>H)){
    const reach=max(W,H)*1.38/d
    X=x+dx*reach;Y=y+dy*reach;Z=z
   }
  }
  if(Z<.25){
   const h=(z-.25)/(z-Z)
   ;[X,Y,Z]=project(start.map((v,i)=>lerp(v,q.pos[i],h)))
  }
  const bound=max(1,abs(x-W*.5)/(W*.65),abs(y-H*.5)/(H*.65))
  if(bound>1){x=lerp(X,x,1/bound);y=lerp(Y,y,1/bound)}
  const dx=X-x,dy=Y-y,extent=hypot(dx,dy)
  if(extent>max(W,H)*2.4)return
  const heat=q.hostile?'#ff3926':heavy?'#ff7b14':'#ffb02e'
  const size=unit*(heavy?3.1:1.48)*(.89+.31*rnd(q.id))
  const spread=q.hostile||heavy?1:3
  // Subtle lingering vapor trail behind heavy cannon / shell rounds
  if(heavy&&u<.88)line(x,y,lerp(x,X,u),lerp(y,Y,u),size*2.4,'#dde6f0',.16*(1-u))
  for(let j=0;j<spread;j++){
   const phase=u-j*min(.22,.028/q.duration)
   if(phase<0)continue
   const f=q.hostile?1:1-(1-phase)**1.44
   const tail=max(0,f-(heavy?.245:.086+.046*rnd(q.id*5+j))*(1-.45*f))
   const jitter=(rnd(q.id*193+j)-.5)*unit*(j?4.2:2.1)*sin(f*PI)
   const tx=x+dx*f+jitter,ty=y+dy*f-jitter
   const bx=x+dx*tail+jitter,by=y+dy*tail-jitter
   if(!q.hostile&&j===0&&detail)line(lerp(bx,tx,-.7),lerp(by,ty,-.7),bx,by,size*1.1,'#e6eef5',.14*(1-f))
   streak(bx,by,tx,ty,size*(1-.38*f),heat,j===0?1:.85)
   dot(tx,ty,size*(heavy?7.2:4.3),'#ffffea',heat,.80)
  }
 }
 // Sunlit directional missile/rocket smoke plumes with glowing motor backlight
 function plume(v,t){
  const samples=v.samples,life=v.small?2.35:4.85
  const stride=detail?(v.small?2:1):(v.small?4:3)
  let last=null
  for(let i=0;i<samples.length;i++){
   if(i>4&&i%stride&&i<samples.length-1)continue
   const {p,t:time}=samples[i],age=t-time,a=age/life
   if(a>=1)continue
   const id=i+v.id*97
   const curlX=3.4*sin(i*.69+v.id+age*.6),curlY=3.2+sin(i*.47)*2.2
   let [x,y,z]=project([p[0]+age*(wind+curlX),p[1]+age*curlY,p[2]-age*wind*.34])
   if(z<2){last=null;continue}
   const width=min(H*.072,(v.small?.69:1.05)*(1.58*unit+focal*(.44+age*3.55)/z+unit*age*1.58))
   const op=(1-a)**1.58*(v.hostile?.64:1)*min(1,.36+i*.25)*min(1,z/60)
   if(last){
    const [X,Y,R,alpha]=last,dx=x-X,dy=y-Y,len=hypot(dx,dy)
    if(len<max(.95,width*.56)&&i<samples.length-1)continue
    if(len<W*.62){
     const ang=atan2(dy,dx),step=max((width+R)*.55,2*unit)
     const count=min(detail?15:6,max(1,Math.ceil(len/step)))
     for(let j=0;j<count;j++){
      const mix=(j+.5)/count,n=id*67+j,w=lerp(R,width,mix),o=lerp(alpha,op,mix)
      const r=max(w*1.92,len/count*1.82)
      const px=X+dx*mix,py=Y+dy*mix
      // Shadowed underside / core vs sunlit creamy top edge
      sprite('vapor',n,px,py+w*.16,r,o*.64,ang,min(1,w*1.85/r))
      sprite('white',n+3,px+w*.14*sin(n),py-w*.26,r*1.08,o*.74,ang,min(1,w*1.45/r))
      if(detail&&w>2.5){
       const eddy=sin(i*.45+mix*.45+age*.92)*w*.66
       sprite('white',n+2,px+eddy,py-eddy,w*(1.38+rnd(n)),o*.48,n+age*.42)
      }
      // Hot orange motor backlight on the youngest 0.35s of smoke behind the missile
      if(age<.35&&detail){
       const heat=sat(1-age/.35)
       sprite('fire',n+7,px,py,w*(1.15+.3*heat),o*heat*.42,ang,.55)
      }
     }
     if(age<.28)line(X,Y,x,y,(R+width)*.31,'#fff2c8',op*.88*(1-age/.28))
    }
   }
   last=[x,y,width,op]
  }
 }
 // Missile & rocket exhaust with crisp miniature Mach shock diamonds
 function exhaust(q){
  const [x,y,z]=project(q.pos)
  if(z<=.6||x< -90||x>W+90||y< -90||y>H+90)return
  if(q.mode==='bomb'){dot(x,y,3.2*unit,'#ffe894','#804a1e');return}
  const prev=q.trail.at(-2)||q.source,[X,Y,Z]=project(prev)
  const a=Z>.3?atan2(Y-y,X-x):PI*.5
  const size=(q.mode==='rocket'?.72:q.weapon?.type==='short'?.85:q.weapon?.type==='sea'?1.42:1.06)*min(H*.028,unit*(q.hostile?4.6:6.4)+focal*.76/z)
  const len=size*(5.8+.75*sin(q.age*84)+.45*sin(q.age*149))*min(1,.56+hypot(Y-y,X-x)/13)
  ctx.save();ctx.translate(x,y);ctx.rotate(a)
  const projected=min(1,hypot(Y-y,X-x)/24),body=size*projected*min(4.4,2.3+420/z)
  if(body>size*.48){
   ctx.save();ctx.scale(body,size)
   const hull=ctx.createLinearGradient(0,-.32,0,.32)
   hull.addColorStop(0,'#f8fcff');hull.addColorStop(.42,'#dae4ee');hull.addColorStop(1,'#5f6f82')
   ctx.fillStyle=hull;ctx.globalAlpha=1;ctx.strokeStyle='#243444';ctx.lineWidth=.052
   ctx.beginPath();ctx.moveTo(0,-.22);ctx.lineTo(-.78,-.22);ctx.lineTo(-1.12,0)
   ctx.lineTo(-.78,.22);ctx.lineTo(0,.22);ctx.closePath();ctx.fill();ctx.stroke()
   ctx.fillStyle='#46545e'
   for(const side of [-1,1]){
    ctx.beginPath();ctx.moveTo(-.06,.18*side);ctx.lineTo(0,.74*side)
    ctx.lineTo(-.14,.74*side);ctx.lineTo(-.28,.18*side);ctx.fill()
   }
   ctx.fillStyle=q.weapon?.tint||'#ffa915';ctx.fillRect(-.72,-.22,.06,.44)
   ctx.restore()
  }
  ctx.globalCompositeOperation='lighter'
  dot(0,0,size*5.2,'#fff8c4','#ff6f12c4',.88)
  for(let j=1;j<=3;j++)dot(len*j*.17,0,size*(1.05-j*.14),'#ffffff','#ffa434',.78)
  sprite('fire',q.id+floor(q.age*34),len*.62,0,len*1.02,.98,0,.32)
  const g=ctx.createLinearGradient(0,0,len*1.25,0)
  g.addColorStop(0,'#ffffff');g.addColorStop(.22,'#fff3b0');g.addColorStop(.58,'#ff8114');g.addColorStop(1,'#ff310000')
  ctx.globalAlpha=1;ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(-size*.54,0)
  ctx.lineTo(.14*len,-size*.66);ctx.lineTo(len*1.32,0);ctx.lineTo(.14*len,size*.66);ctx.fill()
  // 3 miniature glowing Mach shock diamonds inside rocket plume
  for(let dIdx=0;dIdx<3;dIdx++){
   const dx=len*(.24+dIdx*.25),ds=size*(.52-dIdx*.11)*(.92+.12*sin(q.age*120+dIdx*2))
   ctx.globalAlpha=.92-dIdx*.2
   ctx.fillStyle='#f4fbff'
   ctx.beginPath();ctx.moveTo(dx-ds,0);ctx.lineTo(dx,-ds*.38);ctx.lineTo(dx+ds*1.2,0);ctx.lineTo(dx,ds*.38);ctx.closePath();ctx.fill()
  }
  dot(0,0,size*1.85,'#ffffff','#fffee8')
  ctx.restore()
 }
 // Muzzle flash, lateral gas-port vents, spent brass casings & missile rail-ignition backblast
 function muzzle(f,s){
  const t=f.age,u=t/f.life,heavy=f.mode==='shell',gun=heavy||f.mode==='gun',rail=!gun&&!f.hostile
  const pos=gun?barrel(f,s):f.pos,inside=!f.hostile&&(s.cam===1||s.cam===2)
  let [x,y,z]=project(pos)
  let direction=f.dir
  if(gun&&!f.hostile){
   const tip=tipOf(s,f.mode)
   direction=bore(s,tip)
   const end=station(s,tip.map((v,i)=>v+direction[i]))
   direction=end.map((v,i)=>v-pos[i])
  }
  const [X,Y,Z]=project(pos.map((v,i)=>v+direction[i]*Math.min(1.5,z*.38)))
  if(gun&&!f.hostile&&mask&&mask(f.mode)>0)return
  if(inside&&z<.36)return
  if(z<(inside?.36:1)||x< -110||x>W+110||y< -110||y>H+110)return
  const size=(heavy?1.72:gun?1.08:1.25)*min(44*unit,6.4*unit+focal*.62/z)
  const a=Z>.2?atan2(Y-y,X-x):-PI/2
  ctx.save()
  const pulse=heavy?.20:gun?.095:rail?.28:.05
  const heat=sat(1-t/pulse)**.66*(reduced?.52:1)
  if(!f.hostile&&gun){
   // Dense white cordite gas hangs briefly & sweeps aft with airflow
   const k=min(1,t*24)*(1-u)**1.18
   const aft=s.frame?.[2]||[sin(s.yaw),0,-cos(s.yaw)]
   const offset=(s.craft===1?.48:1)*u*(heavy?19:11)
   const [xx,yy,zz]=project(pos.map((v,i)=>v-aft[i]*offset+(i===1?u*1.7:i===0?wind*u*.62:0)))
   if(zz>1||inside){
    const px=inside?x+size*u*2.2:xx+(s.craft===3?-1:1)*size*3.6*u,py=inside?y-size*u*2.2:yy
    for(let j=0;j<(detail?4:3);j++){
     const n=f.id*43+j,b=.16+.31*j,r=size*(.76+u*1.6+.42*rnd(n))
     const dx=lerp(x,px,b)+size*(cos(a)*.78+(rnd(n+1)-.5)*u)
     const dy=lerp(y,py,b)+size*(sin(a)*.78-u*(.68+rnd(n)))
     sprite('white',n,dx,dy,r,k*(inside?.18:heavy?.76:s.craft===1||s.craft===3?.58:.46),u*1.45+n)
    }
   }
   // Tumbling golden-glinting spent brass shell casings ejecting from gun port (external views)
   if(!inside&&detail&&t<.38){
    for(let c=0;c<(heavy?2:3);c++){
     const n=f.id*19+c*11
     const age=t-c*.025;if(age<0)continue
     const cx=x+size*(rnd(n)-.5)*1.2-(s.craft===3?-1:1)*age*size*5.8
     const cy=y+age*size*2.4+age*age*size*18
     const ca=age*26+n
     line(cx-cos(ca)*unit*2.2,cy-sin(ca)*unit*2.2,cx+cos(ca)*unit*2.2,cy+sin(ca)*unit*2.2,unit*(heavy?2.4:1.35),'#ffd873',sat(1-age/.38)*.88)
    }
   }
  }
  // Dramatic pylon rail-ignition backblast & launch smoke ring for missiles/rockets
  if(rail){
   const k=min(1,t*18)*(1-u)**1.15
   ctx.save();ctx.translate(x,y);ctx.rotate(a+PI)
   for(let j=0;j<5;j++){
    const n=f.id*31+j,d=size*(.35+u*2.8)*(.65+.5*rnd(n))
    sprite('white',n,d,size*(rnd(n+2)-.5)*.9,size*(.7+u*1.85),k*.68,u*1.8+n,.82)
   }
   if(heat>.02){
    ctx.globalCompositeOperation='lighter'
    dot(0,0,size*3.4,'#ffffff','#ff8a18cc',heat*.92)
    sprite('fire',f.id+floor(t*50),size*1.1,0,size*1.85,heat*.95,0,.38)
    streak(0,0,size*2.9*heat,0,size*.22,'#ffae34',heat*.85)
   }
   ctx.restore()
  }
  if(!rail&&heat>.01){
   ctx.translate(x,y);ctx.rotate(a)
   const id=f.id*13+floor(t*64),r=size*(.88+.28*rnd(id))
   const d=r*(heavy?2.95:gun?2.55:1.45)*(.54+.46*heat)
   dot(.24*d,0,r*3.0,'#fffcc2','#ff7b08b8',heat)
   // Forward plasma jet petals
   for(let j=0;j<5;j++){
    const n=id+j*53,spread=(j-2)*.22,L=d*(.65+.42*rnd(n))*(j===2?1.38:.9)
    sprite('fire',n,L*.58,spread*L*.40,L*.86,heat*(j===2?1:.85),spread,.22+.16*rnd(n+2))
   }
   // Lateral muzzle-brake / recoil-vent gas jets on guns & AC-130J 105mm howitzer
   if(gun){
    for(const side of [-1,1]){
     sprite('fire',id+side*17,r*.28,side*r*1.15,r*1.15,heat*(heavy?.92:.58),side*1.28,.34)
     sprite('white',id+side*29,r*.18,side*r*1.35,r*(heavy?1.45:.85),heat*.38,side*1.3,.55)
    }
   }
   ctx.globalCompositeOperation='lighter'
   streak(d*.92,0,0,0,r*.20,'#ff8e0c',heat*.94)
   dot(.35*r,0,r*1.22,'#ffffff','#fff5b8',heat)
   // High-speed directional muzzle sparks
   for(let j=0;j<(heavy?8:6);j++){
    const n=id+31*j,theta=(rnd(n)-.5)*2.1,L=r*(.95+rnd(n+1)*1.45)
    line(.29*r,0,L*cos(theta),L*sin(theta),r*.058,'#ffe096',.88*heat)
   }
  }
  ctx.restore()
 }
 // Real 3D magnesium countermeasure flares with curved smoke arcs & diffraction glare
 function flare(f){
  if(!f.salvo){
   const [x,y,z]=project(f.pos);if(z<1)return
   const u=f.age/f.life
   for(let i=0;i<16;i++){
    const X=x+(i%2?1:-1)*(12+130*u)*(1+.54*cos(i*2.47)),Y=y+165*u*u+sin(i*6.72)*52*u
    line(x+(X-x)*.38,y+(Y-y)*.38,X,Y,1.8,'#fff0cd86',1-u)
    dot(X,Y,15*(1-u),'white','#ffa12a',1-u)
   }
   return
  }
  ctx.save();ctx.lineCap='round'
  for(const fl of f.salvo){
   if(!fl.active)continue
   const age=f.age-fl.delay,u=sat(age/(f.life-fl.delay))
   if(u>=1)continue
   const burn=sat(1-u*1.12)
   // Project curved 3D magnesium smoke trail
   const tr=fl.trail
   let last=null
   for(let i=0;i<tr.length;i++){
    const pt=tr[i],tAge=f.age-pt.t
    const [tx,ty,tz]=project([pt.p[0]+wind*tAge*.65,pt.p[1]+tAge*1.6,pt.p[2]-wind*tAge*.2])
    if(tz<.6){last=null;continue}
    const w=min(H*.042,unit*2.2+focal*(.34+tAge*2.3)/tz)
    const op=sat(1-tAge/2.8)*.72*(i/max(1,tr.length))
    if(last){
     const [lx,ly]=last
     if(hypot(tx-lx,ty-ly)<W*.45){
      line(lx,ly,tx,ty,w*2.1,'rgba(218,230,242,'+(op*.56).toFixed(3)+')',1)
      line(lx,ly,tx,ty,w*.95,'rgba(255,252,238,'+(op*.96).toFixed(3)+')',1)
     }
    }
    last=[tx,ty]
   }
   const [x,y,z]=project(fl.pos)
   if(z<.6||x<-80||x>W+80||y<-80||y>H+80)continue
   const r=min(H*.052,unit*9.5+focal*1.65/z)*(.76+.24*sin(age*68+fl.seed))*burn
   // Incandescent magnesium flare head + bright amber bloom + star diffraction spikes
   ctx.globalCompositeOperation='lighter'
   dot(x,y,r*5.2,'#fffff8','#ffbe42b8',burn*.96)
   dot(x,y,r*2.2,'#ffffff','#fff6b8',burn)
   if(!reduced){
    line(x-r*4.6,y,x+r*4.6,y,max(1,r*.18),'#fff5cc',burn*.72)
    line(x,y-r*2.6,x,y+r*2.6,max(.8,r*.12),'#fff5cc',burn*.54)
   }
   ctx.globalCompositeOperation='source-over'
   // Crackling hot magnesium sparks behind flare
   if(detail&&burn>.2){
    for(let k=0;k<3;k++){
     const sn=fl.seed+k*17+floor(age*28)
     const ang=rnd(sn)*TAU,d=r*(.8+rnd(sn+1)*2.4)
     dot(x+cos(ang)*d,y+sin(ang)*d,max(.8*unit,r*.16),'#fff8cf','#ff9e24',burn*.85)
    }
   }
  }
  ctx.restore()
 }
 // Refract annulus behind wavefront + optional Wilson condensation shock dome
 function wave(x,y,r,aspect,angle,u,water,domeU=-1){
  if(u<=0||u>=1||r<2)return
  const op=(1-u)**1.85
  ctx.save();ctx.translate(x,y);ctx.rotate(angle)
  if(detail&&!reduced&&u<.88&&r>8&&r<H*.64){
   lens??=surface(272)
   const source=graphics||ctx.canvas,lp=lens.getContext('2d')
   const R=r*1.2,k=source.width/W
   lp.clearRect(0,0,272,272)
   lp.drawImage(source,(x-R)*k,(y-R)*k,2*R*k,2*R*k,0,0,272,272)
   ctx.save();ctx.beginPath()
   ctx.ellipse(0,0,r,r*aspect,0,0,TAU)
   ctx.ellipse(0,0,r*.83,r*aspect*.83,0,0,TAU)
   ctx.clip('evenodd');ctx.rotate(-angle)
   const d=R*(1+.092*op)
   ctx.globalAlpha=min(1,op*2.1);ctx.drawImage(lens,-d,-d,d*2,d*2);ctx.restore()
  }
  // Translucent Wilson atmospheric condensation dome (brief humid pressure shell!)
  if(domeU>0&&domeU<1&&!reduced){
   const dOp=(1-domeU)**2.2*.36
   const dg=ctx.createRadialGradient(0,0,r*.62,0,0,r*1.04)
   dg.addColorStop(0,'rgba(240,248,255,0)')
   dg.addColorStop(.78,'rgba(242,250,255,'+dOp.toFixed(3)+')')
   dg.addColorStop(.96,'rgba(255,255,255,'+(dOp*1.35).toFixed(3)+')')
   dg.addColorStop(1,'rgba(240,248,255,0)')
   ctx.globalAlpha=1;ctx.fillStyle=dg
   ctx.beginPath();ctx.ellipse(0,0,r*1.06,r*1.06*max(.45,aspect),0,0,TAU);ctx.fill()
  }
  for(let i=0;i<3;i++){
   const v=r*(1-i*.066)
   ctx.globalAlpha=op*(water?.88:.23)/(1+i*.78)
   ctx.strokeStyle=i===1?'#524e50':'#fffae8';ctx.lineWidth=max(.55,r*(i===0?.027:.048))
   ctx.beginPath();ctx.ellipse(0,0,v,v*aspect,0,0,TAU);ctx.stroke()
  }
  ctx.restore()
 }
 function volume(x,y,r,phase,seed,opacity,stretch=1){
  if(!sheet||phase<0||phase>=1||opacity<.01)return
  const frame=min(47,floor(phase*48)),N=224
  ctx.save();ctx.translate(x,y);ctx.rotate((rnd(seed)-.5)*1.45)
  ctx.scale(seed&1?-1:1,stretch)
  ctx.globalAlpha=sat(opacity)
  ctx.drawImage(sheet,(frame%8)*N+1,floor(frame/8)*N+1,N-2,N-2,-r,-r,2*r,2*r)
  ctx.restore()
 }
 function ball(x,y,r,t,seed,life=1){
  if(!sheet)return fallbackBall(x,y,r,t,seed,life)
  const u=t/life
  if(u<0||u>=1.46)return
  const v=sat(u/1.46),size=r*(.24+1.1*(1-exp(-u*8.6)))
  const hot=exp(-u*3.3),op=sat((1.46-u)*2.1),rise=u*size*.9
  const drift=wind*t*r*.16
  dot(x,y,size*2.6,'#fff8c4','#ff68009c',hot*(reduced?.45:.98))
  for(let j=0;j<(detail?6:3);j++){
   const k=seed+j*83,delay=j*.022,h=u-delay
   if(h<0)continue
   const a=j*2.399+seed,d=size*(.54+.38*rnd(k))*sat(h*6.2)
   volume(x+drift+d*cos(a),y-rise*(.54+rnd(k+4))+d*sin(a)*.58,
    size*(.66+.55*rnd(k+2)),min(.999,h*(.72+rnd(k+7)*.38)),k,op*sat(h*14),.84+.44*rnd(k+5))
  }
  volume(x+drift,y-rise,size*1.48,v,seed+4,op,1+u*.2)
  if(u<.68){
   ctx.globalCompositeOperation='lighter'
   dot(x,y-rise*.46,size*1.78,'#ffea9e','#ff6e0078',.78*hot)
   if(!reduced&&u<.22){
    const flashOp=(1-u/.22)**2
    dot(x,y,r*4.5,'#ffffff','#ffc868cc',flashOp)
    // Cinematic horizontal anamorphic lens flare streak on initial detonation!
    const barG=ctx.createLinearGradient(x-r*4.8,y,x+r*4.8,y)
    barG.addColorStop(0,'rgba(255,210,120,0)')
    barG.addColorStop(.38,'rgba(255,232,165,'+(flashOp*.42).toFixed(3)+')')
    barG.addColorStop(.5,'rgba(255,255,240,'+(flashOp*.78).toFixed(3)+')')
    barG.addColorStop(.62,'rgba(255,232,165,'+(flashOp*.42).toFixed(3)+')')
    barG.addColorStop(1,'rgba(255,210,120,0)')
    ctx.globalAlpha=1;ctx.fillStyle=barG
    ctx.fillRect(x-r*4.8,y-max(2,r*.11),r*9.6,max(4,r*.22))
   }
   ctx.globalCompositeOperation='source-over'
  }
 }
 // Localized burning fire at tree or shrub roots near land blasts
 function undergrowth(f,s){
  if(!f.sites?.length)return
  const wet=sat(s.weather.rain*.91+s.weather.snow*.96),heat=1-wet
  if(heat<.12)return
  for(let i=0;i<f.sites.length;i++){
   const site=f.sites[i],seed=f.id*139+i*31
   const t=f.age-.43-.5*rnd(seed)
   if(t<0)continue
   const duration=(4.5+rnd(seed+1)*3.6)*(.37+.63*heat)
   const strength=sat(t*2)*sat((duration-t)*.73)*sat((f.life-f.age)*1.3)*heat
   if(strength<.01)continue
   const [x,y,z]=project(site.pos)
   if(z<1)continue
   const [X,Y]=project([site.pos[0],site.pos[1]+min(z*.3,12),site.pos[2]])
   const r=min(H*.046,unit*3.8+(2.9+site.size*.31)*focal/z)
   ctx.save();ctx.translate(x,y);ctx.rotate(atan2(X-x,y-Y))
   const n=detail?7:4
   for(let k=0;k<n;k++){
    const h=(t*.45+k/n)%1
    if(h>t*.45)continue
    sprite('coal',seed+k,r*h*(wind*1.28+.47*sin(k+2*t)),-r*(.62+h*4.1),r*(.64+h),strength*.5*(1-h),h+k)
   }
   const blink=.84+.10*sin(t*17+i)+.06*sin(t*33)
   dot(0,-r*.28,2.6*r,'#ffba32','#fa520084',strength*blink*.85)
   for(let j=0;j<5;j++){
    const h=(t*(1.87+.24*rnd(seed+j))+.41*j)%1
    const dx=r*((j-2)*.32+wind*h*.36+sin(t*9+j)*.12)
    sprite('fire',seed+j,dx,-r*h*(1+rnd(seed+j)),r*(.58-.36*h),strength*sat((1-h)*2.3),.26*wind+sin(j+t*11)*.18,1.6+h)
   }
   dot(0,-r*.27,r*.66,'#fffcd8','#ff8820',strength*blink)
   ctx.restore()
  }
 }
 function fallbackBall(x,y,r,t,seed,life=1){
  const u=t/life
  if(u<0||u>1)return
  const size=r*(.24+.96*(1-exp(-u*9)))*(1-.22*u)
  const light=sat(1.32-1.54*u)
  dot(x,y,size*1.7,'#fff6b0','#fe4d00',light*.86)
  for(let j=0;j<(detail?12:8);j++){
   const a=j*2.399+seed*.5+u*.67,d=size*sqrt(j/13)*.85
   const px=x+cos(a)*d,py=y+sin(a)*d*.88-u*size*(.36+rnd(seed+j))
   const f=sat((u-.17-rnd(seed+j)*.32)*2)
   const rr=size*(.55+rnd(seed+31*j)*.65)
   sprite('fire',seed+j,px,py,rr,(1-f)*sat(2-2*u),a*.33+u)
   if(f>0)sprite('coal',j+seed,px,py,rr*1.1,f*(1-u)*1.5,a*.33+u)
  }
  ctx.globalCompositeOperation='lighter'
  dot(x,y-size*u*.4,size*1.4,'#ffffec','#ff6a05',light*.82)
  if(!reduced&&u<.24){
   dot(x,y,r*2.6,'#ffffef','#ffa434',.65*(1-u/.24))
   line(x-r*1.9,y,x+r*1.9,y,r*.034,'#ffd078',.64*(1-u/.24))
  }
  ctx.globalCompositeOperation='source-over'
 }
 // Flaming ballistic debris + air-to-air structural breakup chunks following target momentum
 function fragments(f,r,wet,air,seed){
  const t=f.age
  if(t>3.4)return
  const count=detail?52:26
  for(let i=0;i<count;i++){
   const n=seed+i*37,a=rnd(n)*TAU,span=rnd(n+3),life=.5+span*2.55
   const u=t/life
   if(u>=1)continue
   const v=r*(.66+span*2.75),vx=cos(a)*v,vy=(air?sin(a)*v:-abs(sin(a))*v*(wet?1.88:1.3))
   const gravity=(air?.76:wet?1.95:1.58)*r
   const point=h=>[vx*(1-exp(-1.5*h))+.16*wind*r*h,vy*h+gravity*h*h]
   const [x,y]=point(t),[X,Y]=point(max(0,t-.05))
   if(y>r*.2&&!air)continue
   if(i%5===1&&!wet){
    for(let k=1;k<=8;k++){
     const h=t-.042*k
     if(h<0)break
     const [px,py]=point(h)
     sprite('coal',n+k,px,py,r*(.08+.02*k),(1-u)*(1-k/10)*.84,k)
    }
    sprite('fire',i,x,y,r*.155,(1-u)*1.48,a)
   }
   if(wet)line(X,Y,x,y,max(.74,r*.031),'#edfcff',1-u)
   else if(i%4===0)line(X,Y,x,y,max(.96,r*.05),'#221b18',1-u)
   else streak(X,Y,x,y,max(.6,r*.023),'#ffa638',1-u)
  }
 }
 // Tumbling flaming 3D aircraft wreckage chunks thrown along doomed target velocity vector
 function airBreakup(f){
  if(f.style!=='air'||!f.vel||f.age>4.4)return
  const seed=f.id*911+17
  const chunks=detail?5:3
  for(let i=0;i<chunks;i++){
   const n=seed+i*41
   const spread=[rnd(n)-.5,rnd(n+1)-.32,rnd(n+2)-.5].map(v=>v*92)
   const vx=f.vel[0]*.78+spread[0],vy=f.vel[1]*.5+spread[1],vz=f.vel[2]*.78+spread[2]
   const posAt=h=>[
    f.pos[0]+vx*(1-exp(-h*.52))/.52,
    f.pos[1]+vy*h-14*h*h,
    f.pos[2]+vz*(1-exp(-h*.52))/.52
   ]
   const cur=posAt(f.age),[x,y,z]=project(cur)
   if(z<1)continue
   const fade=sat(1-f.age/4.4)
   // Curved spiraling black smoke & ember ribbon
   for(let k=1;k<=7;k++){
    const h=f.age-k*.10;if(h<0)continue
    const [sx,sy,sz]=project(posAt(h))
    if(sz<1)continue
    const sr=min(H*.055,unit*4+focal*(3.6+k*1.6)/sz)
    sprite('coal',n+k,sx,sy,sr,fade*(1-k/8)*.72,k+f.age)
    if(k<=2&&f.age<2.4)sprite('fire',n+k,sx,sy,sr*.62,fade*(1-k/3)*.88,k)
   }
   const cr=min(H*.025,unit*3.6+focal*2.8/z)
   ctx.save();ctx.translate(x,y);ctx.rotate(f.age*6+n)
   ctx.fillStyle='#24282c';ctx.globalAlpha=fade;ctx.fillRect(-cr,-cr*.45,cr*2,cr*.9)
   ctx.globalCompositeOperation='lighter'
   dot(0,0,cr*2.4,'#fff4b2','#ff6a10a8',fade*.85)
   ctx.restore()
  }
 }
 function burst(f){
  const [x,y,z]=project(f.pos)
  if(z<=.9)return
  const air=f.style==='air',fuel=f.style==='fuel',water=f.style==='water',bldg=f.style==='bldg',hit=f.kind==='hit'
  const r=(f.scale||1)*(hit?.26:fuel?1.46:water?1.18:air?.94:bldg?1.08:1.05)*min(H*.165,unit*29+focal*62/z)
  if(x< -r*5||x>W+r*5||y< -r*4||y>H+r*10)return
  withPlaneClip(z,()=>{
  const t=f.age,seed=f.id*709+37,u=t/f.life
  const [topX,topY]=project([f.pos[0],f.pos[1]+min(z*.2,44),f.pos[2]])
  const roll=atan2(topX-x,y-topY)
  const elev=max(.2,min(.92,abs((x-W*.5)*basis[0][1]/focal-(y-H*.5)*basis[1][1]/focal+basis[2][1])))
  const a=air?1:water?elev:clampAspect(elev)
  if(!hit){
   const phase=t/(water?1.9:.72)
   const domeU=(air||fuel||water||bldg)?t/.38:-1
   wave(x,y,r*(.20+3.28*(1-exp(-phase*2.6))),a,roll,phase,water,domeU)
   if(water&&t>.25)wave(x,y,r*(.16+1.42*(t-.25)),a,roll,(t-.25)/3.9,true,-1)
  }
  ctx.save();ctx.translate(x,y);ctx.rotate(roll)
  if(hit){
   const k=f.mode==='gun'?.62:1.05
   sprite(water?'mist':bldg?'dust':'coal',seed,t*r*wind*.1,-t*r*1.5,r*(1.08+u)*k,(1-u)*.9,t)
   dot(0,0,r*1.42*k,'#fffff4',water?'#a9daff':'#ff7d1c',1-u)
   for(let i=0;i<(detail?9:7);i++){
    const ang=rnd(seed+i)*TAU,dx=r*cos(ang)*u*2*k,dy=r*(air?sin(ang):-abs(sin(ang)))*u*2.2*k
    line(dx*.62,dy*.62,dx,dy,.95*unit,water?'#f0fcff':bldg?'#d6d2cc':'#ffd87a',1-u)
   }
   ctx.restore();return
  }
  // Scorched ground soot crater: rendered in true 3D depth-tested terrain shader when WebGL 2 is active!
  if(!air){
   ctx.save();ctx.scale(1,elev)
   if(!water){
    if(!graphics){
     const crOp=sat(t*3)*sat((1-u)*2.4)*.82
     const cg=ctx.createRadialGradient(0,0,r*.2,0,0,r*1.65)
     cg.addColorStop(0,'rgba(18,12,8,'+crOp.toFixed(3)+')')
     cg.addColorStop(.52,'rgba(36,22,12,'+(crOp*.85).toFixed(3)+')')
     cg.addColorStop(.72,'rgba(215,95,20,'+(crOp*exp(-t*.75)*.55).toFixed(3)+')')
     cg.addColorStop(1,'rgba(28,18,10,0)')
     ctx.globalAlpha=1;ctx.fillStyle=cg;ctx.beginPath();ctx.arc(0,0,r*1.65,0,TAU);ctx.fill()
    }
   }else{
    dot(0,0,r*2.85,'#d4f4ff','#88d4ff48',sat(t*2)*sat((1-u)*3)*.92)
   }
   if(!reduced&&t<.68){
    ctx.globalCompositeOperation='lighter'
    dot(0,0,4.8*r,water?'#d4f8ff':'#ffd27c',water?'#5ec8ff42':'#ff7e1a58',.94*exp(-t*5))
   }
   ctx.restore()
  }
  // Outward ground dust surge / building concrete demolition cloud / naval spray curtain
  if(!air&&t<(bldg?6.2:4.9)){
   const spanDur=bldg?6.2:4.9
   const spread=1-exp(-t*(bldg?1.08:1.28))
   for(let j=0;j<(detail?28:16);j++){
    const h=seed+j,ang=j*2.399,d=r*(.48+spread*((bldg?2.75:2.05)+rnd(h)*1.65))
    const ht=r*(.38+(bldg?1.52:1.24)*spread)*(.54+rnd(h+9)*.72)
    const dx=d*cos(ang)+wind*t*r*.14,dy=sin(ang)*d*elev*.66-ht*.19
    sprite(water?'mist':bldg?(j%2?'white':'dust'):'dust',h,dx,dy,ht,sat(t*9)*(1-t/spanDur)*(bldg?.74:.92),.22*sin(ang+t),.52)
   }
  }
  // Dirt erupts in tapered jets (ground & building blasts only — never water or mid-air)
  if(!air&&!water&&t<2.05){
   for(let i=0;i<(detail?13:7);i++){
    const n=seed+i*67,h=t-.08*rnd(n)
    if(h<=0)continue
    const slope=(rnd(n+1)-.5)*5.5
    const X=r*slope*(1-exp(-2.8*h)),Y=r*h*(2.44*h-2.32-rnd(n+2)*2.25)
    if(Y>=0)continue
    for(let j=1;j<=6;j++){
     const ju=j/6,op=sat(h*12)*sat(1-h*.75)*(1-ju*.45)
     sprite(j>4?'coal':'dust',n+j,X*ju,Y*ju,r*(.56-.42*ju)*(.88+.3*h),op,atan2(Y,X),.69)
    }
   }
  }
  // Smoke / steam plume: white sea-mist for water, compact radial flak puff for air, billowing soot column for ground/building
  if(water){
   const wDur=3.6,wFade=sat((1-u)*2)
   for(let i=0;i<(detail?20:10);i++){
    const j=seed+i*71,age=t-(i/20)*min(t,wDur)
    const progress=age/3.8,w=1-exp(-age*1.8)
    const rise=r*(.35+progress*4.8)*(.82+.48*rnd(j))
    const dx=r*wind*.16*age+r*(rnd(j+1)-.5)*(.55+w*.8)+.14*r*sin(i+age)
    const rr=r*(.48+w*(.55+.65*rnd(j+3)))
    const alpha=sat((age-.08)*3.0)*wFade*.56
    sprite(i%2?'white':'mist',j,dx,-rise,rr,alpha,sin(i)*.3+age*.12)
   }
  }else if(air){
   const aFade=sat((1-u)*2.2)
   for(let i=0;i<(detail?16:9);i++){
    const j=seed+i*71,ang=rnd(j)*TAU
    const spread=1-exp(-t*2.1)
    const dist=r*(.15+spread*(1.05+rnd(j+1)*.9))
    const rr=r*(.45+spread*(.55+.45*rnd(j+3)))
    const alpha=sat((t-.06)*3.2)*aFade*.58
    sprite('coal',j,cos(ang)*dist+r*wind*.12*t,sin(ang)*dist,rr,alpha,ang+t*.18)
   }
  }else{
   const duration=fuel?10.8:bldg?5.2:3.6
   const floatX=r*wind*.26,fade=sat((1-u)*2)
   for(let i=0;i<(detail?26:14);i++){
    const j=seed+i*71,age=t-(i/26)*min(t,duration)
    const progress=age/(fuel?8.6:4.9),w=1-exp(-age*1.46)
    const rise=r*(.46+progress*(fuel?6.4:3.5))*(.79+.56*rnd(j))
    const dx=floatX*age+r*(rnd(j+1)-.5)*(.8+w)+.18*r*sin(i+age)
    const rr=r*(.53+w*(.6+.78*rnd(j+3)))*(fuel?1.18:1)
    const alpha=sat((age-.15)*2.2)*fade*.72
    sprite('coal',j,dx,-rise,rr,alpha,sin(i)*.38+age*(i%2?.16:-.17))
   }
  }
  if(water){
   // Towering naval hydro-plume geyser column & folding white spray crown
   for(let j=0;j<22;j++){
    const k=seed+j*13,h=t-rnd(k)*.1
    if(h<0||h>3.2)continue
    const dx=(rnd(k+1)-.5)*r*2.45*h
    const dy=r*(1.85*h*h-(4.2+rnd(k+2)*4.6)*h)
    if(dy>=0)continue
    line(dx*.22,dy*.2,dx,dy,r*.075,'#e2f7ff',.56*(1-h/3.2))
    for(let i=1;i<=4;i++)sprite(i%2?'mist':'white',j+i,dx*i/4,dy*i/4,r*(.68-i*.09),.88*(1-h/3.2),dx*.02)
   }
  }
  if(fuel&&t<9.2){
   for(let j=0;j<12;j++){
    const h=t*.96+j*.424-floor(t*.96+j*.424)
    sprite('fire',seed+j,r*(sin(j*8)*.72+wind*h*.12),-r*h*1.85,r*(1.08-.44*h),
     sat((1-h)*1.7)*sat(9.2-t),j+h,.98+h*.62)
   }
   dot(0,-r*.45,r*2.15,'#ffd44a','#ff4e0494',.80*sat(9.2-t))
  }
  ball(0,-r*(water?.15:air?.08:.42),r*(water?.42:air?.98:fuel?1.04:bldg?.90:.82),t,seed,air?1.12:water?.46:1.12)
  if(!air&&t<3.3){
   for(let j=0;j<15;j++){
    const n=seed+j*31,dx=(rnd(n)-.5)*r*2.65,span=1-exp(-t*2.4)
    const height=r*(.22+rnd(n+1)*.72)*span
    if(water){
     const v=t*.9-rnd(n)*.072
     if(v<0||v>1.8)continue
     const dy=r*(2.26*v*v-(2.9+2.6*rnd(n+7))*v)
     if(dy<0){
      const X=dx*min(1.48,v*1.65)
      for(let i=1;i<6;i++)sprite('mist',i+n,X*i/5,dy*i/5,r*(.44-.038*i),sat(v*3.5)*(1-v/1.8),i+v)
      for(let k=0;k<5;k++){
       const a=X+r*(rnd(n+k*27)-.5)*.44,b=dy*(1+rnd(n-k*25)*.39)
       line(a,b,a+X*.033,b*1.032,max(.72,r*.019),'#ebfbff',sat(1-v*.8))
      }
     }
    }else{
     const d=(.22+span)*dx,op=sat(t*3)*(1-t/3.3)
     sprite('dust',n,d,.31*r-height*.37,r*(.28+.6*span),op*(fuel?.44:.8),.22*sin(j+t),.76)
     if(j%3===1&&t<1.45)sprite('coal',n,d*.88,-height,r*(.38+.38*span),op*.62,-.34+j*.07)
    }
   }
  }
  if(fuel||f.style==='battery'||f.style==='camp'||bldg){
   const times=fuel?[.36,1.04,1.72,3.25]:bldg?[.28,.82]:f.style==='battery'?[.27,.63,1.12]:[.41,.88]
   times.forEach((start,i)=>{
    if(t<start)return
    ball(r*(i%2?1:-1)*(.48+.33*rnd(i+seed)),-r*(fuel?.62+i*.35:.13),r*(fuel?1.0:.6),t-start,seed+i*5+1,fuel?1.28:.86)
   })
  }
  fragments(f,r,water,air,seed)
  if(!water&&detail&&t<4.8){
   for(let i=0;i<32;i++){
    const n=seed+53*i,h=t-rnd(n)*(fuel?2.9:1.25)
    if(h<0||h>2.5)continue
    const X=r*((rnd(n+1)-.5)*(1+1.72*h)+.25*wind*h+.11*sin(6*h+i))
    const Y=-r*(.12+h*(.56+rnd(n+3)*1.62))
    dot(X,Y,max(.95*unit,r*.038),'#fff5b2','#ff6810',sat((2.5-h)*.75)*(.84+.16*sin(h*24+i)))
   }
  }
  ctx.restore()
  if(air)airBreakup(f)
  })
 }
 // Trailing black smoke & flames on damaged or spiraling doomed enemy aircraft
 function enemySmoke(e,t){
  const tr=e.trail
  if(!tr||!tr.length)return
  const life=e.crashing?3.4:2.2
  const heavy=!!e.crashing||e.hp<e.max*.42
  for(let i=0;i<tr.length;i++){
   const pt=tr[i],age=t-pt.t
   if(age<0||age>life)continue
   const u=age/life
   const [x,y,z]=project([pt.p[0]+wind*age*2.6,pt.p[1]+age*3.8,pt.p[2]-wind*age*.8])
   if(z<1||x<-120||x>W+120||y<-120||y>H+120)continue
   const r=min(H*.085,unit*4.5+focal*(heavy?(3.8+age*9.2):(2.4+age*5.4))/z)
   withPlaneClip(z,()=>{
    sprite('coal',e.id*97+i,x,y,r,(1-u)*(heavy?.82:.54),age*.7+i)
    if(heavy&&age<.48){
     const h=1-age/.48
     sprite('fire',e.id*53+i,x,y,r*(.62+.28*h),h*.92,age*3+i)
    }
   })
  }
  if(e.crashing){
   const [cx,cy,cz]=project(e.pos)
   if(cz>1&&cx>-80&&cx<W+80&&cy>-80&&cy<H+80){
    const r=min(H*.075,unit*8+focal*11/cz)
    withPlaneClip(cz,()=>{
     dot(cx,cy,r*2.4,'#fff4b0','#ff6810c4',.9)
     sprite('fire',e.id*31+floor(t*30),cx,cy,r*1.15,.95,t*4)
    })
   }
  }
 }
 // Persistent 3D structural fire, billowing black smoke column & collapse demolition dust cloud
 function buildingFire(bf,tm){
  const [x,y,z]=project(bf.pos)
  if(z<=2||x<-320||x>W+320||y<-320||y>H+320)return
  const r=min(H*.11,unit*10+focal*bf.radius/z)
  const fade=sat((bf.life-bf.age)/6)*sat(bf.age*1.4)
  if(fade<=.01)return
  withPlaneClip(z,()=>{
   const seed=bf.b.id*197+13
   const nSmoke=detail?12:6
   for(let i=0;i<nSmoke;i++){
    const h=((tm*.26+i/nSmoke)%1)
    const sx=x+r*(wind*h*2.1+sin(tm*1.4+i*1.9)*.35)
    const sy=y-r*(.4+h*6.4)
    const sr=r*(.75+h*2.1)
    sprite('coal',seed+i,sx,sy,sr,fade*(1-h*.72)*.66,h*1.4+i)
   }
   const flick=.86+.14*sin(tm*19+seed)
   dot(x,y-r*.25,r*2.5,'#ffd85c','#ff580894',fade*flick*.72*min(1.3,bf.intensity))
   for(let j=0;j<5;j++){
    const h=(tm*1.7+j*.29)%1
    sprite('fire',seed+j,x+r*(sin(j*5+tm)*.45+wind*h*.15),y-r*h*1.55,r*(.95-.38*h),fade*sat((1-h)*1.8)*min(1.2,bf.intensity),j+h,1.2+h*.4)
   }
   if(bf.collapseDust>.02){
    const dOp=bf.collapseDust*.68
    for(let k=0;k<(detail?10:5);k++){
     const ang=k*2.399+seed*.1,sp=1-bf.collapseDust*.65
     const dx=cos(ang)*r*(1.2+sp*3.4),dy=-abs(sin(ang))*r*.95
     sprite(k%2?'white':'dust',seed+40+k,x+dx,y+dy,r*(1.4+sp*1.8),dOp,ang,.68)
    }
   }
  })
 }
 function clampAspect(x){return min(.84,.32+x*.68)}
 return (p,s,proj,w,h,k,gl,axes,focus,occlusion,pMask=null,cityFires=null)=>{
  mask=occlusion;playerMask=pMask
  const b=s.battle
  tiles??=atlas()
  ctx=p;project=proj;W=w;H=h;unit=min(1.8,max(.67,h/810))
  detail=k>=.71&&w>680;graphics=gl;basis=axes;focal=focus
  reduced=!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  wind=.58+(s.groundWind||0)*.059+.19*sin(s.elapsed*.56)
  ctx.save();ctx.lineCap='round'
  if(cityFires?.length){
   const tm=s.elapsed+(s.coldTime||0)
   for(const bf of cityFires)buildingFire(bf,tm)
  }
  if(b){
   for(const v of b.plumes)plume(v,s.elapsed)
   for(const e of b.enemies)if(e.air&&((e.hp>0&&e.hp<e.max*.72)||e.crashing))enemySmoke(e,s.elapsed)
   for(const f of b.effects){
    if(f.kind==='muzzle')muzzle(f,s)
    else if(f.kind==='flare')flare(f)
    else {burst(f);undergrowth(f,s)}
   }
   for(const q of b.shots){
    if(q.mode==='gun'||q.mode==='shell')gun(q,s)
    else exhaust(q)
   }
  }
  ctx.restore()
 }
}
