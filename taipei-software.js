// Software devices share the same city vertices and WASM depth buffer.
// Reuse a bounded part of the aircraft buffer, restoring it before aircraft drawing.
export function drawTaipeiSoftware(engine,mesh,matrix,city,eye,axes,aspect){
 const a=city.verts,[right,up,front]=axes
 const scratch=city.scratch??=new Float32Array(26*24576)
 scratch.set(mesh.subarray(0,scratch.length))
 matrix.set([0,0,0,1,0,0,0,1,0,0,0,1])
 let w=0
 try{
  const detailedStart=(city.tiles?.[0]?.n??Infinity)*12
  for(const obj of city.buildings){
   const x=obj.x-eye[0],z=obj.z-eye[2],y=(obj.curTopY+obj.baseY)*.5-eye[1]
   const h=obj.curTopY-obj.baseY,d2=x*x+y*y+z*z
   if(d2>(h<25?1550**2:h<48?2100**2:h<75?3100**2:7500**2))continue
   const d=x*front[0]+y*front[1]+z*front[2],r=obj.hw+obj.hd+h*.5+20
   if(d < -r || Math.abs(x*right[0]+y*right[1]+z*right[2])>d*aspect*.64+r*2 ||
    Math.abs(x*up[0]+y*up[1]+z*up[2])>d*.64+r*2)continue
   for(let i=obj.vStart;i<obj.vEnd;i+=36){
    const m=a[i+11]
    if(i>=detailedStart){
     if((eye[0]-a[i])*a[i+5]+(eye[1]-a[i+1])*a[i+6]+(eye[2]-a[i+2])*a[i+7]<=0)continue
    }
    if(w===scratch.length){engine.draw(0,w);w=0}
    const shade=m===.737?.76:m===.437?.84:1
    mesh[w++]=(Math.round(a[i+8]*255*shade)|Math.round(a[i+9]*255*shade)<<8|Math.round(a[i+10]*255*shade)<<16)||1
    mesh[w++]=m
    for(let j=i;j<i+36;j+=12){
     mesh[w++]=a[j];mesh[w++]=a[j+1];mesh[w++]=a[j+2]
     mesh[w++]=0;mesh[w++]=0
     mesh[w++]=a[j+5];mesh[w++]=a[j+6];mesh[w++]=a[j+7]
    }
   }
  }
  if(w)engine.draw(0,w)
 }finally{mesh.set(scratch)}
}
