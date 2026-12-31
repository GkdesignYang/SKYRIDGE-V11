// Taipei aerial reference pass. Local axes are east and south, dimensions in metres.
// Components are visual estimates registered to the city's existing landmark centres.
export function buildTaipeiSites({beginBldg,endBldg,gAt,rotBox,beam,quad,tri,prism,loftRings,reserve,sphere}){
 const {sin:S,cos:C,PI,abs,hypot}=Math,tau=2*PI,signs=[-1,1]
 const white=0xebe7da,stone=0xc4bdb0,red=0xa72b21,gold=0xe78a27,blue=0x253d66,teal=0x347976
 const wall=.38,tile=.351,metal=.86,glass=.737,zinc=.358
 function frame(x,y,z,a=0){
  const p=(u,h,v)=>[x+u*C(a)-v*S(a),y+h,z+u*S(a)+v*C(a)]
  p.box=(u,h,v,w,H,d,col,m=wall)=>rotBox(...p(u,h,v),w,H,d,a,col,m)
  p.col=(u,h,v,r,H,col)=>prism(...p(u,h,v),r,r*.97,H,8,col,wall)
  p.line=(A,B,r,col,m=wall)=>beam(p(...A),p(...B),r,col,m)
  p.at=(u,h,v,r=0)=>frame(...p(u,h,v),a+r)
  return p
 }
 function site(x,z,w,d,h,a,draw){
  const y=gAt(x,z)
  reserve(x,z,hypot(w,d)*.54)
  beginBldg(x,z,w*.5,d*.5,a,y,y+h,230)
  draw(frame(x,y,z,a))
  endBldg()
 }
 // Concave roof profile and raised corners. Tile courses follow the local slope.
 function hip(p,w,d,h,color,ridgeColor=gold,steep=.14){
  const spine=Math.max(.24,(w-d*.85)*.5)
  const rows=[0,.22,.46,.72,1].map(t=>{
   const U=w*.5*(1-t)+spine*t,V=d*.5*(1-t)+.21*t
   return Array.from({length:32},(_,j)=>{
    const k=j>>3,f=(j%8)/4-1
    return p([U*f,U,-U*f,-U][k],h*(t*(.37+.63*t)+steep*(1-t)*f**6),[-V,V*f,V,-V*f][k])
   })
  })
  loftRings(rows,color,tile,true,color)
  for(let j=0;j<32;j++){
   const A=rows[0][j],B=rows[0][(j+1)%32],down=([u,v,w])=>[u,v-.36,w]
   const under=V=>V.map((f,i)=>i===1?f-.52:f*.75+p(0,0,0)[i]*.25)
   quad(A,B,down(B),down(A),ridgeColor,tile)
   quad(down(A),down(B),under(B),under(A),0x413936,wall)
   if(!(j%8))for(let k=1;k<5;k++)beam(rows[k-1][j],rows[k][j],.19,ridgeColor,tile)
  }
  p.box(0,h,0,2*spine+.7,.47,.58,ridgeColor,tile)
  for(const i of signs)p.line([i*spine,h,0],[i*(spine+.68),h+.95,0],.18,ridgeColor)
 }
 function stair(p,width,height,depth,n){
  for(let j=0;j<n;j++)p.box(0,-8,depth*(1-(j+.5)/n),width,8+(j+1)*height/n,depth/n+.03,stone)
  for(const i of signs)p.line([i*width/2,.52,depth],[i*width/2,height+.52,0],.35,white)
 }
 // Arc soffit, moulded rim and solid spandrel above a real opening.
 function arch(p,r,h,d,col,closed=false){
  for(let j=0;j<20;j++){
   const u=j*PI/20,v=(j+1)*PI/20
   const arc=(a,z,R=r)=>p(R*C(a),h+R*S(a),z)
   quad(arc(u,-d),arc(u,d),arc(v,d),arc(v,-d),stone)
   for(const s of signs){
    const z=s*d
    quad(arc(u,z),arc(v,z),p(r*C(v),h+r+.22,z),p(r*C(u),h+r+.22,z),col)
    quad(arc(u,z*1.025),arc(v,z*1.025),arc(v,z*1.025,r+.38),arc(u,z*1.025,r+.38),white)
   }
   if(closed)tri(p(0,h,-d),arc(u,-d),arc(v,-d),0x192127)
  }
  if(closed)p.box(0,0,-d,r*2,h,.07,0x192127)
 }
 function gate(p,n,width,shade,body){
  const spacing=width/n
  for(let j=0;j<=n;j++){
   const x=(j-n/2)*spacing,H=21-abs(j-n/2)*2.6
   p.box(x,-3,0,3.1,H+3,4.4,body)
   p.box(x,-2,0,4.2,4.5,5,stone)
   p.box(x,H-1.8,0,4,1.9,5.2,white)
   hip(p.at(x,H,0),6.2,6,2.5,shade,white)
  }
  for(let j=0;j<n;j++){
   const k=j-(n-1)/2,x=k*spacing,H=22-abs(k)*3.3,r=(spacing-3.1)*.5,h=8-abs(k)*1.35
   arch(p.at(x,0,0),r,h,1.8,body)
   p.box(x,h+r+.17,0,spacing-1,H-h-r-.17,3.6,body)
   p.box(x,H-1,0,spacing+.35,1,4.4,white)
   for(const t of signs){
    p.box(x,H-3.1,t*1.84,spacing*.66,1.66,.23,stone)
    for(let l=-4;l<=4;l++)p.box(x+l*spacing*.094,H-.42,t*2.51,.48,.57,1.72,white)
   }
   hip(p.at(x,H,0),spacing+3.6,8,4.3,shade,white,.24)
  }
 }
 // Taipei Dome: the silver shell folds down over the horizontal ribbon glazing.
 site(31341,30394,269,198,67,.15,p=>{
  const N=112
  const at=(j,r,h,sway=0)=>{
   const a=tau*j/N
   return p(134*r*C(a)-h*.092,h+sway*S(2*a+.3),98*r*S(a))
  }
  const ring=spec=>Array.from({length:N},(_,j)=>at(j,...spec))
  const skin=(layers,c,m)=>loftRings(layers.map(ring),c,m,false)
  skin([[.854,-6],[.93,11],[.987,23],[1,31]],0x59808e,glass)
  for(const [h,r,s] of [[9,.927,1.8],[16,.96,2.6],[24,.994,3.1]]){
   skin([[r,h,s],[r+.012,h+.5,s],[r+.024,h+4,s]],0xc4cace,zinc)
  }
  const shell=[[1.012,27,3],[1.01,32,2.4],[.989,38,1.8],[.951,44,1],[.898,49],[.823,53],[.728,57],[.616,60],[.472,63],[.312,65],[.18,66],[.002,66.4]]
  skin(shell,0xc7cdd2,zinc)
  for(const ix of [2,6,9]){
   const [r,h,s=0]=shell[ix]
   skin([[r+.002,h,s],[r+.002,h+.52,s],[r-.009,h+.68,s]],0x53636b,metal)
  }
  for(let i=0;i<8;i++){
   const a=tau*i/8
   const foyer=p.at(118*C(a),0,86*S(a),Math.atan2(134*S(a),98*C(a))-PI/2)
   foyer.box(0,0,0,21,7,7,0x385664,glass)
   foyer.box(0,7,3,24,.9,11,0xc1c7c9,zinc)
   for(const t of signs)foyer.col(9*t,0,7,.44,7,white)
  }
  for(let i=0;i<N;i++){
   if(i%2===0)beam(at(i,.863,0),at(i,.929,10),.44,0xa4adb2,wall)
   for(let k=2;k<9;k++)beam(at(i,...shell[k]),at(i,...shell[k+1]),.115,0x98a6af,metal)
  }
 })
 // Liberty Square: stone terraces, axial stairs, octagonal blue roof and brass finial.
 const yaw=.493
 site(27535,31247,125,120,76,yaw,p=>{
  for(let k=0;k<3;k++){
   const w=61-k*6,h=4.6*(k+1)
   p.box(0,-5,0,w*2,h+5,w*2,white)
   for(let i=0;i<4;i++){
    const side=p.at(0,h,0,i*PI/2)
    for(const s of signs){
     const gap=i===1?20:7
     side.box(s*(w+gap)/2,.4,w-.55,w-gap,.62,.48,white)
     for(let j=gap;j<w;j+=3.3)side.box(s*j,0,w-.55,.49,1.27,.49,white)
    }
   }
  }
  for(const i of [-1,0,1])stair(p.at(-41,0,i*13,PI/2),12.2,13.86,42,62)
  for(const i of signs)stair(p.at(0,0,i*46,i===1?0:PI),11,13.9,23,34)
  const ring=(w,h)=>[[-w,-w],[w,-w],[w,w],[-w,w]].map(([u,v])=>p(u,h,v))
  loftRings([ring(34,13.8),ring(29.3,43)],0xf0efe9,wall,true,white)
  for(let k=0;k<4;k++){
   const side=p.at(0,13.8,0,k*PI/2)
   const front=side.at(0,0,36.2)
   for(const s of signs){
    front.box(s*10.25,0,-2.8,5.3,25,7,white)
    front.box(s*8.2,0,.81,1.1,15,.65,0xd4d1c6)
   }
   arch(front,7.6,14.6,1.15,white,true)
   front.box(0,21.95,-1,16,3.05,4.4,white)
   for(const s of signs){
    front.box(12.78*s,0,-5,1.25,27.4,10.66,white)
    front.box(12.78*s,27.45,-5,1.61,.56,10.66,stone)
   }
   front.box(0,25,-1,27,1.1,5.9,white)
   front.box(0,26,-1,3.8,3.2,1.8,0x895631)
  }
  p.box(0,41,0,61,2,61,white)
  function oct(h,r,R,H){
   const rows=[0,.18,.4,.66,1].map(t=>Array.from({length:64},(_,i)=>{
    const a=(i>>3)*PI/4+PI/8,f=(i%8)/8,w=r+(R-r)*t
    return p(w*(C(a)*(1-f)+C(a+PI/4)*f),h+H*(.36*t+.64*t*t)+2.8*(1-t)*(2*f-1)**6,w*(S(a)*(1-f)+S(a+PI/4)*f))
   }))
   loftRings(rows,blue,tile,true,blue)
   for(let j=0;j<64;j++){
    beam(rows[0][j],rows[0][(j+1)%64],.29,white,wall)
    if(j%8===0)for(let k=1;k<5;k++)beam(rows[k-1][j],rows[k][j],.24,0x607899,tile)
   }
  }
  oct(43,45,30,8.3)
  prism(...p(0,50.9,0),30,30,3.1,8,0x233642,wall,yaw+PI/8,yaw+PI/8)
  oct(53,39,2.2,17.6)
  prism(...p(0,70,0),2.5,1.4,3.2,16,gold,metal)
  sphere(...p(0,73.7,0),1.93,14,9,gold,metal)
 })
 site(27125,31026,10,66,28,yaw,p=>gate(p.at(0,0,0,PI/2),5,60,blue,white))
 function theatre(p,upper){
  p.box(0,-6,0,98,15,74,stone)
  p.box(0,9,0,70,19,49,0x792920)
  p.box(0,26,0,83,2.5,61,0x285451)
  for(const s of signs){
   for(let j=-5;j<=5;j++){
    const u=j*7.45
    p.col(u,9,s*29,.92,17,red)
    p.box(u,24,s*29,3.5,2.3,3.4,0xb88845)
    if(abs(j)<5)p.box(u,10,s*24.6,5.8,13,.32,0xb7482a)
   }
   for(let j=-3;j<=3;j++)p.col(s*37,9,j*7,.85,17,red)
   p.box(0,8,s*36,.99*98,1,.55,white)
   for(let j=-7;j<=7;j++){
    p.box(j*6.25,2,s*37.11,4.44,4.84,.36,0x60584f)
    p.box(j*6.25,6.8,s*37.23,5.4,.4,.62,white)
   }
  }
  stair(p.at(0,0,37),36,9,16,24)
  if(upper){
   hip(p.at(0,27,0),96,69,6.3,gold,0xfcba51)
   p.box(0,30.2,0,73,4.2,46,0x943e2f)
  }
  hip(p.at(0,upper?34:28,0),upper?84:94,upper?56:68,upper?12:16,gold,0xffc565,.23)
 }
 site(27174,31177,98,75,47,yaw+PI,p=>theatre(p,true))
 site(27278,30984,98,75,46,yaw,p=>theatre(p,false))
 // Grand Hotel: recessed balcony bays behind the continuous vermilion screen.
 site(27979,26380,119,73,89,.22,p=>{
  // Break up the downhill podium with recessed arcades and an outer terrace.
  p.box(0,-15,0,121,27,74,0x857b6a)
  p.box(0,12,0,125,1,78,white)
  for(const side of signs){
   for(let j=-9;j<=9;j++){
    p.box(j*6.2,-5,side*37.15,4.6,15,.5,0x424842)
    p.box(j*6.2+3,-5,side*37.45,.72,17,.9,white)
    p.box(j*6.2,13,side*38.5,6.2,.75,.3,white)
   }
   for(let j=-5;j<=5;j++){
    p.box(side*60.6,-4,j*6.2,.52,14,4.9,0x544f46)
    p.box(side*61,-5,j*6.2+3,.7,17,.72,white)
   }
  }
  p.box(0,13,0,98,49,48,0x3d3232)
  for(let i=0;i<4;i++){
   const side=p.at(0,13,0,i*PI/2),n=i%2?8:16,r=i%2?52:27
   for(let k=0;k<=n;k++){
    const u=(k-n/2)*6.45
    side.box(u,0,r,.98,48,1.18,0xc63221)
    side.box(u,45,r,1.91,2.7,2.35,0xa7381e)
   }
   for(let k=0;k<10;k++){
    const h=5+k*4.18
    side.box(0,h,r-1.2,n*6.45,.49,3.8,0xd9b085)
    side.box(0,h+.8,r+.18,n*6.45,.79,.21,0x82251b)
    side.box(0,h+1.2,r+.24,n*6.45,.12,.25,white)
   }
  }
  p.box(0,60,0,109,2,59,0x284744)
  hip(p.at(0,61,0),121,69,8,gold,0xe2af54,.18)
  p.box(0,66,0,95,5,46,0x592f29)
  for(const s of signs)for(let u=-45;u<=45;u+=5)p.box(u,66,s*23,.72,5,.81,red)
  hip(p.at(0,70,0),109,55,18,gold,0xffc85a,.22)
  for(const s of signs)for(const v of [31,43])p.col(s*15,11,v,.94,11,red)
  p.box(0,21,37,36,2,19,red)
  hip(p.at(0,23,37),40,21,3.5,gold)
  stair(p.at(0,-6,38),32,19,41,46)
  for(const t of signs){
   const q=p.at(t*35,-5,53)
   for(let i=0;i<3;i++){
    q.box(0,-10,i*5-5,33,12-i*1.9,5.1,stone)
    q.box(0,2-i*1.9,i*5-5,33,.28,5.1,0x547838)
   }
   for(let k=-3;k<=3;k++)q.col(k*4,2,-4,.23,1.24,white)
  }
 })
 // Twin courts and the central tower, with pale bands over brick and copper roofs.
 site(26548,30657,92,133,66,.04,p=>{
  const brick=0x843931,copper=0x9eb6a7
  for(const s of signs){
   for(const [u,v,a,n] of [[s*32,0,-s*PI/2,22],[0,s*56,s===1?0:PI,14]]){
    const face=p.at(u,0,v,a),w=n*5.85
    face.box(0,-5,0,w,29,18,brick)
    for(const h of [3.2,8,16,21.9,23.7])face.box(0,h,0,w+.42,.66,18.96,white)
    for(let k=0;k<n;k++){
     const x=(k-(n-1)/2)*5.85
     face.box(x-2.64,0,9.29,.65,22,1.1,white)
     for(const h of [4.1,9.1,17.1])face.box(x,h,9.12,3.2,h===9.1?5.6:3.3,.24,0x253238)
     for(let j=0;j<8;j++){
      const arc=t=>[x+1.82*C(t),19.7+1.88*S(t),9.38]
      face.line(arc(j*PI/8),arc((j+1)*PI/8),.18,white)
      tri(face(x,19.7,9.3),face(...arc(j*PI/8)),face(...arc((j+1)*PI/8)),0x24343a)
     }
    }
    hip(face.at(0,24.1,0),w+.8,19,4.3,copper,copper,0)
   }
   for(const t of signs){
    const q=p.at(s*32,0,t*56)
    q.box(0,-2,0,20,30,20,brick)
    for(const h of [4,9,16,22,26])q.box(0,h,0,20.8,1,20.8,white)
    hip(q.at(0,28,0),21,21,6,copper,copper,0)
   }
  }
  p.box(0,-4,0,64,26,14,white)
  hip(p.at(0,22,0),64,16,5,copper,copper,0)
  const b=p.at(34,0,0,-PI/2)
  b.box(0,-4,0,18,51,18,brick)
  b.box(0,0,10,23,16,7,white)
  for(let i=-1;i<=1;i++)arch(b.at(6*i,0,14.7),2.52,7,1,white,true)
  for(const s of signs)for(const t of signs)b.box(s*8,15,t*8,2,33,2,white)
  for(let i=0;i<4;i++){
   const face=b.at(0,0,0,i*PI/2)
   for(let j=-1;j<=1;j++){
    face.box(j*4.2,22,9.02,1.62,20,.22,0x382c2c)
    face.box(j*4.2,39,9.2,2.6,.45,.31,white)
    face.box(j*4.2,44.4,9.2,2.6,.54,.33,white)
   }
   face.box(0,46.7,9.61,20,.53,1.1,stone)
  }
  b.box(0,46,0,19,3,19,white)
  prism(...b(0,49,0),9.25,8.4,9.5,8,0x34393b,wall)
  for(let i=0;i<8;i++)b.col(8.85*C(i*PI/4),49,8.85*S(i*PI/4),.92,10,white)
  prism(...b(0,58,0),10,9.7,1.6,8,white,wall)
  prism(...b(0,59.6,0),9.7,1,6.3,8,copper,metal)
 })
 // Northern hillside museum and ceremonial complex. Positions beyond the
 // high-detail GIS rectangle are estimates in the existing terrain frame.
 const jade=0x458984,ochre=0xdab978
 site(30250,23778,190,85,41,-.065,p=>{
  p.box(0,-15,0,180,25,77,stone)
  p.box(0,10,-9,161,16,55,ochre)
  p.box(0,10,29,169,3,23,white)
  p.box(0,1,38.65,167,8.7,.46,0x2b3537)
  for(const t of signs)for(let u=30;u<=70;u+=6)p.box(t*u,14,19,4.6,1,.27,white)
  for(const t of signs){
   const q=p.at(t*46,0,0)
   q.box(0,24,16,40,.73,4,white)
   for(let u=-4;u<=4;u++){
    q.box(u*4.1,20,18.7,2.8,3,.4,0x4c6160)
    q.box(u*4.1,13,40,.38,.9,.42,white)
   }
   q.box(0,13.72,40,35,.19,.22,white)
  }
  for(let j=-18;j<=18;j++)p.col(j*4.55,0,39,.47,10,white)
  for(const s of signs){
   for(const [u,v,H] of [[75,21,20],[65,-21,27],[40,-11,27]]){
    p.box(s*u,9,v,24,H-9,25,ochre)
    p.box(s*u,H-1,v,25,1.5,26,white)
    hip(p.at(s*u,H+.5,v),29,29,6.2,jade,gold,.29)
   }
   p.box(s*52,13,20,45,.9,1,white)
   stair(p.at(16*s,-5,40),12,18,31,36)
   for(let j=0;j<4;j++){
    const v=44+j*7
    p.box(55*s,-11,v,61,14-j*1.8,7.3,stone)
    p.box(55*s,3-j*1.8,v,61,.32,7,0x537643)
   }
  }
  p.box(0,25,0,50,7,28,0x374240)
  for(let i=-5;i<=5;i++)p.col(i*4.7,25,15,.62,7,white)
  hip(p.at(0,32,0),58,36,8,jade,gold,.23)
  arch(p.at(0,13,20),4,6,1.5,ochre,true)
 })
 site(30241,23878,48,14,27,-.065,p=>gate(p,3,45,jade,ochre))
 site(28688,26382,86,58,31,-.08,p=>{
  p.box(0,-9,0,90,14,59,white)
  p.box(0,5,0,62,8,30,red)
  for(let j=-5;j<=5;j++)p.box(j*5.35,5,15.1,4.4,7,.5,0x46281e)
  for(let j=-6;j<=6;j++)p.col(5.35*j,5,19,.72,9,red)
  hip(p.at(0,13,0),78,49,6,gold)
  p.box(0,17,0,59,3,31,red)
  hip(p.at(0,20,0),68,37,11,gold)
  stair(p.at(0,0,29),28,5,14,14)
 })
 for(const s of signs)site(28694+54*s,26456-4*s,17,117,15,-.08,p=>{
  p.box(0,-8,0,13,16,111,red)
  for(let v=-49;v<=49;v+=7){
   p.box(-s*6.54,1,v,.45,6,5,0x5f3326)
   p.col(-s*8,-4,v+3.2,.46,12,red)
  }
  hip(p.at(0,8,0,PI/2),116,19,6,gold)
 })
 site(28701,26541,54,22,19,-.08,p=>{
  for(let k=-4;k<=4;k++)p.col(k*5.5,-5,0,.88,15,red)
  hip(p.at(0,10,0),57,24,9,gold)
 })

 // Eastern glass tower and projecting canopy share the existing podium footprint.
 site(31529,30431,45,40,90,.018,p=>{
  p.box(0,20,0,43,65,39,0x497486,glass)
  for(let i=0;i<4;i++){
   const face=p.at(0,0,0,i*PI/2),r=i%2?21.6:19.6,w=i%2?39:43
   for(let j=-8;j<=8;j++)face.box(j*w/17,24,r,.35,61,.43,0xb0bac1,metal)
   for(let j=0;j<5;j++)face.box(0,25+j*14.8,r,w+.5,.74,.79,0xc1c9cb,metal)
  }
  p.box(0,85,0,33,4.5,26,0x788887)
  for(let j=-2;j<=2;j++)p.box(j*5,89,0,3.8,1,14,0xa4afb0)
  p.box(-8,23,21,55,1.5,10,0xc3cacf,metal)
 })
 // Long pitched roofs on the former factory wings. Keep the courtyards open.
 for(let s of signs){
  site(31436-s*.82,30253+s*40.7,163,11,20,.022,p=>{
   p.box(0,14,0,162,2,10,0x73554a)
   hip(p.at(0,16,0),163,11,3.6,0x454948,0x6b706b,0)
   for(let j=-6;j<=6;j++)p.box(j*12,17.7,0,4,2.2,2.6,0x838580)
  })
 }
 // The lattice crown and illuminated fascia at the Ximen junction.
 site(26076,30337,24,22,53,-.51,p=>{
  p.box(0,30,0,20,4,18,0x737d7b)
  for(let i=0;i<2;i++){
   p.box(0,5,20+i*1.3,23,25,1.5,i?0x708497:0x293943,glass)
  }
  for(let j=-5;j<=5;j++)p.box(j*2.1,4,22.3,.41,26,.34,0xdfe6e5,wall)
  p.box(0,7,22.67,17,12,.55,0x395775,.362)
  for(let j=0;j<7;j++){
   const a=j*PI/6
   const top=[9*C(a),47-7*C(a),8*S(a)]
   p.line([9*C(a),34,8*S(a)],top,.23,0xc9cece,metal)
   if(j)for(let i=0;i<4;i++){
    const t=a-PI/6
    p.line([9*C(t),34+(13-7*C(t))*(i+1)/4,8*S(t)],[top[0],34+(top[1]-34)*(i+1)/4,top[2]],.22,white,metal)
   }
  }
 })
}
