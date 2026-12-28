import {blocks,roads,residences} from './beijing-districts.js'

// OSM footprints, local metres. Terminal 3's three roof outlines are traced
// separately from the Beijing aerial layer. See BEIJING.md for data sources.
export function expandBeijing({beginBldg,endBldg,gAt,rotBox,prism,beam,dome,quad,tri}){
 const glass=.737,stone=.38,metal=.86,brick=.437,cream=0xddd4bd,white=0xe3e5e3
 const {sin:S,cos:C,PI,hypot,atan2}=Math
 function start(x,z,w,d,h,a=0,base=gAt(x,z)){
  const obj=beginBldg(x,z,w/2,d/2,a,base,base+h,320,false)
  obj.deck=true // include these local meshes in the distance-culled batches
  return base
 }
 function vector(x,y,z,u,v,w,width,h,color,m=stone){
  const a=atan2(w-z,u-x)
  rotBox((x+u)/2,(y+v)/2,(z+w)/2,hypot(u-x,w-z),h,width,a,color,m)
 }
 // Century City and the T2 precinct. Preserve setbacks and irregular footprints.
 for(const [h,type,pts,idx] of blocks){
  let l=Infinity,r=-l,t=l,b=r,low=l
  const n=pts.length/2
  for(let i=0;i<n;i++){
   const x=pts[2*i],z=pts[2*i+1]
   l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,z);b=Math.max(b,z);low=Math.min(low,gAt(x,z))
  }
  const x=(l+r)/2,z=(t+b)/2,w=r-l,d=b-t,y=gAt(x,z)+h
  start(x,z,w,d,y-low,0,low)
  const wall=type===1?0xd6b684:type?0x91a6b4:[0xc6b69e,0xdacbb1,0xe1d5c3,0xb9ad9e][Math.floor(x+z)%4]
  const roof=type?0xccd3d6:0xa69e91
  const pt=(i,y)=>[pts[2*i],y,pts[2*i+1]]
  let signed=0
  for(let i=0,j=n-1;i<n;j=i++)signed+=pts[j*2]*pts[i*2+1]-pts[i*2]*pts[j*2+1]
  for(let i=0,j=n-1;i<n;j=i++){
   const [a,c]=signed>0?[i,j]:[j,i]
   quad(pt(a,low-3),pt(c,low-3),pt(c,y),pt(a,y),wall,type?glass:brick)
   if(type||h>=50&&n<13){
    const [u,,v]=pt(a,y),[s,,q]=pt(c,y)
    vector(u,y-.8,v,s,y-.8,q,type?1.7:.85,1.2,type?white:cream)
   }
  }
  for(let i=0;i<idx.length;i+=3)tri(pt(idx[i],y),pt(idx[i+1],y),pt(idx[i+2],y),roof,.35,[0,1,0])
  if(h>43&&!type&&w>15&&d>12){
   rotBox(x,y,z,w*.36,3,d*.33,-.06,0xc6b59a,stone)
   rotBox(x,y+3,z,w*.39,.6,d*.36,-.06,0x8d7460,stone)
  }
  if(type===1){
   // Golden Resources Mall, stepped skylights, glazed atriums and entrance fins.
   for(let i=-2;i<=2;i++){
    const u=x+i*104,v=z-i*6.7
    rotBox(u,y,v,89,2,20,-.064,0x859eaa,glass)
    for(let j=-4;j<=4;j++)rotBox(u+j*9,y+2,v-j*.58,1.2,.85,21,-.064,white)
    rotBox(u,y-28,v+52,33,30,11,-.064,0xb58a5b,stone)
    rotBox(u,y-25,v+59,24,21,5,-.064,0x7692a5,glass)
    rotBox(u,y-19,v+65,29,1.5,14,-.064,white,metal)
   }
  }
  endBldg()
 }
 for(const [x,z,u,v,w] of roads){
  const len=hypot(u-x,v-z),a=atan2(v-z,u-x),n=Math.ceil(len/32)
  if(n>65)continue
  const edge=(i,k)=>{
   const px=x+(u-x)*i/n,pz=z+(v-z)*i/n
   return [px-k*S(a),gAt(px,pz)+.35,pz+k*C(a)]
  }
  start((x+u)/2,(z+v)/2,len,w,.5,a)
  for(let i=0;i<n;i++){
   const strip=(s,t,col)=>quad(edge(i,s),edge(i,t),edge(i+1,t),edge(i+1,s),col)
   strip(-w/2,w/2,0x666965)
   if(w>=9)beam(edge(i,0),edge(i+1,0),.1,0xe6d9a8)
  }
  endBldg()
 }

 // Shuangjing and Baihuan Jiayuan. The original core supplies the walls.
 for(const [x,z,w,d,h] of residences){
  const y=start(x,z,w,d,h+5)
  rotBox(x,y+h-.25,z,w*.53,4,d*.46,0,0xcbbaa7)
  rotBox(x,y+h+3.7,z,w*.57,.8,d*.49,0,0x905f4a)
  for(const side of [-1,1]){
   for(const k of [-.32,.32]){
    rotBox(x+w*k,y-1,z+side*(d/2-.8),3,h+2,3.5,0,0xc8ab90,brick)
   }
   rotBox(x,y+h-4,z+side*(d*.5-.5),w*.88,1.6,2,0,0x9a6651)
  }
  endBldg()
 }

 // The Place. A continuous elevated LED soffit with an exposed steel top.
 {
  const x=30400,z=27268,a=.012,y=start(x,z,250,32,29,a)
  const at=(u,h,v)=>[x+u*C(a)-v*S(a),y+h,z+u*S(a)+v*C(a)]
  rotBox(x,y+24,z,250,1.2,30,a,0x425463,metal)
  for(let i=0;i<50;i++)for(let j=0;j<6;j++){
   const col=[0x19b7df,0x187fd4,0x3241bc,0x8e4cbf,0xe76885,0xf4bd5d][Math.floor(3+2.88*S(i*.22+j*.58))]
   rotBox(...at(i*5-122.5,23.6,j*5-12.5),5,.46,5,a,col,-1.25)
  }
  for(let j=-1;j<=1;j++)beam(at(-125,26,j*14.7),at(125,26,j*14.7),.51,white)
  for(let i=-5;i<=5;i++){
   const u=i*24
   beam(at(u,26,-15),at(u,26,15),.46,white)
   for(const s of [-1,1]){
    beam(at(u,-2,s*15),at(u,25,s*15),.7,white)
    for(const dir of [-1,1])beam(at(u,16,15*s),at(u+dir*8,25,s*14),.42,white)
   }
  }
  for(const s of [-1,1])for(let j=-7;j<=7;j++){
   const u=j*14
   rotBox(...at(u,1,s*27),10,9,2,a,0x5c7786,glass)
   rotBox(...at(u,10,s*26),13,1,4,a,0xd6c3a8)
  }
  endBldg()
 }

 // Passenger boarding bridges with cab, wheel supports and apron guide lines.
 function gate(x,z,a,length=31){
  const y=start(x+C(a)*length/2,z+S(a)*length/2,length+9,7,12,a)
  const u=x+C(a)*length,v=z+S(a)*length
  vector(x,y+5,z,u,y+5,v,4,3.6,0xbfc6c8,metal)
  vector(x,y+6,z,u,y+6,v,4.2,1,0x506b78,glass)
  prism(u,y+4.9,v,3.8,3.8,4.1,8,0xdadbd8,metal)
  prism(u,y-2,v,1,1,7,6,0x62656a,metal)
  endBldg()
 }
 // T2 axial hall, vaulted silver roof, cross-piers and check-in frontage.
 {
  const x=42516,z=9075,a=-.121,y=start(x,z,237,759,37,a)
  const at=(u,h,v)=>[x+u*C(a)-v*S(a),y+h,z+u*S(a)+v*C(a)]
  for(let i=0;i<16;i++){
   const p=(j,k)=>at(-61+j*7.5,25+11*S(j*PI/16),k*166)
   quad(p(i,-1),p(i,1),p(i+1,1),p(i+1,-1),i===7||i===8?0x7ba9b7:0xd3d7d6,metal)
   beam(p(i,-1),p(i,1),.33,white)
  }
  const gates=[]
  for(const side of [-1,1]){
   rotBox(...at(20,24.6,side*336),299,3,41,a,white,metal)
   rotBox(...at(20,27.6,side*336),260,.9,9,a,0x8ca7b5,glass)
   for(let j=-3;j<=3;j++){
    const [u,,v]=at(j*44+14,0,side*360)
    gates.push([u,v,a+side*PI/2])
   }
  }
  for(let j=-5;j<=5;j++){
   const [u,,v]=at(36,0,j*51)
   if(j!==-3)gates.push([u,v,a])
  }
  rotBox(...at(-88,8,0),26,2,350,a,0x8a8b88)
  for(let j=-5;j<=5;j++)prism(...at(-88,-3,j*31),1.7,1.9,11,8,0xa0a09c)
  endBldg()
  for(const args of gates)gate(...args)
 }
 // T3-C, T3-D and T3-E. Each section is a row of points across a vaulted roof.
 function terminal(rows){
  const mid=rows[Math.floor(rows.length/2)],datum=gAt(mid[0],mid[1])
  const surface=(row,f)=>{
   const [x,z,w,h,rise,sweep]=row
   return [x+f*w,datum+h+rise*(1-f*f),z-.12*w*f+sweep*f*f]
  }
  const N=32
  for(let i=1;i<rows.length;i++){
   const a=rows[i-1],b=rows[i]
   const x=(a[0]+b[0])*.5,z=(a[1]+b[1])*.5
   start(x,z,Math.max(a[2],b[2])*2,Math.abs(a[1]-b[1])+Math.abs(a[5]-b[5])+8,Math.max(a[3]+a[4],b[3]+b[4])+9,0,datum-6)
   for(let j=0;j<N;j++){
    const u=2*j/N-1,v=u+2/N
    const A=surface(a,u),B=surface(a,v),D=surface(b,u),E=surface(b,v)
    quad(A,D,E,B,j===15||j===16?0x6a888e:j%2?0xe9ac61:0xe2a058,metal)
    beam(A,D,.43,0xffd68a,metal)
    if(i===1||i===rows.length-1){
     const [P,Q]=i===1?[A,B]:[E,D]
     facade(P,Q)
    }
   }
   function facade(P,Q){
    const ground=p=>[p[0],datum-10,p[2]]
    quad(P,Q,ground(Q),ground(P),0x74959f,glass)
    beam(P,Q,1.7,0xd65428,metal)
    beam(P,ground(P),1.1,0xd6b78d,metal)
   }
   facade(surface(a,-1),surface(b,-1))
   facade(surface(b,1),surface(a,1))
   endBldg()
  }
 }
 terminal([[43975,9255,385,17,2,-146],[43982,9300,395,23,7,-139],[43989,9340,320,26,9,-108],[43998,9390,211,26,11,-66],[44004,9460,116,22,8,-29],[44011,9530,74,19,5,-9],[44069,10039,62,18,4,0]])
 terminal([[44100,10335,58,19,6,0],[44126,10542,65,20,7,0],[44148,10757,57,18,6,0]])
 terminal([[44190,11048,58,18,5,0],[44238,11480,66,19,6,0],[44251,11579,83,23,8,10],[44258,11642,128,25,12,33],[44264,11702,222,27,15,73],[44272,11762,363,27,16,117],[44280,11823,389,23,12,127],[44286,11880,373,17,6,119]])
 for(const s of [-1,1]){
  for(const [cx,cz,n] of [[44040,9784,8],[44124,10545,6],[44212,11285,7]]){
   for(let i=0;i<n;i++){
    const dz=(i-(n-1)/2)*62
    gate(cx+s*59+dz*.116,cz+dz-s*7,s>0?-.118:PI-.118,34)
   }
  }
  for(let i=0;i<6;i++){
   const dx=s*(93+i*51)
   gate(43980+dx,9253-.12*dx-146*(dx/385)**2,-PI/2+s*.36,33)
   gate(44270+dx,11737-.12*dx+117*(dx/363)**2,-PI/2+s*.32,30)
  }
 }
 const y=start(44332,12099,128,265,23,-.118)
 dome(44332,y-2,12099,63,130,25,40,9,0x9caeb4,metal)
 rotBox(44332,y+21,12099,8,2,100,-.118,0x588293,glass)
 endBldg()
}
