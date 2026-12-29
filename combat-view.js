import {distance,levels,valid} from './battle.js'
const {min,max,cos,sin,PI}=Math,tau=2*PI
const cyan='#73ffe0',red='#ff6b56',gold='#ffd277'
function stroke(p,x,y,X,Y,color,width=1.8){
 p.strokeStyle=color;p.lineWidth=width;p.beginPath();p.moveTo(x,y);p.lineTo(X,Y);p.stroke()
}
export function markers(p,s,w,W,H){
 const b=s.battle
 if(!b||s.photo||b.outro)return
 const small=W<700||H<520,limit=s.cam===1?H*.49:H*.78
 p.save();p.textAlign='center';p.textBaseline='middle';p.font='bold '+(small?11:14)+'px Arial,sans-serif'
 p.shadowColor='#031524';p.shadowBlur=3
 function text(str,x,y,c){
  p.lineWidth=3;p.lineJoin='round';p.strokeStyle='#041626a8';p.strokeText(str,x,y)
  p.fillStyle=c;p.fillText(str,x,y)
 }
 const close=b.shots.filter(q=>q.hostile&&!q.miss&&q.mode!=='gun')
 if(b.damage>0){
  let a=p.createRadialGradient(W/2,H/2,0,W/2,H/2,W*.51)
  a.addColorStop(0,'#ec240000');a.addColorStop(.64,'#df20000a');a.addColorStop(1,'#f01800d9')
  p.globalAlpha=b.damage*1.8;p.fillStyle=a;p.fillRect(0,0,W,H);p.globalAlpha=1
 }
 for(const e of b.enemies){
  if(!e.active||!e.hp||e===b.target)continue
  let [x,y,z]=w.project(e.pos)
  if(z<1||y>limit||y<65||x<24||x>W-24)continue
  p.save();p.translate(x,y);if(e.air)p.rotate(PI/4)
  p.strokeStyle='#ff8369';p.lineWidth=1.65;p.strokeRect(-5,-5,10,10);p.restore()
 }
 const e=b.target
 if(e&&!(b.impact?.until>s.elapsed)){
  let [x,y,z]=w.project(e.pos),d=distance(s.pos,e.pos)
  let away=z<=0||x<50||x>W-50||y<42||y>limit
  const c=b.lock>=1?cyan:gold,r=small?15:21
  if(away){
   const a=Math.atan2(e.pos[0]-s.pos[0],s.pos[2]-e.pos[2])-s.yaw
   x=W/2+sin(a)*(W*.5-89);y=H*.33-cos(a)*H*.12
   text(cos(a)<0?'▼ 后方':sin(a)>0?'▶ 右侧':'◀ 左侧',x,y+27,gold)
  }else{
   // Subtle manual aiming guide linking center reticle to target + ready ring when locked
   if(!s.auto){
    const cx=W*.5,cy=H*.38,dx=x-cx,dy=y-cy,gap=Math.hypot(dx,dy)
    if(gap>r+24){
     p.save();p.setLineDash([5,6]);p.globalAlpha=.62
     stroke(p,cx+(dx/gap)*18,cy+(dy/gap)*18,x-(dx/gap)*(r+6),y-(dy/gap)*(r+6),c,1.6)
     p.setLineDash([]);p.restore()
    }
    if(b.lock>=1){
     p.beginPath();p.arc(cx,cy,small?14:19,0,tau);p.strokeStyle=cyan;p.lineWidth=1.8;p.stroke()
    }
   }
   for(const a of [-1,1])for(const h of [-1,1]){
    stroke(p,x+a*r,y+h*r,x+a*r*.53,y+h*r,c,2.4)
    stroke(p,x+a*r,y+h*r,x+a*r,y+h*r*.53,c,2.4)
   }
   p.beginPath();p.arc(x,y,r*.73,-PI*.5,-PI*.5+b.lock*tau);p.strokeStyle=c;p.lineWidth=1.5;p.stroke()
   stroke(p,x-21,y+r+9,x+21,y+r+9,'#14242e',5)
   stroke(p,x-21,y+r+9,x-21+42*e.hp/e.max,y+r+9,red,3)
  }
  text(e.name+'   '+(d/1000).toFixed(1)+' km',x,y-r-13,c)
  const msg=b.reason||(b.ammo[b.slot].mode==='gun'?(s.auto?'辅助瞄准':'自由射击'):b.lock>=1?'已锁定':'锁定中')
  text(msg,x,y+r+(away?29:24),c)
 }
 if(e&&W>690&&H>480&&w.identify){
  const width=Math.round(min(202,W*.165)),h=Math.round(width*.514)
  const x=W-width-max(18,W*.028),y=Math.round(max(83,H*.117))
  p.save();p.shadowBlur=0
  p.fillStyle='#081b29eb';p.fillRect(x,y,width,h+46)
  p.drawImage(w.identify(s),x,y+21,width,h)
  p.strokeStyle='#b5d9e575';p.lineWidth=1;p.strokeRect(x,y,width,h+46)
  p.font='bold 12px Arial,sans-serif';p.textAlign='left'
  p.fillStyle=cyan;p.fillText('TGT  /  '+String(e.id+1).padStart(2,'0'),x+8,y+12)
  p.textAlign='right';p.fillStyle='#fff';p.fillText(e.name,x+width-8,y+12)
  p.fillStyle=red;p.fillRect(x,y+h+20,width*e.hp/e.max,3)
  p.textAlign='left';p.fillStyle='#c1deee';p.fillText('HP '+Math.ceil(e.hp/e.max*100)+'%',x+8,y+h+35)
  p.textAlign='right';p.fillStyle=b.lock>=1?cyan:gold;p.fillText(b.lock>=1?'LOCK':'SCAN',x+width-8,y+h+35)
  p.restore()
 }
 const msg=close.length?'▲ 导弹接近  ·  K 干扰':b.timer?b.feedback:''
 if(msg)text(msg,W*.5,small?H*.19:H*.205,close.length?'#ffad85':gold)
 p.restore()
}
export function readout(s){
 const b=s.battle,w=b.ammo[b.slot],wait=max(0,(b.cool[b.slot]||0)-s.elapsed)
 return [levels[b.level]+'  ·  '+b.kills+'/'+b.enemies.length+'   |   机体 '+Math.ceil(b.hp)+'%',
 w.name+' · '+(w.pace?w.label:'∞'),b.flare>0?b.flare.toFixed(1)+'s':'干扰',wait>0?wait.toFixed(1):w.mode==='gun'?'开火':!valid(w,b.target)?'禁射':w.pace?(b.reason?'禁射':b.lock>=1?'发射':'锁定中'):!b.reason&&b.lock>=1?'开火':'直射']
}
