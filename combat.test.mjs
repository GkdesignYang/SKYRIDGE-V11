import {setup,racks,advance,valid,command,distance} from './battle.js'
import {create,air} from './flight.js'
import {stepRound,contact} from './rounds.js'
import assert from 'node:assert/strict'
const flat=()=>24,nop=()=>{}
function init(craft,scenario=0,level=0){
 let s=create(4,0,craft,-1,4)
 setup(s,scenario,level,flat)
 return s
}
function run(s,seconds,held=false,city=null){
 for(let n=0;n<Math.round(seconds*100);n++){
  s.elapsed+=.01
  advance(s,.01,held,flat,nop,city)
  for(let q of s.battle.shots)assert(q.pos.every(Number.isFinite))
 }
}
for(let i=0;i<7;i++){
 let s=init(i),b=s.battle;assert.equal(b.enemies.length,11)
 for(let w of b.ammo){
  for(let e of [{air:false,kind:4},{air:false,kind:1},{air:true,kind:5}]){
   if(w.role==='空空')assert.equal(valid(w,e),e.air)
   if(w.type==='sea')assert.equal(valid(w,e),e.kind===4)
   if(w.role==='对地')assert(!valid(w,{air:true}))
  }
 }
 for(let slot=0;slot<b.ammo.length;slot++){
  for(let k of [0,1]){
   s=init(i);b=s.battle;b.slot=slot
   const w=b.ammo[slot],e=b.target=b.enemies.find(x=>x.active&&x.air===!!k)
   if(w.mode==='missile'&&!valid(w,e)){
    command(s,'fire',nop);run(s,2,true)
    assert.equal(b.slot,slot);assert.equal(b.shots.length,0);assert.equal(e.hp,e.max);assert.equal(b.plumes.length,0)
   }else if(valid(w,e)){
    e.pos=[s.pos[0],e.air?s.pos[1]:28,s.pos[2]+550];e.home=e.pos.slice()
    command(s,'fire',nop);run(s,Math.max(.06,w.lock+.02))
    assert(b.shots.some(q=>q.weapon===w),w.name+' did not fire')
    run(s,1.95)
    if(w.mode==='missile')assert(e.hp<e.max,w.name+' no impact')
   }
  }
 }
}
console.log('all aircraft racks, mission launch, role checks OK')
let s=init(6),b=s.battle
command(s,'fire',nop);run(s,.12)
assert(!b.shots.length);command(s,'weapon',nop);run(s,.4);assert(!b.shots.length)
command(s,'fire',nop);run(s,.02)
assert.equal(b.shots[0].weapon.name,'PL-8')
let buildingHits=0
run(s,.1,false,{active:true,hitSegment:()=>({pos:[0,0,0]}),damage(){buildingHits++}})
assert.equal(buildingHits,0);assert.equal(b.shots.length,0)
s=init(6);b=s.battle;b.enemies.forEach(x=>x.wait=999);let sam=b.enemies.find(x=>x.kind===1);sam.wait=0;s.onGround=true
run(s,.4);assert.equal(b.shots.length,0)
s.onGround=false;run(s,.1);assert(b.shots.some(q=>q.hostile));s.onGround=true;run(s,4);assert.equal(b.hp,100)
console.log('no blind launch, no stale trigger, no AA building damage or SAM vs grounded player')
function testRound(dt,y,wind=0){
 let q={pos:[0,y,0],velocity:[0,0,-980],travel:0,wind}
 for(let n=0;n<Math.round(2/dt);n++)stepRound(q,dt)
 return q
}
const lo=testRound(1/60,400),hi=testRound(1/60,8500),fast=testRound(1/144,400)
assert(lo.pos[1]<400&&lo.velocity[1]<0&&Math.abs(lo.velocity[2])<980)
assert(hi.travel>lo.travel);assert(distance(lo.pos,fast.pos)<.06);assert(testRound(.01,400,20).pos[0]>0)
assert(contact([0,0,-20],[0,0,20],[0,0,0],1))
s=init(6);s.auto=false;b=s.battle;b.slot=3;command(s,'fire',nop);run(s,.08);const q=b.shots[0],v=q.velocity.slice()
b.target.pos[0]+=3500;run(s,.05);assert(q.velocity[1]<v[1]);assert(Math.abs(q.velocity[0]-v[0])<2)
console.log('gravity drag wind no tracking, delta 60/144Hz',distance(lo.pos,fast.pos))

// A ship on an unobstructed water map accepts the anti-ship weapon, not the air or land missiles.
{
 const sea=()=>3
 const s=create(4,0,0,-1,1)
 setup(s,2,0,sea)
 const b=s.battle
 assert.equal(b.target.kind,4)
 assert.equal(b.ammo[b.slot].type,'sea')
 command(s,'fire',nop)
 for(let i=0;i<950&&!b.kills;i++){
  s.elapsed+=.01;advance(s,.01,false,sea,nop)
 }
 assert.equal(b.kills,1)
}
// Complete a sortie for every map, craft and task on simple synthetic terrain.
// Actual height rasters and building collision are covered by separate integration tests.
for(let map=0;map<5;map++)for(let craft=0;craft<7;craft++)for(let task=0;task<3;task++){
 const s=create(4,0,craft,-1,map)
 setup(s,task,0,flat)
 const b=s.battle
 assert.equal(b.enemies.length,[11,6,5][task])
 for(let i=0;i<19200&&!s.done&&!s.fail;i++){
  const e=b.target,w=b.ammo[b.slot]
  if(e&&(!valid(w,e)||(w.mode==='gun'&&!e.air&&b.ammo.some(v=>v.mode!=='gun'&&valid(v,e)))))command(s,'weapon',nop)
  air(s,1/80,{x:0,y:0,thr:0,brake:false,yaw:0},flat,nop)
  advance(s,1/80,true,flat,nop)
 }
 assert(s.done,'map '+map+' craft '+craft+' task '+task+' '+s.fail)
}
console.log('105 synthetic mission combinations complete')
