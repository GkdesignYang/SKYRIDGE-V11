import {expandBeijing} from './beijing-expansion.js'
import {carriageways} from './beijing-roads.js'

// Beijing, local east/south metres. See BEIJING.md for the projection and data limits.
export function buildBeijing({beginBldg,endBldg,gAt,box,rotBox,prism,beam,dome,palaceRoof,taperedBox,loftRings,chamferBox,quad,tri,beacon,modernSkyscraper}){
 const {sin:S,cos:C,PI,abs,hypot}=Math
 const glass=.737,stone=.38,metal=.86,brick=.437,gold=0xe1a02b,verm=0xad3925,ivory=0xe0d9c8
 const axis=-.041
 function site(x,z,w,d,h,make,a=0){
  const y=gAt(x,z)
  beginBldg(x,z,w*.5,d*.5,a,y,y+h,300,false)
  make(x,y,z)
  endBldg()
 }
 // CITIC Tower. A concave profile, rounded square plan and flared lantern.
 site(31620,27674,80,80,528,(x,y,z)=>{
  const level=[[0,39],[25,37.8],[90,34.8],[183,30.4],[263,28.4],[335,28.3],[410,29.8],[470,32.7],[505,34],[528,34.6]]
  const rings=level.map(([h,r])=>Array.from({length:32},(_,i)=>{
   const t=i*PI/16,s=v=>Math.sign(v)*Math.pow(abs(v),.31)*r
   return [x+s(C(t)),y+h,z+s(S(t))]
  }))
  loftRings(rings,0x89b2c4,glass,true,0xa5b9c2)
  for(let k=1;k<rings.length;k++)for(let j=0;j<32;j+=2)beam(rings[k-1][j],rings[k][j],.51,0xcbdbe0,metal)
  for(let j=0;j<32;j++){
   const a=rings[9][j],b=rings[9][(j+1)%32]
   const inner=p=>[x+(p[0]-x)*.88,p[1]-5,z+(p[2]-z)*.88]
   quad(a,b,inner(b),inner(a),0xf2f5f3,metal)
  }
  for(const i of [1,3,5,7,9])for(let j=0;j<32;j++)beam(rings[i][j],rings[i][(j+1)%32],i===9?1.2:.54,0xccdfec,metal)
  chamferBox(x,y-5,z,81,28,80,8,0,0x78939e,glass)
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
   for(let side=0;side<4;side++){
    const t=(side+1)%4
    const row=(i,f)=>A[i].map((q,j)=>q+(B[i][j]-q)*f)
    beam(A[side],B[side],.85,0x475966,metal)
    const n=Math.ceil((b[1]-a[1])/27)
    for(let k=0;k<n;k++){
     beam(row(side,k/n),row(t,(k+1)/n),.92,0x43576a,metal)
     beam(row(t,k/n),row(side,(k+1)/n),.92,0x43576a,metal)
    }
   }
  }
  shell([-46,11,33],[-19,234,35],24,24,0x698699)
  shell([43,11,-41],[43,211,-14],24,26,0x758fa2)
  shell([22,188,35],[22,234,35],44,24,0x748c9e)
  shell([43,179,9],[43,211,9],24,48,0x7b97a8)
 })
 for(const [x,z,w,h] of [[30951,27667,55,330],[31140,27672,53,296]]){
  site(x,z,w,w,h,(x,y,z)=>{
   modernSkyscraper(x,y-6,z,w,h-3,w,-.03,0x7197af,0xa7bcc9,0)
   for(const t of [-1,1])for(const u of [-1,1])rotBox(x+t*(w/2-4),y,z+u*(w/2-4),3,h-8,3,0,0xc0cdd2,metal)
   beacon(x,y+h,z,1.5)
  })
 }

 // Historic central axis, ceremonial gates, white terraces and tiled double eaves.
 function hall(x,z,w,d,h,base=4,a=axis,tiles=gold){
  site(x,z,w*1.16,d*1.3,h,(x,y,z)=>{
   const b=h-base
   for(let i=0;i<3;i++)rotBox(x,y-4+i*base/3,z,w*(1.15-i*.04),4+base/3,d*(1.29-i*.075),a,base>9?0x983e30:ivory,stone,ivory)
   rotBox(x,y+base,z,w*.83,b*.51,d*.8,a,verm,stone)
   for(const side of [-1,1])for(let i=-5;i<=5;i++){
    const u=i*w*.089,v=side*d*.45
    prism(x+C(a)*u-S(a)*v,y+base,z+S(a)*u+C(a)*v,.59,.54,b*.47,7,0xc03a21,stone)
   }
   palaceRoof(x,y+base+b*.4,z,w,d,b*.27,a,tiles,0xf5c873)
   rotBox(x,y+base+b*.51,z,w*.76,b*.19,d*.66,a,0x286463,stone)
   palaceRoof(x,y+base+b*.655,z,w*.89,d*.86,b*.345,a,tiles,0xf9cd71)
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
  site(x,27610,25,105,14,(x,y,z)=>rotBox(x,y-4,z,25,18,105,axis,verm,stone,0xba913b))
  hall(x,27650,25,20,26,13)
  hall(x-3,27576,26,21,28,13)
 }
 hall(25719,27186,65,37,35,8)
 site(25718,27130,87,201,8,(x,y,z)=>{
  for(let i=0;i<3;i++)rotBox(x,y-4+2*i,z,87-8*i,6,194-6*i,axis,ivory,stone)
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
  dome(x,y-2,z,106,72,49,56,16,0xb2bdc3,metal)
  dome(x,y-2,z,30,73,50,32,12,0x86b3c0,glass)
  for(let i=1;i<12;i++){
   const t=i*PI/24
   for(let j=0;j<48;j++){
    const p=k=>[x+106*C(t)*C(k*PI/24),y-2+49*S(t),z+72*C(t)*S(k*PI/24)]
    beam(p(j),p(j+1),.14,0x8f9ea4,metal)
   }
  }
 })
 // Temple of Heaven and the circular mound.
 site(27063,30923,94,94,38,(x,y,z)=>{
  for(let i=0;i<3;i++)prism(x,y-3+i*2,z,45-i*6,45-i*6,5,48,ivory,stone)
  prism(x,y+6,z,14,13,21,32,0xa83829,stone)
  for(let i=0;i<24;i++)prism(x+14*C(i*PI/12),y+6,z+14*S(i*PI/12),.48,.48,9,6,verm,stone)
  for(let i=0;i<3;i++){
   const h=y+14+i*7,r=17-i*3
   prism(x,h,z,r,r*.8,1.5,40,0x24579b,.35)
   prism(x,h+1.5,z,r*.8,i===2?1:r*.4,i===2?6:4,40,0x1d4d88,.35)
   prism(x,h-.35,z,r,r,.38,40,0xe5ae50,metal)
  }
  prism(x,y+35,z,1.5,.15,3,12,gold,metal)
 })
 site(27103,31789,75,75,6,(x,y,z)=>{for(let i=0;i<3;i++)prism(x,y-2+i*2,z,36-i*6,36-i*6,4,44,ivory,stone)})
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
 // Galaxy SOHO. Oval floor plates and bridges over the shared podium.
 site(28786,26804,194,217,67,(x,y,z)=>{
  const towers=[[-39,-54,50,43,14],[42,-40,42,50,13],[-46,37,43,48,12],[35,55,46,44,14]]
  prism(x,y-5,z,102,96,14,32,0xbababc,metal,0,0,.95,1.09)
  for(const [u,v,rx,rz,n] of towers){
   for(let i=0;i<n;i++){
    const a=i/n,t=1-.28*a*a,h=y+9+i*4.1
    prism(x+u,h,z+v,t,t-.015,3.35,20,0x7395ad,glass,0,0,rx,rz)
    prism(x+u,h+3.35,z+v,t+.026,t+.016,.82,20,0xf3efea,stone,0,0,rx,rz)
   }
   dome(x+u,y+9+4.1*n,z+v,rx*.4,rz*.4,1.2,16,3,0xa0bdc7,glass)
  }
  for(const j of [-1,1])for(const h of [19,35])rotBox(x+j*41,y+h,z,12,4,54,-.08,ivory)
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
