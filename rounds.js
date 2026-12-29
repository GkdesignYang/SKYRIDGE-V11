// Fictional game projectiles. No per-aircraft or real ammunition tables.
// Both teams use the same free-flight step. After release there is no target input.
const {hypot,exp,max,min,cos,sin}=Math
const unit=v=>{const n=hypot(...v)||1;return v.map(x=>x/n)}
function motion(s){
 if(s.motion)return s.motion
 const path=s.path||0,wind=s.groundWind||0
 const track=s.track||[sin(s.yaw)*cos(path),sin(path),-cos(s.yaw)*cos(path)]
 return [track[0]*s.speed+wind,-(s.sink||0),track[2]*s.speed-wind*.44]
}
export function roundState(source,carrier,dir,wind,assist,miss){
 const drift=motion(carrier)
 const speed=980
 // Casual mode can point the muzzle at a moving game marker at release only.
 if(assist){
  const dt=min(2.7,hypot(...assist.pos.map((x,i)=>x-source[i]))/speed)
  const movement=motion(assist)
  const delta=assist.pos.map((x,i)=>x-source[i]+(movement[i]-drift[i])*dt)
  if(miss)delta[1]+=160
  dir=unit(delta)
 }
 return {dir,velocity:dir.map((x,i)=>x*speed+drift[i]),wind,travel:0}
}
export function stepRound(q,dt){
 const v=q.velocity,p=q.pos
 // Stable substeps with quadratic drag relative to air and changing density.
 const steps=max(1,Math.ceil(dt*120)),h=dt/steps
 for(let k=0;k<steps;k++){
  const wind=q.wind
  const speed=hypot(v[0]-wind,v[1],v[2]+wind*.44)
  const drag=.00021*exp(-max(0,p[1])/8500)*speed
  const decay=1/(1+h*drag)
  let d2=0
  for(let i=0;i<3;i++){
   const flow=i===0?wind:i===2?-.44*wind:0
   const gravity=i===1?9.81:0
   const next=flow+(v[i]-flow-gravity*h*.5)*decay-gravity*h*.5
   const d=(v[i]+next)*h*.5
   p[i]+=d;d2+=d*d;v[i]=next
  }
  q.travel+=Math.sqrt(d2)
 }
}
// Test the entire frame segment, not a sphere around the final sample.
export function contact(a,b,p,r){
 const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2]
 const u=p[0]-a[0],v=p[1]-a[1],w=p[2]-a[2]
 const d=x*x+y*y+z*z||1,t=max(0,min(1,(u*x+v*y+w*z)/d))
 return (u-t*x)**2+(v-t*y)**2+(w-t*z)**2<=r*r
}
