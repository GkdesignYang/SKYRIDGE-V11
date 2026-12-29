import {drawTaipeiSoftware} from './taipei-software.js'
import {loadCore,applyGround} from './taipei-core.js'
import {turret,guns,station,muzzle,gunMask} from './stations.js'
import {ordnanceFX} from './fx.js'
import {precipitation,squall} from './weather.js'
import {fleet} from './fleet.js'
import {accelerate} from './gpu.js'
import {build} from './model.js'
import {getRegion, setActiveRegion, getField, getStrip, getFieldAxes, runPos, localPos} from './regions.js'
import {buildRegionCity} from './landmarks.js'
export {runPos, localPos}
export const D=Math.PI/180, E=27.2, field=getField(0), strip=getStrip(0), fieldAxes=getFieldAxes(0)
export const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],mul=(a,k)=>a.map(x=>x*k),clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
const {cos:C,sin:S,PI}=Math
export function axes(a,p=0,b=0){
 let r=[C(a),0,S(a)],u=[-S(a)*S(p),C(p),C(a)*S(p)],f=[S(a)*C(p),S(p),-C(a)*C(p)]
 return [add(mul(r,C(b)),mul(u,-S(b))),add(mul(u,C(b)),mul(r,S(b))),f]
}
const place=(org,ax,x,y,z)=>add(org,add(mul(ax[0],x),add(mul(ax[1],y),mul(ax[2],-z))))
const silhouettes={short:[.78,.78,.79],radar:[1,1,1],surface:[.93,.93,.61],ground:[1.48,1.48,.81],sea:[1.64,1.64,1.27]}
const maxVortex=(s,rain,mist)=>Math.max(clamp((Math.abs(s.g||1)-1.65)/2.2,0,1),clamp((Math.abs(s.alpha||0)-.09)/.14,0,1),rain*.62,mist*.48)
const expShock=(age,dist,scale=1)=>Math.exp(-age*6.2)*scale*.011/(1+dist/420)
export async function world(canvas,progress){
 const drawWeather=precipitation()
 const ctx=canvas.getContext('2d',{alpha:true}),off=document.createElement('canvas'),oc=off.getContext('2d',{willReadFrequently:true})
 let count=0
 const get=async src=>{
   let o=new Image;o.src=src;await o.decode()
   progress('正在载入飞行场景　'+(++count)+' / 13')
   return o
 }
 // Decode the optional volume sheet once. Keep the procedural fallback for old caches.
 const sheet=new Image()
 sheet.src='pyro.webp'
 const ready=sheet.decode().then(()=>sheet,()=>null)
 const [bin,land,heights,sky,stone,relief,waves,cliffs,foliage,soil,plants,...plates]=await Promise.all([fetch('./engine.wasm').then(r=>r.arrayBuffer()),get('alps.jpg'),get('height.png'),get('sky.jpg'),get('stone.jpg'),get('relief.jpg'),get('waves.png'),get('cliff.jpg'),get('grass.jpg'),get('soil.jpg'),get('plants.webp'),...['shade','port','starboard'].map(n=>get(n+'.webp'))])
 progress('装载地形与机体')
 const e=(await WebAssembly.instantiate(bin)).instance.exports,b=e.memory.buffer
 // A partially replaced V9 build must never feed a doubled atlas into
 // the old WASM memory layout.
 if(plants.width!==2048||plants.height!==2048||e.scatter.length!==2)throw Error('SKYRIDGE V10 asset mismatch')
 function read(img,n,h=img.height){
  off.width=img.width;off.height=h;oc.drawImage(img,0,0)
  const a=oc.getImageData(0,0,off.width,h).data
  if(n===3){
   // Defuse the photographed solar hotspot. The moving light is drawn once,
   // using the same direction as the terrain, water and airframe lighting.
   for(let y=198;y<=752;y++)for(let x=2050;x<=2818;x++){
    let t=clamp((1-Math.hypot((x-2434)/384,(y-475)/277))*1.65,0,1)
    t*=t*(3-2*t)
    let i=(y*4096+x)*4
    for(let j=i;j<i+3;j++)a[j]+=(a[j-4*1652]-a[j])*t
   }
  }
  if(n!==2)new Uint8Array(b,e.buf(n),a.length).set(a)
  else {let o=new Uint16Array(b,e.buf(2),2048**2);for(let i=0;i<o.length;i++)o[i]=a[4*i]*256+a[4*i+1]}
 }
 read(land,1);read(heights,2);read(sky,3,1024);read(stone,8);read(relief,10);read(waves,11);read(cliffs,12);read(foliage,13);read(soil,14);read(plants,15);e.swells()
 const regionCache=new Map([[0,{land,heights,relief}]])
 const cityCache=new Map()
 let curRegion=0,curCity=null
 off.width=off.height=1024;oc.drawImage(land,0,0,1024,1024)
 const effects=ordnanceFX(await ready),mesh=new Float32Array(b,e.buf(5),1900000)
 const groups=build(e),matrix=new Float32Array(b,e.buf(6),16)
 let img,eye,ca,focus,W,H,gpu
 try{gpu=accelerate(canvas,e,groups)}catch(err){console.warn('Software graphics',err)}
 // Draw an identification view from the same 3D meshes after the main
 // framebuffer has been copied. Limit the secondary sensor to 10 Hz.
 let optic,opticCtx,opticFrame,lastFoe,stamp=-1
 function identify(s){
  const target=s.battle.target
  if(!target)return
  if(lastFoe===target&&s.elapsed>=stamp&&s.elapsed-stamp<.10)return optic
  lastFoe=target;stamp=s.elapsed
  const w=288,h=148
  if(!optic){
   optic=document.createElement('canvas');optic.width=w;optic.height=h
   opticCtx=optic.getContext('2d');opticFrame=opticCtx.createImageData(w,h)
  }
  const ref=target.pos.slice(),basis=axes(target.heading,target.pitch,target.bank)
  const side=target.air?.77:target.kind===4?.85:.47
  const look=axes(target.heading+side+.28*S(s.elapsed*.67),target.air?-.36:-.51)
  const size=target.air?(target.kind===6?17:target.kind===9?25:30):target.kind===4?98:164
  if(!target.air)ref[1]+=4
  matrix.set([...place(ref,look,0,0,size),...look.flat()])
  e.start(w,h,263,s.elapsed,0,0,0)
  matrix.set([...target.pos,...basis[0],...basis[1],...mul(basis[2],-1)])
  e.draw(...groups['unit'+target.kind])
  const colors=new Uint8Array(b,e.buf(0),w*h*4),depth=new Float32Array(b,e.buf(7),w*h)
  const data=opticFrame.data
  for(let i=0,j=0;i<depth.length;i++,j+=4){
   const shade=depth[i]?55+colors[j]*.27+colors[j+1]*.6+colors[j+2]*.21:((i%32===0||(i/w|0)%32===0)?18:6)
   data[j]=shade*.88;data[j+1]=shade+19;data[j+2]=shade+26;data[j+3]=255
  }
  opticCtx.putImageData(opticFrame,0,0);return optic
 }
 function project(pos){
  let d=sub(pos,eye),z=dot(d,ca[2]),k=focus/Math.max(.05,z)
  return [W/2+k*dot(d,ca[0]),H/2-k*dot(d,ca[1]),z]
 }
 function draw(key,o,[r,u,f]){
  if(gpu)return gpu.draw(key,o,[...r,...u,...mul(f,-1)])
  matrix.set([...o,...r,...u,...mul(f,-1)])
  e.draw(...groups[key])
 }
 const glow=(x,y,r,c,outer)=>{if(r<.2||r>H*2)return;let a=ctx.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,c);a.addColorStop(.44,outer);a.addColorStop(1,'rgba(255,129,22,0)');ctx.fillStyle=a;ctx.fillRect(x-r,y-r,r*2,r*2)}
 function frame(s,tm,sc=1){
  W=innerWidth;H=innerHeight
  const k=Math.min(sc,Math.sqrt(3300000/(W*H))),w=Math.round(W*k),h=Math.round(H*k)
  if(canvas.width!==w||canvas.height!==h||!img){
   canvas.width=w;canvas.height=h;img=new ImageData(new Uint8ClampedArray(b,e.buf(0),w*h*4),w,h)
  }
  let {pos,yaw,pitch,bank,cam,orbit=0,tilt=0,weather}=s
  const {wet,sunset,mist}=weather
  const plane=s.craft||0,profile=fleet[plane],body=plane?plane+'body':'fuselage',gear=plane?plane+'gear':'gear'
  const {rain=0,snow=0}=weather
  const quiet=!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  let flash=s.sky===2&&!quiet?squall(tm).flash:0
  // Gather up to 4 real 3D dynamic HDR point lights for WebGL 2 PBR, terrain, water & foliage
  const dynPos=new Float32Array(16),dynCol=new Float32Array(16)
  let lightSlot=0
  const pushLight=(pos3,radius,r,g,b,intensity)=>{
   if(lightSlot>=4||intensity<=.01||radius<=.01)return
   const o=lightSlot*4
   dynPos[o]=pos3[0];dynPos[o+1]=pos3[1];dynPos[o+2]=pos3[2];dynPos[o+3]=radius
   dynCol[o]=r;dynCol[o+1]=g;dynCol[o+2]=b;dynCol[o+3]=intensity
   lightSlot++
  }
  let shakeAmp=0
  const cand=[]
  let bestMuzzle=null
  if(!quiet&&s.battle){
   for(const f of s.battle.effects){
    if(f.kind==='muzzle'&&!f.hostile&&f.age<.22){
     if(!bestMuzzle||f.age<bestMuzzle.age)bestMuzzle=f
    }else if(f.kind==='boom'){
     const pulse=Math.exp(-f.age*6.2)+(f.style==='fuel'&&f.age>1.04&&f.age<3.5?.65*Math.exp(-(f.age-1.04)*4.2):f.style==='fuel'&&f.age<8.5?.28:0)
     const dist=Math.hypot(...sub(f.pos,pos))
     flash=Math.max(flash,.32*Math.exp(-f.age*8)/(1+dist/1350))
     const rad=f.style==='fuel'?680:f.style==='air'?440:f.style==='bldg'?560:520
     const intensity=(f.style==='fuel'?7.5:5.8)*pulse*(.88+.14*S(tm*47+f.id))
     if(intensity>.05)cand.push({pos:f.pos,rad,r:1.85,g:.72,b:.20,intensity,score:intensity/(1+dist*.0016)})
     if(f.age<.72&&dist<1850)shakeAmp=Math.max(shakeAmp,expShock(f.age,dist,f.style==='fuel'?1.2:1))
    }else if(f.kind==='hit'&&f.age<.26){
     const dist=Math.hypot(...sub(f.pos,pos))
     const intensity=2.4*(1-f.age/.26)
     cand.push({pos:f.pos,rad:150,r:1.7,g:.85,b:.32,intensity,score:intensity/(1+dist*.002)})
    }else if(f.kind==='flare'&&f.salvo&&f.age<2.5){
     const active=f.salvo.find(fl=>fl.active)
     if(active){
      const intensity=2.6*clamp(1-f.age/2.5,0,1)
      cand.push({pos:active.pos,rad:190,r:1.65,g:1.38,b:.88,intensity,score:intensity*.9})
     }
    }
   }
   if(s.battle.recoil){
    const rc=s.battle.recoil
    shakeAmp=Math.max(shakeAmp,rc.power*Math.exp(-rc.age*12)*.0085)
   }
  }
  if(!quiet&&curCity?.fires?.length){
   for(const bf of curCity.fires){
    const dist=Math.hypot(...sub(bf.pos,pos))
    if(dist>4500)continue
    const intensity=3.2*bf.intensity*(.86+.14*S(tm*31+bf.b.id))
    cand.push({pos:bf.pos,rad:180+bf.radius*4,r:1.9,g:.65,b:.16,intensity,score:intensity/(1+dist*.0018)})
   }
  }
  if(bestMuzzle){
   const heavy=bestMuzzle.mode==='shell',gun=heavy||bestMuzzle.mode==='gun'
   const mPos=gun?station(s,muzzle(s,bestMuzzle.mode)):bestMuzzle.pos
   const k=1-bestMuzzle.age/.22
   pushLight(mPos,heavy?56:gun?28:38,1.9,.95,.36,(heavy?6.8:gun?3.6:5.2)*k)
  }
  if(cand.length){
   cand.sort((a,b)=>b.score-a.score)
   for(const l of cand){
    if(lightSlot>=4)break
    pushLight(l.pos,l.rad,l.r,l.g,l.b,l.intensity)
   }
  }
  const display=s.preview&&cam===0
  let ax=s.frame||axes(yaw,pitch,bank)
  // Subtle afterburner dynamic light onto tail/stabilizers when no muzzle light occupies slot 0
  if(lightSlot===0&&s.engine&&!display&&profile.jet?.length){
   const thrust=clamp((s.power-.72)/.27,0,1)
   if(thrust>.08){
    const [jx,jy,jz]=profile.jet[0]
    pushLight(place(pos,ax,jx,jy,jz+.95),14,1.25,.64,.24,thrust*1.65)
   }
  }
  const dynLights={pos:dynPos,col:dynCol}
  const shift=s.sunAngle||0
  const az=(133-6*sunset+tm*.018+shift)*D,el=.186-.073*sunset+.251*wet+.015*S(tm*.03)+.44*Math.abs(S(shift*D))*(1-.94*sunset)
  const sun=[S(az)*C(el),S(el),-C(az)*C(el)]
  const bands=S(pos[0]*.0012+pos[2]*.00069+tm*.033)+.47*C(pos[2]*.002-tm*.07)
  const broken=clamp((bands-.44)*1.65,0,1)
  const strength=(1-wet*.89)*(1-mist*.69)*(1-broken*(s.sky===3?.82:.39))
  s.light={sun,sx:dot(ax[0],sun),up:dot(ax[1],sun),front:dot(ax[2],sun),strength}
  const sunlight=[C(az),0,S(az),-S(az)*S(el),C(el),C(az)*S(el),...sun]
  let ratio=W/H;focus=H*(ratio<.94?.85:.997)
  if(cam===1&&s.photo)focus*=s.lensZoom
  const localAxes=(y,p,r)=>axes(y,p,r).map(([x,y,z])=>place([0,0,0],ax,x,y,z))
  if(cam===1||cam===2){
   eye=place(pos,ax,0,...profile.seat)
   ca=localAxes(orbit,tilt-(cam===1?.163:0),0)
  }else{
   let t=cam===3?1.99:s.intro
   let d=Math.max(1,(ratio<.8?1.05:1.45)/ratio)*(cam===3?24:19.1)*profile.cam*(s.zoom||1)
   if(display)d=(plane===3?20.7:plane===1?17.45:15.1)*Math.max(.79,(ratio<1.02?1.12:1.58)/ratio)*(s.zoom||1)
   const lean=s.camLean??bank*.73
   ca=localAxes(orbit-t*.169,tilt-(cam===3?.08:.126)-t*.02,-lean)
   eye=place(pos,ca,0,d*(s.photo?.018:cam===3?.023:.096),d)
   if((s.battle?.target||s.battle?.outro)&&s.auto&&cam===0&&!s.photo){
    const focal=s.battle.outro||s.battle.impact?.until>tm?s.battle.impact:s.battle.target
    const [x,y,z]=sub(focal.pos,pos)
    const heading=Math.atan2(x,-z),angle=Math.atan2(y,Math.hypot(x,z))
    const damp=1-Math.exp(-7*Math.min(.3,Math.max(0,tm-(s.viewTime||0))))
    if(s.viewYaw==null){s.viewYaw=heading;s.viewPitch=angle}
    s.viewYaw+=Math.atan2(S(heading-s.viewYaw),C(heading-s.viewYaw))*damp
    s.viewPitch+=(angle-s.viewPitch)*damp;s.viewTime=tm
    // Ease toward the final impact only after the encounter has ended.
    const finish=s.battle.outro&&!quiet?clamp((tm-s.battle.finishTime)/1.75,0,1):0
    const zoom=finish*finish*(3-2*finish)
    focus*=1+zoom*.82
    ca=axes(s.viewYaw+orbit,s.viewPitch-.155+.131*zoom+tilt,0)
    eye=place(pos,ca,0,d*(.158+.16*zoom),d*1.16)
   }
   if(display){
    ca=localAxes(orbit,tilt,0)
    if(s.inspectGun){
     const origin=station(s,muzzle(s,'gun'))
     const target=plane===3?add(origin,mul(ax[2],-1.73)):origin
     d=(plane===3?9.7:plane===1?6.95:6.28)*Math.max(1,.88/ratio)
     eye=place(target,ca,-d*(ratio<1.02?0:.112)*W/focus,-d*(ratio<1.02?.008:.063)*H/focus,d)
    }else eye=place(pos,ca,-d*(ratio<1.02?0:.123)*W/focus,-d*(ratio<1.02?-.012:.074)*H/focus,d)
   }
   let low=e.height(eye[0],eye[2])+1.25
   if(eye[1]<low){let delta=low-eye[1];eye[1]=low;ca=localAxes(orbit-t*.169,tilt-.126-t*.02-Math.atan2(delta,d),-lean)}
  }
  const matOf=([r,u,f])=>[...r,...u,...mul(f,-1)]
  e.scheme(plane,rain,snow,flash)
  // Subtle damped micro camera recoil & blast shockwave shake (preserves chase / cockpit / target-lock basis)
  if(!quiet&&!s.photo&&!display&&shakeAmp>.0002){
   const sy=(S(tm*79)+.5*C(tm*131))*shakeAmp
   const sp=(C(tm*97)+.5*S(tm*143))*shakeAmp
   const sr=S(tm*61)*shakeAmp*.55
   const norm3=v=>mul(v,1/(Math.hypot(...v)||1))
   const [r,u,f]=ca
   const r1=norm3(add(add(r,mul(u,sr)),mul(f,sy)))
   const u1=norm3(add(add(u,mul(r,-sr)),mul(f,sp)))
   const f1=norm3(add(add(f,mul(r,-sy)),mul(u,-sp)))
   ca=[r1,u1,f1]
  }
  let moving=[]
  matrix.set([...pos,...ax[0],...ax[1],...mul(ax[2],-1)])
  e.sunlight(...sunlight,strength)
  if(cam===0||cam===3){
   if(plane===1){
    const {pivot,yaw,pitch}=turret(s)
    moving.push(['gun1',place(pos,ax,...pivot),localAxes(yaw,pitch,0)])
   }else if(plane!==3||s.battle||s.inspectGun)moving.push(['gun'+plane,pos,ax])
   function hinge(key,pivot,rotation){
    const o=sub(place(pos,ax,...pivot),place([0,0,0],rotation,...pivot))
    moving.push([key,o,rotation])
   }
   function hingeAxis(key,pBot,pTop,angle){
    if(!groups[key])return
    const d=sub(pTop,pBot),L=Math.hypot(...d)||1,u=mul(d,1/L),c=C(angle),sn=S(angle)
    const rotVec=([x,y,z])=>{
     const k=dot(u,[x,y,z])*(1-c)
     return [x*c+(u[1]*z-u[2]*y)*sn+u[0]*k,y*c+(u[2]*x-u[0]*z)*sn+u[1]*k,z*c+(u[0]*y-u[1]*x)*sn+u[2]*k]
    }
    const toWorld=v=>add(mul(ax[0],v[0]),add(mul(ax[1],v[1]),mul(ax[2],-v[2])))
    hinge(key,pBot,[toWorld(rotVec([1,0,0])),toWorld(rotVec([0,1,0])),mul(toWorld(rotVec([0,0,1])),-1)])
   }
   for(let side of [-1,1])for(let tail of [false,true]){
    const key=(plane?String(plane):'')+(tail?'tail':'wing')+side
    if(!groups[key])continue
    let a=(tail?.19:.105)*(s.elev||0)+side*(tail?.08:.19)*(s.ail||0)
    hinge(key,[0,tail?-.18:.12,tail?(plane>=5?6.18:5.07):2.83],localAxes(0,a,0))
   }
   const rudAng=(s.rud||0)*.44
   if(plane===0)hingeAxis('rudder',[0,1.162,5.210],[0,3.037,5.966],rudAng)
   else if(plane===1)hingeAxis('1rud0',[0,.267,6.832],[0,1.78,7.347],rudAng)
   else if(plane===2)for(let side of [-1,1])hingeAxis('2rud'+side,[side*1.596,.684,4.455],[side*2.361,2.524,5.084],rudAng)
   else if(plane===3)hingeAxis('3rud0',[0,1.33,6.011],[0,3.19,6.381],rudAng)
   else if(plane===4)hingeAxis('4rud0',[0,1.326,4.956],[0,2.912,5.641],rudAng)
   else if(plane>=5)for(let side of [-1,1])hingeAxis(plane+'rud'+side,[side*1.680,1.04,6.841],[side*1.954,3.62,7.182],rudAng)
   for(let [key,pivot,axis] of profile.rotors||[]){
    let spin=s.spin??.31
    const rot=axis===0?localAxes(0,0,spin):axis===1?localAxes(spin,0,0):localAxes(0,spin*2.13,0)
    moving.push([plane+key,place(pos,ax,...pivot),rot])
   }
   if(gpu){
    gpu.shadowBegin(sunlight,pos)
    gpu.castShadow(body,pos,matOf(ax))
    if(s.battle&&groups['rack'+plane])gpu.castShadow('rack'+plane,pos,matOf(ax))
    if(s.gear&&groups[gear])gpu.castShadow(gear,pos,matOf(ax))
    for(const [key,o,basis] of moving)gpu.castShadow(key,o,matOf(basis))
   }else{
    e.shadow(...groups[body])
    if(s.gear&&groups[gear])e.shadow(...groups[gear])
    for(const [key,o,basis] of moving){
     matrix.set([...o,...basis[0],...basis[1],...mul(basis[2],-1)])
     e.shadow(...groups[key])
    }
   }
  }
  // Sample the same instances as the renderer once per destroyed ground unit.
  // The regular camera scatter below restores both buffers before drawing.
  if(s.battle)for(const f of s.battle.effects){
   if(f.kind!=='boom'||f.style==='air'||f.style==='water'||f.sites)continue
   f.sites=[]
   const [x,y,z]=f.pos
   matrix.set([x,y+87,z,1,0,0,0,0,-1,0,-1,0])
   const count=e.scatter(1,tm),grove=new Float32Array(b,e.buf(16),count*8)
   const candidates=[]
   for(let i=0;i<grove.length;i+=8){
    const size=grove[i+4],kind=grove[i+5],X=grove[i],Z=grove[i+2]
    if(kind>10||size<1.8)continue
    const dist=Math.hypot(X-x,Z-z)
    if(dist<32||dist>(f.style==='fuel'?114:91))continue
    candidates.push({pos:[X,e.height(X,Z),Z],size,weight:size*.65+dist*.12})
   }
   candidates.sort((a,b)=>b.weight-a.weight)
   for(const c of candidates){
    if(f.sites.some(q=>Math.hypot(...sub(q.pos,c.pos))<62))continue
    f.sites.push(c)
    if(f.sites.length>=(f.style==='fuel'?3:2))break
   }
  }
  // Pack closest 8 3D terrain scorch craters (ground booms + building collapse rubble sites)
  const craterData=new Float32Array(32)
  if(gpu&&(s.battle?.effects?.length||curCity?.craters?.length)){
   const crList=[]
   if(s.battle){
    for(const f of s.battle.effects){
     if(f.kind!=='boom'||f.style==='air'||f.style==='water')continue
     const rad=(f.style==='fuel'?88:f.style==='bldg'?54:66)*(f.scale||1)
     const dx=f.pos[0]-eye[0],dz=f.pos[2]-eye[2]
     crList.push({x:f.pos[0],z:f.pos[2],r:rad,age:f.age,d2:dx*dx+dz*dz})
    }
   }
   if(curCity?.craters?.length){
    for(const cr of curCity.craters){
     const dx=cr.x-eye[0],dz=cr.z-eye[2]
     crList.push({x:cr.x,z:cr.z,r:cr.r,age:cr.age,d2:dx*dx+dz*dz})
    }
   }
   if(crList.length>8)crList.sort((a,b)=>a.d2-b.d2)
   for(let i=0;i<Math.min(8,crList.length);i++){
    const c=crList[i],o=i*4
    craterData[o]=c.x;craterData[o+1]=c.z;craterData[o+2]=c.r;craterData[o+3]=c.age
   }
  }
  matrix.set([...eye,...ca.flat()]);let trees=e.scatter(ratio,tm)
  if(gpu&&!gpu.begin(w,h,focus*k,eye,ca,tm,wet,sunset,mist,sunlight,strength,sub(pos,eye),trees,plane,rain,snow,flash,dynLights,craterData)){gpu.remove();gpu=null}
  if(!gpu){matrix.set([...eye,...ca.flat()]);e.start(w,h,focus*k,tm,wet,sunset,mist);e.terrain(sc<.75?1:0);e.drawGrove()}
  if(!gpu&&curCity)drawTaipeiSoftware(e,mesh,matrix,curCity,eye,ca,ratio)
  const curField=getField(curRegion),curAxes=getFieldAxes(curRegion)
  if(Math.hypot(...sub(pos,curField))<24000)draw('field',curField,curAxes)
  if(s.battle){
   for(const foe of s.battle.enemies)if((foe.hp&&foe.active)||foe.crashing)
    draw('unit'+foe.kind,foe.pos,axes(foe.heading,foe.pitch,foe.bank))
   for(const q of s.battle.shots)if(q.mode==='missile'){
    const [x,y,z]=sub(q.pos,q.trail.at(-1)||q.source)
    const frame=axes(Math.atan2(x,-z),Math.atan2(y,Math.hypot(x,z)))
    const type=q.weapon?.type,scale=silhouettes[type]
    if(scale)for(let k=0;k<3;k++)frame[k]=mul(frame[k],scale[k])
    draw('round',q.pos,frame)
    if(scale)draw('trim-'+type,q.pos,frame)
   }
  }
  if(cam===0||cam===3){
   draw(body,pos,ax)
   if(s.battle&&groups['rack'+plane])draw('rack'+plane,pos,ax)
   if(s.gear&&groups[gear])draw(gear,pos,ax)
   for(let surface of moving)draw(...surface)
  }
  const lightZ=dot(ca[2],sun)
  let sunX=0,sunY=0,sunVisible=false,sunScreen=null
  if(lightZ>.22&&strength>.10){
   sunX=W/2+focus*dot(ca[0],sun)/lightZ
   sunY=H/2-focus*dot(ca[1],sun)/lightZ
   sunVisible=true
   for(let d=45;d<18500;d=d*1.083+32)if(e.height(eye[0]+d*sun[0],eye[2]+d*sun[2])>eye[1]+d*sun[1]){sunVisible=false;break}
   if(sunVisible)sunScreen=[sunX/W,1-sunY/H,strength*(1-wet*.62)*clamp((lightZ-.22)/.42,0,1)]
  }
  if(gpu)gpu.end(sunScreen)
  if(gpu&&!gpu.ok()){gpu.remove();gpu=null;return frame(s,tm,sc)}
  ctx.setTransform(1,0,0,1,0,0)
  if(gpu)ctx.clearRect(0,0,w,h);else ctx.putImageData(img,0,0)
  ctx.setTransform(k,0,0,k,0,0)
  if(cam===0||cam===3) {
   const pt=(x,y,z)=>project(place(pos,ax,x,y,z))
   // Aerodynamic wingtip condensation vortex ribbons under high G / AOA / humid air
   const trackVortex=!s.preview&&!s.onGround&&plane!==1&&plane!==3&&s.engine
   if(trackVortex){
    if(!s._vortexL||s.elapsed<.05){s._vortexL=[];s._vortexR=[];s._vortexT=-1}
    const vStrength=clamp(maxVortex(s,rain,mist),0,1)
    if(tm-s._vortexT>.018){
     s._vortexT=tm
     if(vStrength>.06){
      const lTip=place(pos,ax,-profile.tip[0],profile.tip[1],profile.tip[2])
      const rTip=place(pos,ax,profile.tip[0],profile.tip[1],profile.tip[2])
      s._vortexL.push({p:lTip,t:tm,a:vStrength});s._vortexR.push({p:rTip,t:tm,a:vStrength})
      if(s._vortexL.length>26){s._vortexL.shift();s._vortexR.shift()}
     }
    }
    while(s._vortexL.length&&tm-s._vortexL[0].t>.85){s._vortexL.shift();s._vortexR.shift()}
    ctx.save();ctx.lineCap='round'
    for(const trail of [s._vortexL,s._vortexR]){
     for(let i=1;i<trail.length;i++){
      const p0=project(trail[i-1].p),p1=project(trail[i].p)
      if(p0[2]<.4||p1[2]<.4)continue
      const u=i/trail.length,age=tm-trail[i].t
      const alpha=trail[i].a*u*clamp(1-age/.85,0,1)*.36
      if(alpha<.01)continue
      const lw=clamp((focus*(.055+age*.28))/p1[2],.6,12)
      ctx.strokeStyle='rgba(232,244,255,'+alpha.toFixed(3)+')'
      ctx.lineWidth=lw
      ctx.beginPath();ctx.moveTo(p0[0],p0[1]);ctx.lineTo(p1[0],p1[1]);ctx.stroke()
     }
    }
    ctx.restore()
   }
   // Prandtl-Glauert transonic condensation vapor cone near Mach 1 (312..362 m/s)
   if(trackVortex&&s.speed>312&&s.speed<362){
    const machFade=Math.sin(clamp((s.speed-312)/50,0,1)*PI)
    const [cx,cy,cz]=pt(0,.15,1.2),[fx,fy]=pt(0,.15,-1.8)
    if(cz>1){
     const coneR=focus*(4.9+1.6*machFade)/cz
     const ang=Math.atan2(cy-fy,cx-fx)
     ctx.save();ctx.translate(cx,cy);ctx.rotate(ang)
     ctx.globalAlpha=machFade*(.34+.18*rain+.14*mist)
     const cg=ctx.createLinearGradient(-coneR*.55,0,coneR*.95,0)
     cg.addColorStop(0,'rgba(240,248,255,0)')
     cg.addColorStop(.16,'rgba(255,255,255,.78)')
     cg.addColorStop(.52,'rgba(218,238,255,.32)')
     cg.addColorStop(1,'rgba(205,228,255,0)')
     ctx.fillStyle=cg
     ctx.beginPath()
     ctx.moveTo(-coneR*.42,0)
     ctx.quadraticCurveTo(coneR*.12,-coneR*.72,coneR*.92,-coneR*.92)
     ctx.quadraticCurveTo(coneR*.62,0,coneR*.92,coneR*.92)
     ctx.quadraticCurveTo(coneR*.12,coneR*.72,-coneR*.42,0)
     ctx.closePath();ctx.fill();ctx.restore()
    }
   }
   for(let [x0,y0,z0,size] of profile.jet||[]){
   let [x,y,z]=pt(x0,y0,z0),r=focus*size/z,t=s.power,dir=dot(sub(eye,pos),ax[2])
   if(dir< -z0-.06&&s.engine&&z>1){
    const thrust=clamp((t-.78)/.21,0,1),flicker=(.965+.022*S(tm*93)+.014*C(tm*61))*clamp((-dir-z0-.06)/2.2,0,1)
    const [xx,xy]=pt(x0+size,y0,z0),[yx,yy]=pt(x0,y0+size,z0)
    ctx.save()
    ctx.transform(xx-x,xy-y,yx-x,yy-y,x,y)
    const g=ctx.createRadialGradient(.025,0,.01,0,0,1)
    for(let [k,c] of [[0,'#1c181a'],[.22,'#3b251e'],[.31,'#ed7338'],[.36,'#702614'],[.56,'#ac3b16'],[.69,'#f18838'],[.735,'#a74620'],[.83,'#422323'],[1,'#1d161b']])g.addColorStop(k,c)
    ctx.globalAlpha=clamp(t*1.23,0,1)*flicker;ctx.beginPath();ctx.arc(0,0,1,0,PI*2);ctx.fillStyle=g;ctx.fill()
    for(let i=0;i<48;i++){
     let a=i*PI/24
     ctx.beginPath();ctx.arc(0,0,.7,a,a+.033);ctx.arc(0,0,.31,a+.016,a,true);ctx.closePath()
     ctx.fillStyle=i%2?'#190d0c94':'#ffcd6a50';ctx.fill()
     ctx.beginPath();ctx.arc(0,0,.904,a,a+.083);ctx.strokeStyle='#c0592d78';ctx.lineWidth=.11;ctx.stroke()
    }
    ctx.restore()
    ctx.save();ctx.globalCompositeOperation='lighter'
    ctx.globalAlpha=t*t*flicker
    glow(x,y,r*1.95,'#ff7a0882','#ff410028')
    if(thrust>0){
     ctx.globalAlpha=thrust
     glow(x,y,r*1.42,'#fffdf2','#ffa866c4')
     // Smooth translucent supersonic cyan-to-amber afterburner envelope
     for(let i=0;i<36;i++){
      let a=i/36,[u,v]=pt(x0,y0,z0+.02+a*thrust*size*12.2)
      ctx.globalAlpha=thrust*(1-a)*.088*flicker
      glow(u,v,r*(1.08-.42*a+.10*S(a*24)),i<14?'#8ac4ff':'#ffcf9a',i<15?'#4952f0b8':'#c85c3880')
     }
     // 6 Crisp Oscillating Mach Shock Diamonds!
     const [endX,endY]=pt(x0,y0,z0+thrust*size*10.5)
     const plumeAng=Math.atan2(endY-y,endX-x)
     for(let dIdx=0;dIdx<6;dIdx++){
      const frac=(dIdx+.55)/6.4
      const [dx,dy]=pt(x0,y0,z0+.18+frac*thrust*size*10.4)
      const nodeSize=r*(.76-.085*dIdx)*(.95+.08*S(tm*120+dIdx*1.9))
      const nodeAlpha=thrust*(1-frac*.72)*(.82-.06*dIdx)*flicker
      ctx.save();ctx.translate(dx,dy);ctx.rotate(plumeAng)
      ctx.globalAlpha=nodeAlpha
      ctx.fillStyle=dIdx<2?'#e8f5ff':'#fff1d0'
      ctx.beginPath();ctx.moveTo(-nodeSize*.75,0);ctx.lineTo(0,-nodeSize*.34);ctx.lineTo(nodeSize*.95,0);ctx.lineTo(0,nodeSize*.34);ctx.closePath();ctx.fill()
      ctx.globalAlpha=nodeAlpha*.48
      glow(0,0,nodeSize*1.65,dIdx<2?'#7fc0ff':'#ffb15a','#ff6a1800')
      ctx.restore()
     }
    }
    ctx.restore()
   }
   }
   for(let side of [-1,1]){
    let [x,y,z]=pt(side*profile.tip[0],profile.tip[1],profile.tip[2]);if(z<.1)continue
    glow(x,y,focus*.21/z,side>0?'#a0fff7':'#ff5c4a',side>0?'#35fff372':'#ff090972')
   }
  }
  // Atmospheric veiling and the solar disk follow the actual projection.
  if(lightZ>.28&&strength>.14&&sunVisible){
   const x=sunX,y=sunY
   if(x>-H&&x<W+H&&y>-H&&y<H*1.5){
    ctx.save();ctx.globalCompositeOperation='lighter'
    ctx.globalAlpha=strength*(1-.66*wet)*.68
    glow(x,y,H*.46,sunset>.5?'#ff903c6c':'#ffe1a13d','#ffbf7710')
    glow(x,y,H*.125,'#fff1ae5b','#ffbe6814')
    glow(x,y,H*.048,'#fff5d7bf','#ffca6822')
    // Very small anisotropic light streaks soften the transition around the disc.
    const alpha=ctx.globalAlpha
    ctx.translate(x,y)
    for(let j=0;j<8;j++){
     ctx.save();ctx.rotate(j*PI/8+.11);ctx.scale(1,.063)
     ctx.globalAlpha=alpha*(.62+.28*C(j*2));glow(0,0,H*(.061+.022*S(4.5*j)),'#fffcd598','#ffb94516');ctx.restore()
    }
    ctx.translate(-x,-y);ctx.globalAlpha=clamp(strength*1.35,0,1)
    ctx.fillStyle='#ffffee';ctx.beginPath();ctx.arc(x,y,H*(.012+.005*sunset),0,PI*2);ctx.fill()
    ctx.globalAlpha=alpha*.68
    for(let [a,r,b] of [[1.15,.021,'#fff6a511'],[1.36,.052,'#81f7f316'],[1.92,.11,'#fdb7650e']])glow(x+(W/2-x)*a,y+(H/2-y)*a,H*r,b,b)
    ctx.restore()
   }
  }
  if(s.battle||curCity?.fires?.length){
   let planeMask=null
   if((cam===0||cam===3)&&!s.preview){
    const wSpan=plane===3?17.5:plane===1?5.2:profile.tip[0]*1.02
    const fLen=plane===3?13.5:plane===1?7.8:7.6
    const tLen=plane===3?14.5:plane===1?8.2:6.4
    const tSpan=plane===3?6.2:plane===1?1.8:wSpan*.56
    const fW=plane===3?2.1:plane===1?1.25:1.15
    const rawPts=[[0,0,-fLen],[fW,0,-1.2],[wSpan,0,1.2],[wSpan*.92,0,2.7],[fW,0,2.9],[tSpan,0,tLen],[0,0,tLen+.6],[-tSpan,0,tLen],[-fW,0,2.9],[-wSpan*.92,0,2.7],[-wSpan,0,1.2],[-fW,0,-1.2]].map(([lx,ly,lz])=>project(place(pos,ax,lx,ly,lz)))
    if(rawPts.every(p=>p[2]>.5))planeMask={z:dot(sub(pos,eye),ca[2]),pts:rawPts}
   }
   effects(ctx,s,project,W,H,k,gpu?document.getElementById('graphics'):null,ca,focus,(cam===0||cam===3)?gunMask(mesh,groups,body,s,eye,ax):null,planeMask,curCity?.fires||null)
  }
  if(mist>.02){ctx.fillStyle='rgba(215,227,240,'+mist*(.49-.31*snow)+')';ctx.fillRect(0,0,W,H)}
  drawWeather(ctx,s,tm,W,H,focus,eye,ca,gpu?document.getElementById('graphics'):null,k)
  if(display&&s.inspectGun){
   const points=plane===3?[[guns[3].tip,'左舷前炮 · 30 mm'],[guns[3].heavy,'左舷后炮 · 105 mm']]:[[muzzle(s,'gun'),guns[plane].name]]
   const size=clamp(W*.013,12,18)
   for(let i=0;i<points.length;i++){
    const [tip,label]=points[i], [x,y,z]=project(station(s,tip))
    if(z<=0)continue
    ctx.save();ctx.font='bold '+size+'px "Microsoft YaHei","Noto Sans CJK SC","Noto Sans CJK JP",sans-serif'
    const w=ctx.measureText(label).width+26,h=size+18
    const X=clamp(x-w*.5,6,W-w-6),Y=clamp(y-Math.min(H*.16,113)-h+(i?32:0),H*.124,H*.59)
    ctx.strokeStyle='#ffc557';ctx.lineWidth=1.85
    ctx.beginPath();ctx.arc(x,y,size*.95,0,2*Math.PI);ctx.stroke()
    ctx.beginPath();ctx.moveTo(x,y-size*.95);ctx.lineTo(X+w*.5,Y+h);ctx.stroke()
    ctx.fillStyle='#081c30e8';ctx.fillRect(X,Y,w,h)
    ctx.fillStyle='#ffcb68';ctx.fillRect(X,Y,3,h);ctx.textAlign='center';ctx.textBaseline='middle'
    ctx.fillText(label,X+w*.5,Y+h*.52);ctx.restore()
   }
  }
 }
 function copyFrame(){
  const copy=document.createElement('canvas')
  copy.width=canvas.width;copy.height=canvas.height
  const p=copy.getContext('2d')
  if(gpu)p.drawImage(document.getElementById('graphics'),0,0)
  p.drawImage(canvas,0,0)
  p.setTransform(copy.width/W,0,0,copy.height/H,0,0)
  return p
 }
 // Keep only the base and the selected deck decoded, including on mobile.
 const decks=new Map([[0,plates]])
 let requested=0,loading=null
 function prepare(i,redraw=()=>{}){
  if(requested===i&&loading)return loading
  requested=i
  for(const key of decks.keys())if(key&&key!==i)decks.delete(key)
  if(decks.has(i))return loading=Promise.resolve()
  if(i===4){
   // A partially decoded IDF still has the correct bezel, status and gauge locations.
   const frames=[]
   const work=['shade','port','starboard'].map(async (side,index)=>{
    const img=new Image
    img.src='idf-'+side+'.webp'
    await img.decode()
    if(requested!==i||loading!==job)return
    frames[index]=img
    const base=frames[0]||img
    decks.set(i,[base,frames[1]||base,frames[2]||base])
    redraw()
   })
   const job=Promise.allSettled(work).then(()=>{
    if(requested!==i||loading!==job)return
    if(!frames.some(Boolean)){loading=null;throw new Error('IDF texture unavailable')}
   })
   return loading=job
  }
  return loading=Promise.all(['shade','port','starboard'].map(async side=>{
   const img=new Image;img.src='p'+i+'-'+side+'.webp';await img.decode();return img
  })).then(frames=>{if(requested===i)decks.set(i,frames)}).catch(e=>{if(requested===i)loading=null;throw e})
 }
 async function setRegion(id,onProgress=()=>{}){
  if(id===curRegion)return
  const reg=getRegion(id)
  // Avoid retaining multiple decoded city textures and hundred-MB meshes.
  for(const key of regionCache.keys())if(key!==0&&key!==id)regionCache.delete(key)
  let pack=regionCache.get(id)
  if(!pack){
   let done=0
   const loadImg=async src=>{
    const o=new Image;o.src=src;await o.decode()
    onProgress(reg.loading+'　'+(++done)+' / 3')
    return o
   }
   const [rLand,rHeights,rRelief,core]=await Promise.all([
    loadImg(reg.assets.land),loadImg(reg.assets.heights),loadImg(reg.assets.relief),
    (id>=2)?loadCore(id).catch(err=>{console.warn('City GIS unavailable',err);return null}):null
   ])
   pack={land:rLand,heights:rHeights,relief:rRelief,core}
   regionCache.set(id,pack)
  }
  onProgress('切换地形与航线')
  read(pack.land,1);read(pack.heights,2);read(pack.relief,10)
  if(pack.core)applyGround(pack.core,new Uint16Array(b,e.buf(2),2048**2))
  e.swells()
  off.width=off.height=1024;oc.drawImage(pack.land,0,0,1024,1024)
  if(!cityCache.has(id)){cityCache.clear();curCity=null}
  if(!cityCache.has(id))cityCache.set(id,buildRegionCity(id,e.height,pack.core))
  curCity=cityCache.get(id)||null
  if(gpu){
   gpu.setTerrain(id,new Uint8Array(b,e.buf(1),4096*4096*4),new Uint16Array(b,e.buf(2),2048*2048),new Uint8Array(b,e.buf(10),2048*2048*4))
   gpu.setBlocks(curCity,pack.core?.grid)
   gpu.setCity(curCity?.verts||null)
  }
  setActiveRegion(id);curRegion=id
 }
 const cityOps={
  get active(){return curCity},
  collide:(pos,r=6.5)=>curCity?curCity.collidePlane(pos,r):null,
  hitSegment:(p0,p1)=>curCity?curCity.hitSegment(p0,p1):null,
  damage:(b,pos,power)=>curCity?curCity.damageBuilding(b,pos,power,gpu):'hit',
  damageRadius:(pos,r,power)=>curCity?curCity.damageRadius(pos,r,power,gpu):0,
  step:dt=>curCity?.update(dt,gpu),
  reset:()=>curCity?.reset(gpu)
 }
 return {setRegion,cityOps,identify,decks,prepare,plates,sky,frame,project,copyFrame,ground:e.height,map:off,ctx,fast:()=>!!gpu}
}
