import {flankers} from './flanker.js'
import {guns} from './stations.js'
// Gameplay profiles and artwork, not aircraft performance specifications.
export const fleet=[
 {id:'F-16V',name:'战隼',en:'FIGHTING FALCON',role:'单发喷气机',style:'灵活均衡',icon:'falcon',cam:1,rate:1,roll:1,thrust:1,max:490,tip:[5,.145,2.94],jet:[[0,-.117,7.18,.524]],seat:[.906,-3.62]},
 {id:'AH-64',name:'阿帕奇',en:'APACHE',role:'双发直升机',style:'悬停观景',icon:'apache',cam:1.22,rate:.47,roll:.48,thrust:.8,max:93,tip:[2.44,-.32,1],seat:[1,-2.9],rotors:[['main',[0,2,0],1],['fan',[-.24,1.4,7.1],2]]},
 {id:'F-35',name:'闪电 II',en:'LIGHTNING II',role:'单发喷气机',style:'快速爬升',icon:'lightning',cam:1.05,rate:.945,roll:.91,thrust:1.13,max:512,tip:[5.32,.125,2.73],jet:[[0,-.04,6.76,.57]],seat:[.985,-3.33]},
 {id:'C-130',name:'大力神',en:'HERCULES',role:'四发运输机',style:'平稳巡航',icon:'cargo',cam:1.39,rate:.49,roll:.41,thrust:.78,max:182,tip:[7.84,.68,1.0],seat:[.55,-4.19],rotors:[-4.5,-2.33,2.33,4.5].map((x,i)=>['prop'+i,[x,.35,-1.885],0])},
 {id:'IDF',name:'经国号',en:'CHING-KUO',role:'双发喷气机',style:'敏捷转向',icon:'idf',cam:1.02,rate:1.06,roll:1.14,thrust:.96,max:455,tip:[4.89,.1,2.55],jet:[[-.491,-.065,6.85,.374],[.491,-.065,6.85,.374]],seat:[.921,-3.58]},
 {id:'Su-27',name:'侧卫',en:'FLANKER',role:'双发重型战斗机',style:'大迎角机动',icon:'flanker',cam:1.36,rate:1.14,roll:.88,thrust:1.07,max:533,tip:[7.18,.089,4.86],jet:[[-1.24,-.29,8.39,.617],[1.24,-.29,8.39,.617]],seat:[1.23,-4.66]},
 {id:'J-11B',name:'歼-11B',en:'JIAN-11B',role:'双发重型战斗机',style:'快速响应',icon:'jian',cam:1.36,rate:1.045,roll:1.022,thrust:1.1,max:529,tip:[7.18,.089,4.86],jet:[[-1.24,-.29,8.39,.617],[1.24,-.29,8.39,.617]],seat:[1.23,-4.66]}
]
// Coefficients tuned for this game's world, camera and mission lengths.
const handling=[
 {engines:1,lag:1.48,stick:1,trim:1,turn:1,follow:1,stall:52,bleed:1,drag:1,wind:1,brake:1,cruise:205},
 {engines:2,lag:1.05,stick:1.14,trim:1,turn:1,follow:1,stall:0,bleed:0,drag:0,wind:1.18,brake:1,cruise:54},
 {engines:1,lag:1.12,stick:.84,trim:1.16,turn:.91,follow:1.12,stall:57,bleed:.68,drag:.93,wind:.82,brake:.9,cruise:213},
 {engines:4,lag:.59,stick:.49,trim:1.46,turn:.6,follow:.71,stall:43,bleed:1.48,drag:1.78,wind:.54,brake:.68,cruise:142},
 {engines:2,lag:2.1,stick:1.36,trim:.84,turn:1.25,follow:1.17,stall:49,bleed:1.82,drag:1.21,wind:1.12,brake:1.14,cruise:194},
 {engines:2,lag:1.28,stick:1.04,trim:.94,turn:1.16,follow:.99,stall:50,bleed:1.37,drag:1.06,wind:.83,brake:.97,cruise:209},
 {engines:2,lag:1.66,stick:1.11,trim:1.04,turn:1.079,follow:1.12,stall:51,bleed:1.11,drag:1.035,wind:.79,brake:1.03,cruise:211}
]
// 5s speed gain (km/h), .5s bank (degrees), 2s heading change (degrees).
const samples=[[226,51,28],[134,27,19],[243,44,22],[47,16,6],[222,63,42],[232,45,30],[258,54,31]]
fleet.forEach((f,i)=>Object.assign(f,handling[i],{sample:samples[i]}))
export function createFleet({group,tri,quad,loaf,foil,box,uv}){
 const {sin,cos,PI}=Math,glass=0x163b54,rim=0x262c30,black=0x0d131a,steel=0x7f8892,seal=0x31383e,orange=0xee8b22
 const ortho=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
 const vnorm=a=>a.map(x=>x/Math.max(.00001,Math.hypot(...a)))
 function rod(a,b,r,c,g=.62,sides=6){
  const dir=vnorm(a.map((v,i)=>b[i]-v)),u=vnorm(ortho(dir,Math.abs(dir[1])>.9?[1,0,0]:[0,1,0])),v=ortho(dir,u)
  function p(o,k){let t=k*2*PI/sides;return o.map((x,i)=>x+r*(u[i]*cos(t)+v[i]*sin(t)))}
  for(let i=0;i<sides;i++)quad(p(a,i),p(a,i+1),p(b,i+1),p(b,i),c,g)
 }
 function panel(points,c,g=.53,border=0){
  for(let i=1;i<points.length-1;i++)tri(points[0],points[i],points[i+1],c,g)
  if(border)points.forEach((p,i)=>rod(p,points[(i+1)%points.length],border,rim,.64))
 }
 function wheel(x,y,z,r){
  const p=(k,d,a)=>[x+d,y+a*cos(k*PI/8),z+a*sin(k*PI/8)]
  for(let j=0;j<16;j++){
   quad(p(j,-r*.38,r),p(j+1,-r*.38,r),p(j+1,r*.38,r),p(j,r*.38,r),0x16181c,.16)
   for(let side of [-1,1])for(let [d,t,c,g] of [[.38,1,0x1d1f24,.24],[.40,.58,0xa5abb0,.92],[.43,.26,rim,.5]])
    tri(p(j,d*r*side,t*r),p(j+1,d*r*side,t*r),[x+d*r*side,y,z],c,g)
  }
 }
 function wheels(id,front=-3.54,width=1.15){
  group(id+'gear',()=>{
   for(let s of [-1,0,1]){
    let x=s*width,z=s?1:front
    rod([x*.57,-.52,z+.22],[x,-1.28,z+.06],.078,steel,.88,10)
    rod([x,-1.25,z+.05],[x,-1.74,z],.058,0xd4dce2,1.26,10)
    rod([x*.21,-.58,z-.72],[x,-1.44,z],.046,0x929791,.82,8)
    // Torque scissor links & taxi/landing LED spotlight on nose strut
    rod([x,-1.32,z+.06],[x,-1.47,z+.21],.026,steel,.9,6)
    rod([x,-1.47,z+.21],[x,-1.62,z+.03],.026,steel,.9,6)
    if(!s)box(0,-1.18,z-.09,.13,.11,.08,0xfff6dc,-2.1)
    wheel(x,-1.731,z,.345)
   }
  })
 }
 function strut(s,x,y,z,w,h,d,c){box(x*s,y,z,w,h,d,c,.52)}
 function navLight(x,y,z,s){box(x,y,z,.116,.094,.152,s>0?0x43ffce:0xff220c,-1.85)}
 // Detailed 3D cockpit interior (tub, ejection seat, pilot torso/helmet/visor, glare shield & glowing HUD)
 function cockpit(z,y,k=1,suit=0x384a3f,xOff=0){
  // Cockpit tub & side consoles
  box(xOff,y-.34*k,z-.12*k,.66*k,.12*k,1.55*k,0x141a21,.24)
  for(const s of [-1,1])box(xOff+s*.27*k,y-.22*k,z-.18*k,.14*k,.14*k,1.32*k,0x1f2730,.36)
  // Instrument coaming / glare shield + glowing emerald HUD glass
  loaf([[z-.95*k,.14*k,.08*k,y-.04*k,xOff],[z-.62*k,.31*k,.16*k,y+.04*k,xOff],[z-.48*k,.28*k,.14*k,y+.03*k,xOff]],0x151b22,.32,12)
  quad([xOff-.11*k,y+.09*k,z-.64*k],[xOff+.11*k,y+.09*k,z-.64*k],[xOff+.10*k,y+.24*k,z-.53*k],[xOff-.10*k,y+.24*k,z-.53*k],0x5effb5,-1.35)
  // Reclined ejection seat & twin headbox rails
  rod([xOff-.14*k,y-.26*k,z+.12*k],[xOff-.13*k,y+.35*k,z+.34*k],.038*k,0x252d36,.48,6)
  rod([xOff+.14*k,y-.26*k,z+.12*k],[xOff+.13*k,y+.35*k,z+.34*k],.038*k,0x252d36,.48,6)
  box(xOff,y+.04*k,z+.24*k,.27*k,.52*k,.11*k,0x20262e,.35)
  box(xOff,y+.31*k,z+.33*k,.22*k,.17*k,.13*k,0x2c343d,.42)
  box(xOff,y+.41*k,z+.34*k,.09*k,.04*k,.05*k,0xf0b429,.65)
  // Pilot shoulders, torso, flight helmet & reflective dark visor
  loaf([[z-.08*k,.22*k,.14*k,y-.07*k,xOff],[z+.16*k,.23*k,.16*k,y-.03*k,xOff],[z+.25*k,.14*k,.11*k,y+.02*k,xOff]],suit,.38,12)
  for(const s of [-1,1])rod([xOff+s*.09*k,y+.07*k,z+.17*k],[xOff+s*.11*k,y-.14*k,z-.02*k],.024*k,0x8d9599,.5,5)
  loaf([[z-.07*k,.03*k,.03*k,y+.21*k,xOff],[z-.01*k,.125*k,.135*k,y+.22*k,xOff],[z+.11*k,.132*k,.142*k,y+.23*k,xOff],[z+.21*k,.095*k,.105*k,y+.21*k,xOff],[z+.24*k,.02*k,.02*k,y+.19*k,xOff]],0xe2e8ec,.84,14)
  loaf([[z-.085*k,.02*k,.02*k,y+.20*k,xOff],[z-.03*k,.118*k,.088*k,y+.21*k,xOff],[z+.05*k,.124*k,.082*k,y+.215*k,xOff]],0x162f42,2.45,12)
 }
 // Multi-petal variable exhaust nozzle with inner ceramic liner & radial flameholder rings
 function jet(x,y,z,r){
  const N=22,p=(i,a,d)=>[x+cos(i*2*PI/N)*r*a,y+sin(i*2*PI/N)*r*a,z+d]
  for(let i=0;i<N;i++){
   quad(p(i,1.31,-1.09),p(i+1,1.31,-1.09),p(i+1,1.12,0),p(i,1.12,0),0x25282f,.82)
   quad(p(i+.04,1.34,-1.02),p(i+.96,1.34,-1.02),p(i+.90,1.145,-.04),p(i+.10,1.145,-.04),[0x66605d,0x4f4c4e,0x8b8378,0x58606d][i%4],1.22)
   quad(p(i,1.12,0),p(i+1,1.12,0),p(i+1,.985,0),p(i,.985,0),0x9c958f,1.08)
   // Deep inner ceramic afterburner liner + glowing turbine flameholder core
   quad(p(i,.985,0),p(i+1,.985,0),p(i+1,.88,-.82),p(i,.88,-.82),i%2?0x3b2820:0x241b19,.34)
   tri(p(i,.88,-.82),p(i+1,.88,-.82),[x,y,z-.88],0x331d14,.28)
   if(i%2===0){
    quad(p(i,.62,-.78),p(i+1,.62,-.78),p(i+1,.54,-.78),p(i,.54,-.78),0xb85924,-1.15)
    quad(p(i,.36,-.81),p(i+1,.36,-.81),p(i+1,.29,-.81),p(i,.29,-.81),0xd9722b,-1.25)
   }
  }
 }
 function bubble(a,c){
  loaf(a.map(([z,r,h,y])=>[z,r+.041,h*.56,y-.026]),rim,.52,28)
  for(let s of [-1,1])for(let i=1;i<a.length;i++){
   let p=([z,r,h,y])=>[s*(r+.016),y+.074,z]
   rod(p(a[i-1]),p(a[i]),.019,0xb99c70,1.19)
  }
  loaf(a,c,2.51,38)
 }
 // Canted fins use a separate pattern from the wing atlas.
 function fin(rows,c,tip,band,scheme,rudRow=-1){
  function v(q,d,a){let [x,y,f,b,t]=q;return [x+t*d,y,f+(b-f)*a]}
  let rud=null
  for(let i=1;i<rows.length;i++){
   let a=rows[i-1],b=rows[i]
   const split=i===rudRow
   for(let s of [-1,1]){
    for(let j of [0,.72]){
     if(split&&j)continue
     let h=j?.999:.72
     const face=!j&&i!==rows.length-1
     const decal=([x,y,z])=>{
      const row=y===a[1]?a:b,u=(z-row[2])/(row[3]-row[2])/.72
      const t=(y-rows[0][1])/(rows.at(-2)[1]-rows[0][1])
      return [1444+304*(scheme%2)+296*(s>0?1-u:u),704+348*Math.floor(scheme/2)+338*(1-t)]
     }
     quad(v(a,s,j),v(b,s,j),v(b,s,h),v(a,s,h),face?0:i===rows.length-1?tip:band,.48,face?decal:uv)
    }
    rod(v(a,s,.72),v(b,s,.72),.008,rim,.42,4)
   }
   for(let u of [0,1])if(!(split&&u===1))quad(v(a,1,u),v(b,1,u),v(b,-1,u),v(a,-1,u),c,.78)
   if(split){
    quad(v(a,1,.72),v(b,1,.72),v(b,-1,.72),v(a,-1,.72),0x48525c,.42)
    rud=()=>{
     for(let s of [-1,1])quad(v(a,s,.72),v(b,s,.72),v(b,s,.999),v(a,s,.999),band,.48,uv)
     quad(v(a,1,.72),v(a,-1,.72),v(b,-1,.72),v(b,1,.72),0x48525c,.42)
     quad(v(a,1,.999),v(b,1,.999),v(b,-1,.999),v(a,-1,.999),c,.78)
     quad(v(a,-1,.72),v(a,1,.72),v(a,1,.999),v(a,-1,.999),0x48525c,.42)
     quad(v(b,1,.72),v(b,-1,.72),v(b,-1,.999),v(b,1,.999),0x48525c,.42)
    }
   }
  }
  const a=rows.at(-1)
  quad(v(a,1,0),v(a,1,1),v(a,-1,1),v(a,-1,0),tip,.39)
  return rud
 }
 // 1: AH-64E Apache Guardian — TADS/PNVS nose sensor turret, AN/APG-78 Longbow mast radar, tandem crew
 let rud1
 group('1body',()=>{
  rod([0,-1.066,-2.02],[0,-1.46,-2.02],.212,steel,.78,16)
  rod([0,-1.18,-2.02],[0,-1.26,-2.02],.302,seal,.7,16)
  const olive=0x49513b,light=0x697056,shadow=0x343a2c
  // Nose TADS/PNVS electro-optical & FLIR sensor turret
  loaf([[-6.24,.04,.04,-.58],[-6.12,.26,.24,-.58],[-5.76,.31,.27,-.58]],shadow,.58,18)
  for(const s of [-1,1]){
   loaf([[-6.22,.13,.13,-.58],[-5.94,.15,.15,-.58]],0x3c4333,.62,14,s*.21)
   loaf([[-6.25,.095,.095,-.58],[-6.21,.11,.11,-.58]],s>0?0x1a4b5c:0x8c5c21,2.45,12,s*.21)
  }
  loaf([[-6.06,.14,.13,-.31],[-5.82,.17,.15,-.31]],olive,.54,14)
  loaf([[-6.08,.09,.09,-.31],[-6.04,.11,.11,-.31]],0x174454,2.44,12)
  // Smooth 24-sided armored fuselage & tail boom
  loaf([[-5.81,.06,.06,-.62],[-5.49,.56,.37,-.61],[-4.36,.714,.586,-.53],[-3.04,.834,.768,-.39],[-1.57,.876,.908,-.28],[.56,.988,1.012,-.12],[1.88,.772,.772,.005],[2.96,.5,.454,.11],[4.89,.304,.322,.24],[6.93,.175,.236,.383],[7.56,.038,.098,.412]],olive,.47,24)
  loaf([[-1.6,.49,.11,.67],[-.95,.716,.38,.763],[0,.78,.54,.82],[1.51,.761,.37,.777],[2.1,.21,.104,.632]],light,.54,22)
  // Tandem front Gunner (CPG) & elevated rear Pilot 3D cockpit interiors
  cockpit(-3.65,.12,.76,0x3b4636)
  cockpit(-2.15,.46,.78,0x3b4636)
  // Wire-strike protection cutters
  rod([0,.72,-4.02],[0,1.18,-3.76],.018,seal,.7,4)
  rod([0,-.68,-4.55],[0,-1.08,-4.32],.018,seal,.7,4)
  for(let s of [-1,1]){
   const v=(x,y,z)=>[x*s,y,z]
   let a=v(.67,-.255,-4.98),b=v(.594,.713,-3.986),c=v(.618,.774,-3.328),e=v(.596,1.24,-2.302),f=v(.593,1.222,-1.5),g=v(.815,.034,-1.097),h=v(.766,-.18,-3.17)
   // Cheek avionics bays (EFAB)
   loaf([[-4.65,.08,.12,-.48],[-3.65,.24,.22,-.46],[-1.35,.26,.25,-.42],[-.65,.08,.12,-.38]],olive,.49,12,s*.76)
   panel([a,h,g,v(.79,-.59,-1.154),v(.713,-.72,-3.14),v(.67,-.63,-4.98)],olive,.51)
   panel([g,f,v(.55,.58,-.62),v(.65,-.25,-.59)],light,.38,.032)
   rod(v(.756,-.12,-3.169),v(.619,.77,-3.327),.075,olive)
   rod(v(.751,.15,-1.927),v(.746,.17,-1.685),.028,steel)
   for(let j=0;j<23;j++)box(.83*s,-.351,-3.37+j*.12,.03,.029,.024,steel)
   // T700 shoulder engine nacelle + Black Hole IR exhaust suppressor
   loaf([[-1.041,.32,.32,.326],[-.814,.454,.478,.37],[.303,.504,.498,.387],[1.41,.486,.428,.39],[1.98,.37,.304,.457],[2.237,.322,.277,.5]],olive,.56,24,s*1.069)
   loaf([[-1.057,.003,.003,.326],[-1.048,.332,.329,.326]],black,.21,24,s*1.069)
   loaf([[-.98,.12,.12,.326],[-.85,.04,.04,.326]],steel,1.08,14,s*1.069)
   loaf([[2.23,.33,.28,.5],[2.54,.36,.22,.54],[2.76,.28,.16,.58]],shadow,.65,18,s*1.069)
   loaf([[2.75,.26,.15,.58],[2.77,.01,.01,.58]],black,.16,16,s*1.069)
   for(let j=0;j<8;j++)box(1.558*s,.383,.198+j*.086,.031,.149,.042,shadow)
   // Stub wings + wingtip chaff/CMWS pods
   foil([[s*.62,-.28,1.38,-.196,.115],[s*2.458,.011,1.079,-.32,.066],[s*2.52,.18,1.057,-.328,.024]],olive,.42)
   loaf([[-.18,.085,.085,-.31],[.98,.092,.092,-.31],[1.16,.04,.04,-.31]],light,.52,12,s*2.48)
   navLight(2.45*s,-.304,.994,s)
   rod(v(.67,-.62,-1.788),v(1.191,-1.667,-1.974),.075,light)
   rod(v(.76,-.595,-1.221),v(1.19,-1.666,-1.974),.048,steel,1.21)
   wheel(1.19*s,-1.73,-1.97,.341)
   foil([[s*.02,5.91,7.36,.306,.078],[s*1.679,6.15,7.45,.223,.042]],light,.43)
   for(let k=0;k<4;k++)rod(v(.105,1.95,.08),v(.35,1.345,.353*(k-1)),.025,steel,1.3)
  }
  rud1=fin([[0,.267,5.91,7.19,.116],[0,1.78,6.85,7.54,.078],[0,1.89,6.948,7.57,.06]],olive,orange,light,0,1)
  rod([0,.18,5.73],[0,-.695,6.49],.068,steel);wheel(0,-.717,6.49,.236)
  rod([0,1.17,0],[0,2.18,0],.115,steel,1.22,14)
  // AN/APG-78 Longbow millimeter-wave fire-control radar radome above mast
  loaf([[-.02,.18,.18,2.14],[0,.24,.12,2.22]],shadow,.52,18)
  for(let j=0;j<8;j++){
   const a0=(j/8-.5)*PI*.82,a1=((j+1)/8-.5)*PI*.82
   const r0=.74*cos(a0),y0=2.39+.28*sin(a0),r1=.74*cos(a1),y1=2.39+.28*sin(a1)
   for(let i=0;i<22;i++){
    const t0=i*PI/11,t1=(i+1)*PI/11
    quad([r0*cos(t0),y0,r0*sin(t0)],[r0*cos(t1),y0,r0*sin(t1)],[r1*cos(t1),y1,r1*sin(t1)],[r1*cos(t0),y1,r1*sin(t0)],j===3||j===4?0x3b4232:olive,.46)
   }
  }
  rod([.121,1.4,7.1],[-.276,1.4,7.1],.093,steel)
  for(let z of [2.73,2.82,4.94,5.02])loaf([[z,.52-(z-2.73)*.088,.477-(z-2.73)*.07,.113+(z-2.73)*.061],[z+.039,.525-(z-2.73)*.088,.48-(z-2.73)*.07,.113+(z-2.73)*.061]],shadow,.38,20)
  // Armored flat-pane canopy glazing emitted LAST for clean interior visibility
  const canopy=(v,z,f,w,y,b,c)=>panel([[-v,y,z],[v,y,z],[w,b,f],[-w,b,f]],c,c===glass?2.42:.42,.038)
  canopy(.594,-3.986,-3.328,.618,.713,.774,olive)
  canopy(.596,-2.302,-1.5,.593,1.24,1.222,olive)
  canopy(.593,-1.5,-.6,.56,1.222,.56,light)
  canopy(.67,-4.98,-3.986,.594,-.255,.713,glass)
  canopy(.618,-3.328,-2.302,.596,.774,1.24,glass)
  for(let s of [-1,1]){
   const v=(x,y,z)=>[x*s,y,z]
   let a=v(.67,-.255,-4.98),b=v(.594,.713,-3.986),c=v(.618,.774,-3.328),e=v(.596,1.24,-2.302),f=v(.593,1.222,-1.5),g=v(.815,.034,-1.097),h=v(.766,-.18,-3.17)
   panel([a,b,c,h],glass,2.4,.049)
   panel([h,c,e,f,g],glass,2.43,.047)
  }
 })
 group('1rud0',rud1)
 group('1main',()=>{
  for(let k=0;k<4;k++){
   let a=PI*.5*k,t=(d,z,y)=>[d*cos(a)-z*sin(a),y,d*sin(a)+z*cos(a)]
   rod(t(0,0,0),t(1.08,0,.018),.088,steel,.9,8)
   for(let [s,e,zOff,zEnd,c] of [[.66,1.22,0,0,0x57614e],[1.22,6.85,0,0,0x232b2e],[6.85,7.15,0,.14,0xf4ba43],[7.15,7.42,.14,.34,0x242c30]]){
    quad(t(s,-.20+zOff,s*.039),t(s,.25+zOff,s*.039),t(e,.22+zEnd,e*.039),t(e,-.17+zEnd,e*.039),c,.5)
    rod(t(s,-.195+zOff,s*.039),t(e,-.165+zEnd,e*.039),.022,0x738082,.65,5)
   }
  }
  loaf([[-.24,.28,.14,.05],[.24,.28,.14,.05]],seal,.54,16)
 })
 group('1fan',()=>{
  for(let i=0;i<4;i++){
   let a=i*PI*.5+(i%2)*.38,t=(d,v,x=0)=>[x,cos(a)*d-sin(a)*v,sin(a)*d+cos(a)*v]
   const xOff=(i%2)*.055-.027
   for(let [s,e,c] of [[0,1.08,0x29352e],[1.08,1.18,0xf6bd45]])quad(t(s,-.098,xOff),t(s,.092,xOff),t(e,.104,xOff),t(e,-.126,xOff),c,.46)
  }
 })

 // 2: F-35A Lightning II — Smooth 28-segment stealth chine fuselage, DSI intakes, sapphire EOTS, 3D HMDS cockpit
 const rud2={}
 group('2body',()=>{
  const oxide=0x505862,graphite=0x414b55,lead=0x6f7984,edge=0xa7b0b8
  // Smooth stealth chined radome + RAM nose seam
  loaf([[-8.02,.014,.022,-.128],[-7.62,.168,.134,-.098],[-7.12,.365,.276,-.058],[-6.32,.604,.446,-.016],[-5.468,.746,.532,.074]],0x5f6772,.44,28)
  loaf([[-5.51,.742,.53,.073],[-5.44,.754,.538,.075]],edge,.62,28)
  // Faceted sapphire Electro-Optical Targeting System (EOTS) housing under nose
  loaf([[-6.52,.02,.02,-.35],[-6.31,.135,.12,-.46],[-5.88,.145,.13,-.48],[-5.58,.04,.03,-.42]],lead,.62,6)
  for(const s of [-1,1])panel([[0,-.47,-6.36],[s*.13,-.39,-6.26],[s*.13,-.47,-5.96],[0,-.50,-6.02]],0xc79b3b,2.48)
  // Smooth 28-segment blended stealth fuselage & dorsal spine
  loaf([[-5.489,.746,.532,.074],[-4.844,.846,.61,.118],[-3.672,.914,.668,.152],[-2.312,1.36,.85,.057],[-1.007,1.612,.97,.042],[1.322,1.664,.896,-.032],[3.767,1.288,.78,-.094],[5.671,.78,.764,-.03],[5.844,.744,.726,-.04]],oxide,.68,28)
  loaf([[-2.76,.372,.3,.804],[-1.154,.734,.348,.872],[.68,.772,.264,.789],[3.456,.478,.146,.706],[5.25,.214,.058,.695]],graphite,.74,24)
  for(let s of [-1,1]){
   const v=(x,y,z)=>[s*x,y,z]
   // Stealth chine shelf & DSI (Diverterless Supersonic Inlet) compression bump + dark S-duct
   panel([v(.76,.006,-5.24),v(1.61,.469,-2.45),v(2.052,.193,-.97),v(1.48,.561,.39),v(.806,.527,-3.245)],lead,.56)
   loaf([[-3.32,.04,.06,-.16],[-2.82,.21,.28,-.17],[-2.12,.16,.24,-.16]],graphite,.66,14,s*.94)
   panel([v(.87,.134,-3.134),v(1.61,.469,-2.45),v(1.48,-.507,-2.077),v(.91,-.479,-2.82)],black,.09,.041)
   panel([v(1.61,.469,-2.45),v(1.48,-.507,-2.077),v(1.76,-.651,.95),v(2.052,.193,-.97)],oxide,.5)
   foil([[s*.953,-3.54,5.478,.185,.467],[s*1.71,-1.802,5.03,.198,.16],[s*2.037,-.847,3.503,.186,.109]],oxide,.65)
   foil([[s*1.23,-1.578,3.71,.173,.164],[s*1.95,-.966,3.444,.152,.117],[s*5.312,1.58,2.776,.116,.047],[s*5.347,1.636,2.713,.114,.018]],graphite,.63)
   // RAM (Radar Absorbent Material) sawtooth & alignment trim lines
   for(let [a,b] of [[[1.7,.289,-1.06],[5.25,.14,1.65]],[[1.946,.228,2.91],[5.292,.155,2.51]],[[2.07,.302,.32],[4.964,.167,2.615]],[[1.85,.295,2.04],[3.866,.22,1.665]],[[3.171,.2,.11],[3.147,.242,3.11]]])rod(v(...a),v(...b),.013,0x8d97a1,.52,4)
   rud2[s]=fin([[1.287*s,.193,1.5,5.365,.123],[1.596*s,.684,1.93,5.437,.105],[2.361*s,2.524,3.895,5.547,.051],[2.429*s,2.681,4.08,5.534,.028]],oxide,edge,graphite,1,2)
   for(let j=0;j<4;j++)rod(v(2.273,.262,1.583+j*.085),v(2.504,.255,1.788+j*.085),.017,seal,.4)
   navLight(s*5.31,.121,2.671,s)
  }
  jet(0,-.04,6.765,.57)
  // 3D F-35 panoramic cockpit + Gen-III HMDS pilot drawn BEFORE bowless gold-tinted stealth canopy
  cockpit(-3.72,.58,.96,0x2f3c38)
  loaf([[-3.82,.528,.502,.752],[-3.76,.527,.502,.753]],graphite,.68,32)
  bubble([[-5.477,.01,.015,.597],[-5.062,.37,.31,.64],[-4.44,.497,.451,.725],[-3.743,.522,.495,.75],[-3.11,.499,.442,.78],[-2.541,.407,.294,.854],[-2.186,.122,.116,.919]],0x3b3528)
 })
 for(let s of [-1,1])group('2rud'+s,rud2[s])
 for(let s of [-1,1])group('2tail'+s,()=>foil([[s*.74,3.91,6.43,.094,.079],[s*1.5,3.46,6.918,.069,.094],[s*3.47,5.089,6.106,-.14,.064],[s*3.52,5.185,6.003,-.154,.014]],0x535d69,.67))
 wheels(2)

 // 3: AC-130J Ghostrider / Super Hercules — EO/IR sensor turrets, 6-blade Dowty R391 scimitar props, flight deck
 let rud3
 group('3body',()=>{
  const pearl=0xbabcbc,white=0xdbe0e2,red=0xc74226,slate=0x4b5a68
  loaf([[-6.13,.037,.04,-.268],[-5.93,.46,.338,-.207],[-5.648,.636,.52,-.124],[-5.21,.735,.575,-.061]],slate,.56,30)
  loaf([[-5.237,.737,.573,-.061],[-4.582,.851,.751,-.036],[-4.012,.896,.91,.059],[-3.507,.909,.932,.044],[1.953,.904,.927,.038],[2.943,.828,.841,.105],[4.459,.57,.571,.373],[5.876,.353,.349,.61],[6.945,.139,.188,.812],[7.23,.014,.07,.851]],pearl,.64,34)
  // Chin & port MX-20 EO/IR electro-optical sensor turrets + dorsal SATCOM blister & IFR probe
  for(const [tx,ty,tz,tr] of [[0,-.72,-4.72,.21],[-.58,-.72,-2.95,.23]]){
   loaf([[tz-tr,.04,.04,ty],[tz-tr*.5,tr,tr,ty],[tz+tr*.5,tr,tr,ty],[tz+tr,.04,.04,ty]],0x6e7880,.68,16,tx)
   loaf([[tz-tr*1.04,.03,.03,ty-.02],[tz-tr*.72,tr*.56,tr*.56,ty-.02]],0x173e50,2.44,12,tx)
  }
  loaf([[-2.15,.08,.05,.96],[-1.45,.26,.14,.98],[-.35,.25,.13,.98],[.25,.06,.04,.95]],white,.66,16)
  rod([0,.96,-4.45],[0,.88,-3.55],.032,steel,.95,8)
  // Dual flight-deck pilot & co-pilot interior visible through wrap-around cockpit windows
  cockpit(-4.65,.38,.66,0x344654,-.31)
  cockpit(-4.65,.38,.66,0x344654,.31)
  for(let z of [-2.51,2.095])loaf([[z,.93,.964,.041],[z+.33,.923,.958,.04]],red,.42,32)
  for(let z of [-3.35,-2.642,-1.95,-1.017,-.177,.771,1.529])loaf([[z,.913,.936,.044],[z+.016,.913,.936,.044]],0x767f84,.62,24)
  for(let s of [-1,1]){
   const v=(x,y,z)=>[s*x,y,z]
   panel([v(0,.78,-4.683),v(.39,.774,-4.64),v(.752,.651,-3.948),v(.534,.839,-3.51),v(.012,.976,-3.58)],white)
   loaf([[-2.524,.055,.06,-.49],[-2.105,.251,.327,-.534],[1.299,.254,.372,-.525],[2.085,.049,.098,-.361]],0x90a0aa,.54,18,.803*s)
   foil([[s*.025,-1.752,1.214,.85,.236],[s*1.69,-1.632,1.194,.811,.21],[s*4.6,-1.317,1.151,.717,.185],[s*7.496,-.854,1.06,.671,.091]],pearl,.58)
   foil([[s*7.466,-.854,1.06,.671,.091],[s*7.842,-.798,1.011,.673,.066],[s*7.944,-.739,.968,.67,.02]],red,.52)
   for(let j of [2.04,2.76,3.48,4.95,5.65,6.28,6.98])rod(v(j,.969-.03*j,-1.5+.08*j),v(j,.925-.027*j,1.16),.013,0x788184,.47,5)
   for(let x of [2.33,4.5]){
    loaf([[-1.832,.299,.297,.353],[-1.668,.347,.365,.39],[-.969,.357,.407,.451],[.11,.31,.398,.554],[.695,.189,.194,.596]],pearl,.54,22,x*s)
    loaf([[-1.842,.297,.302,.35],[-1.697,.359,.364,.383]],slate,.75,22,x*s)
    loaf([[-1.852,.003,.003,.35],[-1.835,.301,.305,.35]],black,.35,24,x*s)
    loaf([[-2.32,.018,.022,.35],[-2.15,.122,.124,.35],[-1.804,.166,.172,.35]],steel,1.18,22,x*s)
    for(let j=0;j<5;j++)strut(s,x+.36,.324,-1.434+j*.088,.029,.117,.041,slate)
   }
   navLight(s*7.835,.666,.99,s)
  }
  rud3=fin([[0,.825,2.369,6.697,.143],[0,1.33,3.781,6.878,.114],[0,3.19,5.119,6.872,.083],[0,3.449,5.341,6.86,.055]],white,red,slate,2,2)
  for(let s of [-1,1])foil([[s*.061,4.334,6.535,.832,.13],[s*2.961,4.721,6.213,1.17,.067],[s*3.072,4.797,6.122,1.187,.02]],pearl,.52)
  // Flight-deck & cabin glazing LAST
  for(let s of [-1,1]){
   const v=(x,y,z)=>[s*x,y,z]
   const windows=[[[.01,.343,-5.525],[.466,.342,-5.403],[.388,.775,-4.636],[.01,.792,-4.687]],[[.483,.345,-5.396],[.741,.326,-4.845],[.632,.701,-4.323],[.403,.773,-4.639]],[[.744,.321,-4.829],[.883,.264,-4.143],[.756,.651,-3.948],[.652,.7,-4.302]]]
   for(let pts of windows)panel(pts.map(u=>v(...u)),glass,2.48,.025)
   for(let j=0;j<8;j++)box(s*.908,.164,-3.317+j*.746,.045,.148,.201,glass,2.45)
  }
 })
 group('3rud0',rud3)
 // 6-blade Dowty R391 curved scimitar composite propellers (authentic C-130J / AC-130J)
 for(let m=0;m<4;m++)group('3prop'+m,()=>{
  for(let i=0;i<6;i++){
   const a=i*PI/3,v=(r,b,d=0)=>[r*cos(a)+b*sin(a),r*sin(a)-b*cos(a),d]
   for(let [r,e,b0,b1,c] of [[.085,.52,-.075,-.095,rim],[.52,.83,-.095,-.055,rim],[.83,.91,-.055,-.01,orange],[.91,.99,-.01,.045,black]]){
    quad(v(r,b0,-.024),v(r,b0+.17,.038),v(e,b1+.13,.022),v(e,b1,-.032),c,.48)
    rod(v(r,b0,-.024),v(e,b1,-.030),.008,steel,.75,4)
   }
  }
 })
 wheels(3,-4.22,.922)

 // 4: AIDC F-CK-1C Ching-Kuo (IDF) — Pitot boom, twin oval intakes, Sky Sword wingtip rails, 3D cockpit
 let rud4
 group('4body',()=>{
  const pale=0x9dabb5,blue=0x304c69,tip=0xbed0d8
  rod([0,-.14,-8.48],[0,-.132,-7.89],.021,steel,1.12,8)
  loaf([[-7.92,.014,.014,-.132],[-7.366,.182,.198,-.097],[-6.455,.424,.4,-.022],[-5.769,.5,.481,.024]],0x3d4751,.48,30)
  loaf([[-5.781,.502,.483,.024],[-4.317,.588,.57,.096],[-2.597,.654,.634,.164],[-1.389,.722,.708,.148],[.841,1.122,.726,.102],[3.6,1.044,.625,.064],[5.413,.98,.52,.018],[5.942,.891,.493,-.011]],0,.66,30)
  loaf([[-2.439,.317,.163,.808],[-1.57,.412,.282,.826],[-.132,.433,.196,.805],[2.761,.298,.123,.728],[5.572,.123,.117,.59]],pale,.77,20)
  for(let s of [-1,1]){
   let v=(x,y,z)=>[x*s,y,z]
   foil([[s*.51,-4.014,3.672,.067,.216],[s*.93,-2.443,3.844,.171,.182],[s*1.538,-.881,3.208,.113,.142]],pale,.47)
   loaf([[-2.32,.304,.352,-.07],[-2.047,.364,.412,-.082],[-.26,.45,.532,-.051],[2.8,.42,.462,-.054],[4.69,.376,.465,-.05]],pale,.68,26,s*.854)
   loaf([[-2.325,.282,.325,-.069],[-1.65,.24,.28,-.069]],0x121922,.16,20,s*.854)
   loaf([[-1.66,.02,.02,-.069],[-1.64,.24,.28,-.069]],black,.06,18,s*.854)
   foil([[s*.857,-1.709,3.33,.167,.165],[s*2.021,-.553,3.068,.139,.105],[s*4.869,1.712,2.635,.102,.046],[s*4.913,1.751,2.619,.101,.013]],pale,.58)
   foil([[s*4.194,1.174,2.737,.117,.081],[s*4.924,1.728,2.633,.097,.061]],blue,.45)
   foil([[s*3.922,.983,2.78,.116,.084],[s*4.02,1.057,2.763,.117,.081]],0xb64a28,.68)
   // Wingtip Sky Sword I launch rail
   rod(v(4.888,.11,1.42),v(4.888,.113,2.96),.054,tip,.72,10)
   box(s*4.888,.135,2.22,.058,.082,1.38,blue,.58)
   navLight(s*4.89,.112,2.578,s)
   loaf([[3.641,.564,.516,-.038],[5.909,.51,.513,-.065]],0x788694,.7,26,s*.491)
   jet(.491*s,-.065,6.85,.374)
  }
  rud4=fin([[0,.424,.875,5.764,.152],[0,1.326,2.654,5.851,.117],[0,2.912,4.373,6.134,.062],[0,3.213,4.612,6.191,.043]],blue,tip,0x567183,3,2)
  for(let s of [-1,1]){
   panel([[s*.113,1.63,3.664],[s*.074,2.646,5.685],[s*.087,2.327,4.812]],0xe4e7df)
   rod([s*.113,1.73,3.79],[s*.078,2.646,5.685],.025,orange)
  }
  // 3D IDF cockpit interior + canopy bow + transparent bubble glass LAST
  cockpit(-3.55,.55,.93,0x334754)
  loaf([[-3.127,.443,.538,.755],[-3.054,.433,.537,.75]],steel,.88,34)
  bubble([[-5.369,.016,.023,.541],[-5,.326,.365,.597],[-4.02,.432,.545,.684],[-3.53,.466,.57,.728],[-3.1,.421,.522,.751],[-2.079,.373,.32,.811],[-1.63,.225,.171,.838],[-1.32,.013,.025,.831]],glass)
 })
 group('4rud0',rud4)
 for(let s of [-1,1])group('4tail'+s,()=>foil([[s*.76,3.28,5.58,-.048,.092],[s*1.18,3.68,6.016,-.06,.102],[s*2.93,5.263,6.207,-.189,.056]],0x8c9fab,.63))
 wheels(4)
 flankers({group,loaf,foil,box,tri,quad,rod,bubble,jet,navLight,wheels,cockpit})
 // Recessed blast shields and muzzle lips share the firing anchors.
 for(const [i,port] of guns.entries())group('gun'+i,()=>{
  if(i===1){
   const l=port.length
   box(0,0,.085,.45,.328,.624,seal,.63)
   for(const s of [-1,1]){
    rod([s*.17,.054,.31],[s*.124,.058,-.62],.042,steel,.79)
    box(s*.207,-.009,.034,.084,.193,.248,0x49513b,.58)
   }
   rod([0,0,0],[0,0,-l],.064,black,.78,12)
   rod([0,0,-.106],[0,0,-.68],.112,steel,1.15,12)
   for(let c=0;c<4;c++)loaf([[-.22-c*.11,.124,.124,0],[-.17-c*.11,.124,.124,0]],rim,.72,12)
   rod([0,0,-l+.21],[0,0,-l],.097,rim,.85,12)
   box(0,0,-l,.113,.113,.01,0x090e13)
  }else if(i===3){
   for(const [x,y,z] of [port.tip,port.heavy]){
    const r=z<0?.072:.112
    box(-.911,y,z,.19,.51,.53,rim,.58)
    rod([-.95,y,z],[x,y,z],r,black,.95,14)
    rod([-1,y,z],[x*.72,y,z],r*1.55,steel,.98,14)
    rod([x+.16,y,z],[x,y,z],r*1.32,rim,.95,14)
    box(x,y,z,.01,r*1.56,r*1.56,0x070a0f)
   }
  }else{
   const [x,y,z]=port.tip,side=Math.sign(x)
   const base=i>4?.18:i===2?.12:.09,r=i>4?.112:.091
   loaf([[z+.01,r*1.31,r*1.17,y,x],[z+.23,base+.07,r*1.65,y-.032,x],[z+.78,base+.087,r*1.62,y-.063,x],[z+1.47,base,.08,y-.086,x-.06*side]],0x71777b,.96,16)
   loaf([[z-.009,.001,.001,y],[z-.004,r,r*.898,y],[z+.037,r*1.21,r*1.12,y]],0x0b1017,.21,14,x)
   for(let n=0;n<4;n++)box(x,y+.123,z+.32+n*.097,.119,.014,.029,seal,.48)
  }
 })
}
