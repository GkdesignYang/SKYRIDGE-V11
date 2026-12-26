// Model-space artwork anchors. X starboard, Y up, negative Z forward.
// These values are fitted to the game meshes, not aircraft measurements.
export const guns=[
 {tip:[-.824,.321,-2.64],name:'左翼根 · 机身边条'},
 {pivot:[0,-1.445,-2.02],length:1.42,name:'前机腹 · 可转动炮塔'},
 {tip:[-1.043,.693,-3.12],name:'左进气道上方'},
 {tip:[-1.91,-.18,-2.03],heavy:[-2.64,-.17,2.47],name:'左舷 · 前机炮 / 后榴弹炮'},
 {tip:[.762,.371,-2.65],name:'机身右侧 · 进气口上缘'},
 {tip:[1.142,.386,-2.41],name:'右翼根 · 前缘边条'},
 {tip:[1.142,.386,-2.41],name:'右翼根 · 前缘边条'}
]
export const redGuns=[
 [[1.02,.31,-3.72]],[],[[-.54,-.21,-5.5]],[[1.05,.31,-3.2]],
 [[-.202,.291,-5.54],[.202,.291,-5.54]],[[-.89,.283,-2.62]]
]
const {cos,sin,hypot,atan2}=Math
export function station(s,mount){
 const [x,y,z]=mount
 if(s.frame)return s.pos.map((v,i)=>v+x*s.frame[0][i]+y*s.frame[1][i]-z*s.frame[2][i])
 const yaw=s.yaw??s.heading,pitch=s.pitch||0,bank=s.bank||0
 const R=x*cos(bank)+y*sin(bank),U=y*cos(bank)-x*sin(bank)
 const F=-z*cos(pitch)-U*sin(pitch)
 return [s.pos[0]+R*cos(yaw)+F*sin(yaw),s.pos[1]+U*cos(pitch)-z*sin(pitch),s.pos[2]+R*sin(yaw)-F*cos(yaw)]
}
export function turret(s){
 const {pivot,length}=guns[1],target=s.battle?.target
 let yaw=0,pitch=-.087
 if(target&&s.battle.ammo[s.battle.slot].mode==='gun'){
  const o=station(s,pivot),d=target.pos.map((v,i)=>v-o[i])
  const local=[[1,0,0],[0,1,0],[0,0,-1]].map(v=>station(s,v).reduce((a,n,i)=>a+(n-s.pos[i])*d[i],0))
  const [x,y,f]=local
  yaw=Math.max(-1.23,Math.min(1.23,atan2(x,f)))
  pitch=Math.max(-.96,Math.min(.13,atan2(y,hypot(x,f))))
 }
 const h=length*cos(pitch)
 return {yaw,pitch,pivot,tip:[pivot[0]+h*sin(yaw),pivot[1]+length*sin(pitch),pivot[2]-h*cos(yaw)]}
}
export const muzzle=(s,mode)=>s.craft===1?turret(s).tip:mode==='shell'?guns[s.craft].heavy:guns[s.craft].tip

export function bore(s,tip){
 if(s.craft===1)return tip.map((v,i)=>(v-guns[1].pivot[i])/guns[1].length)
 return s.craft===3?[-1,0,0]:[0,0,-1]
}

// Visibility test for the Canvas particle pass. Consult the same body triangles
// on both render paths instead of reading back the WebGL depth buffer.
export function gunMask(mesh,groups,body,s,eye,ax){
 const [first,last]=groups[body],memo={}
 const local=p=>ax.map((v,i)=>(i===2?-1:1)*(v[0]*(p[0]-s.pos[0])+v[1]*(p[1]-s.pos[1])+v[2]*(p[2]-s.pos[2])))
 const [ox,oy,oz]=local(eye)
 function blocked(x,y,z){
  const dx=x-ox,dy=y-oy,dz=z-oz
  for(let k=first+2;k<last;k+=26){
   const a=mesh[k],b=mesh[k+1],c=mesh[k+2]
   const ux=mesh[k+8]-a,uy=mesh[k+9]-b,uz=mesh[k+10]-c
   const vx=mesh[k+16]-a,vy=mesh[k+17]-b,vz=mesh[k+18]-c
   const px=dy*vz-dz*vy,py=dz*vx-dx*vz,pz=dx*vy-dy*vx
   const det=ux*px+uy*py+uz*pz
   if(Math.abs(det)<1e-8)continue
   const tx=ox-a,ty=oy-b,tz=oz-c
   const u=(tx*px+ty*py+tz*pz)/det
   if(u<0||u>1)continue
   const qx=ty*uz-tz*uy,qy=tz*ux-tx*uz,qz=tx*uy-ty*ux
   const v=(dx*qx+dy*qy+dz*qz)/det
   if(v<0||u+v>1)continue
   const t=(vx*qx+vy*qy+vz*qz)/det
   if(t>0&&t<.9997)return true
  }
  return false
 }
 return mode=>{
  if(memo[mode]!=null)return memo[mode]
  const tip=muzzle(s,mode)
  if(!blocked(...tip))return memo[mode]=0
  const axis=bore(s,tip)
  for(const d of [.45,1.15,2.4,4.8,9.5,18]){
   if(!blocked(...tip.map((v,i)=>v+d*axis[i])))return memo[mode]=d
  }
  return memo[mode]=24
 }
}
