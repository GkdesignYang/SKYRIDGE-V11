// Shared local GIS format. See BEIJING.md, SHANGHAI.md and TAIPEI.md for ODbL data and accuracy.
const layouts={
 4:{name:'beijing',X:19456,Z:17920,magic:0x424a4332,count:45989,treeCount:48286,scale:2,bias:10000,standaloneDEM:true},
 2:{name:'shanghai',X:12288,Z:22272,i:440,j:810,magic:0x53484131,count:8229,treeCount:13346},
 3:{name:'taipei',X:25344,Z:28416,i:920,j:1032,magic:0x54504531,count:36567,treeCount:33303}
}
const W=8192,D=4096,demBytes=328*176*2
export function inCore(x,z,id=3){
 const {X,Z}=layouts[id]
 if(id===4)return x>=X&&x<X+15360&&z>=Z&&z<Z+15360
 return x>=X&&x<X+W&&z>=Z&&z<Z+D
}
export async function loadCore(id=3){
 const layout=layouts[id],rev=id===4?"?v=11.5":"",prefix='./'+layout.name
 const [response,grid]=await Promise.all([fetch(prefix+'-core.bin'+rev),(async()=>{
   const img=new Image()
   img.src=prefix+'-grid.png'+rev
   await img.decode()
   if(img.width!==4096||img.height!==(id===4?4096:2048))throw Error('City grid size')
   return img
 })()])
 if(!response.ok)throw Error('City data '+response.status)
 const bytes=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 const data=new DataView(bytes)
 if(data.getUint32(0)!==layout.magic||data.getUint32(4,true)!==layout.count)throw Error('City data version')
 return {data,grid,layout}
}

// The same samples feed WASM height queries and the WebGL terrain mesh.
const banks=[[[20950,20970,155],[21050,20978,169],[21182,20983,189],[21325,21088,165],[21565,21218,110],[21720,21256,48]],[[29325,26590,55],[29625,26586,62],[29860,26572,67],[30110,26613,64],[30500,26696,57],[30900,26770,58],[31375,26970,48]]]
export function applyGround({data,layout:{i,j,treeCount,standaloneDEM}},dem){
 if(standaloneDEM)return
 // Reconnect the low channel where the coarse DEM contains bridge-deck returns.
 // Cross sections interpolate the neighbouring banks. Preserve elevated land.
 if(i===920){
  function channel(cuts,alongX){
   for(let k=1;k<cuts.length;k++){
    const [a,b,w]=cuts[k-1],[A,B,W]=cuts[k]
    for(let u=Math.ceil(a/27.2);u*27.2<A;u++){
     const t=(u*27.2-a)/(A-a),m=b+(B-b)*t,r=w+(W-w)*t
     for(let v=Math.floor((m-r-54)/27.2);v*27.2<=m+r+54;v++){
      const q=alongX?2048*v+u:2048*u+v,dist=Math.abs(v*27.2-m)-r
      if(dem[q]>272)continue
      const shore=Math.max(0,Math.min(1,dist/54))
      dem[q]=Math.min(dem[q],Math.round(32+shore*shore*(3-2*shore)*136))
     }
    }
   }
  }
  channel(banks[0],false)
  channel(banks[1],true)
 }
 let p=data.byteLength-treeCount*5-demBytes
 for(let z=j;z<j+176;z++)for(let x=i;x<i+328;x++,p+=2)dem[z*2048+x]=data.getUint16(p,true)
}

