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
export function applyGround({data,layout:{i,j,treeCount,standaloneDEM}},dem){
 if(standaloneDEM)return
 let p=data.byteLength-treeCount*5-demBytes
 for(let z=j;z<j+176;z++)for(let x=i;x<i+328;x++,p+=2)dem[z*2048+x]=data.getUint16(p,true)
}

export function appendCore({data,layout:{X,Z,treeCount,scale=7,bias=2000,standaloneDEM}},prefix,ground,begin,end){
 const offset=standaloneDEM?0:demBytes
 const count=data.getUint32(4,true)
 // Extra Beijing geometry is counted first so damaged buildings, software draw
 // ranges and WebGL uploads all refer to the same contiguous vertex buffer.
 const details=new Uint8Array(count)
 let extra=0
 if(standaloneDEM){
  let cursor=12
  for(let a=0;a<count;a++){
   const n=data.getUint8(cursor),rings=data.getUint8(cursor+1),idx=data.getUint16(cursor+2,true)
   const height=data.getUint16(cursor+4,true)*.1,flag=data.getUint8(cursor+6)
   cursor+=13+rings
   const east=X+(data.getUint16(cursor,true)-bias)/scale,south=Z+(data.getUint16(cursor+2,true)-bias)/scale
   if(n===4&&idx===6&&rings===1&&(flag&15)!==3){
    if(height<=9&&!(flag&128)&&east>22500&&east<28800&&south>24340&&south<30200){
     details[a]=1;extra+=18 // four roof slopes replace two flat triangles
    }else if(height>=40&&(flag&128)){
     details[a]=2;extra+=48 // raised parapet and coping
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
  const local=standaloneDEM&&datum!==null&&len>=3.2&&(m===.437||m===.737)
  const u=local?4096:0,U=local?u+Math.max(1,Math.round(len/(m===.737?2.55:3.6))):0
  const levels=local?Math.max(1,Math.round((hi-datum)/(m===.737?3.9:3.1))):0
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
  const base=ground(cx,cz),y=Math.max(base+h,high+.5)
  const building=begin(cx,cz,(q-l)/2,(f-t)/2,angle,Math.min(base,low),y,70+h)
  building.vStart=v
  const glass=(flag&15)===1&&h>27||h>87
  r=glass?color[0]*.68:color[0];g=glass?color[1]*.85:color[1];b=color[2];m=glass?.737:(flag&15)===2&&X===12288?.447:.437
  const heritage=standaloneDEM&&(flag&15)===3
  if(heritage)m=.38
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
  if(flag&128){
   const ox=X+(u16()-bias)/scale,oz=Z+(u16()-bias)/scale,w=u16()/200,d=u16()/200,ang=u16()/100-10,cap=y+u16()/100
   for(let i=0;i<4;i++){
    const u=i===0||i===3?-w:w,vv=i<2?-d:d
    x[i]=ox+u*Math.cos(ang)-vv*Math.sin(ang);z[i]=oz+u*Math.sin(ang)+vv*Math.cos(ang)
   }
   if((flag&15)===3){
    // Palace courtyards carry a hipped roof aligned with the local grid.
    const ridge=i=>[ox+(x[i]-ox)*(w>d?.64:.09),oz+(z[i]-oz)*(d>w?.64:.09)]
    const peak=[0,1,2,3].map(ridge)
    m=.38
    for(let i=0;i<4;i++){
     const j=(i+1)%4,[a1,b1]=peak[i],[a2,b2]=peak[j]
     const dx=x[j]-x[i],dz=z[j]-z[i],len=Math.hypot(dx,dz)||1
     nx=dz/len;nz=-dx/len;ny=0
     const pitch=Math.atan2(cap-y,Math.abs((a1-x[i])*nx+(b1-z[i])*nz))
     ny=Math.cos(pitch);nx*=Math.sin(pitch);nz*=Math.sin(pitch)
     vertex(x[i],y,z[i]);vertex(a1,cap,b1);vertex(a2,cap,b2)
     vertex(x[i],y,z[i]);vertex(a2,cap,b2);vertex(x[j],y,z[j])
    }
    for(let i=0;i<4;i++)[x[i],z[i]]=peak[i]
   }else{
   m=.38;r*=.83;g*=.83;b*=.83
   for(let i=0;i<4;i++)wall(i,(i+1)%4,y,cap)
   }
   roof(0,1,2,cap);roof(0,2,3,cap)
   building.topY=building.curTopY=cap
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
 return {verts,tiles,trees}
}
