import {units} from './units.js'
import {createFleet} from './fleet.js'
// High-detail aerospace skin synthesis & 3D airframe builder. Local -Z points to nose. Units: metres.
const {cos:C,sin:S,PI}=Math;
const sum=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(x=>x*k);
const unit=a=>mul(a,1/(Math.hypot(...a)||1)),cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
const col=x=>((x&255)<<16)+(x&65280)+(x>>16)
function skins(gloss){
 const el=document.createElement('canvas');el.width=el.height=2048;let p=el.getContext('2d',{willReadFrequently:true}),s=247;
 let rand=()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296);
 const rect=(x,y,w,h,c)=>{p.fillStyle=c;p.fillRect(x,y,w,h)}
 function path(ps,c,l=0,d=[]){p.beginPath();ps.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));if(l){p.strokeStyle=c;p.lineWidth=l;p.setLineDash(d);p.stroke()}else{p.fillStyle=c;p.fill()}}
 function mark(x,y,sz,txt,c='#253445'){p.fillStyle=c;p.font='900 '+sz+'px Arial';p.save();if(p.getTransform().a<0){p.translate(x*2+p.measureText(txt).width,0);p.scale(-1,1)}p.fillText(txt,x,y);p.restore()}
 // Independent specular/roughness finish map: bright = polished metal/clearcoat, dark = matte grime/seams
 const finish=document.createElement('canvas');finish.width=finish.height=2048
 const g=finish.getContext('2d',{willReadFrequently:true})
 g.fillStyle='#888888';g.fillRect(0,0,2048,2048)
 for(let i=0;i<3000;i++){
  let x=rand()*2048,y=rand()*2048,r=14+rand()*86
  let v=g.createRadialGradient(x,y,0,x,y,r)
  v.addColorStop(0,rand()>.48?'#ffffff42':'#0000004a');v.addColorStop(1,'#00000000')
  g.fillStyle=v;g.fillRect(x-r,y-r,r*2,r*2)
 }
 // Relief / height map stored in paint.a (128 = neutral flush skin)
 const relief=document.createElement('canvas');relief.width=relief.height=2048
 const q=relief.getContext('2d',{willReadFrequently:true})
 q.fillStyle='#808080';q.fillRect(0,0,2048,2048)
 function dot(ctx,x,y,r,c){ctx.beginPath();ctx.arc(x,y,r,0,2*PI);ctx.fillStyle=c;ctx.fill()}
 function rivet(x,y,r=1.65){
  g.setTransform(p.getTransform())
  dot(g,x,y,r+.5,'#4c4c4c');dot(g,x,y,r-.2,'#efefef')
  if(rand()<.11){
   const l=8+rand()*34
   path([[x-r,y],[x+r,y],[x+rand()*2.2,y+l]],'#151a241c')
   g.fillStyle='#16161634';g.fillRect(x-.8,y,1.5,l)
  }
  dot(p,x,y,r+.28,'#26323e54');dot(p,x-.2,y-.22,r-.25,'#bcc4cc88')
  dot(q,x,y,r+.22,'#545454');dot(q,x,y,r-.32,'#a4a4a4')
 }
 const seam=(...ps)=>{
  q.setTransform(p.getTransform())
  g.setTransform(p.getTransform())
  g.beginPath();ps.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y))
  g.lineWidth=7.5;g.strokeStyle='#1c1c1c28';g.stroke()
  g.lineWidth=2.6;g.strokeStyle='#f2f2f27a';g.stroke()
  g.lineWidth=1.2;g.strokeStyle='#242424cc';g.stroke()
  path(ps,'#1419230c',10);path(ps,'#0c152214',4.2);path(ps.map(([x,y])=>[x+.8,y+.8]),'#f2f8ff58',1.2);path(ps,'#1c273376',1.3)
  q.beginPath();ps.forEach(([x,y],i)=>i?q.lineTo(x,y):q.moveTo(x,y))
  q.strokeStyle='#686868';q.lineWidth=2.2;q.stroke()
  q.strokeStyle='#484848';q.lineWidth=1.2;q.stroke()
  for(let i=1;i<ps.length;i++){
   let [x,y]=ps[i-1],dx=ps[i][0]-x,dy=ps[i][1]-y,len=Math.hypot(dx,dy)
   if(len<1)continue
   dx/=len;dy/=len
   for(let d=9;d<len-6;d+=16){
    rivet(x+d*dx-4.5*dy,y+d*dy+4.5*dx,1.45)
   }
  }
 }
 function hatch(x,y,w,h,r=5){
  q.setTransform(p.getTransform())
  g.setTransform(p.getTransform())
  g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=rand()<.5?'#efefef52':'#28282848';g.fill()
  g.lineWidth=3.6;g.strokeStyle='#f6f6f6c4';g.stroke()
  g.lineWidth=1.4;g.strokeStyle='#242424';g.stroke()
  const lip=p.createLinearGradient(x,y,x+w*.22,y+h)
  for(let [a,c] of [[0,'#121b2528'],[.12,'#f8fbff18'],[.66,'#e5ebf40a'],[1,'#141e291d']])lip.addColorStop(a,c)
  p.beginPath();p.roundRect(x,y,w,h,r);p.fillStyle=lip;p.fill()
  p.strokeStyle='#1c202d22';p.lineWidth=3.6;p.stroke()
  const trail=p.createLinearGradient(x,y+h,x,y+h+28)
  trail.addColorStop(0,'#1c1e2124');trail.addColorStop(1,'#1c1e2100')
  for(let i=0;i<5;i++)rect(x+w*rand(),y+h,1+rand()*2.5,8+rand()*22,trail)
  p.lineWidth=1.4;p.strokeStyle='#1c2a3868';p.stroke()
  const pillow=q.createRadialGradient(x+w*.5,y+h*.5,1,x+w*.5,y+h*.5,Math.max(w,h)*.6)
  pillow.addColorStop(0,'#888888');pillow.addColorStop(1,'#7d7d7d')
  q.beginPath();q.roundRect(x,y,w,h,r);q.fillStyle=pillow;q.fill()
  q.lineWidth=1.5;q.strokeStyle='#484848';q.stroke()
  for(let m of [x+5,x+w-5])for(let b of [y+5,y+h-5])rivet(m,b,1.9)
 }
 rect(0,0,2048,2048,'#919eab')
 // Subtle pre-shading & sun-bleached panel variation across F-16V tactical grey coat
 for(let i=0;i<620;i++){let x=rand()*1450,y=rand()*2048,r=rand()*95+18,gr=p.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,rand()>.5?'#0f1c301a':'#ffffff22');gr.addColorStop(1,'#ffffff00');rect(x-r,y-r,r*2,r*2,gr)}
 for(let side=0;side<2;side++){
  p.save();if(side){p.translate(1440,0);p.scale(-1,1)}
  // Two-tone Gunship Grey / Neutral Grey tactical disruptive camouflage spine
  path([[721,540],[658,475],[615,730],[572,864],[325,1182],[510,1112],[456,1440],[650,1397],[568,1782],[722,1792]],'#3c4d6359')
  path([[720,735],[595,916],[628,994],[556,1106],[639,1104],[590,1570],[720,1634]],'#2e405272')
  // Anti-glare matte dark gunship spine ahead of canopy
  path([[721,250],[668,260],[652,485],[721,495]],'#252f3a88')
  for(let yy of [207,281,357,432,512,575,627,665,725,813,865,911,925,985,1040,1145,1215,1290,1330,1377,1450,1515,1606,1620,1675,1700,1720,1750])seam([721,yy],[631,yy],[595,yy+36])
  for(let x of [610,627,650,677,684])seam([x,741],[x,1448],[x-15,1525],[x-15,1677])
  for(let x of [632,669]){
   for(let y of [730,950,1043,1169,1402,1555]){rect(x,y,24,35,'#4b5b6b42');rect(x+2,y+2,20,31,'#8f9ca858');rect(x+4,y+4,3,3,'#313e4b66')}
  }
  // M61A1 Vulcan rotary cannon cooling louvers & gun-gas soot streak
  for(let y=944;y<984;y+=4.5)rect(615,y,42,2.8,'#1f272c')
  const soot=p.createLinearGradient(635,950,625,1210)
  soot.addColorStop(0,'#14161a5c');soot.addColorStop(.45,'#1c1f2428');soot.addColorStop(1,'#1c1f2400')
  rect(612,950,46,260,soot)
  seam([585,857],[84,1288]);seam([606,893],[90,1319]);seam([564,1002],[254,1279],[163,1279],[163,1432]);seam([578,1140],[404,1277],[400,1440])
  seam([101,1338],[582,1338],[625,1284]);seam([110,1351],[572,1351]);seam([210,1223],[210,1430]);seam([532,978],[532,1420]);seam([449,1034],[449,1426])
  seam([330,1115],[330,1428]);seam([272,1168],[272,1428])
  seam([594,1439],[280,1634],[277,1930]);seam([590,1477],[319,1651],[319,1924]);seam([579,1631],[331,1754])
  for(let x=165;x<525;x+=79){rect(x,1351,9,13,'#3c4452');rect(x+2,1362,5,33,'#e0e4e3')}
  for(let i=0;i<380;i++){let x=585+rand()*120,y=590+rand()*1010;rect(x,y,rand()*3,25+rand()*62,'#1e20221c')}
  // Tapered rescue-orange & charcoal wing bands + slime formation light strips
  path([[63,1038],[246,1038],[141,1470],[60,1470]],'#233342')
  path([[181,1080],[215,1080],[117,1460],[82,1460]],'#ffac1a')
  path([[233,1080],[240,1080],[144,1460],[138,1460]],'#edf2f4')
  path([[235,1512],[377,1512],[321,1964],[224,1950]],'#273649')
  path([[342,1520],[361,1520],[302,1964],[284,1964]],'#ffb21d')
  path([[547,1425],[542,1691],[517,1818],[399,1812]],'#54637578')
  // Electroluminescent formation ("slime") strip panel on forward fuselage
  rect(603,618,9,68,'#303a34');rect(605,621,5,62,'#c8e29b')
  for(let [x,y,w,h] of [[210,1300,53,30],[339,1260,51,39],[468,1155,45,62],[231,1390,90,33],[417,1391,77,32],[368,1685,58,27],[370,1799,112,30],[558,1526,29,61],[471,1631,45,37]])hatch(x,y,w,h)
  for(let k=0;k<7;k++){
   let x=219+50*k
   seam([x,1430],[x+39,1430])
   for(let y of [1363,1416])rivet(x,y,2.35)
  }
  for(let [x,y,r] of [[365,1320,11],[486,1265,14],[496,1548,16],[490,1761,10]]){
   dot(p,x,y,r+2,'#1a2835d4');dot(p,x,y,r,'#8a99a7')
   for(let i=0;i<6;i++)rivet(x+(r-3)*C(i*PI/3),y+(r-3)*S(i*PI/3),1.55)
  }
  for(let i=0;i<190;i++){
   let x=155+rand()*414,y=1126+rand()*720
   rect(x,y,.5+rand()*1.8,rand()*72+12,rand()>.3?'#15223220':'#e2e7f22a')
  }
  for(let i=0;i<68;i++){let x=216+rand()*367,y=1070+rand()*320;rect(x,y,9,2,'#2f435294');rect(x,y+4,6,1,'#2f4352a4')}
  mark(452,1311,16,'NO STEP');mark(299,1311,16,'NO STEP');mark(420,1719,13,'CAUTION')
  mark(612,562,11,'RESCUE','#e09b2d');mark(588,835,10,'DANGER  INTAKE','#9e2f28')
  // Low-vis tactical roundel
  p.save();p.translate(320,1206);p.scale(.79,.79);for(let [r,c] of [[48,'#2e3e50'],[43,'#bcc4ca'],[38,'#374757']]){p.fillStyle=c;p.beginPath();p.arc(0,0,r,0,PI*2);p.fill()}path([[-65,-13],[-14,-13],[0,-25],[14,-13],[65,-13],[24,3],[0,25],[-24,3]],'#e4e9eb');path([[-31,-6],[0,5],[31,-6],[0,17]],'#3e5061');p.restore()
  p.restore()
 }
 // F-16V vertical stabilizer panel
 rect(1440,0,608,690,'#23303d');path([[1440,0],[2048,0],[2048,83],[1440,135]],'#ffaf19');path([[1440,146],[2048,96],[2048,102],[1440,154]],'#fff')
 path([[1440,381],[1742,181],[1679,281],[1867,212],[1620,384],[1697,291]],'#dce3e6')
 path([[1440,545],[2048,346],[2048,466],[1440,609]],'#405060')
 for(let y of [30,69,116,224,333,447,538])seam([1441,y],[2038,y])
 seam([1907,103],[1850,550]);seam([1645,140],[1598,585])
 mark(1653,418,76,'016','#e8eeee');mark(1658,450,18,'SKYRIDGE   /  NZ','#e8eeee')
 // Four individually painted tail panels in the second atlas strip
 const colors=[
  ['#55604b','#353f33','#cfba78','064','#ece9d5'],
  ['#505c67','#3a4350','#929da9','035','#bdc6cc'],
  ['#d1d3cd','#b23222','#e5542e','130','#303f48'],
  ['#284561','#355e8b','#ff7941','101','#f1f5f6']]
 colors.forEach(([base,tone,band,id,text],i)=>{
  p.save();q.save();p.translate(1440+(i%2)*304,700+Math.floor(i/2)*348)
  rect(0,0,304,348,base)
  path([[0,12],[304,12],[304,55],[0,132]],tone)
  path([[0,124],[304,46],[304,60],[0,139]],band)
  path([[26,244],[300,209],[300,219],[26,249]],band)
  path([[0,267],[304,234],[304,334],[167,281],[0,325]],tone)
  seam([4,22],[300,22]);seam([7,235],[300,201]);seam([20,8],[20,339]);seam([261,4],[261,344])
  hatch(191,245,52,31)
  mark(60,183,77,id,text);mark(65,204,15,'SKYRIDGE   /   NZ',text)
  for(let j=0;j<95;j++)rect(rand()*254,rand()*340,5+rand()*39,rand()*2,'#1820311d')
  q.restore();p.restore()
 })
 // Repeating neutral PBR stressed-skin panel texture in bottom-right 512x512 tile (1472..1984)
 p.save();q.save();p.translate(1472,1472);q.translate(1472,1472)
 rect(-12,-12,540,540,'#a9a9a9')
 for(let y of [0,125,218,310,435])for(let x of [0,124,232,302,400]){
  rect(x,y,rand()*71+50,rand()*112+52,rand()>.52?'#ffffff16':'#11172019')
 }
 for(let y of [0,125,218,310,435,512])seam([-4,y],[516,y])
 for(let x of [18,124,232,302,400,473])seam([x,-3],[x,127],[x-10,154],[x-10,285],[x,310],[x,514])
 for(let [x,y,w,h] of [[44,44,57,31],[146,33,66,73],[151,181,53,85],[246,46,36,55],[311,213,57,44],[74,345,32,30],[243,346,39,50],[24,455,67,34],[429,342,24,70]])hatch(x,y,w,h)
 for(let x of [37,334]){
  for(let y=146;y<185;y+=5.5){rect(x,y,28,2,'#262626');rect(x+1,y+2,28,1,'#dcdcdc')}
  rect(x,397,46,2,'#444444b2');rect(x,401,36,2,'#444444b2')
  mark(x,394,9,'SR  03','#424245')
 }
 for(let j=0;j<340;j++)rect(512*rand(),512*rand(),rand()*3,52*rand(),rand()>.5?'#0c172219':'#faf0e817')
 for(const [x,y] of [[74,95],[265,203],[352,281],[158,422]]){
  for(let i=0;i<5;i++){
   const u=x+i*8
   rivet(u,y,2.2)
   const len=19+rand()*49
   path([[u-1,y+2],[u+1.6,y+2],[u-.6,y+len]],'#2e1f112d')
  }
  rect(x-2,y-13,25,3,'#262a3282')
  rect(x-2,y-8,17,1.5,'#21283172')
 }
 for(let i=0;i<1300;i++){
  const x=rand()*505,y=rand()*498
  rect(x,y,.3+rand()*1.3,rand()*15,rand()>.5?'#22272c26':'#ffffff1e')
 }
 q.restore();p.restore()
 // Airflow micro-scratches & anisotropic brushed-metal grain
 g.resetTransform();p.resetTransform()
 for(let i=0;i<19500;i++){
  let x=rand()*2048,y=rand()*2048,h=.7+rand()**3*30,a=(rand()-.5)*.17
  if(i%9===1)a+=1.22
  const l=[[x,y],[x+S(a)*h,y+C(a)*h]]
  g.beginPath();g.moveTo(x,y);g.lineTo(...l[1]);g.lineWidth=.5+rand()*.74;g.strokeStyle='#f2f2f2a6';g.stroke()
  path(l,i%3?'#22253322':'#fefeff28',.32+rand()*.72)
 }
 const mask=g.getImageData(0,0,2048,2048).data
 for(let i=0;i<gloss.length;i++)gloss[i]=Math.min(255,Math.max(0,mask[i*4]+(rand()-.5)*20))
 const im=p.getImageData(0,0,2048,2048),a=im.data,H=q.getImageData(0,0,2048,2048).data
 // Add subtle stressed-skin "oil-canning" quilting wave to relief height channel (a[i+3])
 // so sun specular reflections ripple organically across riveted structural bays!
 for(let y=0;y<2048;y++){
  const sy=S(y*PI/42),sy2=S(y*PI/128)
  for(let x=0;x<2048;x++){
   const i=(y*2048+x)*4,k=(rand()-.5)*6
   const quilt=(S(x*PI/38)*sy*1.4 + S(x*PI/108)*sy2*.8)
   a[i+3]=Math.min(255,Math.max(0,H[i]+quilt+k*.3))
   a[i]=Math.min(255,Math.max(0,a[i]+k))
   a[i+1]=Math.min(255,Math.max(0,a[i+1]+k))
   a[i+2]=Math.min(255,Math.max(0,a[i+2]+k))
  }
 }
 // Pack procedural camouflage & thermal oxidation noise into GB channels of neutral tile (1472..1984)
 const field=new Float32Array(64*64)
 for(let i=0;i<field.length;i++)field[i]=rand()*2-1
 const smooth=t=>t*t*(3-2*t)
 const mix=(a,b,t)=>a+(b-a)*t
 function n(x,y){
  const i=Math.floor(x),j=Math.floor(y),u=smooth(x-i),v=smooth(y-j)
  const row=r=>mix(field[(i&63)+64*(r&63)],field[((i+1)&63)+64*(r&63)],u)
  return mix(row(j),row(j+1),v)
 }
 for(let y=0;y<512;y++)for(let x=0;x<512;x++){
  const u=x*.019,v=y*.015,i=4*((1472+y)*2048+1472+x)
  const h=n(u+.48*n(v,u),v+.53*n(u,v))+.34*n(2*u,2.3*v)+.12*n(5.12*u,4.5*v)+.036*n(11*u,13*v)
  a[i+1]=Math.min(255,Math.max(0,128+116*h))
  a[i+2]=Math.min(255,Math.max(0,128+73*n(x*.031,y*.011)+36*n(x*.093,y*.012)+13*n(x*.43,y*.039)))
 }
 return a
}
export function build(engine){
 let data=new Float32Array(engine.memory.buffer,engine.buf(5),1900000),idx=0,groups={}
 new Uint8Array(engine.memory.buffer,engine.buf(4),2048**2*4).set(skins(new Uint8Array(engine.memory.buffer,engine.buf(17),2048**2)))
 let textured=false
 function group(key,fn){let start=idx;fn();groups[key]=[start,idx]}
 const uv=([x,y,z])=>[720+x*126,1000+z*123],sideuv=([x,y,z])=>[x>0?2043-(z-2.65)*146:1443+(z-2.65)*146,568-(y-.5)*169];
 function tri(a,b,c,m=0,g=.55,uvs=uv,normals=null){
  let n=unit(cross(sub(b,a),sub(c,a)));data[idx++]=col(m);data[idx++]=g;
  const panel=textured&&m&&g>.3&&g<1.31
  const vertical=Math.abs(n[0])>Math.abs(n[1])
  ;[a,b,c].forEach((v,j)=>{let u=panel?[-4096-(vertical?v[1]:v[0])*137,v[2]*141]:uvs(v);data.set([...v,...u,...(normals?normals[j]:n)],idx);idx+=8})
 }
 function quad(a,b,c,d,m,g,uvs=uv){tri(a,b,c,m,g,uvs);tri(a,c,d,m,g,uvs)}
 function loaf(st,m=0,g=.7,count=32,off=0,uvs=uv){
  const pt=([z,r,h,y,x=off],i)=>[x+r*C(2*PI*i/count),y+h*S(2*PI*i/count),z]
  let rings=st.map((v,j)=>Array.from({length:count+1},(_,i)=>{
   let dx=sub(pt(v,i+1),pt(v,i-1)),dz=sub(pt(st[Math.min(st.length-1,j+1)],i),pt(st[Math.max(0,j-1)],i));
   return [pt(v,i),unit(cross(dx,dz))]
  }))
  for(let j=1;j<st.length;j++)for(let i=0;i<count;i++){
   let a=rings[j-1][i],b=rings[j-1][i+1],c=rings[j][i+1],d=rings[j][i];
   tri(a[0],b[0],c[0],m,g,uvs,[a[1],b[1],c[1]]);tri(a[0],c[0],d[0],m,g,uvs,[a[1],c[1],d[1]])
  }
 }
 function box(x,y,z,w,h,d,m,g=.2){const v=i=>[x+(i&1?w:-w)/2,y+(i&2?h:-h)/2,z+(i&4?d:-d)/2];for(let [a,b,c,d] of [[0,1,3,2],[4,5,7,6],[0,1,5,4],[2,3,7,6],[0,2,6,4],[1,3,7,5]])quad(v(a),v(b),v(c),v(d),m,g)}
 function foil(rows,m=0,g=.4,tail=false){
  let last;for(let [x,z1,z2,y,t] of rows){
   const arr=[[0,0],[.054,.69],[.27,1],[.73,.63],[1,.12],[1,-.12],[.65,-.7],[.19,-.86],[.035,-.47],[0,0]].map(([u,v])=>tail?[y+t*v,x,z1+(z2-z1)*u]:[x,y+t*v,z1+(z2-z1)*u])
   if(last)for(let i=1;i<arr.length;i++)quad(last[i-1],last[i],arr[i],arr[i-1],m,g,tail?sideuv:uv)
   last=arr
  }
 }
 // 0: F-16V Block 70 Fighting Falcon — Pitot/AOA probes, AN/AAQ-33 Sniper XR pod, GE F110 turbine core, 3D ACES II cockpit
 group('fuselage',()=>{
  // Nose pitot needle + AESA radome with static diverter ring
  loaf([[-8.46,.005,.005,-.124],[-7.94,.021,.021,-.121],[-7.88,.034,.034,-.12]],0xa2abb2,1.18,12)
  loaf([[-7.91,.018,.018,-.12],[-7.63,.108,.105,-.115],[-7.31,.21,.19,-.10],[-6.68,.365,.32,-.055],[-6.06,.46,.408,-.015],[-5.67,.51,.459,.02]],0x5d6875,.52,36)
  loaf([[-5.68,.515,.46,.02],[-5.62,.52,.46,.02]],0x354452,.78,36)
  // Forward-to-aft blended wing-body fuselage (36-segment smooth cross-sections)
  loaf([[-5.63,.52,.46,.02],[-5.33,.545,.49,.041],[-4.8,.566,.52,.056],[-4.15,.602,.565,.078],[-3.2,.657,.606,.09],[-2.2,.68,.645,.094],[-1.68,.75,.668,.098],[-1,.796,.714,.049],[0,.84,.757,.003],[1.1,.87,.77,-.041],[2.8,.88,.781,-.064],[4,.831,.75,-.079],[5,.787,.72,-.092],[5.72,.713,.678,-.109],[5.98,.706,.666,-.11]],0,.72,36)
  // Dorsal avionics spine + refueling slipway markings
  loaf([[-1.95,.28,.281,.65],[-1.1,.35,.185,.712],[-.46,.327,.141,.73],[1.23,.27,.096,.719],[2.84,.166,.067,.715]],0,.64,24)
  // Diverter NSI / MCID lower intake lip, boundary-layer splitter strut & deep compressor S-duct
  loaf([[-3.04,.64,.43,-.56],[-2.95,.696,.462,-.579],[-2.12,.734,.504,-.599],[-1.21,.765,.58,-.548],[.08,.816,.601,-.46],[2.32,.797,.56,-.369],[4.6,.665,.48,-.309]],0,.68,32)
  loaf([[-3.045,.615,.392,-.562],[-1.85,.54,.35,-.54],[-1.82,.02,.02,-.52]],0x101720,.08,26)
  box(0,-.54,-2.88,.034,.68,.42,0x58636d,.65)
  box(0,-.131,-2.94,1.06,.083,.31,0x636e78,.62)
  // AN/AAQ-33 Sniper XR electro-optical targeting pod on starboard chin pylon
  box(.54,-.52,-1.95,.08,.18,.78,0x545f69,.58)
  loaf([[-2.92,.02,.02,-.66],[-2.68,.11,.11,-.66],[-.92,.11,.11,-.66],[-.74,.05,.05,-.66]],0x49535d,.64,14,.54)
  quad([.47,-.61,-2.84],[.61,-.61,-2.84],[.61,-.72,-2.66],[.47,-.72,-2.66],0x25697a,2.46)
  for(let s of [-1,1]){
   // AIFF "bird-slicer" antennas ahead of canopy + AOA probes
   box(s*.11,.515,-5.38,.018,.115,.16,0x7d8790,.74)
   box(s*.05,.522,-5.52,.016,.10,.14,0x7d8790,.74)
   box(s*.525,.05,-6.18,.07,.022,.09,0x949ea6,.95)
   foil([[s*.4,-4.85,5.53,.016,.346],[s*.68,-3.84,5.7,.049,.281],[s*.92,-2.69,5.77,.071,.16],[s*1.22,-1.67,5.85,.044,.078],[s*1.46,-.94,3.2,.042,.019]])
   foil([[s*.82,-2.01,2.817,.126,.166],[s*1.48,-1.435,2.83,.142,.122],[s*3.3,.125,2.84,.128,.085],[s*4.89,1.49,2.86,.096,.046],[s*4.97,1.558,2.86,.096,.01]])
   // Wingtip LAU-129 missile launch rails, static wicks & navigation strobes
   loaf([[.92,.014,.014,.091],[1.18,.062,.064,.086],[3.02,.062,.056,.085],[3.16,.02,.028,.084]],0x525e68,.62,12,s*4.98)
   box(s*4.98,.088,2.08,.055,.115,1.98,0x49545e,.58)
   box(s*4.989,.123,2.94,.106,.056,.16,s>0?0x30ffb6:0xff2116,-2.2)
   box(s*1.074,.076,4.973,.32,.23,1.45,0x6e7981,.62)
   // Double-sided ventral stabilizing fins
   quad([s*.55,-.52,3.51],[s*.65,-1.05,4.72],[s*.69,-1.12,5.44],[s*.51,-.533,5.18],0x67727d,.6)
   quad([s*.51,-.533,5.18],[s*.69,-1.12,5.44],[s*.65,-1.05,4.72],[s*.55,-.52,3.51],0x67727d,.6)
   for(let k=0;k<5;k++)box(s*.719,.376,-.957+k*.071,.114,.032,.042,0x202b39)
  }
  // Swept vertical stabilizer (split around movable rudder cutout y=1.162..3.037, u=0.72..1.0), drag-chute fairing & tail strobe
  loaf([[.48,.027,.02,.767],[1.78,.194,.177,.738],[2.83,.275,.224,.764],[4.65,.254,.242,.709],[5.69,.19,.184,.545],[6.21,.14,.138,.492],[6.38,.02,.023,.493]],0,.64)
  foil([[.61,1.65,5.991,0,.152],[.934,2.508,6.043,0,.138],[1.162,2.923,6.10,0,.122]],0,.38,true)
  {
   const finFwd=([y,z1,z2,t])=>[[.72,.64],[.27,1],[.054,.69],[0,0],[.035,-.47],[.19,-.86],[.65,-.7],[.72,-.64]].map(([u,v])=>[t*v,y,z1+(z2-z1)*u])
   const a=finFwd([1.162,2.923,6.10,.122]),b=finFwd([3.037,4.874,6.39,.059])
   for(let i=1;i<a.length;i++)quad(a[i-1],a[i],b[i],b[i-1],0,.38,sideuv)
   quad(a[a.length-1],a[0],b[0],b[b.length-1],0x48525c,.42,sideuv)
  }
  foil([[3.037,4.874,6.39,0,.059],[3.29,5.115,6.38,0,.044],[3.31,5.13,6.38,0,.006]],0,.38,true)
  loaf([[4.954,.01,.012,3.207],[5.129,.08,.083,3.208],[6.375,.064,.072,3.208],[6.49,.01,.01,3.21]],0x485259,.42,14)
  box(0,3.208,6.406,.122,.071,.067,0xf8f9d3,-1.6)
  // GE F110-GE-132 engine shroud, carbon-fiber/titanium turkey-feather petals & glowing flameholder rings
  for(let [z,r,c] of [[5.93,.713,0x30343b],[6.035,.715,0x7b7871],[6.13,.704,0x24272a],[6.226,.713,0x838582],[6.314,.698,0x333336]])loaf([[z,r,r,-.117],[z+.099,r,r,-.117]],c,1.28,48)
  for(let i=0;i<24;i++){
   function pt(k,r,z){let t=(i+k)*2*PI/24;return [C(t)*r,S(t)*r-.117,z]}
   quad(pt(0,.694,6.319),pt(1,.694,6.319),pt(1,.582,7.173),pt(0,.582,7.173),0x25242a,.84)
   quad(pt(.06,.707,6.353),pt(.946,.707,6.353),pt(.85,.6,7.115),pt(.16,.6,7.115),[0x655f5c,0x8a817b,0x595657,0x776a61][i%4],1.16)
   quad(pt(.2,.706,6.384),pt(.82,.706,6.384),pt(.78,.701,6.435),pt(.2,.701,6.435),0xb2a693,1.3)
   quad(pt(.17,.629,6.93),pt(.853,.629,6.93),pt(.85,.619,7.003),pt(.17,.619,7.003),0x524d50,1.22)
   quad(pt(.15,.617,7.009),pt(.85,.617,7.009),pt(.844,.611,7.052),pt(.16,.611,7.052),0x998d81,1.26)
   quad(pt(0,.582,7.173),pt(1,.582,7.173),pt(1,.541,7.172),pt(0,.541,7.172),0xaba397,1.1)
   quad(pt(0,.541,7.172),pt(1,.541,7.172),pt(1,.485,6.42),pt(0,.485,6.42),i%2?0x3f261b:0x251b19,.32)
   tri(pt(0,.485,6.42),pt(1,.485,6.42),[0,-.117,6.36],0x2b1b15,.25)
   if(i%2===0){
    quad(pt(0,.36,6.45),pt(1,.36,6.45),pt(1,.31,6.45),pt(0,.31,6.45),0xc96228,-1.2)
    quad(pt(0,.21,6.43),pt(1,.21,6.43),pt(1,.16,6.43),pt(0,.16,6.43),0xe57c32,-1.35)
   }
  }
  // 3D F-16V ACES II reclined 30-deg cockpit interior, JHMCS pilot & glowing WAC HUD
  box(0,.24,-3.65,.62,.12,1.62,0x141a21,.25)
  for(const s of [-1,1])box(s*.26,.35,-3.68,.13,.13,1.38,0x1f2730,.36)
  loaf([[-4.62,.13,.08,.50],[-4.26,.29,.15,.57],[-4.10,.26,.13,.56]],0x151b22,.32,12)
  quad([-.105,.62,-4.28],[.105,.62,-4.28],[.095,.77,-4.16],[-.095,.77,-4.16],0x74ffc8,-1.9)
  box(0,.59,-3.32,.26,.54,.11,0x20262e,.35)
  box(0,.87,-3.18,.21,.18,.13,0x2c343d,.42)
  box(0,.97,-3.17,.085,.04,.05,0xf0b429,.65)
  loaf([[-3.66,.21,.14,.49],[-3.42,.22,.15,.53],[-3.31,.13,.11,.57]],0x37493f,.38,12)
  loaf([[-3.65,.03,.03,.76],[-3.58,.125,.135,.77],[-3.46,.132,.142,.78],[-3.36,.095,.105,.76],[-3.32,.02,.02,.74]],0xf0f4f7,.92,14)
  loaf([[-3.67,.02,.02,.75],[-3.60,.118,.088,.76],[-3.52,.124,.082,.765]],0x183246,2.46,12)
  // Canopy sill, gold trim & aft canopy frame BEFORE transparent gold-iridium bubble canopy!
  const bubble=[[-5.21,.04,.04,.476],[-4.91,.295,.31,.514],[-4.5,.41,.50,.541],[-4.02,.462,.6,.568],[-3.67,.469,.615,.586],[-3.24,.465,.59,.61],[-2.68,.449,.494,.64],[-2.23,.403,.364,.656],[-1.82,.298,.25,.691],[-1.54,.192,.17,.706],[-1.22,.02,.012,.769]]
  loaf(bubble.map(([z,w,h,y])=>[z,w+.035,h*.43,y-.006]),0x252d32,.52)
  for(let s of [-1,1]){
   const side=bubble.map(([z,w,h,y])=>[z,.018,.021,y+.048,s*(w+.007)])
   loaf(side,0xc5a573,1.31,10)
   for(let i=2;i<8;i++){
    let [z,w,h,y]=bubble[i]
    for(let f of [0,.5]){
     let [z1,w1,h1,y1]=bubble[i+1]
     box(s*(w+f*(w1-w)+.019),y+f*(y1-y)+.036,z+f*(z1-z),.026,.038,.042,0x9ba2a5,1.27)
    }
   }
  }
  loaf([[-2.86,.468,.534,.644],[-2.794,.463,.522,.648]],0x1f2930,.77,48)
  loaf([[-2.802,.467,.53,.648],[-2.782,.466,.525,.649]],0xab9076,1.26,48)
  loaf(bubble,0x19344a,2.32,48)
 })
 // Movable F-16V rudder panel (hinge axis [0,1.162,5.210] -> [0,3.037,5.966])
 group('rudder',()=>{
  const b0=[-.082,1.165,5.215],b1=[.082,1.165,5.215],b2=[.016,1.165,6.10],b3=[-.016,1.165,6.10]
  const t0=[-.040,3.034,5.970],t1=[.040,3.034,5.970],t2=[.008,3.034,6.39],t3=[-.008,3.034,6.39]
  quad(b1,b2,t2,t1,0,.38,sideuv)
  quad(b3,b0,t0,t3,0,.38,sideuv)
  quad(b0,b1,t1,t0,0x48525c,.42,sideuv)
  quad(b2,b3,t3,t2,0x48525c,.42,sideuv)
  quad(b0,b3,b2,b1,0x48525c,.42,sideuv)
  quad(t0,t1,t2,t3,0x48525c,.42,sideuv)
 })
 for(let s of [-1,1]){
  group('wing'+s,()=>foil([[s*1.46,2.83,3.565,.12,.061],[s*4.89,2.857,3.423,.095,.039],[s*4.95,2.858,3.405,.096,.009]]))
  group('tail'+s,()=>foil([[s*.882,3.58,6.3,-.127,.089],[s*1.28,3.939,6.584,-.167,.087],[s*2.824,5.41,7.043,-.28,.063],[s*2.938,5.526,6.901,-.284,.006]]))
 }
 group('gear',()=>{for(let s of [1,-1,0]){
  let z=s?.83:-3.05,x=s*1.27
  box(x*.77,-1.08,z,.14,.52,.142,0x9ba3a6,.86)
  box(x*.82,-1.48,z,.105,.46,.108,0xd8e0e6,1.25)
  box(x*.88,-1.64,z,.51,.13,.13,0x867f75,.72)
  if(!s)box(0,-1.14,z-.10,.15,.12,.09,0xfff7dd,-2.2)
  for(let i=0;i<20;i++){
   let pt=(k,d,r=.345)=>[x+d,-1.727+C(k*PI/10)*r,z+S(k*PI/10)*r]
   quad(pt(i,-.118),pt(i,.118),pt(i+1,.118),pt(i+1,-.118),0x1d2024,.16)
   for(let d of [-.118,.118]){tri(pt(i,d),pt(i+1,d),pt(i,d,0),0x191c21,.22);tri(pt(i,d*1.03,.202),pt(i+1,d*1.03,.202),pt(i,d*1.03,0),0xa4abb0,.92)}
  }
 }})
 textured=true
 createFleet({group,tri,quad,loaf,foil,box,uv})
 textured=false
 units({group,loaf,box,foil,tri,quad})
 // IMPORTANT: 'field' MUST remain the final group in build() because gpu.js reads groups.field[1] as total vertex float count!
 group('field',()=>{
  // Main runway pavement, blast pads, parallel taxiway & high-speed turnoffs
  box(0,.02,0,76,.4,2700,0x424750,.217);box(0,0,0,142,.29,2820,0x848276,.24)
  box(66,.015,0,26,.36,2420,0x4a4f58,.217)
  for(const zOff of [-1080,-360,360,1080])box(45,.018,zOff,32,.37,34,0x464b54,.217)
  box(96,.015,0,58,.36,560,0x585d64,.24)
  // Parallel yellow taxiway centerline
  box(66,.22,0,.75,.04,2380,0xe8b938,.35)
  for(let s of [-1,1]){
   box(s*35,.25,0,1.6,.05,2695,0xefeee7,.35)
   for(let i=-1330;i<1350;i+=48){box(s*37,.36,i,1.46,.22,1.5,0xffcb6d,-1.75);if(s===1)box(0,.24,i,1.9,.045,25,0xefeee7,.35)}
   for(let e of [-1,1]){
    // Runway threshold piano keys, aiming point blocks, touchdown zone & green/red threshold light bars
    for(let k=0;k<6;k++)box(s*(5+4.7*k),.265,e*1291,2.6,.06,47,0xf3efe4,.35)
    box(s*17,.269,e*1011,7.4,.05,58,0xf1efe6,.35)
    for(const td of [1145,865,715])box(s*14,.265,e*td,4.2,.05,24,0xefeee7,.35)
    for(let lx=-32;lx<=32;lx+=8)box(lx,.38,e*1346,1.3,.24,1.3,e>0?0x38ff8e:0xff3528,-2.1)
    // PAPI 4-light precision approach path indicator bar
    for(let pIdx=0;pIdx<4;pIdx++)box(-45-pIdx*3.4,.45,e*1040,1.6,.35,1.6,pIdx<2?0xfff6dd:0xff2d20,-2.3)
   }
  }
  // 5 Arched Military Aircraft Hangars with corrugated roof ribs, blast doors & apron service carts
  for(let j=-2;j<=2;j++){
   const hz=j*108
   box(102,4.5,hz,60,9,80,0x6e808a,.46)
   for(let a=0;a<8;a++){
    const t0=(a/8-.5)*PI*.76,t1=((a+1)/8-.5)*PI*.76
    const x0=102+32*S(t0),y0=8.8+8.2*C(t0),x1=102+32*S(t1),y1=8.8+8.2*C(t1)
    quad([x0,y0,hz-42],[x1,y1,hz-42],[x1,y1,hz+42],[x0,y0,hz+42],a%2?0xc5ccd2:0xb4bdc4,.62)
   }
   box(72,4.8,hz,1.2,9.4,62,0x22303e,.38)
   box(71.2,9.8,hz,1.6,.8,66,0xd99b2e,.5)
   // Apron floodlights & ground power/fuel carts
   box(71.4,10.6,hz-22,1.2,.6,2.4,0xfff2cf,-1.8);box(71.4,10.6,hz+22,1.2,.6,2.4,0xfff2cf,-1.8)
   box(66,1.2,hz+44,3.4,2.2,6.2,0xd9a12b,.48)
  }
  // Air Traffic Control Tower with tapered concrete shaft, flared tinted glass cab, catwalk & radar dome
  box(102,16,-361,13,32,13,0xd8d4cc,.38);box(102,33.5,-361,17,4,17,0xc6c1b8,.42)
  loaf([[-371,9.5,9.5,35.5],[-372,11.6,11.6,41.2],[-350,11.6,11.6,41.2],[-351,9.5,9.5,35.5]],0x193c52,2.42,4,102)
  box(102,42.2,-361,23.5,1.8,23.5,0xded8cc,.45)
  box(102,45.2,-361,3.2,4.5,3.2,0x7a858e,.6)
  box(102,48.2,-361,9.5,2.4,1.2,0xe6ecef,.82)
  box(102,50.5,-361,1.2,1.2,1.2,0xff2e1f,-2.4)
  // Fuel farm adjacent to ATC tower
  for(const fx of [92,112])loaf([[-418,6.5,6.5,6],[-405,6.5,6.5,6]],0xd2dadf,.62,16,fx)
 })
 if(idx>data.length)throw Error('Mesh size '+idx+' exceeds '+data.length)
 return groups
}