export function appendCore({data,layout:{X,Z,treeCount,scale=7,bias=2000,standaloneDEM}},prefix,ground,begin,end){
 const taipei=X===25344
 const offset=standaloneDEM?0:demBytes
 const count=data.getUint32(4,true)
 // Extra Beijing geometry is counted first so damaged buildings, software draw
 // ranges and WebGL uploads all refer to the same contiguous vertex buffer.
 const details=new Uint8Array(count),plant=new Uint8Array(count)
 let extra=0
 if(taipei){
  // Size the same packed buffer up front. Cap dimensions are centimetres.
  let cursor=12
  for(let a=0;a<count;a++){
   const n=data.getUint8(cursor),rings=data.getUint8(cursor+1),idx=data.getUint16(cursor+2,true)
   const height=data.getUint16(cursor+4,true)*.1,flag=data.getUint8(cursor+6)
   cursor+=13+rings+4*n+idx
   if(flag&128){
    const width=Math.min(data.getUint16(cursor+4,true),data.getUint16(cursor+6,true))
    if(width>=700&&height>=25){plant[a]=1;extra+=90}
    else if(width>=500&&height<25&&a%6===1){plant[a]=2;extra+=72}
    cursor+=12
   }
  }
 }
 if(standaloneDEM){
  let cursor=12
  for(let a=0;a<count;a++){
   const n=data.getUint8(cursor),rings=data.getUint8(cursor+1),idx=data.getUint16(cursor+2,true)
   const height=data.getUint16(cursor+4,true)*.1,flag=data.getUint8(cursor+6)
   // 16 eave segments, three roof slopes and a fascia replace the four planar sides.
   if((flag&143)===131)extra+=360
   cursor+=13+rings
   const east=X+(data.getUint16(cursor,true)-bias)/scale,south=Z+(data.getUint16(cursor+2,true)-bias)/scale
   if(flag===3&&height>=7&&east>25302&&east<26128&&south>26600&&south<27650){
    details[a]=3;extra+=390
   }
   if(n===4&&idx===6&&rings===1&&(flag&15)!==3){
    if(height<=9&&!(flag&128)&&east>22500&&east<28800&&south>24340&&south<30200){
     details[a]=1;extra+=18 // four roof slopes replace two flat triangles
    }else if(height>=40&&(flag&128)){
     details[a]=2;extra+=48 // raised parapet and coping
    }
   }
   if(height>=35&&(flag&128)&&(flag&15)!==3&&east>28400&&south>23600&&south<30700){
    const cap=cursor+4*n+idx
    if(Math.min(data.getUint16(cap+4,true),data.getUint16(cap+6,true))>=900){
     plant[a]=1
     extra+=90 // three screened plant volumes, five faces each
    }
   }
   cursor+=4*n+idx+((flag&128)?12:0)
  }
 }
 const verts=new Float32Array(prefix.length+12*(data.getUint32(8,true)+extra))
 verts.set(prefix)
 let p=12,v=prefix.length
 const u8=()=>data.getUint8(p++),u16=()=>{p+=2;return data.getUint16(p-2,true)}
 const tiles=[{first:0,n:v/12,always:true}]
 const x=new Float64Array(256),z=new Float64Array(256),rings=new Uint8Array(256)
 let nx=0,ny=0,nz=0,r=0,g=0,b=0,m=0
 function vertex(a,y,c,u=0,vv=0){
  verts[v++]=a;verts[v++]=y;verts[v++]=c;verts[v++]=u;verts[v++]=vv
  verts[v++]=nx;verts[v++]=m===.35?1:ny;verts[v++]=nz
  verts[v++]=r;verts[v++]=g;verts[v++]=b;verts[v++]=m
 }
 function wall(i,j,lo,hi,datum=null){
  const dx=x[j]-x[i],dz=z[j]-z[i],len=Math.hypot(dx,dz)||1
  nx=dz/len;nz=-dx/len;ny=0
  const local=(standaloneDEM||taipei)&&datum!==null&&len>=3.2&&(m===.437||m===.737||m===.353)
  const u=local?4096:0,U=local?u+Math.max(1,Math.round(len/(m===.737?2.55:3.6))):0
  const levels=m===.353?1:local?Math.max(1,Math.round((hi-datum)/(m===.737?3.9:3.1))):0
  const bottom=local?(lo-datum)*levels/Math.max(1,hi-datum):0
  vertex(x[i],lo,z[i],u,bottom);vertex(x[i],hi,z[i],u,levels);vertex(x[j],hi,z[j],U,levels)
  vertex(x[i],lo,z[i],u,bottom);vertex(x[j],hi,z[j],U,levels);vertex(x[j],lo,z[j],U,bottom)
 }
 function roof(i,j,k,y){
  nx=nz=0;m=.35
  vertex(x[i],y,z[i]);vertex(x[k],y,z[k]);vertex(x[j],y,z[j])
 }
 let tile=null
 for(let a=0;a<count;a++){
  const n=u8(),nr=u8(),indices=u16(),h=u16()/10,flag=u8()
  const color=[u8()/255,u8()/255,u8()/255],top=[u8()/255,u8()/255,u8()/255]
  for(let i=0;i<nr;i++)rings[i]=u8()
  let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity,low=Infinity,high=-Infinity
  let longest=0,angle=0
  for(let i=0;i<n;i++){
   x[i]=X+(u16()-bias)/scale;z[i]=Z+(u16()-bias)/scale
   const y=ground(x[i],z[i])
   low=Math.min(low,y);high=Math.max(high,y)
   minX=Math.min(x[i],minX);maxX=Math.max(x[i],maxX)
   minZ=Math.min(z[i],minZ);maxZ=Math.max(z[i],maxZ)
  }
  const id=Math.floor((z[0]-Z)/512)*32+Math.floor((x[0]-X)/512)+(h>=56?2000:0)
  if(!tile||tile.id!==id){
   tile={id,first:v/12,n:0,x0:minX,x1:maxX,z0:minZ,z1:maxZ,y:0,tall:h>=56}
   tiles.push(tile)
  }
  tile.x0=Math.min(tile.x0,minX);tile.x1=Math.max(tile.x1,maxX)
  tile.z0=Math.min(tile.z0,minZ);tile.z1=Math.max(tile.z1,maxZ)
  for(let i=0,j=rings[0]-1;i<rings[0];j=i++){
   const dx=x[i]-x[j],dz=z[i]-z[j],l=dx*dx+dz*dz
   if(l>longest){angle=Math.atan2(dz,dx);longest=l}
  }
  const c=Math.cos(angle),s=Math.sin(angle)
  let l=Infinity,t=Infinity,q=-Infinity,f=-Infinity
  for(let i=0;i<n;i++){
   const u=c*x[i]+s*z[i],w=c*z[i]-s*x[i]
   l=Math.min(l,u);q=Math.max(q,u);t=Math.min(t,w);f=Math.max(f,w)
  }
  const cx=((l+q)*c-(t+f)*s)/2,cz=((l+q)*s+(t+f)*c)/2
  const barbican=standaloneDEM&&((Math.abs(cx-24230)<1&&Math.abs(cz-23575.5)<1)||(Math.abs(cx-24231.5)<1&&Math.abs(cz-23559.5)<1))
  // The Imperial Vault has its own circular shell. Retain the GIS footprint under its plinth.
  const vault=standaloneDEM&&flag===131&&Math.abs(cx-27089)<1&&Math.abs(cz-31490)<1
  const base=ground(cx,cz),y=barbican?62:vault?base+1.3:Math.max(base+h,high+.5)
  const building=begin(cx,cz,(q-l)/2,(f-t)/2,angle,Math.min(base,low),y,70+h)
  building.vStart=v
  const glass=(flag&15)===1&&h>27||h>87
  r=glass?color[0]*.68:color[0];g=glass?color[1]*.85:color[1];b=color[2];m=glass?.737:(flag&15)===2&&X===12288?.447:.437
  const heritage=standaloneDEM&&(flag&15)===3
  if(standaloneDEM&&!heritage){
   // One stable tint per footprint. Glazing ranges from steel blue to dark teal.
   const tone=Math.sin(cx*.173+cz*.067)*.5+.5
   if(glass){
    r*=.56+.56*tone;g*=.75+.32*tone;b*=.84+.17*tone
   }else{
    const brick=h>13&&tone<.24
    r*=brick?.92:.81+.22*tone;g*=brick?.72:.84+.16*tone;b*=brick?.66:.91+.08*tone
   }
   const roofTone=.76+.23*(.5+.5*Math.sin(cz*.68+cx*.337))
   for(let i=0;i<3;i++)top[i]*=roofTone
  }
  if(taipei){
   const tint=.5+.5*Math.sin(.151*cx+.269*cz)
   if(glass){
    r*=.67+.39*tint;g*=.84+.22*tint;b*=.93+.07*tint
   }else{
    const clay=h>9&&tint<.19
    r*=clay?.85:.84+.18*tint;g*=clay?.735:.86+.15*tint;b*=clay?.684:.89+.12*tint
   }
   // Occasional weathered green and red sheet-metal extensions between pale roofs.
   if(h<24&&(flag&128)&&tint>.74){
    const finish=tint>.93?[.58,.36,.29]:[.32,.52,.49]
    for(let i=0;i<3;i++)top[i]=finish[i]
   }else for(let i=0;i<3;i++)top[i]*=.8+.16*tint
  }
  if(barbican){m=.354;r=.38;g=.368;b=.34}
  if(heritage){
   m=(flag&128)||details[a]===3?.353:.38
   const drift=.94+.09*Math.sin(cx*1.3+cz*.82)
   r=.65*drift;g=.225*drift;b=.153*drift
  }
  let start=0
  for(let k=0;k<nr;k++){
   const stop=start+rings[k]
   for(let i=start,j=stop-1;i<stop;j=i++)wall(j,i,low-2,y,base)
   start=stop
  }
  ;[r,g,b]=top
  if(heritage){
   if(cx>26790&&cz>30580){r=.17;g=.32;b=.5}
   else if(!(flag&128)){r=.46;g=.36;b=.24}
  }
  if(details[a]===1){
   // Keep each eave on the surveyed perimeter. Run the ridge parallel to its longest edge.
   p+=indices
   const rise=Math.min(2.9,(f-t)*.29,(q-l)*.23)
   const ridge=[]
   for(let i=0;i<4;i++){
    const along=((x[i]-cx)*c+(z[i]-cz)*s)*.78
    ridge.push([cx+along*c,cz+along*s])
   }
   m=.38;r=.32;g=.335;b=.36
   for(let i=0;i<4;i++){
    const j=(i+1)%4,dx=x[j]-x[i],dz=z[j]-z[i]
    const len=Math.hypot(dx,dz)||1
    const [ax,az]=ridge[i],[bx,bz]=ridge[j]
    const pitch=Math.atan2(rise,Math.abs((ax-x[i])*dz-(az-z[i])*dx)/len)
    nx=dz/len*Math.sin(pitch);ny=Math.cos(pitch);nz=-dx/len*Math.sin(pitch)
    vertex(x[i],y,z[i]);vertex(ax,y+rise,az);vertex(bx,y+rise,bz)
    vertex(x[i],y,z[i]);vertex(bx,y+rise,bz);vertex(x[j],y,z[j])
   }
   building.topY=building.curTopY=y+rise
  }else for(let i=0;i<indices;i+=3)roof(u8(),u8(),u8(),y)
  if(details[a]===2){
   // A recessed roof within a perimeter wall, aligned with the mapped footprint.
   const lift=glass?1.25:.84
   for(let i=0;i<4;i++){
    const j=(i+1)%4
    m=.38;r=top[0]*1.09;g=top[1]*1.09;b=top[2]*1.09
    wall(i,j,y,y+lift)
    const ax=x[i]+(cx-x[i])*.036,az=z[i]+(cz-z[i])*.036
    const bx=x[j]+(cx-x[j])*.036,bz=z[j]+(cz-z[j])*.036
    m=.35;nx=nz=0;r=.75;g=.74;b=.71
    vertex(x[i],y+lift,z[i]);vertex(ax,y+lift,az);vertex(bx,y+lift,bz)
    vertex(x[i],y+lift,z[i]);vertex(bx,y+lift,bz);vertex(x[j],y+lift,z[j])
   }
   ;[r,g,b]=top
  }
  if((flag&128)||details[a]===3){
   const fitted=details[a]===3
   const ox=fitted?cx:X+(u16()-bias)/scale,oz=fitted?cz:Z+(u16()-bias)/scale
   const w=fitted?(q-l)*.5:u16()/(vault?400:200),d=fitted?(f-t)*.5:u16()/(vault?400:200)
   const ang=fitted?angle:u16()/100-10,cap=fitted?y+Math.min(5.7,Math.min(w,d)*.47):y+u16()/100
   for(let i=0;i<4;i++){
    const u=i===0||i===3?-w:w,vv=i<2?-d:d
    x[i]=ox+u*Math.cos(ang)-vv*Math.sin(ang);z[i]=oz+u*Math.sin(ang)+vv*Math.cos(ang)
   }
   if(standaloneDEM&&(flag&15)===3){
    // Beijing: turned eaves with a shadowed timber fascia, oriented along each GIS cap.
    const eave=Math.min(.89,Math.min(w,d)*.20),rise=cap-y
    const point=(i,t)=>{
     const k=Math.floor(i/4)%4,u=i%4*.5-1
     const sx=k===0?u:k===1?1:k===2?-u:-1,sz=k===0?-1:k===1?u:k===2?1:-u
     const U=sx*((w+eave)*(1-t)+Math.max(.10,w-d*.76)*t)
     const V=sz*((d+eave)*(1-t)+Math.max(.10,d-w*.76)*t)
     return [ox+U*Math.cos(ang)-V*Math.sin(ang),y+rise*(.47*t+.53*t*t+.115*(1-t)*u**6),oz+U*Math.sin(ang)+V*Math.cos(ang)]
    }
    function panel(A,B,C,D){
     const [u,vv,w]=B.map((val,j)=>val-A[j]),[l,o,t]=D.map((val,j)=>val-A[j])
     const ax=vv*t-w*o,ay=w*l-u*t,az=u*o-vv*l,mag=Math.hypot(ax,ay,az)||1
     nx=ax/mag;ny=ay/mag;nz=az/mag
     for(const a of [A,B,C,A,C,D])vertex(...a)
    }
    const blue=cx>26790&&cz>30580
    const tint=.96+.075*Math.sin(ox*.215+oz)
    for(let i=0;i<16;i++){
     const a=point(i,0),b1=point(i+1,0)
     m=.38;r=.21;g=.19;b=.145
     panel(a,b1,[b1[0],b1[1]-.55,b1[2]],[a[0],a[1]-.55,a[2]])
     m=.351
     r=(blue?.19:.875)*tint;g=(blue?.285:.502)*tint;b=(blue?.386:.17)*tint
     for(const [lo,hi] of [[0,.28],[.28,.65],[.65,1]])
      panel(point(i,lo),point(i+1,lo),point(i+1,hi),point(i,hi))
    }
    for(let i=0;i<4;i++){const P=point(i*4,1);x[i]=P[0];z[i]=P[2]}
   }else{
   m=.38;r*=.83;g*=.83;b*=.83
   for(let i=0;i<4;i++)wall(i,(i+1)%4,y,cap)
   }
   roof(0,1,2,cap);roof(0,2,3,cap)
   building.topY=building.curTopY=cap
   if(plant[a]===2){
    // Octagonal stainless water tank with a shallow conical cap.
    const R=.83,H=cap+1.7
    for(let j=0;j<8;j++){
     const t=Math.PI*j/4
     x[j]=ox+R*Math.cos(t);z[j]=oz+R*Math.sin(t)
    }
    for(let j=0;j<8;j++){
     const k=(j+1)%8
     m=.86;r=.61;g=.64;b=.64
     wall(j,k,cap,H)
     ny=.97;nx*=.21;nz*=.21
     vertex(x[j],H,z[j]);vertex(ox,H+.18,oz);vertex(x[k],H,z[k])
    }
    building.topY=building.curTopY=H+.18
   }
   if(plant[a]===1){
    // Place the service core and paired cooling units inside the mapped roof cap.
    const height=Math.min(2.85,h*.036),ca=Math.cos(ang),sa=Math.sin(ang)
    for(const j of [-1,0,1]){
     const H=cap+(j?height*.59:height)
     for(let k=0;k<4;k++){
      const u=(j?.36:-.29)*w+(k===0||k===3?-1:1)*w*(j?.19:.25)
      const v=(j*.28+(k<2?-1:1)*(j?.17:.34))*d
      x[k]=ox+u*ca-v*sa;z[k]=oz+u*sa+v*ca
     }
     m=.38;r=.34;g=.37;b=.38
     for(let k=0;k<4;k++)wall(k,(k+1)%4,cap,H)
     r=j?.47:.68;g=j?.52:.68;b=j?.52:.64
     roof(0,1,2,H);roof(0,2,3,H)
    }
    building.topY=building.curTopY=cap+height
   }
  }
  tile.y=Math.max(tile.y,building.topY);tile.n=v/12-tile.first
  end(v)
 }
 if(v!==verts.length||data.byteLength-p!==offset+treeCount*5)throw Error('City geometry size')
 p+=offset
 const trees=new Float32Array(treeCount*8)
 for(let i=0;i<trees.length;i+=8){
  const a=X+u16()/scale,c=Z+u16()/scale,rad=u8()/20
  trees.set([a,ground(a,c)-.25,c,rad*2.15,rad*2.75,4+(i/8)%4,.85,2],i)
 }
 if(taipei){
  let state=350331
  const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
  const more=[]
  function tree(u,v,r){
   more.push(u,ground(u,v)-.34,v,2.12*r,r*(2.3+rand()*.72),4+Math.floor(rand()*4),.64+rand()*.24,2)
  }
  // Hillside clusters and outer garden rows. Leave the approaches and forecourts open.
  for(const [cx,cz,rx,rz] of [[30250,23778,462,318],[27979,26380,345,252],[28688,26382,313,228]]){
   for(let i=-rx;i<=rx;i+=9)for(let j=-rz;j<=rz;j+=9){
    const u=i+rand()*8,v=j+rand()*8
    if((u/rx)**2+(v/rz)**2>1||rand()<.14||ground(cx+u,cz+v)<9)continue
    if(cx===30250&&Math.abs(u)<112&&v>-58&&v<135)continue
    if(cx===27979&&Math.abs(u*.976+v*.218)<78&&Math.abs(v*.976-u*.218-22)<78)continue
    if(cx===28688&&Math.abs(u-.08*v)<73&&v>-50)continue
    tree(cx+u,cz+v,4+rand()*2.8)
   }
  }
  const c=Math.cos(.493),s=Math.sin(.493)
  for(const side of [-1,1]){
   for(let i=7;i<529;i+=7.4){
    for(const j of [129,139]){
     if(i>60&&i<190&&j<135)continue
     tree(27125+c*i-s*side*j,31026+s*i+c*side*j,3.4+rand()*1.4)
    }
    if(i>219&&i<383)tree(27125+c*i-s*side*34,31026+s*i+c*side*34,2.7)
   }
   for(let i=-53;i<=53;i+=7)tree(26548+side*56-.04*i,30657+i,3.54)
  }
  // River park planting follows the same cross sections as the terrain.
  for(const [k,path] of banks.entries())for(let j=1;j<path.length;j++){
   const [a,b,r]=path[j-1],[A,B,R]=path[j]
   for(let u=a;u<A;u+=7)for(const sign of [-1,1]){
    const t=(u-a)/(A-a)
    for(let l=0;l<5;l++){
     const v=b+t*(B-b)+sign*(r+t*(R-r)+37+l*10+rand()*7)
     const x=k?u:v,z=k?v:u
     if(k?Math.abs(x-29845+.286*(z-26491))<25:Math.abs(z-21190+.249*(x-20910))<24)continue
     if(ground(x,z)>6.8&&rand()>.21)tree(x+rand()*5,z+rand()*5,3.2+rand()*2.4)
    }
   }
  }
  for(const side of [-1,1]){
   for(let u=-65;u<=65;u+=6){
    if(Math.abs(u)>18)tree(27979+u*.976-.218*74,26380+.218*u+.976*74,3.8+rand()*1.5)
    if(Math.abs(u)>19)tree(30250+u,23861-.065*u,3.5+rand())
   }
   for(let i=-65;i<60;i+=7){
    tree(31341+side*141-i*.15,30394+i+side*21,3.4)
   }
  }
  const canopy=new Float32Array(trees.length+more.length)
  canopy.set(trees);canopy.set(more,trees.length)
  return {verts,tiles,trees:canopy}
 }
 // Supplement the thin park canopy in the aerial views; keep the axial courts clear.
 if(standaloneDEM){
  const extra=[]
  let seed=8236
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  function tree(x,z,r,kind=4){
   extra.push(x,ground(x,z)-.34,z,r*2.25,r*(2.35+random()*.71),kind+Math.floor(random()*4),.65+random()*.22,3)
  }
  for(let z=30712;z<31936;z+=9)for(let x=26685;x<27496;x+=9){
   const u=x-27063-(z-30923)*.046
   if(Math.abs(u)<23||Math.abs(u)<99&&z<31075||
      Math.abs(u)<76&&z>31427&&z<31586||Math.abs(u)<110&&z>31658&&z<31906||
      Math.abs(z-30923)<9||Math.abs(z-31789)<10||Math.abs(z-31306)<9||
      Math.abs(u+256)<9||Math.abs(u-251)<8||random()<.12)continue
   tree(x+random()*6,z+random()*6,3.85+random()*2.7)
  }
  for(const sign of [-1,1]){
   for(let z=26638;z<27562;z+=7.7){
    if(Math.abs(z-27100)<26)continue
    tree(25715+.041*(z-27100)+sign*369,z,3.7+random()*1.8)
   }
   for(let u=-342;u<342;u+=8){
    if(Math.abs(u)<99)continue
    tree(25715+u+sign*20,27100+sign*490-.041*u,4+random()*1.6)
   }
   for(let k=0;k<2;k++)for(let i=-24;i<25;i++){
    const a=i*.114+sign*.42
    tree(29984+Math.cos(a)*(123+k*10),25673+Math.sin(a)*(145+k*10),3.8+random()*1.7)
   }
  }
  // Groves around the barbican and sports grounds, and CBD street planting.
  // The vertex pass clips candidate roots against roads, water and footprints.
  for(const [cx,cz,rx,rz,density] of [[24230,23576,368,302,10],[29984,25673,480,401,10],[31512,27752,945,812,15]]){
   for(let i=-rx;i<rx;i+=density)for(let j=-rz;j<rz;j+=density){
    const x=cx+i+random()*density,z=cz+j+random()*density
    if(cx===24230&&Math.abs(i)<78&&Math.abs(j)<48)continue
    if(cx===29984&&(Math.hypot(i/118,j/138)<1||Math.hypot(x-29561.5,z-25528.5)<80))continue
    if(cx===31512&&(Math.max(Math.abs(x-31620),Math.abs(z-27674))<57||
       Math.max(Math.abs(x-31435),Math.abs(z-27454))<93))continue
    if(Math.sin(x*.043)+Math.cos(z*.074)<random()*1.8-1.4)continue
    tree(x,z,3.3+random()*2.15)
   }
  }
  // Clear old scatter from paving, sports fields and the inner moat.
  const canopy=new Float32Array(trees.length+extra.length)
  let write=0
  for(let i=0;i<trees.length;i+=8){
   const x=trees[i],z=trees[i+2],u=Math.abs(x-27063-.046*(z-30923))
   if((u<82&&z>30837&&z<31070)||(u<18&&z>31052&&z<31789)||
      Math.hypot(x-27089,z-31505)<64||Math.hypot(x-27103,z-31789)<68||
      Math.hypot((x-29984)/110,(z-25673)/132)<1||
      (Math.abs(x-25715-.041*(z-27100))<96&&z>27003&&z<27584))continue
   canopy.set(trees.subarray(i,i+8),write);write+=8
  }
  canopy.set(extra,write)
  return {verts,tiles,trees:canopy.subarray(0,write+extra.length)}
 }
 return {verts,tiles,trees}
}
