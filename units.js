import {redGuns} from './stations.js'
// High-detail world-space models shared by WebGL 2 PBR and WASM shadow/sensor renderers.
export function units({group,loaf,box,foil,tri,quad}){
 const {sin,cos,PI,hypot}=Math
 const steel=0x46525e,dark=0x1e262f,light=0xc2cdd2,red=0xc23826,sand=0x8e8067
 const olive=0x4b5641,khaki=0x787359,concrete=0x767978,rust=0x6b4738,brass=0xd9a13b
 const ortho=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
 const vnorm=a=>a.map(x=>x/Math.max(1e-5,hypot(...a)))
 function rod(a,b,r,c,g=.62,sides=6){
  const dir=vnorm(a.map((v,i)=>b[i]-v)),u=vnorm(ortho(dir,Math.abs(dir[1])>.9?[1,0,0]:[0,1,0])),v=ortho(dir,u)
  const p=(o,k)=>{const t=k*2*PI/sides;return o.map((x,i)=>x+r*(u[i]*cos(t)+v[i]*sin(t)))}
  for(let i=0;i<sides;i++)quad(p(a,i),p(a,i+1),p(b,i+1),p(b,i),c,g)
 }
 function can(x,y,z,r,h,m,g=.42,sides=14){
  const pt=(j,k)=>[x+r*cos(j*2*PI/sides),y+h*k,z+r*sin(j*2*PI/sides)]
  for(let i=0;i<sides;i++){
   quad(pt(i,0),pt(i,1),pt(i+1,1),pt(i+1,0),m,g)
   tri([x,y+h,z],pt(i,1),pt(i+1,1),m,g+.06)
  }
 }
 function dome(x,y,z,r,m,g=.52,rings=4,sides=14){
  for(let j=0;j<rings;j++){
   const a0=j*PI*.5/rings,a1=(j+1)*PI*.5/rings
   const r0=r*cos(a0),y0=y+r*sin(a0),r1=r*cos(a1),y1=y+r*sin(a1)
   for(let i=0;i<sides;i++){
    const t0=i*2*PI/sides,t1=(i+1)*2*PI/sides
    quad([x+r0*cos(t0),y0,z+r0*sin(t0)],[x+r0*cos(t1),y0,z+r0*sin(t1)],
         [x+r1*cos(t1),y1,z+r1*sin(t1)],[x+r1*cos(t0),y1,z+r1*sin(t0)],m,g)
   }
  }
 }
 function mast(x,y,z){
  for(const s of [-1,1])for(const q of [-1,1])rod([x+s*1.8,y,z+q*1.8],[x+s*.45,y+16,z+q*.45],.22,steel,.68,5)
  box(x,y+8.5,z,2.1,.35,2.1,steel,.5);box(x,y+16.2,z,1.5,.45,1.5,steel,.6)
  // Curved surveillance radar dish + feed horn + aviation strobe
  for(let k=-3;k<3;k++){
   const x0=k*1.45,x1=(k+1)*1.45,z0=.16*k*k,z1=.16*(k+1)*(k+1)
   quad([x+x0,y+15.6,z+z0],[x+x1,y+15.6,z+z1],[x+x1,y+18.8,z+z1],[x+x0,y+18.8,z+z0],light,.78)
  }
  rod([x,y+17.2,z],[x,y+17.2,z-2.3],.16,steel,.8,6)
  box(x,y+19.6,z,1.1,1.1,1.1,0xff3822,-2.2)
 }
 function missileBody(x,y,z,len,r,bodyCol,finCol,seekerCol=0x2a3d4e){
  const n0=z-len*.52,n1=z-len*.34,n2=z+len*.48
  loaf([[n0,.012,.012,y],[n0+.14*len,r*.68,r*.68,y],[n1,r,r,y],[n2,r,r,y],[n2+.04*len,r*.78,r*.78,y]],bodyCol,.66,10,x)
  loaf([[n0-.01,.008,.008,y],[n0+.07*len,r*.44,r*.44,y]],seekerCol,2.25,8,x)
  loaf([[n1+.22*len,r*1.03,r*1.03,y],[n1+.26*len,r*1.03,r*1.03,y]],brass,.75,8,x)
  loaf([[n2+.035*len,r*.76,r*.76,y],[n2+.045*len,.01,.01,y]],0x1b1e22,.25,8,x)
  for(let k=0;k<4;k++){
   const a=PI*.25+k*PI*.5,dx=cos(a),dy=sin(a)
   const f1=n1+.12*len,f2=n1+.28*len,t1=n2-.22*len,t2=n2-.02*len
   quad([x+dx*r*.9,y+dy*r*.9,f1],[x+dx*r*2.45,y+dy*r*2.45,f1+.07*len],[x+dx*r*2.45,y+dy*r*2.45,f2],[x+dx*r*.9,y+dy*r*.9,f2],finCol,.72)
   quad([x+dx*r*.9,y+dy*r*.9,t1],[x+dx*r*2.95,y+dy*r*2.95,t1+.09*len],[x+dx*r*2.85,y+dy*r*2.85,t2],[x+dx*r*.9,y+dy*r*.9,t2],finCol,.72)
  }
 }
 // Ground installations: 0 Flak Battery, 1 SAM Site, 2 Fuel Refinery, 3 Forward Base
 for(let i=0;i<4;i++)group('unit'+i,()=>{
  box(0,-7.5,0,92,15,72,0x5c594e,.28)
  box(0,.12,0,84,.45,64,i===2?concrete:0x6a6556,.31)
  for(const a of [-1,1]){
   box(a*44,-0.4,0,2.2,2.8,68,0x8c8a7b,.36)
   box(a*38,1.6,28,7.5,5.4,8.5,sand,.34)
   box(a*38,4.5,28,8.1,.5,9.1,concrete,.42)
   for(const b of [-1,1])box(a*41,1.1,b*31,4.2,3.4,4.2,khaki,.33)
  }
  if(i===2){
   // Fuel depot: 4 cylindrical storage tanks with stair spirals + 2 pressurized Horton spheres + pipeline manifold
   for(const x of [-26,0])for(const z of [-15,15]){
    can(x,0,z,10.4,16.5,light,.58,16);can(x,11.2,z,10.58,2.1,red,.52,16);can(x,16.5,z,9.8,.7,steel,.66,16)
    dome(x,17.1,z,9.8,0xd3dce0,.62,2,16)
    box(x+10.6,8.4,z,.8,17.2,1.2,steel,.65)
    can(x,0,z,12.2,1.4,concrete,.3,16)
   }
   for(const z of [-15,15]){
    for(let s=0;s<4;s++){const a=s*PI*.5;rod([25+7.2*cos(a),0,z+7.2*sin(a)],[25+6.8*cos(a),8.5,z+6.8*sin(a)],.65,steel,.7,5)}
    dome(25,8.5,z,9.2,0xdbe3e6,.78,4,16)
    for(let j=0;j<4;j++){
     const a0=-j*PI*.125,a1=-(j+1)*PI*.125,r0=9.2*cos(a0),y0=8.5+9.2*sin(a0),r1=9.2*cos(a1),y1=8.5+9.2*sin(a1)
     for(let k=0;k<16;k++){
      const t0=k*PI/8,t1=(k+1)*PI/8
      quad([25+r0*cos(t0),y0,z+r0*sin(t0)],[25+r1*cos(t0),y1,z+r1*sin(t0)],
           [25+r1*cos(t1),y1,z+r1*sin(t1)],[25+r0*cos(t1),y0,z+r0*sin(t1)],j===0?red:0xc8d2d7,.74)
     }
    }
   }
   for(const off of [-2.2,0,2.2])rod([-36,1.4,off],[36,1.4,off],.65,off?steel:red,.72,10)
   box(-36,3.2,0,7,6.2,11,0x4c5d6b,.52)
  }else if(i===3){
   // Military staging camp: armored IFVs/APCs, command bunker, camo fuel bladders & comms tower
   for(const x of [-27,0,27])for(const z of [-19,-2,15]){
    box(x,1.5,z,8.8,3.1,12.6,olive,.44);box(x,3.8,z+.8,7.4,2.6,7.2,0x5f684e,.48)
    can(x,4.9,z-.4,2.6,1.6,0x434c39,.52,12)
    rod([x,5.7,z-.8],[x,6.1,z-7.4],.28,dark,.78,8)
    for(const a of [-1,1]){
     box(x+a*4.3,1.2,z,1.6,2.4,11.6,dark,.24)
     for(const w of [-3.6,0,3.6])box(x+a*4.45,1.0,z+w,.45,1.7,1.7,0x2f352b,.4)
    }
   }
   box(0,3.2,27,22,6.2,10,concrete,.35);dome(0,6.3,27,6.2,olive,.4,4,14)
   mast(-38,0,26)
  }else{
   // i===0: Radar-guided Twin/Quad Flak Battery; i===1: Heavy SAM Battery with fire-control radar
   mast(0,0,21)
   box(0,3.2,12,16,5.8,10,olive,.46);dome(0,6.1,12,3.4,light,.72,4,14)
   for(const x of [-23,23]){
    can(x,0,0,14.2,2.8,concrete,.34,20);can(x,2.8,0,10.5,1.4,steel,.58,18)
    box(x,5.6,0,13.2,5.4,12.6,0x596247,.46)
    if(i===0){
     can(x,8.3,1,4.8,3.6,steel,.62,16)
     for(const a of [-1,1])for(const b of [9.6,11.1]){
      rod([x+a*1.9,b,1],[x+a*1.9,b,-18.5],.46,dark,.88,10)
      rod([x+a*1.9,b,1],[x+a*1.9,b,-5.5],.78,steel,.76,10)
     }
     dome(x,11.9,2.2,2.6,0xc9d2d4,.78,4,14)
    }else{
     box(x,4.5,2,11,3.2,12,olive,.45)
     for(const a of [-1,0,1])for(const row of [0,1]){
      const cx=x+a*3.6,cy=7.5+row*3.4
      rod([cx,cy,5.5],[cx,cy+11.5,-7.5],1.48,0x7d8878,.54,12)
      rod([cx,cy+10.3,-6.2],[cx,cy+11.8,-7.8],1.54,0xd0d3c2,.62,12)
     }
    }
   }
  }
 })
 // unit4: Guided-Missile Patrol Corvette / Stealth Frigate
 group('unit4',()=>{
  // Flared stealth naval hull + red anti-fouling lower strake
  loaf([[-38,.12,.18,2.6],[-32,2.8,2.5,1.9],[-21,6.4,3.8,.8],[-6,7.4,4.1,.3],[14,7.3,3.9,.2],[26,6.1,3.3,.3],[30,4.6,2.5,.5],[30.4,.2,.2,.5]],0x5e6b75,.58,18)
  loaf([[-36.5,.1,.1,0],[-20,6.1,.75,0],[15,7.0,.75,0],[29.5,4.5,.65,0]],0x9e2d24,.38,14)
  // Forecastle & main weather deck + helipad markings
  box(0,3.9,-3,12.4,1.2,48,0x434d56,.42)
  box(0,3.6,22,10.8,1.1,13,0x363e46,.35)
  can(0,4.16,23,3.8,.08,0xf2c14e,.4,18);can(0,4.18,23,3.1,.08,0x363e46,.35,18)
  // Stealth angled superstructure & bridge windows
  loaf([[-14,3.6,2.2,5.6],[-11,5.3,3.8,6.8],[4,5.4,4.0,6.8],[9,4.4,3.1,5.8]],0x8a97a1,.62,8)
  box(0,9.4,-6.5,8.8,1.6,5.2,0x9aa6af,.64)
  box(0,9.6,-9.15,8.2,1.05,.4,0x14334a,2.38)
  for(const s of [-1,1])box(s*4.25,9.6,-6.6,.35,1.0,4.2,0x14334a,2.38)
  // 76mm stealth naval gun turret on bow
  can(0,4.5,-21,2.9,1.2,0x7d8a94,.64,14);dome(0,5.6,-21,2.5,0x98a4ad,.68,4,14)
  rod([0,6.3,-22],[0,7.2,-30.5],.28,dark,.9,10)
  // VLS missile cells & CIWS Phalanx dome + exhaust funnel + integrated mast
  box(0,4.65,-15.5,5.4,.35,4.8,0x2c353d,.5)
  box(0,7.5,8.5,5.6,4.8,7.4,0x7d8993,.58);can(0,9.9,8.5,1.8,1.4,dark,.3,12)
  can(0,7.8,14.2,1.3,1.8,0x8c97a0,.6,12);dome(0,9.6,14.2,1.15,0xf1f4f6,.78,4,12)
  mast(0,9.5,-2.5)
 })
 // Enemy combat aircraft: unit5 Su-27, unit6 Su-31, unit7 F-14, unit8 F-15, unit9 F-5E, unit10 F-16
 const enemySpecs=[
  [7.4,10.8,2.2,1.72,0x6d90a6,0x9ab6c7,0x374c5c], // Su-27 Flanker
  [5.1,4.6,-.65,0,0xc62d26,0xf2f4f5,0x26323d],   // Su-31 Aerobatic Prop
  [9.4,9.6,3.3,1.88,0x939ba3,0xb7c0c7,0x2d3742], // F-14 Tomcat
  [6.9,9.7,1.85,1.68,0x63768c,0x8699ad,0x35414d],// F-15 Eagle
  [4.35,7.5,.45,0,0x7b8575,0x9aa392,0x343b34],   // F-5E Tiger II
  [5.15,7.8,1.18,0,0x8ca1b0,0xaec0cc,0x32404d]   // F-16 Viper
 ]
 enemySpecs.forEach(([span,len,sweep,tw,m,pale, noseCol],i)=>group('unit'+(5+i),()=>{
  const prop=i===1,r=len/9
  for(const [x,y,z] of redGuns[i]){
   rod([x,y,z+.95],[x,y,z-.05],.085,dark,.88,8)
   box(x,y,z+.55,.22,.18,.84,steel,.66)
  }
  // Smooth 20-sided aerodynamic nose + blended chine fuselage
  if(prop){
   loaf([[-len*1.03,.14,.14,0],[-len*.94,.58,.58,0],[-len*.55,.76,.78,.06],[0,.74,.76,.08],[len*.62,.36,.42,.1],[len*.88,.11,.16,.12]],m,.68,18)
   loaf([[-len*.96,.49,.49,0],[-len*.93,.54,.54,0]],dark,.25,16)
   loaf([[-len*.65,.78,.22,.04],[-len*.1,.82,.18,.04]],pale,.74,12)
  }else{
   rod([0,-.05,-len*1.07],[0,-.04,-len*.98],.024,steel,1.05,6)
   loaf([[-len,.02,.02,-.06],[-len*.82,.29,.27,-.03],[-len*.63,.54,.49,.03]],noseCol,.52,14)
   loaf([[-len*.635,.55,.50,.03],[-len*.35,.78,.72,.1],[0,1.16,.84,.11],[len*.46,1.06,.72,.11],[len*.76,.64,.52,.11],[len*.89,.24,.2,.12]],m,.68,16)
   loaf([[-len*.26,.44,.25,.66],[len*.18,.48,.22,.64],[len*.66,.24,.13,.46]],pale,.64,12)
  }
  for(const a of [-1,1]){
   // Leading-edge root extensions (LERX) & swept airfoils
   if(!prop)foil([[.52*a,-len*.46,len*.46,.11,.22],[1.42*a,-len*.18,len*.48,.13,.17]],m,.64)
   foil([[.55*a,-len*.32,len*.47,.12,.22],[span*.55*a,sweep*.42,len*.48,.15,.13],[span*a,sweep,sweep+1.62,.17,.062]],m,.65)
   foil([[a*.26,len*.43,len*.86,.18,.13],[a*span*.5,len*.70,len*.88,.11,.038]],pale,.62)
   // Wingtip missile rails & missiles on fighter adversaries
   if(!prop){
    rod([a*span*1.01,.17,sweep-.25],[a*span*1.01,.17,sweep+1.82],.058,steel,.75,8)
    missileBody(a*span*1.01,.11,sweep+.75,1.95,.058,light,steel)
   }else{
    box(a*span*.92,.17,sweep+.55,.45,.09,1.45,pale,.72)
   }
   // Engine nacelles, intakes, vertical stabilizers & glowing afterburner nozzles
   if(tw||a===1){
    const cant=tw?a*tw*.14:0
    foil([[.32,len*.24,len*.79,a*tw,.15],[3.65*r,len*.59,len*.77,a*tw+cant,.052]],m,.58,true)
    box(a*tw+cant,3.55*r,len*.68,.14,.28,1.35*r,red,.55)
    if(!prop){
     const nx=tw?a*tw*.56:0,ny=tw?-.28:-.36
     box(nx,ny+.05,-len*.26,tw?.92:1.08,.64,1.2,m,.62)
     box(nx,ny+.05,-len*.325,tw?.78:.92,.50,.12,0x0d131b,.12)
     loaf([[-len*.24,.58,.54,ny],[len*.58,.64,.62,ny+.14],[len*.79,.54,.54,ny+.16]],pale,.72,16,nx)
     loaf([[len*.78,.54,.54,ny+.16],[len*.91,.46,.46,ny+.16]],0x373940,1.18,18,nx)
     loaf([[len*.905,.44,.44,ny+.16],[len*.92,.03,.03,ny+.16]],0xff8438,-1.65,16,nx)
    }
   }
  }
  if(prop){
   for(const ang of [0,PI/3,2*PI/3]){
    const dx=cos(ang)*1.92,dy=sin(ang)*1.92
    rod([-dx,-dy,-len*1.01],[dx,dy,-len*1.01],.095,0x222830,.52,6)
   }
  }
  // Cockpit pilot helmet + glass canopy LAST so WebGL alpha blending reveals interior
  loaf([[-len*.41,.17,.17,.68],[-len*.33,.19,.2,.72],[-len*.26,.12,.12,.68]],0xd8e0e4,.82,10)
  loaf([[-len*.63,.06,.06,.38],[-len*.47,.45,.56,.77],[-len*.28,.48,.58,.81],[-len*.08,.36,.36,.71],[len*.09,.06,.06,.58]],0x1e3c52,2.38,18)
 }))
 // High-detail aerodynamic missile in flight ('round')
 group('round',()=>{
  missileBody(0,0,0,3.65,.142,0xe8eef2,0x495663,0x1d3f54)
  loaf([[1.78,.11,.11,0],[1.86,.02,.02,0]],0xffaa38,-2.1,12)
 })
 // Cosmetic class markings and silhouette pieces share the base flight mesh.
 for(const [key,tone,z,span] of [['short',0xf57a32,-1.02,.52],['radar',0x407598,-.68,.32],
  ['surface',0x697348,-.98,.37],['ground',0x495347,-.88,.46],['sea',0x256e7d,-.96,.88]]){
  group('trim-'+key,()=>{
   const at=(k,d)=>[.149*cos(k*PI/4),.149*sin(k*PI/4),d]
   for(let k=0;k<8;k++)quad(at(k,z),at(k+1,z),at(k+1,z+.28),at(k,z+.28),tone,.54)
   for(const side of [-1,1]){
    const f=key==='short'?-1.1:-.29
    quad([side*.12,0,f],[side*span,0,f+.19],[side*span,0,f+.38],[side*.12,0,f+.5],tone,.68)
   }
  })
 }
 // Underwing weapon pylons & ordnance racks for all player aircraft ('rack0'..'rack6')
 for(let craft=0;craft<7;craft++)group('rack'+craft,()=>{
  if(craft===1){
   // AH-64 Apache: M261 19-tube Hydra-70 rocket pods (inboard) + quad AGM-114 Hellfire rails (outboard)
   for(const a of [-1,1]){
    box(a*1.45,-.36,.52,.11,.24,.88,olive,.48)
    loaf([[-.58,.215,.215,-.56],[.98,.215,.215,-.56],[1.22,.16,.16,-.56]],0x4e5742,.54,16,a*1.45)
    loaf([[-.61,.195,.195,-.56],[-.57,.215,.215,-.56]],0x232924,.35,16,a*1.45)
    for(let k=0;k<6;k++){
     const ang=k*PI/3
     rod([a*1.45+.11*cos(ang),-.56+.11*sin(ang),-.63],[a*1.45+.11*cos(ang),-.56+.11*sin(ang),-.58],.032,0xc68a32,.75,6)
    }
    box(a*2.04,-.38,.48,.11,.24,.82,olive,.48)
    box(a*2.04,-.52,.48,.46,.07,.86,steel,.62)
    for(const dx of [-.18,.18])for(const y of [-.47,-.73]){
     missileBody(a*2.04+dx,y,.42,1.72,.088,0x373f33,0x272d28,0x8f6b29)
    }
   }
  }else if(craft===3){
   // AC-130J Ghostrider: underwing BRU-61 GBU-39/AGM-176 racks & AGM-114 Hellfire pylons
   for(const a of [-1,1]){
    box(a*3.38,.36,-.18,.16,.44,1.35,0x9ea5aa,.56)
    for(const dx of [-.19,.19])missileBody(a*3.38+dx,.06,-.12,1.82,.095,0x3f474d,steel,0x9e7731)
    box(a*5.55,.28,.02,.15,.42,1.25,0x9ea5aa,.56)
    loaf([[-1.12,.14,.14,-.02],[.96,.14,.14,-.02],[1.22,.05,.05,-.02]],0x6e7880,.55,14,a*5.55)
   }
  }else{
   // Fighter jets (F-16V, F-35A external beast-mode, IDF, Su-27, J-11B): aerodynamic pylons + AAMs & AGMs/JDAMs
   const spanIn=craft>=5?2.68:craft===2?2.38:2.28,spanOut=craft>=5?4.18:craft===2?3.68:3.48
   const bodyC=craft>=5?0xf0f4f7:0xdde5eb,finC=craft>=5?0x586673:0x3f4b57
   for(const a of [-1,1]){
    // Inboard heavy pylon (AGM / JDAM / heavy BVR missile) — tail=true takes [y, z1, z2, x, t]
    foil([[.04,.42,2.72,a*spanIn,.075],[-.36,.64,2.58,a*spanIn,.065]],0x6d7985,.58,true)
    box(a*spanIn,-.35,1.62,.14,.14,1.68,steel,.66)
    if(craft===2||craft===4||craft===6){
     // Guided bomb / JDAM / Wan Chien dispenser
     loaf([[-.38,.02,.02,-.56],[.18,.21,.21,-.56],[2.42,.21,.21,-.56],[3.04,.06,.06,-.56]],0x556058,.52,16,a*spanIn)
     loaf([[1.08,.222,.222,-.56],[1.84,.222,.222,-.56]],0x7a848c,.64,16,a*spanIn)
     for(let k=0;k<4;k++){
      const ang=PI*.25+k*PI*.5
      quad([a*spanIn+.19*cos(ang),-.56+.19*sin(ang),2.55],[a*spanIn+.44*cos(ang),-.56+.44*sin(ang),2.78],
           [a*spanIn+.44*cos(ang),-.56+.44*sin(ang),3.02],[a*spanIn+.12*cos(ang),-.56+.12*sin(ang),3.02],steel,.68)
     }
    }else{
     missileBody(a*spanIn,-.55,1.62,3.48,.138,bodyC,finC)
    }
    // Outboard BVR / WVR missile pylon — tail=true takes [y, z1, z2, x, t]
    foil([[.02,.78,2.75,a*spanOut,.065],[-.33,.96,2.62,a*spanOut,.055]],0x6d7985,.58,true)
    box(a*spanOut,-.33,1.76,.11,.12,1.52,steel,.66)
    missileBody(a*spanOut,-.49,1.74,3.12,.112,bodyC,finC)
   }
  }
 })
}
