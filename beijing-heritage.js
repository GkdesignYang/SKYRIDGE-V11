// Ground coordinates are east/south metres. Details are visual estimates from aerial views.
export function heritageSites({site,rotBox,prism,beam,quad,tri,loftRings,gAt,axis,ivory,stone,metal,verm,gold}){
 const {sin:S,cos:C,PI,abs,hypot,atan2}=Math
 const tau=2*PI, jade=0x21443e, blue=0x30475b, slate=0x61615a
 const local=(x,y,z,a=axis)=>(u,h,v)=>[x+C(a)*u-S(a)*v,y+h,z+S(a)*u+C(a)*v]
 function strip(A,B,w,h,col,mat=stone){
  const dx=B[0]-A[0],dz=B[2]-A[2]
  rotBox((A[0]+B[0])/2,(A[1]+B[1])/2,(A[2]+B[2])/2,hypot(dx,dz)+.03,h,w,atan2(dz,dx),col,mat)
 }
 function hip(x,y,z,w,d,h,a,color){
  const p=local(x,y,z,a),ridge=Math.max(.25,(w-d)*.5)
  function ring(t){
   const u=w*.5*(1-t)+ridge*t,v=d*.5*(1-t)+.13*t
   return Array.from({length:24},(_,i)=>{
    const f=i%6/3-1,k=Math.floor(i/6),H=h*(.39*t+.61*t*t+.135*(1-t)*f**6)
    return p([u*f,u,-u*f,-u][k],H,[-v,v*f,v,-v*f][k])
   })
  }
  const levels=[0,.38,.7,1].map(ring)
  loftRings(levels,color,.351,true,color)
  for(let j=0;j<24;j++){
   const A=levels[0][j],B=levels[0][(j+1)%24]
   strip([A[0],A[1]-.3,A[2]],[B[0],B[1]-.3,B[2]],.29,.38,0x5b4231)
   if(j%6===0)for(let i=1;i<4;i++)beam(levels[i-1][j],levels[i][j],.17,color,.351)
  }
  rotBox(x,y+h,z,ridge*2+.6,.45,.52,a,color,.351)
 }
 // Meridian Gate connects the two wings across the original open span.
 site(25735,27574,152,23,13,(x,y,z)=>{
  rotBox(x,y-1,z,151,13.8,20,axis,0x973325)
  rotBox(x,y+12.8,z,151,.38,21,axis,ivory)
 },axis)
 // The inner Golden Water River. Each handrail follows the bent embankment.
 const river=local(25731,50.68,27469)
 const bend=u=>12-31*Math.exp(-((u/57)**2))
 const water=(u,offset,height)=>river(u,height,bend(u)+offset)
 site(25731,27459,192,56,2,()=>{
  for(let j=-32;j<32;j++){
   const u=j*3,v=u+3
   quad(water(u,-5,0),water(u,5,0),water(v,5,0),water(v,-5,0),0x284449,.356)
   for(const sign of [-1,1]){
    strip(water(u,sign*5,-.6),water(v,sign*5,-.6),.72,1.08,0x9e9583)
    if(abs(u)<34&&abs(u-14*Math.round(u/14))<4)continue
    strip(water(u,sign*5,.49),water(v,sign*5,.49),.34,.65,ivory)
    rotBox(...water(u,sign*5,.41),.49,1.03,.49,axis,ivory)
   }
  }
  for(let k=-2;k<=2;k++){
   const u=k*14,w=k===0?8:5.5
   for(let i=-9;i<9;i++){
    const h=.18+1.3*(1-((i+.5)/9)**2)
    rotBox(...water(u,i*1.38,h-.82),w,.82,1.4,axis,ivory)
    for(const t of [-1,1]){
     const U=u+t*(w/2-.16)
     rotBox(...water(U,i*1.38,h),.23,.76,1.42,axis,ivory)
     if(i%2===0)rotBox(...water(U,i*1.38,h-.1),.38,1.24,.38,axis,ivory)
    }
   }
  }
 },axis)
 // Hall of Supreme Harmony gate: central roof and flanking galleries.
 site(25726,27399,69,40,23,(x,y,z)=>{
  const p=local(x,y,z)
  rotBox(...p(0,10,0),52,4.8,21,axis,0x87362a)
  hip(x,y+12,z,62,32,5,axis,gold)
  rotBox(...p(0,15,0),48,2.4,18,axis,jade)
  hip(x,y+17,z,56,25,6,axis,gold)
  for(const sign of [-1,1])for(let i=-5;i<=5;i++)
   prism(...p(i*4.63,2,sign*12.1),.45,.43,10,7,verm,stone)
 },axis)
 // Continuous red perimeter and stone coping. Short segments avoid a collision box across the court.
 const outer=local(25715,0,27100)
 for(const sign of [-1,1])for(const cross of [true,false]){
  const point=t=>cross?outer(t,0,sign*475):outer(sign*354,0,t)
  const count=cross?12:16
  for(let i=-count;i<count;i++){
   if(abs(i+.5)<(cross?1.5:.6))continue
   const L=cross?354:475
   const [x,,z]=point((i+.5)*L/count),a=axis+(cross?0:PI/2)
   site(x,z,L/count,10,10,(x,y,z)=>{
    rotBox(x,y-2,z,L/count+.03,11.2,9.4,a,0x933626)
    rotBox(x,y+9.2,z,L/count+.03,.46,9.6,a,0xb49973)
    for(const s of [-1,1])rotBox(x-s*S(a)*4.42,y+9.6,z+s*C(a)*4.42,L/count+.03,.55,.6,a,0x72513a)
   },a)
  }
 }
 // Temple of Heaven: prayer court walls and the raised axial walk.
 for(const sign of [-1,1]){
  const [x,,z]=local(27063,0,30923)(sign*78,0,16)
  site(x,z,2,193,4,(x,y,z)=>{
   rotBox(x,y-2,z,1.65,5.6,193,axis,0x9d4536)
   rotBox(x,y+3.6,z,2.25,.53,193,axis,jade)
  },axis)
  for(const v of [-78,113]){
   const [u,,w]=local(27063,0,30923)(sign*47,0,v)
   site(u,w,62,2,4,(x,y,z)=>{
    rotBox(x,y-2,z,62,5.6,1.6,axis,verm)
    rotBox(x,y+3.6,z,62,.55,2.2,axis,jade)
   },axis)
  }
 }
 for(let i=0;i<21;i++){
  const z=31070+i*18,x=27070+(z-31070)*.044
  site(x,z,29,18,3.2,(x,y,z)=>{
   const p=local(x,y,z,-.044)
   rotBox(x,y-1,z,29,3.4,18.05,-.044,0xb0a597)
   rotBox(...p(0,2.4,0),4,.11,18.05,-.044,ivory)
   for(const side of [-1,1]){
    rotBox(...p(side*14,2.38,0),.43,.74,18.04,-.044,0xd2c5ad)
    rotBox(...p(side*6,2.41,0),.31,.085,18.05,-.044,0x897d6a)
   }
  },-.044)
 }
 const circle=(x,y,z,r,a)=>[x+r*C(a),y,z+r*S(a)]
 // Echo Wall and Imperial Vault.
 site(27089,31505,126,126,4.4,(x,y,z)=>{
  prism(x,y-1,z,61,61,1.66,80,0xb4a797,stone)
  for(let j=0;j<96;j++){
   if(j>=20&&j<28)continue
   const at=(k,h)=>circle(x,y+h,z,61,k*tau/96)
   strip(at(j,0),at(j+1,0),1.12,3.9,0x963c2a)
   strip(at(j,3.9),at(j+1,3.9),1.7,.48,blue)
  }
 })
 site(27089,31490,32,32,20,(x,y,z)=>{
  prism(x,y,z,12.5,12.5,2.55,48,ivory,stone)
  prism(x,y+2.55,z,8.85,8.85,8,48,0x53291e,stone)
  for(let j=0;j<16;j++)prism(...circle(x,y+2.55,z,9.4,j*tau/16),.34,.32,7.9,7,verm,stone)
  prism(x,y+10,z,11,11,.8,64,jade,stone)
  loftRings([[12.6,10.7],[9,11.9],[5,14.2],[.55,18.4]].map(([r,h])=>Array.from({length:64},(_,i)=>circle(x,y+h,z,r,i*tau/64))),blue,.351)
  prism(x,y+18.35,z,.84,.13,1.56,14,gold,metal)
 })
 // Circular mound: terraces, radial joints, four staircases and two enclosures.
 site(27103,31789,106,106,6.8,(x,y,z)=>{
  prism(x,y-1,z,66,66,1.64,96,0xb6a28c,stone)
  for(let k=0;k<3;k++){
   const r=36-6*k,H=2+k*1.62,n=(5-k)*24
   prism(x,y-1,z,r,r,H+1,96,ivory,stone)
   for(let j=0;j<n;j++){
    const a=j*tau/n+axis,b=a+tau/n
    if(Math.abs(S(2*a))<.18)continue
    const p=(a,h,R=r-.35)=>circle(x,y+H+h,z,R,a)
    strip(p(a,.36),p(b,.36),.27,.49,0xd3c8b4)
    prism(...p(a,0),.19,.15,1.17,5,ivory,stone)
    if(j%2===0)strip(p(a,.016,r-1),p(a,.016,k===2?.75:r-6),.048,.03,0x9b8e7a)
   }
   for(let i=0;i<4;i++){
    const a=i*PI/2+axis
    for(let j=0;j<9;j++)rotBox(...circle(x,y+H-1.64,z,r+3.56-j*.42,a),.45,.19*(j+1),6.75,a,ivory)
   }
  }
 })
 for(let j=0;j<96;j++){
  if(abs(S(j*PI/24))<.19)continue
  const a=j*tau/96+axis
  const [x,,z]=circle(27103,0,31789,65,a)
  site(x,z,4.35,1.1,2.4,(x,y,z)=>{
   rotBox(x,y-1,z,4.35,3.2,1,a+PI/2,0x91432c)
   rotBox(x,y+2.2,z,4.35,.33,1.4,a+PI/2,jade)
  },a+PI/2)
 }
 for(const [x,z,w] of [[27093,31565,32],[27098,31723,28],[27106,31855,28]]){
  site(x,z,w,9,9,(x,y,z)=>{
   const p=local(x,y,z)
   rotBox(x,y-.6,z,w,6.9,7,axis,verm)
   for(const s of [-1,1])for(const i of [-1,0,1]){
    const u=i*w*.28
    rotBox(...p(u,0,s*3.52),3.6,3.5,.14,axis,0x2d2419)
    for(let j=0;j<10;j++){
     const arch=a=>p(u+1.8*C(a),3.5+1.8*S(a),s*3.57)
     tri(p(u,3.5,s*3.57),arch(j*PI/10),arch((j+1)*PI/10),0x2d2419)
    }
   }
   hip(x,y+6.3,z,w+2,9,2.5,axis,jade)
  },axis)
 }
 // Deshengmen: reuse the curved GIS barbican. Crenellations follow its outer face.
 site(24231,23559,34,23,34,(x,y,z)=>{
  rotBox(x,y+12,z,28,15.4,19,0,0xac8463)
  for(const s of [-1,1]){
   for(let j=0;j<4;j++)for(let k=-6;k<=6;k++)
    rotBox(x+1.98*k,y+13.9+j*3.2,z+s*9.52,.94,1.47,.15,0,0x322e27)
   for(let j=0;j<3;j++)for(let k=-3;k<=3;k++)
    rotBox(x+s*14.05,y+14+j*3.2,z+k*2.41,.16,1.47,.94,0,0x322e27)
  }
  hip(x,y+23.8,z,32,22,3.4,0,0x455049)
  hip(x,y+27.4,z,31,21,6.3,0,0x47554b)
 })
 const walls=[[-57,5],[-54,0],[-48,-7],[-36,-14],[-30,-16],[-20,-18],[23,-18],[31,-17],[38,-15],[47,-10],[52,-5],[56,3],[57,9],[56,12],[52,16],[49,17],[44,17],[39,14],[34,4]]
 for(let j=1;j<walls.length;j++){
  const [u,v]=walls[j-1],[s,t]=walls[j],w=hypot(s-u,t-v),a=atan2(t-v,s-u)
  site(24230+(u+s)/2,23576+(t+v)/2,w,1,14,(x,y,z)=>{
   const p=local(x,62,z,a)
   rotBox(...p(0,-.65,0),w,.97,1,a,slate)
   const count=Math.ceil(w/1.95)
   for(let i=0;i<count;i++)rotBox(...p(((i+.5)/count-.5)*w,.30,0),.96,.85,.85,a,slate)
  },a)
 }
 // Workers' Stadium as photographed: open terraces and the neighbouring gilt arena.
 // Ellipse follows the ring road and playing field on the local GIS layer.
 {
  const x=29984,z=25673,a=-.018,y=gAt(x,z)+.9
  const pt=local(x,y,z,a)
  site(x,z,174,216,1.3,()=>{
   prism(x,y-1.8,z,1,1,1.83,88,0x9f5844,stone,0,0,57,85,true,0xac5c47)
   prism(x,y,z,1,1,.10,88,0x48713e,stone,0,0,45,71,true,0x548344)
   for(let j=0;j<14;j++)rotBox(...pt(0,.11,(j-6.5)*7.5),68,.035,7.51,a,j%2?0x558741:0x5c8f44,stone)
   for(const k of [-1,1]){
    rotBox(...pt(k*34,.16,0),.25,.04,105,a,ivory)
    rotBox(...pt(0,.16,k*52.5),68,.04,.25,a,ivory)
    for(const t of [-1,1])rotBox(...pt(t*20.16,.16,k*44.25),.2,.04,16.5,a,ivory)
    rotBox(...pt(0,.16,k*36),40.3,.04,.2,a,ivory)
   }
   rotBox(...pt(0,.16,0),68,.04,.24,a,ivory)
   for(let i=0;i<32;i++){
    const at=t=>pt(9.15*C(t),.17,9.15*S(t))
    strip(at(i*tau/32),at((i+1)*tau/32),.23,.035,ivory)
   }
  },a)
  const n=96,arc=(i,s,h)=>pt((56+s*48)*C(i*tau/n),h,(84+s*45)*S(i*tau/n))
  for(let i=0;i<n;i++){
   const mid=(i+.5)*tau/n,A=arc(i,.5,0),B=arc(i+1,.5,0)
   const rise=25+4*C(mid)**2
   const [u,,v]=arc(i+.5,.5,0)
   site(u,v,10,51,rise+3,()=>{
    const face=(s,h,t,k,col,m=stone)=>quad(arc(i,s,h),arc(i+1,s,h),arc(i+1,t,k),arc(i,t,k),col,m)
    face(.96,-3,.96,rise-1,0xa5a397,.437)
    for(const l of [0,1,2,3]){
     const low=1+l*rise*.22
     face(.969,low,.969,low+1.7,0x535758)
     face(.98,low+1.7,.98,low+2.4,0xd5cbbc)
    }
    beam(arc(i,.98,-.6),arc(i,.98,rise),.64,0xd7cbbc)
    const seat=[0xdca046,0x559895,0xc7664f,0xdac8a5][Math.floor((i+5)/12)%4]
    for(let r=0;r<12;r++){
     const h=1+r*rise*.072
     face(r*.072,h,(r+1)*.072,h+1.3,r===6?0x8a827a:seat)
     face((r+1)*.072,h+1.3,(r+1)*.072,h+rise*.072,0xb5aa9b)
    }
    if(i%3===0)beam(arc(i,0,.9),arc(i,.86,rise*.88),.55,0xd6cfc0)
    face(.86,rise*.86,.96,rise,0xc9c3b7)
    face(.98,rise,.89,rise+.35,0xedebe3,metal)
    if(abs(C(mid))>.86){
     face(1,rise+.5,.48,rise+2,0xdbd9d1,metal)
     beam(arc(i,1,rise+.65),arc(i,.48,rise+2.15),.18,0x8e9695,metal)
    }
   },atan2(B[2]-A[2],B[0]-A[0]))
  }
 }
 site(29561.5,25528.5,115,115,34,(x,y,z)=>{
  prism(x,y+16.9,z,57,57,1.3,96,0x82775d,stone)
  for(let i=0;i<72;i++){
   const a=i*tau/72
   rotBox(...circle(x,y-.5,z,55.7,a),1.5,18.3,1.25,a,0xcbbda5)
  }
  const rings=Array.from({length:8},(_,j)=>Array.from({length:96},(_,i)=>circle(x,y+18.2+14*(1-(1-j/8)**2),z,56*(1-j/8),i*tau/96)))
  loftRings(rings,0xc59650,.565,true,0xb17e45)
  for(let j=0;j<96;j+=2)for(let k=1;k<8;k++)beam(rings[k-1][j],rings[k][j],.11,0xe9b961,metal)
  prism(x,y+32,z,7,5,1.45,40,0x97714a,metal)
 })
}
