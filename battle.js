import {station,muzzle,bore,redGuns} from './stations.js'
import {getRegion} from './regions.js'
export {station} from './stations.js'
// Original arcade simulation. These are balance values, not flight or weapon data.
export const levels=['低','中','高']
export const sorties=['联合行动','空中截击','海陆突击']
export const airframes=['Su-27','Su-31','F-14','F-15','F-5E','F-16']
export const types=['F-16V','AH-64','F-35A','AC-130J','IDF','Su-27','J-11B']
const weapon=(name,role,mode,power,delay,range)=>({name,role,mode,power,delay,range})
const aa=weapon('AIM-120','空空','missile',95,1.15,13500)
const ir=weapon('AIM-9X','空空','missile',78,.78,9200)
const hell=weapon('AGM-114','对地','missile',105,.85,11500)
const cannon=weapon('M61A1 · 20 mm','通用','gun',15,.068,4600)
export const racks=[
 [aa,ir,weapon('AGM-65','对地','missile',124,1.08,12600),weapon('AGM-84','反舰','missile',245,1.72,18000),cannon],
 [hell,weapon('Hydra 70','对地','rocket',32,.135,6500),weapon('M230 · 30 mm','通用','gun',20,.105,5800)],
 [aa,ir,weapon('GBU-31','对地','bomb',230,1.65,10400),weapon('GAU-22/A · 25 mm','通用','gun',17,.08,4400)],
 [weapon('GAU-23/A · 30 mm','通用','gun',23,.095,7800),weapon('105 mm 榴弹炮','对地','shell',195,1.32,9600),hell,weapon('AGM-176','对地','missile',135,1.14,12300)],
 [weapon('天剑 II','空空','missile',98,1.22,13400),weapon('天剑 I','空空','missile',78,.76,8400),weapon('AIM-9P4','空空','missile',72,.70,7900),weapon('万剑弹','对地','bomb',205,1.64,11300),cannon],
 [weapon('R-27R','空空','missile',102,1.29,13600),weapon('R-73','空空','missile',82,.80,9300),weapon('S-8','对地','rocket',38,.145,7000),weapon('GSh-30-1 · 30 mm','通用','gun',22,.085,4700)],
 [weapon('PL-12','空空','missile',96,1.12,13500),weapon('PL-8','空空','missile',78,.76,9200),weapon('低阻航弹','对地','bomb',230,1.55,10500),weapon('30 mm 机炮','通用','gun',21,.08,4700)]
]
const {sin,cos,hypot,abs,min,max,atan2,PI}=Math
const clamp=(x,l,h)=>min(h,max(l,x))
const wrap=a=>atan2(sin(a),cos(a))
export const distance=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
const bearing=(a,b)=>atan2(b[0]-a[0],a[2]-b[2])
const groundTypes=['高射炮阵地','防空导弹基地','储油中心','部队集结地','巡逻艇']
const defaultPads=[[5650,29300],[8020,31100],[10000,28100],[5620,27100],[8580,25150]]
function anchor(i,height,pads=defaultPads){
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
 const bt=getRegion(s.region||0).battle
 const b=s.battle={level,scenario,center:bt.center,hp:100,score:0,kills:0,ammo:racks[s.craft],slot:0,
  enemies:[],shots:[],effects:[],plumes:[],cool:[],lock:0,flare:0,guard:0,damage:0,feedback:'',timer:0,queue:0,serial:0,lastHit:-10}
 s.m={...s.m,name:sorties[scenario]};s.points=[];s.index=0;s.bank=0;s.yaw=s.craft===3?-PI/2:PI-.13
 s.pos=(s.craft===3?bt.startAc130:bt.start).slice();s.auto=true;s.autoUsed=true;s.deice=true;s.intro=0
 s.agl=s.pos[1]-height(s.pos[0],s.pos[2]);s.warning=''
 function add(kind,name,pos,hp,air=false){
  const id=b.enemies.length
  b.enemies.push({id,kind,name,pos,hp,max:hp,air,active:!air,heading:0,bank:0,pitch:0,home:pos.slice(),wait:3.8+(id%5)*1.4})
 }
 const [ax0,az0]=bt.airOrigin
 if(scenario!==2)airframes.forEach((name,i)=>add(i+5,name,[ax0+((i*1131)%3600)-i*604,1180+(i%3)*214,az0+672*i],[74,34,88,82,54,66][i],true))
 if(scenario!==1)groundTypes.forEach((name,i)=>add(i,name,anchor(i,height,bt.pads),[84,120,108,90,96][i]))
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
  b.flare=[3.5,5,6.5][b.level];b.guard=3.6;sound('flare')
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
 const [cx,cz]=s.battle?.center||[7400,27700]
 const x=s.pos[0]-cx,z=s.pos[2]-cz,r=hypot(x,z)||1
 const a=atan2(z,x)-clamp(1250/r,.22,.89)
 const radius=clamp(r,2880,3520)
 return [cx+cos(a)*radius,1260,cz+sin(a)*radius]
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
  if(abs(yaw)>(side?1.85:s.craft===1?1.85:w.mode==='gun'?.85:1.75)||abs(tilt-s.pitch)>(side?1.75:s.craft===1?1.75:w.mode==='gun'?.95:1.65))return side?'目标置于左舷':'转向目标'
 }
 return ''
}
function launchFree(s,w){
 const b=s.battle,id=b.serial++,side=id%2?1:-1
 const gun=w.mode==='gun',heavy=w.mode==='shell'
 const mount=gun||heavy?muzzle(s,w.mode):s.craft===1?[side*1.83,-.57,-1]:s.craft===2?[side*.74,-.86,0]:[side*2.36,-.5,.25]
 const source=station(s,mount)
 const tip=gun||heavy?mount:muzzle(s,'gun')
 const localDir=gun||heavy?bore(s,tip):[0,0,-1]
 const origin=station(s,tip)
 const wDir=station(s,tip.map((v,i)=>v+localDir[i])).map((v,i)=>v-origin[i])
 const wLen=hypot(...wDir)||1
 const dir=wDir.map(v=>v/wLen)
 const reach=min(w.range,gun||heavy?3400:5200)
 const dest=source.map((v,i)=>v+dir[i]*reach)
 const duration=clamp(reach/(gun?5600:w.mode==='missile'?2600:2100),gun?.18:.55,gun?.72:2.6)
 const motor=w.mode==='missile'||w.mode==='rocket'
 const plume=motor?{id,hostile:false,small:w.mode==='rocket',samples:[{p:source,t:s.elapsed}],last:s.elapsed}:null
 if(plume)b.plumes.push(plume)
 b.recoil={power:heavy?1:w.mode==='missile'?.55:w.mode==='rocket'?.35:.22,age:0,mode:w.mode,id}
 if(w.mode!=='bomb')b.effects.push({id,kind:'muzzle',pos:source,mount,dir,emitter:null,
  age:0,life:gun?.58:heavy?.92:.58,mode:w.mode,hostile:false})
 b.shots.push({id,plume,mount,source,pos:source.slice(),end:dest,target:null,hostile:false,miss:false,free:true,age:0,duration,mode:w.mode,power:w.power,trail:[]})
}
function impactEnemy(s,b,v,q,t,l,sound,cityOps){
 v.hp=max(0,v.hp-q.power*(q.mode==='gun'&&v.air&&s.craft===3?.32:1))
 const style=v.air?'air':['flak','battery','fuel','camp','water'][v.kind]
 const vel=v.air?[sin(v.heading)*145,0,-cos(v.heading)*145]:[0,0,0]
 if(v.hp){
  b.effects.push({id:q.id,pos:v.pos.slice(),vel,age:0,style,heading:v.heading,mode:q.mode,life:.46,kind:'hit'})
  return
 }
 b.kills++;b.score+=Math.round((v.air?250:160)*(1+l*.5))
 waves(b)
 let spiral=false
 if(v.air){
  if(v.id%3===0){
   b.effects.push({id:q.id,pos:v.pos.slice(),vel,age:0,style:'air',heading:v.heading,mode:q.mode,life:6.4,kind:'boom'})
   sound('boom');say(b,'空中击爆  '+v.name)
  }else{
   spiral=true
   b.effects.push({id:q.id,pos:v.pos.slice(),vel,age:0,style:'air',scale:.55,heading:v.heading,mode:q.mode,life:2.2,kind:'boom'})
   sound('hit');say(b,'击落坠毁  '+v.name)
   v.crashing=true;v.crashAge=0;v.crashSpd=128;v.vy=-12
   v.spin=(v.id%2?1:-1)*4.8;v.trail=v.trail||[];v.lastTrail=-1
  }
 }else{
  b.effects.push({id:q.id,pos:v.pos.slice(),vel,age:0,style,heading:v.heading,mode:q.mode,
   life:({flak:8,battery:9,fuel:14,camp:9,water:7})[style],kind:'boom'})
  sound(style==='water'?'splash':'boom');say(b,'摧毁  '+v.name)
  if(v.kind!==4)cityOps?.damageRadius?.(v.pos,95,110)
 }
 if(v===b.target){
  b.impact={pos:spiral?v.pos:v.pos.slice(),until:s.elapsed+(spiral?2.4:.6)}
  const next=b.enemies.filter(live)
  if(next.length)select(s,next.sort((a,c)=>distance(a.pos,s.pos)-distance(c.pos,s.pos))[0])
  else select(s,null)
 }
 if(b.kills===b.enemies.length&&!s.fail){
  b.outro=t+(spiral?4.8:2.45)
  b.impact={pos:spiral?v.pos:v.pos.slice(),until:b.outro}
  b.guard=spiral?5.2:3;b.finishTime=t
 }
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
 const d=distance(source,dest),duration=hostile?(gun?1.25:3.5):clamp(d/(gun?6200:w.mode==='missile'?2750:2200),gun?.11:.36,gun?.68:3.35)
 const motor=w.mode==='missile'||w.mode==='rocket'
 const plume=motor?{id,hostile,small:w.mode==='rocket',samples:[{p:source,t:s.elapsed}],last:s.elapsed}:null
 if(plume)b.plumes.push(plume)
 const dir=dest.map((v,i)=>(v-source[i])/max(1,d))
 if(!hostile)b.recoil={power:w.mode==='shell'?1:w.mode==='missile'?.55:w.mode==='rocket'?.35:.22,age:0,mode:w.mode,id}
 if(w.mode!=='bomb')b.effects.push({id,kind:'muzzle',pos:source,mount,dir,emitter:hostile?e:null,
  age:0,life:hostile?.16:gun?.58:w.mode==='shell'?.92:.58,mode:w.mode,hostile})
 b.shots.push({id,plume,mount,source,pos:source.slice(),end:dest.slice(),target:e,hostile,miss,age:0,duration,mode:w.mode,power:w.power,trail:[]})
}
export function advance(s,dt,held,height,sound,cityOps=null){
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
 // Update spiraling downed aircraft even during outro so the final kill plunges & detonates visibly!
 for(const e of b.enemies){
  if(!e.crashing)continue
  e.crashAge+=dt
  e.vy=max(-175,e.vy-34*dt)
  e.crashSpd=max(55,e.crashSpd*Math.exp(-dt*.12))
  e.heading+=(e.spin>0?1:-1)*.85*dt
  e.bank+=e.spin*dt
  e.pitch=atan2(e.vy,e.crashSpd)
  e.pos[0]+=sin(e.heading)*e.crashSpd*dt
  e.pos[2]-=cos(e.heading)*e.crashSpd*dt
  e.pos[1]+=e.vy*dt
  if(t-e.lastTrail>.03){
   e.trail.push({p:e.pos.slice(),t})
   if(e.trail.length>52)e.trail.shift()
   e.lastTrail=t
  }
  const gh=height(e.pos[0],e.pos[2])
  const hitBldg=cityOps?.collide?.(e.pos,7.5)
  if(hitBldg||e.pos[1]<=gh+3||e.crashAge>16){
   e.crashing=false
   if(hitBldg){
    const res=cityOps.damage(hitBldg,e.pos,195)
    b.effects.push({id:b.serial++,pos:e.pos.slice(),vel:[0,0,0],age:0,style:'bldg',heading:0,mode:'bomb',life:10.5,kind:'boom'})
    if(res==='collapse')b.effects.push({id:b.serial++,pos:[hitBldg.x,hitBldg.baseY+10,hitBldg.z],vel:[0,0,0],age:0,style:'bldg',scale:1.15,heading:0,mode:'bomb',life:10.5,kind:'boom'})
    sound('boom')
   }else{
    const isWater=gh<=3.2
    e.pos[1]=max(e.pos[1],gh+1.5)
    b.effects.push({id:b.serial++,pos:e.pos.slice(),vel:[0,0,0],age:0,style:isWater?'water':'fuel',heading:0,mode:'bomb',life:isWater?7.5:13.0,kind:'boom'})
    sound(isWater?'splash':'boom')
    if(!isWater)cityOps?.damageRadius?.(e.pos,75,110)
   }
   if(b.outro){
    b.outro=min(b.outro,t+2.4)
    b.impact={pos:e.pos.slice(),until:b.outro}
   }
  }
 }
 if(b.outro){
  if(t>=b.outro){s.done=true;sound('finish')}
  return
 }
 // Passive hull auto-repair after avoiding damage briefly (keeps combat forgiving & fun)
 if(b.hp>0&&b.hp<100&&t-(b.lastHit??-10)>4.5)b.hp=min(100,b.hp+dt*2.2)
 for(const e of b.enemies){
  if(!live(e))continue
  if(e.air){
   e.cover=(l>0&&e.kind!==6&&(t*1.0+e.id*3)%16<l*.75&&t>5)?1:0
   const i=e.kind-5,agility=[.34,.83,.23,.29,.43,.39][i]
   let aim=bearing(e.pos,s.pos)+.48*sin(t*.47+i)
   if(distance(s.pos,e.pos)<530||i===1)aim=e.heading+.64*sin(t*.67+1)+.28
   const [cx,cz]=b.center||[7400,27700]
   if(hypot(e.pos[0]-cx,e.pos[2]-cz)>5500)aim=bearing(e.pos,[cx,0,cz])
   const turn=clamp(wrap(aim-e.heading)*1.35,-agility,agility)
   e.heading+=turn*dt;e.bank+=(turn*2.1-e.bank)*dt*3
   const speed=[149,79,157,172,139,162][i]*(.88+.11*l)
   e.pos[0]+=sin(e.heading)*dt*speed;e.pos[2]-=cos(e.heading)*dt*speed
   let h=max(height(e.pos[0],e.pos[2])+185,e.home[1]+sin(.44*t+i)*165)
   const vy=clamp((h-e.pos[1])*.62,-55,85)
   e.pos[1]=max(e.pos[1]+vy*dt,h-410,height(e.pos[0],e.pos[2])+60);e.pitch=atan2(vy,speed)
   if(e.hp<e.max*.72){
    e.trail=e.trail||[];e.lastTrail=e.lastTrail??-1
    if(t-e.lastTrail>.04){e.trail.push({p:e.pos.slice(),t});if(e.trail.length>30)e.trail.shift();e.lastTrail=t}
   }
  }else if(e.kind===4){
   e.pos[0]=e.home[0]+cos(.097*t)*105;e.pos[2]=e.home[2]+sin(.097*t)*105;e.heading=PI+.097*t;e.bank=.04*sin(t*1.21)
  }else e.heading=e.kind<2?bearing(e.pos,s.pos):.45
  if([2,3,6].includes(e.kind))continue
  const d=distance(e.pos,s.pos)
  e.wait-=dt*(1+l*.13)
  if(e.wait<=0&&(!e.air||abs(wrap(bearing(e.pos,s.pos)-e.heading))<1.35)&&d<(e.kind===0?3500:7800)){
   const gun=e.kind===0||e.kind===4||e.air&&b.serial%3===2
   const misses=((e.id*37+Math.floor(t*10)*13)%100)<[70,48,28][l]
   launch(s,e,{mode:gun?'gun':'missile',power:(gun?4:8)*[.55,.85,1.15][l]},true,misses)
   e.wait=(gun?5.6:10.8)*[1.55,1.15,.85][l]+(e.id%3)*.8
   if(!gun)sound('incoming')
  }
 }
 let w=b.ammo[b.slot],e=b.target,reason=check(s,b,w,e)
 // Smart auto-switch weapon/target on fire if the currently selected slot is incompatible
 if((held||b.queue>0)&&reason==='切换武器'&&e&&live(e)){
  const ix=b.ammo.findIndex(v=>valid(v,e)&&v.role!=='通用')
  const pick=ix<0?b.ammo.findIndex(v=>valid(v,e)):ix
  if(pick>=0){b.slot=pick;w=b.ammo[b.slot];reason=check(s,b,w,e);say(b,'已切换  '+w.name,.85)}
  else{
   const alt=b.enemies.filter(v=>live(v)&&valid(w,v)).sort((a,c)=>distance(a.pos,s.pos)-distance(c.pos,s.pos))[0]
   if(alt){b.target=alt;e=alt;b.impact=null;reason=check(s,b,w,e);say(b,'切换目标  '+e.name,.85)}
  }
 }
 b.reason=reason
 const prev=b.lock
 if(!reason){
  b.lock=min(1,b.lock+dt/(w.mode==='gun'?.02:w.mode==='rocket'?.08:.18+.04*l))
 }else if(reason==='转向目标'||reason==='目标置于左舷'||reason==='距离过远'){
  b.lock=max(0,b.lock-dt*1.25)
 }else{
  b.lock=0
 }
 if(prev<1&&b.lock===1)sound('locked')
 if((held||b.queue>0)&&(b.cool[b.slot]||0)<=t){
  if(e&&live(e)&&!reason&&(b.lock>=1||((w.mode==='gun'||w.mode==='rocket')&&b.lock>=.2))){
   launch(s,e,w,false);sound(w.mode);b.cool[b.slot]=t+w.delay;b.queue=0
  }else{
   launchFree(s,w);sound(w.mode);b.cool[b.slot]=t+w.delay;b.queue=0
   if(reason&&w.mode!=='gun'&&w.mode!=='rocket'&&b.timer<=0)say(b,reason+' · 直射发射',.7)
  }
 }
 b.shots=b.shots.filter(q=>{
  if(s.fail||s.done||b.outro)return false
  q.age+=dt
  const prevPos=q.pos.slice()
  const u=min(1,q.age/q.duration)
  if(q.hostile&&(b.guard>0||(!s.auto&&u>.42&&(Math.abs(s.g)>2.2||Math.abs(s.bank)>.85))))q.miss=true
  const dst=q.free||q.miss?q.end:(q.hostile?s:q.target).pos
  if(!q.trail.length||distance(q.pos,q.trail.at(-1))>18){
   q.trail.push(q.pos.slice());if(q.trail.length>8)q.trail.shift()
  }
  // Ease the visible launch off the rail without changing hit times or damage.
  const eased=u*u*(1.87-.87*u)
  const progress=q.plume?(q.hostile?eased:eased*.78+u*.22):u
  for(let i=0;i<3;i++)q.pos[i]=q.source[i]+(dst[i]-q.source[i])*progress
  if(!q.free)q.pos[1]+=(q.mode==='gun'?0:q.mode==='bomb'?90:Math.min(250,90*q.duration))*sin(progress*PI)
  // Keep the release clear of the fuselage and arc back to the original endpoint.
  if(q.plume&&!q.hostile&&!q.free){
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
  if(!q.hostile&&cityOps?.active&&(q.free||!q.target||distance(q.pos,q.target.pos)>75)){
   const bHit=cityOps.hitSegment(prevPos,q.pos)
   if(bHit){
    const dmg=q.power*(q.mode==='gun'?1.45:q.mode==='rocket'?1.5:1.25)
    const res=cityOps.damage(bHit.b,bHit.pos,dmg)
    if(res==='collapse'){
     b.effects.push({id:q.id,pos:bHit.pos.slice(),vel:[0,0,0],age:0,style:'bldg',heading:0,mode:q.mode,life:8.5,kind:'boom'})
     b.effects.push({id:b.serial++,pos:[bHit.b.x,bHit.b.baseY+10,bHit.b.z],vel:[0,0,0],age:0,style:'bldg',scale:1.15,heading:0,mode:'bomb',life:10.5,kind:'boom'})
     sound('boom');say(b,'建筑垮塌',1.4)
    }else if(res==='fire'||q.mode!=='gun'){
     const isGun=q.mode==='gun'
     b.effects.push({id:q.id,pos:bHit.pos.slice(),vel:[0,0,0],age:0,style:'bldg',scale:isGun?.55:.68,heading:0,mode:q.mode,life:isGun?.75:4.8,kind:isGun?'hit':'boom'})
     sound(isGun?'hit':'boom')
     if(res==='fire'&&b.timer<=0)say(b,'建筑起火',1.0)
    }else{
     b.effects.push({id:q.id,pos:bHit.pos.slice(),vel:[0,0,0],age:0,style:'bldg',heading:0,mode:q.mode,life:.52,kind:'hit'})
     sound('hit')
    }
    return false
   }
  }
  if(q.free){
   const hit=b.enemies.find(v=>live(v)&&distance(q.pos,v.pos)<(v.air?145:195))
   if(hit){impactEnemy(s,b,hit,q,t,l,sound,cityOps);return false}
   if(q.pos[1]<=height(q.pos[0],q.pos[2])+2){
    const isWater=height(q.pos[0],q.pos[2])<=3.2
    if(q.mode==='gun'){
     b.effects.push({id:q.id,pos:q.pos.slice(),vel:[0,0,0],age:0,style:isWater?'water':'flak',heading:0,mode:q.mode,life:.65,kind:'hit'})
    }else{
     const style=isWater?'water':(q.mode==='bomb'||q.mode==='shell'?'fuel':'flak')
     b.effects.push({id:q.id,pos:q.pos.slice(),vel:[0,0,0],age:0,style,scale:q.mode==='rocket'?.62:.85,heading:0,mode:q.mode,life:isWater?6.5:8.5,kind:'boom'})
     sound(isWater?'splash':'boom')
     if(!isWater)cityOps?.damageRadius?.(q.pos,q.mode==='bomb'||q.mode==='shell'?95:55,q.power*.9)
    }
    return false
   }
   return u<1
  }
  if(u<1)return true
  if(q.miss)return false
  if(q.hostile){
   b.hp=max(0,b.hp-q.power);b.damage=.48;b.lastHit=t;sound('hit')
   if(!b.hp&&!s.done)s.fail='机体损毁'
  }else if(live(q.target)){
   impactEnemy(s,b,q.target,q,t,l,sound,cityOps)
  }
  return false
 })
 if(b.outro)b.shots=[]
}

