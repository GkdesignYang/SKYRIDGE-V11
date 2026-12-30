import {heritageSites} from './beijing-heritage.js'
import {expandBeijing} from './beijing-expansion.js'
import {carriageways} from './beijing-roads.js'

// Beijing, local east/south metres. See BEIJING.md for the projection and data limits.
export function buildBeijing({beginBldg,endBldg,gAt,box,rotBox,prism,beam,dome,palaceRoof,taperedBox,loftRings,chamferBox,quad,tri,beacon,modernSkyscraper}){
 const {sin:S,cos:C,PI,abs,hypot}=Math
 const glass=.737,stone=.38,metal=.86,brick=.437,gold=0xd98834,verm=0xad3925,ivory=0xdbd5c6
 const axis=-.041
 function site(x,z,w,d,h,make,a=0){
  const y=gAt(x,z)
  beginBldg(x,z,w*.5,d*.5,a,y,y+h,300,false)
  make(x,y,z)
  endBldg()
 }
 // CITIC Tower. A concave profile, rounded square plan and flared lantern.
 site(31620,27674,80,80,528,(x,y,z)=>{
  // KPF profile: 78 m base, 54 m waist and a 69 m flared crown.
  const levels=[[0,39],[22,37.6],[85,34],[150,30.8],[210,28.4],[270,27.2],[310,27],[360,27.45],[415,28.9],[463,31],[496,32.8],[516,33.85],[528,34.5]]
  const ring=([h,r])=>Array.from({length:48},(_,i)=>{
   // Resample the rounded square by side so the corner ribs don't bunch together.
   const a=i*PI/24,scale=r/(abs(C(a))**6+abs(S(a))**6)**(1/6)
   const crest=h===528?2.3*(1+C(a*4)):0
   return [x+C(a)*scale,y+h-crest,z+S(a)*scale]
  })
  const rings=levels.map(ring)
  loftRings(rings.slice(0,-1),0x9bbecb,glass,true,0x718897)
  loftRings(rings.slice(-2),0xbed9e6,glass,false)
  const lip=rings.at(-1),inner=ring([524,30]),well=ring([516,29])
  loftRings([lip,inner,well],0xe0e6ea,metal,false)
  for(const h of [94,207,318,426,490]){
   const i=levels.findIndex(k=>k[0]>h),[lo,L]=levels[i-1],[hi,H]=levels[i]
   const r=L+(H-L)*(h-lo)/(hi-lo)
   loftRings([ring([h,r+.48]),ring([h+3.5,r+.55])],0x465e68,.54,false)
   loftRings([ring([h+3.5,r+.56]),ring([h+4.2,r+.52])],0xdce1da,metal,false)
  }
  for(let j=0;j<48;j++){
   const next=(j+1)%48
   for(let i=1;i<rings.length;i++){
    beam(rings[i-1][j],rings[i][j],i>10?.49:.25,0xcadce2,metal)
    if(i%2===0||i===11)beam(rings[i][j],rings[i][next],i===12?.82:.32,0xcfdee3,metal)
   }
   beam(inner[j],inner[next],.5,ivory,metal)
  }
  chamferBox(x,y-5,z,81,80,28,8,0,0x78939e,glass)
  for(let i=0;i<4;i++){
   const a=PI*i/2
   rotBox(x+40*C(a),y+9,z+40*S(a),9,1,32,a,0xdce2df,metal)
   for(const j of [-1,1])beam([x+39*C(a)-17*j*S(a),y,z+39*S(a)+17*j*C(a)],[x+37*C(a)-28*j*S(a),y+24,z+37*S(a)+28*j*C(a)],.8,ivory,metal)
  }
  for(const u of [-23,23])beacon(x+u,y+528,z,1.5)
 })
 // CCTV: two inclined prisms joined by a cantilever, with a diagonal shell.
 site(31435,27454,159,145,234,(x,y,z)=>{
  const pt=(u,h,v)=>[x+u*.96-v*.28,y+h,z+v*.96+u*.28]
  rotBox(x,y-5,z,137,17,122,.28,0x849298,glass)
  function shell(a,b,w,d,col){
   const ring=([u,h,v])=>[[-w,-d],[w,-d],[w,d],[-w,d]].map(([dx,dz])=>pt(u+dx,h,v+dz))
   const A=ring(a),B=ring(b)
   loftRings([A,B],col,glass,true,0xafbec2)
   if(a[1]>100){
    quad(...A,0x475961,metal)
    for(let i=0;i<4;i++)beam(A[i],A[(i+1)%4],1.12,0xbac6cd,metal)
    for(let i=0;i<2;i++)beam(A[i],A[i+2],.88,0xadbbc1,metal)
   }
   for(let side=0;side<4;side++){
    const t=(side+1)%4
    const row=(i,f)=>A[i].map((q,j)=>q+(B[i][j]-q)*f)
    beam(A[side],B[side],.85,0x475966,metal)
    const n=Math.ceil((b[1]-a[1])/22)
    for(let k=1;k<n;k++)beam(row(side,k/n),row(t,k/n),.46,0x87a4ac,metal)
    for(let k=0;k<n;k++){
     beam(row(side,k/n),row(t,(k+1)/n),.92,0x43576a,metal)
     beam(row(t,k/n),row(side,(k+1)/n),.92,0x43576a,metal)
    }
   }
  }
  shell([-46,11,33],[-19,234,35],24,24,0x698699)
  shell([43,11,-41],[43,211,-14],24,26,0x758fa2)
  shell([18,188,35],[18,234,35],49,24,0x748c9e)
  shell([43,179,9],[43,211,9],24,48,0x7b97a8)
 })
 for(const [x,z,w,h] of [[30951,27667,55,330],[31140,27672,53,296]]){
  site(x,z,w,w,h,(x,y,z)=>{
   // Separate the recessed office bands and the louvred crowns of IIIA and IIIB.
   const east=h<300,a=-.03,edge=east?0x94aebb:0xbed0d7
   const pt=(u,v,H)=>[x+u*C(a)-v*S(a),y+H,z+u*S(a)+v*C(a)]
   const floors=east?[-5,23,101,182,246,276,h]:[-5,19,112,193,256,305,h]
   for(let i=0;i<6;i++){
    const width=w*(east?[1,.99,.97,.95,.9,.78]:[1,.98,.97,.95,.91,.84])[i]
    const r=width/2,lo=floors[i],hi=floors[i+1]
    chamferBox(x,y+lo,z,width,width,hi-lo,4,a,i===5?0x627987:east?0x8eb7c6:0x728ba2,glass,0x8b979d)
    chamferBox(x,y+hi-2,z,width+.6,width+.6,2,4,a,edge,metal)
    for(const side of [-1,1])for(let j=-4;j<=4;j++){
     const u=j*(r-4)/4
     if(i<5&&j%2&&!east)continue
     for(const [dx,dz] of [[side*r,u],[u,side*r]])beam(pt(dx,dz,lo),pt(dx,dz,hi),i===5?.58:abs(j)===4?.72:.3,edge,metal)
    }
    if(i===5)for(let H=lo+3;H<hi-2;H+=3.6)
     for(const side of [-1,1]){
      beam(pt(-r+4,r*side,H),pt(r-4,r*side,H),.51,ivory,metal)
      beam(pt(r*side,-r+4,H),pt(r*side,r-4,H),.51,ivory,metal)
     }
   }
   beacon(x,y+h,z,1.5)
  })
 }

 // Broad footprints are podiums. Fit the upper volumes inside their outlines.
 site(31387,27193,172,64,159,(x,y,z)=>{
  const a=.145
  const pt=(u,v,h)=>[x+C(a)*u-S(a)*v,y+h,z+S(a)*u+C(a)*v]
  const profile=[[-84,25],[-70,42],[-39,48],[-31,139],[6,159],[34,151],[42,61],[78,28]]
  for(let i=1;i<profile.length;i++){
   const [u,h]=profile[i-1],[v,k]=profile[i]
   quad(pt(u,-21,h),pt(u,21,h),pt(v,21,k),pt(v,-21,k),0xb5b8b6,metal)
   for(const side of [-21,21]){
    quad(pt(u,side,24),pt(v,side,24),pt(v,side,k),pt(u,side,h),i===3||i===6?0x888e92:0x839eae,glass)
    beam(pt(u,side,h),pt(v,side,k),1.1,0xdfddd4,metal)
   }
   for(let j=-20;j<=20;j+=4)beam(pt(u,j,h),pt(v,j,k),.32,0xe1dfd6,metal)
  }
  for(const v of [-21,21])for(let j=-25;j<=31;j+=4)
   beam(pt(j,v,45),pt(j,v,139),.49,0xd6d3c9,metal)
 },.145)
 for(const [x,z,w,d,h] of [[31610,27744,76,52,176],[31791,28073,90,59,155]]){
  site(x,z,w,d,h,(x,y,z)=>{
   chamferBox(x,y+22,z,w,d,h-33,5,0,0x7b9eb0,glass,0xaebfc2)
   chamferBox(x,y+h-11,z,w-9,d-8,11,5,0,0x91adba,glass,0xbec4c4)
   for(const k of [-1,1]){
    for(let i=-3;i<=3;i++)rotBox(x+i*(w-12)/6,y+26,z+k*d/2,.84,h-37,.9,0,ivory,metal)
    for(let i=-2;i<=2;i++)rotBox(x+k*w/2,y+26,z+i*(d-12)/4,.84,h-37,.9,0,ivory,metal)
   }
  })
 }

 // Historic central axis, ceremonial gates, white terraces and tiled double eaves.
 function hall(x,z,w,d,h,base=4,a=axis,tiles=gold){
  site(x,z,w*1.16,d*1.3,h,(x,y,z)=>{
   const b=h-base
   const p=(u,v,H)=>[x+C(a)*u-S(a)*v,y+H,z+S(a)*u+C(a)*v]
   // A recessed screen behind the colonnade, with painted beams below the tiled eaves.
   const count=w>60?11:w>35?9:5
   for(const side of [-1,1]){
    for(let j=0;j<count;j++){
     const u=w*.816*((j+.5)/count-.5),bay=.816*w/count
     rotBox(...p(u,side*d*.403,base+.15),bay*.90,b*.334,.32,a,0x61281e,stone)
     rotBox(...p(u,side*(d*.403+.20),base+b*.157),bay*.83,b*.129,.13,a,0x2d2923,stone)
     for(let k=-1;k<=1;k++)rotBox(...p(u+k*bay*.217,side*(d*.403+.29),base+.18),.115,b*.281,.11,a,0xb9492a,stone)
    }
    for(const [H,col] of [[.321,0x1c423c],[.355,0x78512c],[.382,0x163634]]){
     rotBox(...p(0,side*d*.456,base+b*H),w*.96,b*.034,d*.10,a,col,stone)
    }
    if(base>=10){
     const bays=w>64?5:w>=42?3:1
     for(let k=0;k<bays;k++){
      const u=(k-(bays-1)/2)*w*.148,r=k===(bays-1)/2?2.45:1.9
      const v=side*d*.65
      rotBox(...p(u,v,0),2*r,base*.40,.14,a,0x301e1a,stone)
      for(let l=0;l<12;l++){
       const arc=t=>p(u+r*C(t),v,base*.4+r*S(t))
       tri(p(u,v,base*.4),arc(l*PI/12),arc((l+1)*PI/12),0x301e1a,stone)
      }
     }
    }
   }
   const terrace=abs(x-25717)<6&&abs(z-27120)<76
   if(terrace)rotBox(x,y+5.1,z,w*1.06,base-5.1,d*1.08,a,ivory,stone)
   else for(let i=0;i<3;i++)rotBox(x,y-4+i*base/3,z,w*(1.15-i*.04),4+base/3,d*(1.29-i*.075),a,base>9?0x983e30:ivory,stone,ivory)
   rotBox(x,y+base,z,w*.83,b*.51,d*.8,a,verm,stone)
   for(const side of [-1,1])for(let i=-5;i<=5;i++){
    const u=i*w*.089,v=side*d*.45
    prism(x+C(a)*u-S(a)*v,y+base,z+S(a)*u+C(a)*v,.59,.54,b*.47,7,0xc03a21,stone)
   }
   function roof(level,W,D,H){
    const p=(u,v,h)=>[x+C(a)*u-S(a)*v,y+level+h,z+S(a)*u+C(a)*v]
    const span=Math.max(W*.12,(W-D)*.5)
    const profile=(t,f,side)=>{
     const w=W*.57*(1-t)+span*t,d=D*.57*(1-t)+.35*t
     const h=H*(.4*t+.6*t*t+.17*(1-t)*f**6)
     return side%2?p(side===1?w:-w,side===1?d*f:-d*f,h):p(side===0?w*f:-w*f,side===0?-d:d,h)
    }
    const rings=[0,.28,.62,1].map(t=>Array.from({length:40},(_,i)=>profile(t,(i%10)*.2-1,Math.floor(i/10))))
    loftRings(rings,tiles,.351,true,0xf4b257)
    const edge=rings[0]
    for(let j=0;j<40;j++){
     const A=edge[j],B=edge[(j+1)%40]
     const bottom=([u,v,w])=>[u,v-.45,w]
     quad(A,B,bottom(B),bottom(A),0x673322,stone)
     const inside=([u,v,w])=>[x+(u-x)*.63,v-.65,z+(w-z)*.63]
     quad(bottom(A),bottom(B),inside(B),inside(A),0x523122,stone)
    }
    for(let j=0;j<40;j++){
     beam(rings[0][j],rings[0][(j+1)%40],.26,0xf2bf63,metal)
     if(j%10===0)for(let k=1;k<4;k++)beam(rings[k-1][j],rings[k][j],.35,0xfbd071,metal)
    }
    rotBox(x,y+level+H-.25,z,span*2+.9,.8,1.1,a,0xf7bf53,metal)
    for(const sign of [-1,1]){
     for(let j=1;j<=5;j++){
      const t=j/7,A=profile(.28*t,sign,0)
      prism(...A,.22,.095,.48+j*.047,5,0xd99741,.351)
     }
     beam(p(sign*span,0,H),p(sign*(span+.72),0,H+1.2),.49,0xf3b843,metal)
     for(let j=-4;j<=4;j++){
      const col=p(j*W*.09,sign*D*.45,-.9)
      rotBox(...col,W*.055,1,D*.13,a,0x246458,stone)
     }
    }
   }
   roof(base+b*.4,w,d,b*.27)
   rotBox(x,y+base+b*.51,z,w*.76,b*.19,d*.66,a,0x286463,stone)
   roof(base+b*.655,w*.89,d*.86,b*.345)
   for(const side of [-1,1]){
    const step=base>9||terrace?0:8
    for(let j=1;j<=step;j++){
     const v=side*(d*.63+j*.75)
     rotBox(x-S(a)*v,y-1,z+C(a)*v,w*.31,1+base*(9-j)/8,1,a,ivory)
    }
   }
  },a)
 }
 // Tiananmen, Duanmen and the five central Jinshui crossings.
 hall(25757,28141,74,30,34,12)
 hall(25750,27951,69,30,31,12)
 for(const side of [-1,1]){
  const x=25757+side*129,z=28141-side*5.3
  site(x,z,174,19,10,(x,y,z)=>{
   rotBox(x,y-5,z,174,15,18,axis,0xa63c2a,stone)
   rotBox(x,y+10,z,174,.9,18.7,axis,0xd5b284,stone)
  },axis)
  const hx=25757+side*43
  site(hx,28163,4,4,10,(x,y,z)=>{
   prism(x,y,z,.95,.65,9,10,ivory,stone)
   rotBox(x,y+7,z,4,.6,1,axis,ivory)
   prism(x,y+9,z,1.2,.2,1.4,8,ivory,stone)
  })
 }
 for(let i=-2;i<=2;i++){
  const x=25760+i*16,z=28201-i*.66,w=i===0?9:6
  site(x,z,w,29,3,(x,y,z)=>{
   rotBox(x,y-2,z,w,3.2,29,axis,ivory)
   for(const t of [-1,1])rotBox(x+t*(w/2-.3),y+1.2,z,.5,1,29,axis,ivory)
  },axis)
 }
 hall(25629,24579,44,29,46,14,axis,0x666963)
 hall(25620,24394,32,31,47,15,axis,0x65686b)
 hall(25735,27574,76,30,37,13)
 for(let side of [-1,1]){
  const x=25735+side*81
  site(x,27610,25,105,20.2,(x,y,z)=>{
   rotBox(x,y-4,z,25,17,105,axis,verm,stone,ivory)
   rotBox(x,y+13,z,12,4.3,93,axis,0x6c2922,stone)
   for(let k=-10;k<=10;k++){
    const v=k*4.15
    for(const s of [-1,1])prism(x+v*.041+s*6.6,y+13,z+v,.28,.28,4.35,6,verm,stone)
   }
   taperedBox(x,y+17,z,16,93,1.1,85,3.2,axis,gold,.351)
  })
  hall(x,27650,25,20,26,13)
  hall(x-3,27576,26,21,28,13)
 }
 hall(25719,27186,65,37,35,8)
 site(25718,27130,87,201,8,(x,y,z)=>{
  const at=(a,h,b)=>[x+C(axis)*a-S(axis)*b,y+h,z+S(axis)*a+C(axis)*b]
  for(let i=0;i<3;i++){
   const w=87-6*i,d=194-6*i,h=2+i*2
   // Three connected platforms with a narrow waist at Zhonghe Hall.
   const wing=(v,W,D)=>rotBox(...at(0,2*i-3,v),W,5,D,axis,ivory,stone)
   wing(0,39-3*i,d)
   wing(55,w+13,74-i*5)
   wing(-16,57-5*i,42-i*3)
   wing(-67,w,59-i*4)
   for(const [v,W,D] of [[55,w+13,74-i*5],[-16,57-5*i,42-i*3],[-67,w,59-i*4]]){
    for(const side of [-1,1]){
     const edge=side*(W/2-.32)
     for(let j=-4;j<=4;j++){
      const t=j*D/9
      if(Math.abs(t)<5)continue
      rotBox(...at(edge,h,v+t),.48,1.13,.48,axis,ivory)
      rotBox(...at(edge,h+.73,v+t),.34,.26,D/9,axis,ivory)
     }
     for(const k of [-1,1]){
      rotBox(...at(k*(W*.25+5),h+.54,v+side*(D/2-.24)),W*.5-10,.36,.44,axis,ivory)
     }
    }
   }
  }
  for(let i=0;i<18;i++){
   const v=102-i*.82
   for(const u of [-13,0,13])rotBox(...at(u,-1,v),9,1.2+i*.34,1,axis,0xdcd9cd)
  }
 })
 hall(25717,27114,24,24,25,7)
 hall(25714,27062,57,34,29,7)
 hall(25706,26841,49,25,24,4)
 hall(25775,29043,44,27,42,13)
 hall(25792,29177,58,22,38,12,axis,0x667777)
 for(let side of [-1,1])for(let k of [-1,1])hall(25717+side*354+k*20,27100+k*475-side*14,20,19,27,9)
 // Square, monumental halls and their colonnades.
 for(const [x,z,w,d,side] of [[25365,28516,185,330,1],[26114,28533,142,294,-1]]){
  site(x,z,w,d,42,(x,y,z)=>{
   rotBox(x,y-9,z,w,38,d,axis,0xd6c8ac,brick,0xbfb8a4)
   rotBox(x,y+29,z,w*.7,13,d*.52,axis,0xcdc3ae,stone,0x94978f)
   for(const s of [-1,1])rotBox(x,y+29,z+s*d*.4,w*.96,5,d*.19,axis,0xe4d9c1,stone)
   const px=x+side*w*.5
   for(let i=-10;i<=10;i++)prism(px+1.6*side+ i*.3,y,z+i*7,1.36,1.3,27,8,ivory,stone)
   rotBox(px,y+27,z,18,4,154,axis,ivory,stone)
  },axis)
 }
 site(25769,28554,50,52,38,(x,y,z)=>{
  for(let k=0;k<4;k++)rotBox(x,y-3+k*1.5,z,50-k*8,5,48-k*7,axis,ivory)
  taperedBox(x,y+6,z,12,9,8,6,30,axis,0xd4cec3,stone)
  rotBox(x,y+36,z,10,2,8,axis,ivory)
 })
 site(25774,28754,106,98,34,(x,y,z)=>{
  rotBox(x,y-6,z,106,14,98,axis,ivory)
  rotBox(x,y+8,z,79,21,72,axis,0xbeb7aa)
  for(let i=-5;i<=5;i++)for(let s of [-1,1])prism(x+i*8,y+8,z+41*s,1.25,1.25,20,8,ivory,stone)
  rotBox(x,y+28,z,98,6,90,axis,0xdccbb0,stone,0xb59648)
 })
 // National Centre for the Performing Arts.
 site(25102,28580,213,144,47,(x,y,z)=>{
  // A single ellipsoid avoids z-fighting between titanium and glass shells.
  const pt=(j,k)=>{
   const t=j*PI/40,a=k*PI/48
   return [x+106*C(t)*C(a),y-2+49*S(t),z+72*C(t)*S(a)]
  }
  for(let j=0;j<20;j++)for(let k=0;k<96;k++){
   const a=pt(j,k),b=pt(j,k+1),c=pt(j+1,k+1),d=pt(j+1,k)
   const window=Math.abs((k%48)+.5-24)<6+5*(j/20)**2
   if(j===19)tri(a,d,b,window?0x7da4b4:0xb0bcc3,metal)
   else quad(a,d,c,b,window?0x7199a7:0xb0bcc3,metal)
   if(j%2===0)beam(a,b,.13,0x798a95,metal)
   if(window||k%4===0)beam(a,d,window?.21:.12,window?0xc7d6de:0x8e9fa7,metal)
  }
 })
 // Temple of Heaven and the circular mound.
 site(27063,30923,94,94,38,(x,y,z)=>{
  // Paved court and paths between the existing side halls.
  prism(x,y-2,z,65,65,2.35,64,0xb7afa1,stone)
  rotBox(x+4,y-2,z+67,111,2.45,75,axis,0xbab3a5,stone)
  for(const side of [-1,1]){
   rotBox(x+4+side*6,y+.46,z+77,.7,.09,63,axis,ivory)
   rotBox(x+side*51,y+.37,z+1,19,.15,7,axis,ivory)
  }
  for(let i=0;i<3;i++)prism(x,y-3+i*2,z,45-i*6,45-i*6,5,48,ivory,stone)
  prism(x,y+6,z,12.7,12.7,9,48,0x732c20,stone)
  for(let i=0;i<24;i++){
   const a=(i+.5)*PI/12
   rotBox(x+12.76*C(a),y+6.6,z+12.76*S(a),.22,6.85,2.72,a,0x352421,stone)
   for(const t of [-.78,0,.78])rotBox(x+12.90*C(a)-t*S(a),y+6.6,z+12.90*S(a)+t*C(a),.17,6.9,.12,a,verm,stone)
  }
  for(let i=0;i<24;i++)prism(x+14*C(i*PI/12),y+6,z+14*S(i*PI/12),.48,.48,9,6,verm,stone)
  for(let i=0;i<3;i++){
   const h=y+14+i*7,r=18-i*3.3,neck=i===2?.72:r-6.2,rise=i===2?7.25:5.15
   if(i<2)prism(x,h+rise-.25,z,neck,neck-.22,7.4-rise,64,0x23423e,stone)
   for(const [off,dr,H,col] of [[-1.14,-2.8,.62,0x22423f],[-.55,-1.38,.34,0x172e38],[-.21,0,.21,0x986433]]){
    prism(x,h+off,z,r+dr,r+dr,H,64,col,stone)
   }
   const ring=t=>Array.from({length:96},(_,j)=>{
    const a=j*PI/48,R=r-(r-neck)*t
    return [x+C(a)*R,h+rise*(.38*t+.62*t*t),z+S(a)*R]
   })
   const levels=[0,.22,.49,.73,1].map(ring)
   loftRings(levels,0x2a455b,.351,true,0x263d50)
   for(let j=0;j<96;j+=2){
    for(let k=1;k<5;k++)beam(levels[k-1][j],levels[k][j],.063,0x53677b,.351)
   }
  }
  for(let k=0;k<3;k++){
   const r=44-k*6,h=y+2+k*2
   for(let j=0;j<96;j++){
    const a=j*PI/48,b=a+PI/48
    if(j%12<1||j%12>10)continue
    prism(x+r*C(a),h,z+r*S(a),.29,.23,1.55,5,ivory,stone)
    beam([x+r*C(a),h+1.2,z+r*S(a)],[x+r*C(b),h+1.2,z+r*S(b)],.2,ivory)
   }
   for(let j=0;j<8;j++){
    const a=PI*j/4
    for(let i=0;i<6;i++)rotBox(x+(r+2-i)*C(a),h-2,z+(r+2-i)*S(a),1.2,.34*(i+1),5,a,ivory)
   }
  }
  prism(x,y+35,z,1.2,1.2,.6,24,0xcb8726,metal)
  dome(x,y+35.6,z,1.12,1.12,1.4,16,6,0xe7b446,metal)
  prism(x,y+35,z,1.5,.15,3,12,gold,metal)
 })
 // Match the orientation of the four halls around the prayer terrace.
 for(const [x,z,w,d,a,eave,rise] of [
  [27120.73,30991,48.2,16.47,1.55,8.4,4.35],[27016,30995.34,48.9,15.92,1.55,8.4,4.21],
  [27069.36,31027,41.44,19.11,3.09,8.4,5.05],[27062.8,30845.51,35.34,14.87,3.11,7.9,3.93]
 ]){
  site(x,z,w,d,eave+rise+.45,(x,y,z)=>{
   const pt=(u,h,v)=>[x+C(a)*u-S(a)*v,y+h,z+S(a)*u+C(a)*v]
   rotBox(x,y-.9,z,w+2,2.2,d+2,a,0xcac3b5)
   rotBox(x,y+eave+rise-.15,z,w*.66,.53,.78,a,0x567896,metal)
   for(const side of [-1,1]){
    const v=side*d*.52
    rotBox(...pt(0,eave-1.14,v),w,.95,.8,a,0x21534d,stone)
    rotBox(...pt(0,eave-.17,v),w+.3,.33,1.3,a,0x426587,stone)
    for(let j=-5;j<=5;j++){
     const u=w*j/12
     rotBox(...pt(u,1.4,v),w/15,5.8,.55,a,0x572b21,stone)
     rotBox(...pt(u,4.4,v+side*.31),w/18,2.34,.1,a,0x385457,stone)
     prism(...pt(u-w/24,1.23,v+side*.56),.27,.25,6.26,6,verm,stone)
    }
    for(const k of [-1,1]){
     beam(pt(k*w*.5,eave,v),pt(k*w*.32,eave+rise,.045*d*side),.28,0x6180a2,metal)
    }
   }
  },a)
 }
 heritageSites({site,rotBox,prism,beam,quad,tri,loftRings,gAt,axis,ivory,stone,metal,verm,gold})
 // White Dagoba, Jingshan pavilions, Summer Palace tower.
 site(25059,26507,26,26,36,(x,y,z)=>{
  prism(x,y-4,z,13,10,13,12,ivory,stone)
  prism(x,y+9,z,8,10,10,22,0xf3efe3,stone)
  dome(x,y+19,z,10,10,6,22,6,0xf4f1e9,stone)
  prism(x,y+25,z,3,1.6,9,16,ivory,stone)
  prism(x,y+34,z,3,.1,3,16,gold,metal)
 })
 for(let i=-2;i<=2;i++)hall(25689+i*92,26335+abs(i)*22,18,17,i===0?21:15,3,axis,i===0?gold:0x46816d)
 site(15292,18244,38,38,53,(x,y,z)=>{
  prism(x,y-12,z,20,17,24,8,0x9c4432,stone)
  for(let i=0;i<4;i++){
   prism(x,y+12+i*9,z,12,12,8,8,verm,stone)
   prism(x,y+19+i*9,z,16,8,3,8,0xc58835,.35)
  }
 })
 // National Stadium. Open saddle roof, seating ring and interlaced trusses.
 site(25660,18832,296,332,69,(x,y,z)=>{
  const point=(a,r,h)=>[x+r*146*C(a),y+h*(56+12*C(2*a)),z+r*165*S(a)]
  const ring=(r,h)=>Array.from({length:64},(_,j)=>point(j*PI/32,r,h))
  loftRings([ring(.87,-.1),ring(.93,.72),ring(.63,.67),ring(.49,.11)],0x974135,stone,false)
  loftRings([ring(.99,.96),ring(.6,.96)],0xc6c9c8,metal,false)
  prism(x,y+.5,z,45,45,1,32,0x568454,stone,0,0,1,1.5)
  // Athletics oval and terraced seating around the open field.
  const oval=(r,h)=>Array.from({length:64},(_,i)=>{
   const a=i*PI/32
   return [x+r*C(a),y+h,z+r*S(a)+(i<32?35:-35)]
  })
  loftRings([oval(46,2),oval(36,2)],0xae5744,stone,false)
  loftRings([oval(36,1.9)],0x609350,stone,true,0x51864b)
  for(let j=1;j<6;j++)loftRings([oval(36+j*1.75,2.05),oval(36.17+j*1.75,2.05)],ivory,stone,false)
  for(let j=0;j<3;j++){
   const r=.49+.044*j,h=.105+j*.17
   loftRings([ring(r,h),ring(r+.039,h+.135),ring(r+.045,h+.136)],0xc0624c,stone,false)
  }
  for(let j=0;j<60;j++){
   const a=j*PI/30
   for(const dir of [-1,1]){
    const t=a+dir*(.17+.068*S(j*4.5))
    beam(point(a,.91,-.1),point(t,1,1),j%3?1.45:2.15,0xd8d9d4,metal)
    beam(point(t,1,1),point(a+dir*.47,.594,1),1.15,0xe6e7e4,metal)
    beam(point(a,.94,.28),point(a+dir*.39,1,.9),.97,0xe7e8e5,metal)
    beam(point(t,1,.62),point(a,.956,.29),.68,0xb7bab9,metal)
   }
   for(const r of [.598,1])beam(point(a,r,1),point(a+PI/30,r,1),1.4,0xd1d3d2,metal)
  }
 })
 site(25155,18777,178,178,31,(x,y,z)=>{
  rotBox(x,y-6,z,178,37,178,axis,0x6cb5db,glass,0x88c9ed)
  // Convex ETFE cushions share irregular seams on each facade.
  for(let face=0;face<4;face++){
   const a=axis+face*PI/2
   const at=(u,h,v)=>[x+u*C(a)-v*S(a),y+h,z+u*S(a)+v*C(a)]
   const node=(i,j)=>at(-89+i*178/18+(i===0||i===18?0:2*S(91*i+j*31)),j*7.75+(j===0||j===4?0:1.45*C(i*24+j)),89.24)
   for(let i=0;i<18;i++)for(let j=0;j<4;j++){
    const rim=[node(i,j),node(i+1,j),node(i+1,j+1),node(i,j+1)]
    const mid=at(-89+(i+.5)*178/18,(j+.5)*7.75,90.5)
    for(let k=0;k<4;k++){
     const p=rim[k],q=rim[(k+1)%4]
     tri(p,q,mid,[0x70bbd6,0x96c9df,0x5396c0][(i+2*j)%3],metal)
     if(k<2)beam(p,q,.16,0xc9ebef,metal)
    }
   }
  }
  for(let i=-8;i<=8;i++)for(let j=-8;j<=8;j++){
   const u=i*10.1+S(j*4+i)*.8,v=j*10.1+C(i*5+j)*.8
   dome(x+u*C(axis)-v*S(axis),y+30.8,z+u*S(axis)+v*C(axis),5.6,5.5,1.25,6,2,(i+j)%3?0x89c9eb:0x61aed8,metal)
  }
 })
 // West of the core. Central Radio and Television Tower.
 site(18024,26945,84,84,405,(x,y,z)=>{
  prism(x,y-7,z,41,33,19,36,0xc6bdac,stone)
  prism(x,y+12,z,22,9,174,32,0xd6d4cb,stone)
  prism(x,y+186,z,9,21,24,32,0xb7b6b4,metal)
  for(let i=0;i<4;i++){
   prism(x,y+210+i*7,z,21-i,21-i,5,32,0x65889d,glass)
   prism(x,y+215+i*7,z,23-i,23-i,2,32,0xe2dfd2,metal)
  }
  prism(x,y+238,z,20,7,9,32,0xcf7842,metal)
  prism(x,y+247,z,7,4,26,16,0xe0e0d9,stone)
  for(let i=0;i<12;i++)prism(x,y+273+i*11,z,3.6-i*.27,3.33-i*.27,11,10,i%2?0xdd4032:0xe3e1d9,metal)
  beacon(x,y+405,z,2)
 })
 // Seventeen-Arch Bridge follows the mapped walking path across Kunming Lake.
 {
  const x=15513,z=18983,dx=124,dz=51,L=hypot(dx,dz),a=Math.atan2(dz,dx)
  const y=Math.max(gAt(x,z),gAt(x+dx,z+dz))
  const pt=(s,t,h)=>[x+C(a)*s-S(a)*t,y+h,z+S(a)*s+C(a)*t]
  const crown=s=>2.1+5.1*S(PI*s/L)
  beginBldg(x+dx/2,z+dz/2,L/2,4.5,a,y-1,y+9,400,false)
  let start=0
  const widths=Array.from({length:17},(_,j)=>1.9-abs(j-8)*.115)
  const total=widths.reduce((i,j)=>i+j,0)
  for(const ratio of widths){
   const span=L*ratio/total,stop=start+span
   const at=pt(start,0,-3)
   rotBox(...at,1.5,crown(start)+3,8,a,ivory)
   for(let k=0;k<6;k++){
    const s=start+span*k/6,e=start+span*(k+1)/6
    quad(pt(s,-4,crown(s)),pt(s,4,crown(s)),pt(e,4,crown(e)),pt(e,-4,crown(e)),ivory)
    for(const side of [-4,4]){
     beam(pt(s,side,crown(s)+.6),pt(e,side,crown(e)+.6),.25,ivory,stone)
     quad(pt(s,side,crown(s)),pt(e,side,crown(e)),pt(e,side,(crown(e)-.5)*S((k+1)*PI/6)),pt(s,side,(crown(s)-.5)*S(k*PI/6)),ivory)
    }
   }
   start=stop
  }
  endBldg()
 }
 hall(15283,18154,32,20,16,4,-.1)
 hall(15305,18336,42,20,19,5,-.1)
 hall(15504,18976,15,13,12,2,-.1)
 // Galaxy SOHO. Four offset, tapering volumes around a shared courtyard.
 site(28786,26804,202,218,68,(x,y,z)=>{
  const towers=[[-40,-51,49,44,14],[43,-43,44,48,13],[-46,39,43,48,12],[38,53,46,46,14]]
  const white=0xf2f0e6
  // Leave the courtyard open between the four podiums.
  rotBox(x,y-4,z,150,4.48,152,-.04,0xc7c6bc)
  for(const [u,v,rx,rz,n] of towers){
   const point=(h,r,j)=>{
    const t=j*PI/16,f=Math.max(0,h/(9+n*4.1))
    const scale=r*(1.09-.11*Math.min(1,f*3)-.25*f*f)
    const a=t+.09*S(t*2+f)
    const dx=rx*C(a)*scale,dz=rz*S(a)*scale
    return [x+u*(1+.09*f)+dx+.12*dz,y+h,z+v+dz-.08*dx]
   }
   const loop=(h,r)=>Array.from({length:32},(_,j)=>point(h,r,j))
   const top=9+4.1*n
   for(let i=-2;i<n;i++){
    const h=9+4.1*i
    loftRings([loop(i===-2?-4:h,.977),loop(h+3.23,.977)],0x6e91a2,glass,false)
    loftRings([loop(h+3.23,.977),loop(h+3.29,1.018),loop(h+4.06,1.018),loop(h+4.1,.977)],white,stone,false)
   }
   loftRings([loop(top,.977),loop(top,.58),loop(top-1.3,.56)],0xdadad4,stone,false)
   loftRings([loop(top-1.3,.56),loop(top+.45,.31),loop(top+1,.02)],0x799dac,metal,true)
   for(let j=0;j<32;j+=2){
    beam(point(top-1.27,.56,j),point(top+1,.02,j),.17,ivory,metal)
    beam(point(.5,.983,j),point(8.25,.98,j),.38,white,stone)
   }
  }
  for(const [a,b,h,bend] of [[0,1,17,9],[2,3,25,-10],[0,2,33,8],[1,3,21,-7],[1,3,42,9],[0,1,37,-6]]){
   const [u,v]=towers[a],[dx,dz]=[towers[b][0]-u,towers[b][1]-v]
   const len=hypot(dx,dz)
   function at(i,k,H){
    const t=.25+i/16,s=bend*S(PI*t)+k*(1+.42*C(PI*t*2)**2)
    return [x+u+dx*t-s*dz/len,y+h+H+.63*S(PI*t),z+v+dz*t+s*dx/len]
   }
   for(let i=0;i<8;i++){
    quad(at(i,-5,4),at(i,5,4),at(i+1,5,4),at(i+1,-5,4),white)
    quad(at(i,-5,0),at(i,5,0),at(i+1,5,0),at(i+1,-5,0),ivory)
    for(const k of [-5,5]){
     quad(at(i,k,0),at(i,k,4),at(i+1,k,4),at(i+1,k,0),0x86a7b9,glass)
     for(const H of [0,4])beam(at(i,k,H),at(i+1,k,H),.45,white)
    }
   }
  }
 })
 buildDecks()
 expandBeijing({beginBldg,endBldg,gAt,rotBox,prism,beam,dome,quad,tri})
 function buildDecks(){
  for(const [width,line] of carriageways){
   let gap=14
   const p=line.map(([x,z,h])=>[x,gAt(x,z)+h+.29,z])
   function edge(i,t,lift=0){
    const [x,y,z]=p[i],a=p[Math.max(0,i-1)],b=p[Math.min(i+1,p.length-1)]
    const dx=b[0]-a[0],dz=b[2]-a[2],m=t/(hypot(dx,dz)||1)
    return [x-dz*m,y+lift,z+dx*m]
   }
   for(let i=1;i<p.length;i++){
    const [x,y,z]=p[i-1],[u,v,w]=p[i],len=hypot(u-x,w-z)
    if(len<.2)continue
    const r=width/2,ang=Math.atan2(w-z,u-x)
    beginBldg((x+u)/2,(z+w)/2,len/2,r,ang,Math.min(y,v)-1.4,Math.max(y,v)+1,300,false).deck=true
    const strip=(a,b,h,c)=>quad(edge(i-1,a,h),edge(i-1,b,h),edge(i,b,h),edge(i,a,h),c,stone)
    strip(-r,r,0,0x464d53);strip(r,-r,-1.4,0x85817a)
    for(const t of [-r,r]){
     quad(edge(i-1,t),edge(i,t),edge(i,t,-1.4),edge(i-1,t,-1.4),0xaaa9a1,stone)
     beam(edge(i-1,t,.38),edge(i,t,.38),.37,0xd7d4cc,stone)
     strip(t*.83-.08,t*.83+.08,.055,ivory)
    }
    if(width>9)for(const t of [-2,2])strip(t-.08,t+.08,.05,0xbcb8a8)
    gap+=len
    if(gap>33&&line[i][2]>3){
     prism(u,v-line[i][2]-2,w,1.1,1.4,line[i][2]+.7,8,0xa5a099,stone)
     rotBox(u,v-2.5,w,2.1,1.2,width*.84,ang,0xb8b2a7)
     gap=0
    }
    endBldg()
   }
  }
 }
}
