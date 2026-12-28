const [bank,roads]=[[[16351.2, 25103.8], [16347.2, 25097.5], [16338.8, 25077.7], [16326.5, 25061.8], [16319.5, 25055.6], [16311.1, 25050.9], [16281.7, 25040.9], [16268.6, 25033.3], [16247.0, 25014.9], [16230.4, 24996.9], [16207.2, 24984.1], [16190.4, 24965.1], [16167.5, 24949.3], [16134.3, 24911.7], [16131.2, 24908.9], [16118.8, 24902.4], [16095.5, 24879.1], [16028.8, 24819.8], [15943.0, 24738.3], [15877.1, 24665.9], [15880.1, 24663.6], [15822.1, 24595.9], [15825.2, 24593.1], [15815.0, 24579.8], [15779.1, 24525.9], [15725.7, 24430.2], [15697.8, 24371.1], [15664.8, 24293.7], [15640.3, 24224.7], [15622.8, 24151.6], [15613.4, 24072.3], [15608.2, 23979.3], [15612.5, 23873.9], [15615.7, 23835.6], [15624.6, 23774.0], [15644.3, 23690.1], [15673.7, 23594.2], [15669.0, 23591.9], [15675.6, 23578.4], [15662.1, 23572.7], [15655.3, 23567.6], [15658.8, 23561.3], [15675.8, 23563.8], [15682.6, 23562.2], [15692.6, 23554.8], [15696.1, 23550.1], [15700.0, 23535.8], [15699.2, 23528.0]], [[[[14535.6, 24996.1], [14594.0, 24960.2], [14663.3, 24919.3], [14715.6, 24885.2], [14756.1, 24860.3], [14800.0, 24836.5], [14816.2, 24829.7], [14843.5, 24821.2], [14961.0, 24789.5], [15010.4, 24777.0], [15037.2, 24773.6], [15050.8, 24773.4], [15087.1, 24775.6], [15197.1, 24795.3], [15208.5, 24796.5], [15227.7, 24798.1], [15245.3, 24797.3], [15260.7, 24794.8], [15285.4, 24786.5], [15295.2, 24781.3], [15312.4, 24770.0], [15343.7, 24744.1], [15358.1, 24736.1], [15367.8, 24732.6], [15396.9, 24727.4]], 7.8], [[[15356.8, 24718.1], [15342.8, 24729.5], [15318.3, 24755.2], [15307.6, 24763.9], [15288.0, 24776.5], [15279.8, 24780.4], [15262.3, 24785.6], [15235.1, 24789.0], [15221.1, 24789.1], [15203.5, 24787.5], [15139.7, 24775.5], [15077.1, 24765.4], [15062.6, 24764.5], [15029.6, 24764.9], [15011.7, 24767.1], [14991.5, 24771.5], [14834.6, 24814.0], [14805.4, 24824.4], [14778.0, 24838.8], [14682.1, 24896.1], [14597.8, 24948.1], [14557.5, 24970.0], [14535.6, 24983.6]], 7.8]]]
// Mapped alignments, simplified deck profiles. World coordinates in metres.
export function buildRiverfront({beginBldg,endBldg,rotBox,prism,gAt,quad,beam}){
 function span([x,z],[u,v],width,base,walk=false,pier=false){
  const dx=u-x,dz=v-z,L=Math.hypot(dx,dz)
  if(L<.2)return
  const a=Math.atan2(dz,dx),cx=(x+u)/2,cz=(z+v)/2
  const strip=(offset,y,w,h,color,mat=.38)=>
   rotBox(cx-offset*dz/L,y,cz+offset*dx/L,L+.18,h,w,a,color,mat)
  const floor=walk?0:base-1.5
  beginBldg(cx,cz,L/2,width/2,a,floor,base+1,500,false)
  strip(0,floor,width,base-floor,walk?0xb6a68b:0x888682)
  strip(0,base,width,.13,walk?0xd8c6ac:0x535960)
  for(const sign of [-1,1]){
   strip(sign*(width/2-.22),base+.13,.4,.82,0xc4c4bc)
   if(!walk)strip(sign*(width/2-.85),base+.14,.14,.02,0xf6ecd0)
  }
  if(!walk)strip(0,base+.14,.18,.02,0xd6bd82)
  if(pier)prism(cx,0,cz,1.1,1.55,floor,8,0x999896,.38)
  endBldg()
 }
 // West bank, traversal from south to north. Offset inland.
 const edge=bank.map(([x,z],i)=>{
  const [a,b]=bank[Math.max(i-1,0)],[u,v]=bank[Math.min(i+1,bank.length-1)]
  const k=5/Math.hypot(u-a,v-b)
  return [x+(v-b)*k,z-(u-a)*k]
 })
 for(let i=1;i<edge.length;i++)span(edge[i-1],edge[i],11,16,true)
 for(const [a,b,w] of [[[15331,23287],[15319,23367],18],[[15139,23385],[15129,23312],18],[[14844,23529],[14900,23636],26]])
  span(a,b,w,Math.max(17,gAt(...a)+1,gAt(...b)+1))
 // Two carriageways. Blend truncated ends into the underlying street mask.
 for(const [line,w] of roads){
  const dist=[0]
  for(let i=1;i<line.length;i++){
   const [x,z]=line[i-1],[u,v]=line[i]
   dist.push(dist[i-1]+Math.hypot(u-x,v-z))
  }
  const heights=line.map(([x,z],i)=>{
   const y=gAt(x,z)+.25
   return y+(24-y)*Math.min(1,dist[i]/190,(dist.at(-1)-dist[i])/190)
  })
  function point(i,t,h){
   const [x,z]=line[i],[u,v]=line[Math.min(i+1,line.length-1)],[a,b]=line[Math.max(i-1,0)]
   const k=t/Math.hypot(u-a,v-b)
   return [x-k*(v-b),heights[i]+h,z+k*(u-a)]
  }
  let next=40
  for(let i=1;i<line.length;i++){
   const [x,z]=line[i-1],[u,v]=line[i],cx=(x+u)/2,cz=(z+v)/2
   const floor=Math.min(heights[i],heights[i-1])-1.45
   beginBldg(cx,cz,(dist[i]-dist[i-1])/2,w/2,Math.atan2(v-z,u-x),floor,Math.max(heights[i],heights[i-1])+1,500,false)
   const strip=(a,b,h,color)=>quad(point(i-1,a,h),point(i-1,b,h),point(i,b,h),point(i,a,h),color,.38)
   strip(-w/2,w/2,0,0x535960)
   strip(w/2,-w/2,-1.45,0x85857f)
   strip(-.08,.08,.04,0xe2ddc7)
   for(const t of [-w/2,w/2]){
    quad(point(i-1,t,0),point(i,t,0),point(i,t,-1.45),point(i-1,t,-1.45),0xaaa9a3,.38)
    beam(point(i-1,t,.35),point(i,t,.35),.36,0xc4c4bc,.38)
   }
   if(dist[i]>=next){
    if(floor>gAt(cx,cz)+1)prism(cx,0,cz,1.1,1.55,(heights[i]+heights[i-1])/2-1.4,8,0x999896,.38)
    next=dist[i]+36
   }
   endBldg()
  }
 }
}
