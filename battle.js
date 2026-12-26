import {station,muzzle,redGuns} from './stations.js'
export {station} from './stations.js'
// Original arcade simulation. These are balance values, not flight or weapon data.
export const levels=['低','中','高']
export const sorties=['联合行动','空中截击','海陆突击']
export const airframes=['Su-27','Su-31','F-14','F-15','F-5E','F-16']
export const types=['F-16V','AH-64','F-35A','AC-130J','IDF','Su-27','J-11B']
const weapon=(name,role,mode,power,delay,range)=>({name,role,mode,power,delay,range})
const aa=weapon('AIM-120','空空','missile',75,1.65,11200)
const ir=weapon('AIM-9X','空空','missile',61,1.08,7300)
const hell=weapon('AGM-114','对地','missile',84,1.14,9600)
const cannon=weapon('M61A1 · 20 mm','通用','gun',10,.083,3400)
export const racks=[
 [aa,ir,weapon('AGM-65','对地','missile',98,1.44,10300),weapon('AGM-84','反舰','missile',195,2.3,14800),cannon],
 [hell,weapon('Hydra 70','对地','rocket',25,.18,5300),weapon('M230 · 30 mm','通用','gun',16,.14,4700)],
 [aa,ir,weapon('GBU-31','对地','bomb',185,2.2,8500),weapon('GAU-22/A · 25 mm','通用','gun',13,.104,3600)],
 [weapon('GAU-23/A · 30 mm','通用','gun',18,.125,6400),weapon('105 mm 榴弹炮','对地','shell',154,1.75,7850),hell,weapon('AGM-176','对地','missile',108,1.52,10100)],
 [weapon('天剑 II','空空','missile',78,1.63,11000),weapon('天剑 I','空空','missile',61,1.02,6900),weapon('AIM-9P4','空空','missile',57,.94,6500),weapon('万剑弹','对地','bomb',163,2.18,9300),cannon],
 [weapon('R-27R','空空','missile',82,1.72,11200),weapon('R-73','空空','missile',65,1.06,7600),weapon('S-8','对地','rocket',30,.19,5700),weapon('GSh-30-1 · 30 mm','通用','gun',17,.113,3850)],
 [weapon('PL-12','空空','missile',77,1.49,11100),weapon('PL-8','空空','missile',61,1.01,7500),weapon('低阻航弹','对地','bomb',184,2.06,8600),weapon('30 mm 机炮','通用','gun',16,.105,3850)]
]
const {sin,cos,hypot,abs,min,max,atan2,PI}=Math
const clamp=(x,l,h)=>min(h,max(l,x))
const wrap=a=>atan2(sin(a),cos(a))
export const distance=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
const bearing=(a,b)=>atan2(b[0]-a[0],a[2]-b[2])
const groundTypes=['高射炮阵地','防空导弹基地','储油中心','部队集结地','巡逻艇']
const pads=[[5650,29300],[8020,31100],[10000,28100],[5620,27100],[8580,25150]]
function anchor(i,height){
 const [x,z]=pads[i]
 let best,loss=Infinity
 for(let a=-550;a<=550;a+=50)for(let b=-550;b<=550;b+=50){
  const u=x+a,v=z+b,h=height(u,v)
  if(i===4?h>3.2:h<7)continue
  const tilt=max(...[-44,44].flatMap(m=>[-44,44].map(n=>abs(height(u+m,v+n)-h))))
  const score=tilt+.003*h+.003*hypot(a,b)
  if(score<loss){best=[u,h+(i===4?1:4),v];loss=score}
 }
 if(!best)throw Error('Missing game terrain for encounter '+i)
 return best
}
const live=e=>e.hp>0&&e.active
export const valid=(w,e)=>w.role==='通用'||(w.role==='反舰'?e.kind===4:w.role==='空空'?e.air:!e.air)
export function setup(s,scenario,level,height){
 const b=s.battle={level,scenario,hp:100,score:0,kills:0,ammo:racks[s.craft],slot:0,
  enemies:[],shots:[],effects:[],plumes:[],cool:[],lock:0,flare:0,guard:0,damage:0,feedback:'',timer:0,queue:0,serial:0}
 s.m={...s.m,name:sorties[scenario]};s.points=[];s.index=0;s.bank=0;s.yaw=s.craft===3?-PI/2:PI-.13
 s.pos=[7400,1230,s.craft===3?24500:23300];s.auto=true;s.autoUsed=true;s.deice=true;s.intro=0
 s.agl=s.pos[1]-height(s.pos[0],s.pos[2]);s.warning=''
 function add(kind,name,pos,hp,air=false){
  const id=b.enemies.length
  b.enemies.push({id,kind,name,pos,hp,max:hp,air,active:!air,heading:0,bank:0,pitch:0,home:pos.slice(),wait:3+(id%5)*1.26})
 }
 if(scenario!==2)airframes.forEach((name,i)=>add(i+5,name,[7660+((i*1131)%3600)-i*604,1180+(i%3)*214,25000+672*i],[93,42,110,101,67,83][i],true))
 if(scenario!==1)groundTypes.forEach((name,i)=>add(i,name,anchor(i,height),[104,151,134,113,122][i]))
 waves(b);select(s,b.enemies.find(live))
}
function waves(b){
 let n=b.enemies.filter(e=>e.air&&live(e)).length
 for(const e of b.enemies)if(e.air&&!e.active&&n<2+b.level){
  e.active=true;e.wait=3+1.7*n;e.cover=0;n++
 }
}
function select(s,e){
 const b=s.battle
 b.target=e;b.lock=0
 if(!e)return
 if(!valid(b.ammo[b.slot],e)||(!e.air&&b.ammo[b.slot].role==='通用'&&s.craft!==3)){
  const ix=b.ammo.findIndex(w=>valid(w,e)&&w.role!=='通用')
  b.slot=ix<0?b.ammo.findIndex(w=>valid(w,e)):ix
 }
}
function say(b,msg,d=1.3){b.feedback=msg;b.timer=d}
export function command(s,cmd,sound){
 const b=s.battle
 if(b.outro)return
 if(cmd==='target'){
  b.impact=null
  const rest=b.enemies.filter(live)
  select(s,rest[(rest.indexOf(b.target)+1)%rest.length])
 }else if(cmd==='weapon'){
  b.slot=(b.slot+1)%b.ammo.length;b.lock=0
  const w=b.ammo[b.slot]
  if(b.target&&(!valid(w,b.target)||distance(s.pos,b.target.pos)>w.range)){
   const matches=b.enemies.filter(v=>live(v)&&valid(w,v))
   matches.sort((a,c)=>distance(a.pos,s.pos)-distance(c.pos,s.pos))
   if(matches.length){b.target=matches[0];b.impact=null}
  }
 }else if(cmd==='decoy'&&b.flare<=0){
  b.flare=[5,7,9][b.level];b.guard=2.55;sound('flare')
  for(const q of b.shots)if(q.hostile)q.miss=true
  // Real 3D physical magnesium flare decoy salvo (Angel Wing dual-fan on AC-130J)
  // Uses realistic high-speed forward momentum + wide lateral/downward ejection so flares bloom dramatically in frame!
  const angel=s.craft===3,count=angel?20:s.craft>=5?16:14
  const fwd=[sin(s.yaw)*cos(s.pitch||0),sin(s.pitch||0),-cos(s.yaw)*cos(s.pitch||0)]
  const spd=max(60,s.speed||180)
  const baseVel=s.track?s.track.map(v=>v*spd):fwd.map(v=>v*spd)
  const salvo=[]
  for(let i=0;i<count;i++){
   const side=i%2?1:-1
   const tier=Math.floor(i/2)
   const out=angel?32+tier*4.5:24+(tier%4)*6.8
   const down=angel?-10-(tier%3)*5:-7-(tier%3)*4.5
   const fwdBoost=-(angel?6:3)+(i%3)*2
   const origin=station(s,[side*(angel?1.8:1.15),-.35,angel?1.0:1.4])
   const eject=station(s,[side*out,down,fwdBoost]).map((v,k)=>v-s.pos[k])
   salvo.push({
    delay:angel?tier*.045:tier*.065,
    side,
    active:false,
    pos:origin,
    vel:baseVel.map((v,k)=>v+eject[k]),
    trail:[],
    lastT:-1,
    seed:i*73+Math.floor(s.elapsed*17)
   })
  }
  b.effects.push({id:b.serial++,pos:s.pos.slice(),kind:'flare',salvo,life:3.6,age:0})
  say(b,'干扰已释放')
 }else if(cmd==='fire')b.queue=2.5
}
// The flight assistant follows a game orbit. Pitch and roll inputs release it.
export function patrol(s){
 const x=s.pos[0]-7400,z=s.pos[2]-27700,r=hypot(x,z)||1
 const a=atan2(z,x)-clamp(1250/r,.22,.89)
 const radius=clamp(r,2880,3520)
 return [7400+cos(a)*radius,1260,27700+sin(a)*radius]
}
function check(s,b,w,e){
 if(!e||!live(e)||b.impact?.until>s.elapsed)return '搜索中'
 if(!valid(w,e))return '切换武器'
 if(e.cover>0&&w.mode==='missile')return '目标干扰中'
 const d=distance(s.pos,e.pos)
 if(d>w.range)return '距离过远'
 if(!s.auto){
  const side=s.craft===3&&['gun','shell'].includes(w.mode)
  const yaw=wrap(bearing(s.pos,e.pos)-s.yaw+(side?PI/2:0))
  const tilt=Math.asin(clamp((e.pos[1]-s.pos[1])/max(1,d),-1,1))
  if(abs(yaw)>(side?1.33:s.craft===1?1.24:w.mode==='gun'?.24:.96)||abs(tilt-s.pitch)>(side?1.46:w.mode==='gun'?.42:1.28))return side?'目标置于左舷':'转向目标'
 }
 return ''
}
function launch(s,e,w,hostile,miss=false){
 const b=s.battle,id=b.serial++,side=id%2?1:-1
 const gun=w.mode==='gun',p=hostile?e.pos:s.pos
 let source=p.slice()
 let mount=null
 if(!hostile){
  mount=gun||w.mode==='shell'?muzzle(s,w.mode):
   s.craft===1?[side*1.83,-.57,-1]:s.craft===2?[side*.74,-.86,0]:[side*2.36,-.5,.25]
  source=station(s,mount)
 }else if(gun){
  const ports=redGuns[e.kind-5]
  mount=e.air?ports[id%ports.length]:e.kind===4?[0,7,-22]:[side*22+side*2.2,9,-22.5]
  source=station(e,mount)
 }
 const dest=(hostile?s:e).pos
 const d=distance(source,dest),duration=hostile?(gun?1.15:3.25):clamp(d/(gun?5300:w.mode==='missile'?2250:1870),gun?.13:.45,gun?.78:3.85)
 const motor=w.mode==='missile'||w.mode==='rocket'
 const plume=motor?{id,hostile,small:w.mode==='rocket',samples:[{p:source,t:s.elapsed}],last:s.elapsed}:null
 if(plume)b.plumes.push(plume)
 const dir=dest.map((v,i)=>(v-source[i])/max(1,d))
 if(!hostile)b.recoil={power:w.mode==='shell'?1:w.mode==='missile'?.55:w.mode==='rocket'?.35:.22,age:0,mode:w.mode,id}
 if(w.mode!=='bomb')b.effects.push({id,kind:'muzzle',pos:source,mount,dir,emitter:hostile?e:null,
  age:0,life:hostile?.16:gun?.58:w.mode==='shell'?.92:.58,mode:w.mode,hostile})
 b.shots.push({id,plume,mount,source,pos:source.slice(),end:dest.slice(),target:e,hostile,miss,age:0,duration,mode:w.mode,power:w.power,trail:[]})
}
export function advance(s,dt,held,height,sound){
 const b=s.battle,t=s.elapsed,l=b.level
 if(s.fail||s.done)return
 for(let k of ['timer','guard','flare','damage','queue'])b[k]=max(0,b[k]-dt)
 if(b.recoil){b.recoil.age+=dt;if(b.recoil.age>.55)b.recoil=null}
 for(const f of b.effects){
  f.age+=dt
  if(f.kind==='flare'&&f.salvo){
   const drag=Math.exp(-dt*.48)
   const fSpd=max(60,s.speed||180)
   const fFwd=[sin(s.yaw)*cos(s.pitch||0),sin(s.pitch||0),-cos(s.yaw)*cos(s.pitch||0)]
   const fBase=s.track?s.track.map(v=>v*fSpd):fFwd.map(v=>v*fSpd)
   for(const fl of f.salvo){
    if(f.age<fl.delay)continue
    if(!fl.active){
     fl.active=true
     const tier=Math.floor((fl.seed%1000)/146)
     fl.pos=station(s,[fl.side*(s.craft===3?1.8:1.15),-.35,s.craft===3?1.0:1.4])
     const eject=station(s,[fl.side*(24+(tier%4)*6.5),-7-(tier%3)*4,-4]).map((v,k)=>v-s.pos[k])
     fl.vel=fBase.map((v,k)=>v+eject[k])
     fl.trail.push({p:fl.pos.slice(),t:f.age})
     fl.lastT=f.age
    }
    fl.vel[0]*=drag;fl.vel[2]*=drag
    fl.vel[1]=fl.vel[1]*drag-7.8*dt
    fl.pos[0]+=fl.vel[0]*dt;fl.pos[1]+=fl.vel[1]*dt;fl.pos[2]+=fl.vel[2]*dt
    if(f.age-fl.lastT>.030){
     fl.trail.push({p:fl.pos.slice(),t:f.age})
     if(fl.trail.length>32)fl.trail.shift()
     fl.lastT=f.age
    }
   }
  }
  if(f.kind==='boom'){
   const delay=f.style==='fuel'?1.04:f.style==='battery'?.63:f.style==='water'?.33:0
   if(delay&&f.age>=delay&&f.age-dt<delay)sound(f.style==='water'?'splash':'secondary')
  }
 }
 b.effects=b.effects.filter(f=>f.age<f.life)
 b.plumes=b.plumes.filter(x=>t-x.last<(x.small?2.2:4.45))
 if(b.outro){
  if(t>=b.outro){s.done=true;sound('finish')}
  return
 }
 for(const e of b.enemies){
  if(!live(e))continue
  if(e.air){
   e.cover=(l>0&&e.kind!==6&&(t*1.2+e.id*3)%12<l*1.22&&t>3)?1:0
   const i=e.kind-5,agility=[.34,.83,.23,.29,.43,.39][i]
   let aim=bearing(e.pos,s.pos)+.48*sin(t*.47+i)
   if(distance(s.pos,e.pos)<530||i===1)aim=e.heading+.64*sin(t*.67+1)+.28
   if(hypot(e.pos[0]-7400,e.pos[2]-27700)>5500)aim=bearing(e.pos,[7400,0,27700])
   const turn=clamp(wrap(aim-e.heading)*1.35,-agility,agility)
   e.heading+=turn*dt;e.bank+=(turn*2.1-e.bank)*dt*3
   const speed=[149,79,157,172,139,162][i]*(.88+.11*l)
   e.pos[0]+=sin(e.heading)*dt*speed;e.pos[2]-=cos(e.heading)*dt*speed
   let h=max(height(e.pos[0],e.pos[2])+185,e.home[1]+sin(.44*t+i)*165)
   const vy=clamp((h-e.pos[1])*.62,-55,85)
   e.pos[1]=max(e.pos[1]+vy*dt,h-410,height(e.pos[0],e.pos[2])+60);e.pitch=atan2(vy,speed)
  }else if(e.kind===4){
   e.pos[0]=e.home[0]+cos(.097*t)*105;e.pos[2]=e.home[2]+sin(.097*t)*105;e.heading=PI+.097*t;e.bank=.04*sin(t*1.21)
  }else e.heading=e.kind<2?bearing(e.pos,s.pos):.45
  if([2,3,6].includes(e.kind))continue
  const d=distance(e.pos,s.pos)
  e.wait-=dt*(1+l*.13)
  if(e.wait<=0&&(!e.air||abs(wrap(bearing(e.pos,s.pos)-e.heading))<1.35)&&d<(e.kind===0?3500:7800)){
   const gun=e.kind===0||e.kind===4||e.air&&b.serial%3===2
   const misses=((e.id*37+Math.floor(t*10)*13)%100)<[53,30,13][l]
   launch(s,e,{mode:gun?'gun':'missile',power:(gun?6:12)*[.65,1,1.42][l]},true,misses)
   e.wait=(gun?4.2:8.2)*[1.42,1,.73][l]+(e.id%3)*.63
   if(!gun)sound('incoming')
  }
 }
 const w=b.ammo[b.slot],e=b.target,reason=check(s,b,w,e)
 b.reason=reason
 const prev=b.lock
 b.lock=reason?0:min(1,b.lock+dt/(w.mode==='gun'?.08:w.mode==='rocket'?.26:.56+.13*l))
 if(prev<1&&b.lock===1)sound('locked')
 if((held||b.queue>0)&&(b.cool[b.slot]||0)<=t){
  if(b.lock===1){
   launch(s,e,w,false);sound(w.mode);b.cool[b.slot]=t+w.delay;b.queue=0
  }else if(reason&&b.timer<=0)say(b,reason,.65)
 }
 b.shots=b.shots.filter(q=>{
  if(s.fail||s.done||b.outro)return false
  q.age+=dt
  const u=min(1,q.age/q.duration)
  if(q.hostile&&(b.guard>0||(!s.auto&&u>.48&&(Math.abs(s.g)>3.2||Math.abs(s.bank)>1.18))))q.miss=true
  const dst=q.miss?q.end:(q.hostile?s:q.target).pos
  if(!q.trail.length||distance(q.pos,q.trail.at(-1))>18){
   q.trail.push(q.pos.slice());if(q.trail.length>8)q.trail.shift()
  }
  // Ease the visible launch off the rail without changing hit times or damage.
  const eased=u*u*(1.87-.87*u)
  const progress=q.plume?(q.hostile?eased:eased*.78+u*.22):u
  for(let i=0;i<3;i++)q.pos[i]=q.source[i]+(dst[i]-q.source[i])*progress
  q.pos[1]+=(q.mode==='gun'?0:q.mode==='bomb'?90:Math.min(250,90*q.duration))*sin(progress*PI)
  // Keep the release clear of the fuselage and arc back to the original endpoint.
  if(q.plume&&!q.hostile){
   const span=(q.mode==='rocket'?15:46)*(1-Math.exp(-q.age*5))*sin(PI*(1-u)*.5)
   const heading=bearing(q.source,q.end),hand=q.mount[0]<0?-1:1
   q.pos[0]+=span*hand*cos(heading);q.pos[2]+=span*hand*sin(heading)
   q.pos[1]-=min(1,q.age*22)*Math.exp(-q.age*6)*4*(1-u)
  }
  if(q.miss)q.pos[0]+=u*120
  if(q.plume){
   const trail=q.plume.samples,prev=trail.at(-1)
   if(u===1||distance(q.pos,prev.p)>max(7,min(1,progress*18)*distance(q.source,q.end)/96)){
    trail.push({p:q.pos.slice(),t});q.plume.last=t
   }
  }
  if(u<1)return true
  if(q.miss)return false
  if(q.hostile){
   b.hp=max(0,b.hp-q.power);b.damage=.48;sound('hit')
   if(!b.hp&&!s.done)s.fail='机体损毁'
  }else if(live(q.target)){
   const v=q.target
   v.hp=max(0,v.hp-q.power*(q.mode==='gun'&&v.air&&s.craft===3?.32:1))
   const style=v.air?'air':['flak','battery','fuel','camp','water'][v.kind]
   const vel=v.air?[sin(v.heading)*145,0,-cos(v.heading)*145]:[0,0,0]
   b.effects.push({id:q.id,pos:v.pos.slice(),vel,age:0,style,heading:v.heading,mode:q.mode,
    life:v.hp?.46:({air:6.4,flak:8,battery:9,fuel:14,camp:9,water:7})[style],kind:v.hp?'hit':'boom'})
   if(!v.hp){
    b.kills++;b.score+=Math.round((v.air?250:160)*(1+l*.5));sound('boom');say(b,'摧毁  '+v.name)
    waves(b)
    if(v===b.target){
     b.impact={pos:v.pos.slice(),until:s.elapsed+.6}
     const next=b.enemies.filter(live)
     if(next.length)select(s,next.sort((a,c)=>distance(a.pos,s.pos)-distance(c.pos,s.pos))[0])
     else select(s,null)
    }
    if(b.kills===b.enemies.length&&!s.fail){
     b.outro=t+2.45;b.impact={pos:v.pos.slice(),until:b.outro}
     b.guard=3;b.finishTime=t
    }
   }
  }
  return false
 })
 if(b.outro)b.shots=[]
}

