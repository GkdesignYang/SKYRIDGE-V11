import {squall} from './weather.js'
let shower,roll,taps,blast
let beat,pulse,a,out,engine,jet,wind,air,whine,rumble,radio,enabled=true,muted=false
function node(source,filter,hz,volume,q=.6){
 let n=a.createBiquadFilter(),g=a.createGain()
 n.type=filter;n.frequency.value=hz;n.Q.value=q;g.gain.value=volume
 source.connect(n);n.connect(g);g.connect(out)
 return {f:n.frequency,v:g.gain}
}
function noise(){
 let n=a.createBufferSource(),b=a.createBuffer(1,a.sampleRate*3,a.sampleRate),d=b.getChannelData(0)
 for(let j=0;j<d.length;j++)d[j]=Math.random()*2-1
 n.buffer=b;n.loop=true;n.start();return n
}
export function awake(){
 if(!enabled||!(window.AudioContext||window.webkitAudioContext))return
 if(!a){
 a=new (window.AudioContext||window.webkitAudioContext)();out=a.createGain();out.gain.value=.01;out.connect(a.destination)
 engine=node(noise(),'lowpass',190,0,1.8);jet=node(noise(),'bandpass',870,0,.44);wind=node(noise(),'bandpass',2600,0,.4)
 beat=a.createOscillator();pulse=a.createGain();pulse.gain.value=0
 beat.connect(pulse);pulse.connect(engine.v);beat.start()
 whine=a.createOscillator();whine.type='sine';air=node(whine,'lowpass',3500,0);whine.start()
 blast=node(noise(),'bandpass',340,0,.76)
 shower=node(noise(),'bandpass',4150,0,.62)
 roll=node(noise(),'lowpass',99,0,1.25)
 const drops=a.createBufferSource(),buf=a.createBuffer(1,a.sampleRate*6,a.sampleRate),wave=buf.getChannelData(0)
 for(let i=0;i<1480;i++){
  const start=Math.floor(Math.random()*wave.length),hz=(.12+Math.random()*.63)*44100/a.sampleRate,amp=Math.random()**4
  for(let j=0;j<510;j++)wave[(start+j)%wave.length]+=amp*Math.exp(-j/89)*(.72*Math.sin(j*hz)+.56*(Math.random()-.5))
 }
 drops.buffer=buf;drops.loop=true;drops.start();taps=node(drops,'bandpass',2790,0,.56)
 rumble=node(noise(),'lowpass',110,0,2);radio=node(noise(),'bandpass',1420,0,2)
 }a.resume().catch(()=>{})
}
const ramp=(p,x,d=.08)=>p.setTargetAtTime(x,a.currentTime,d)
export function mix(s,active){
 if(!a)return
 let level=enabled&&active,thr=s.engine?s.power+.06:0,v=s.speed/295,cabin=s.cam===1
 ramp(out.gain,level?(cabin?.26:.47):0)
 const heli=s.craft===1,prop=s.craft===3,rotor=prop||heli
 ramp(beat.frequency,(heli?7.5:26)*(.76+thr*.34));ramp(pulse.gain,thr*(heli?1.43:prop?.63:0))
 ramp(engine.v,thr*(rotor?1.72:1.25));ramp(engine.f,(rotor?82:122)+thr*(rotor?64:137));ramp(jet.f,420+thr*680);ramp(jet.v,thr*(rotor?.12:.26))
 ramp(wind.v,v*.071+s.weather.wet*.078+s.weather.mist*.13);ramp(whine.frequency,rotor?63+thr*(heli?53:115):335+thr*1012);ramp(air.v,.022*thr)
 const {rain=0,snow=0}=s.weather,t=s.elapsed+(s.coldTime||0)
 ramp(shower.v,rain*(cabin?.22:.135)+snow*.042)
 ramp(shower.f,cabin?1800:5120)
 ramp(taps.v,rain*(cabin?.93:.17)*(.88+.12*Math.sin(t*3.4)))
 ramp(roll.v,s.sky===2?squall(t).thunder*3.55:0,.045)
 if(!level)window.speechSynthesis?.cancel()
}
export function toggle(){enabled=!enabled;if(enabled)awake();else window.speechSynthesis?.cancel();return enabled}
export function beep(hz=950,d=.12,v=.13,delay=0){
 if(!a||!enabled)return
 let o=a.createOscillator(),g=a.createGain(),t=a.currentTime+delay
 o.frequency.value=hz;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+d)
 o.connect(g);g.connect(out);o.start(t);o.stop(t+d+.01)
}
function burst(chan,v,d){
 if(!a||!enabled)return
 chan.v.cancelScheduledValues(a.currentTime);chan.v.setValueAtTime(v,a.currentTime);chan.v.exponentialRampToValueAtTime(.001,a.currentTime+d)
}
export function sound(k){
 if(!a||!enabled)return
 if(k==='secondary'||k==='splash'){
  const water=k==='splash'
  blast.f.value=water?1180:245;burst(blast,water?.58:1.15,water?1.55:.82)
  burst(rumble,water?1.65:3.8,water?.95:1.95)
  if(!water){beep(52,.48,.42);beep(98,.18,.18,.04)}
  return
 }
 if(k==='incoming'){beep(1130,.18,.21);beep(800,.2,.21,.17);return}
 if(k==='locked'){beep(1470,.085,.093);return}
 if(k==='gun'){
  blast.f.value=520;burst(blast,1.05,.095)
  burst(rumble,.9,.08);beep(78,.065,.28);return
 }
 if(k==='shell'){
  blast.f.value=195;burst(blast,2.2,.44)
  burst(rumble,3.6,.72);beep(46,.42,.48);return
 }
 if(k==='missile'){
  blast.f.value=1480;burst(blast,1.15,.92)
  burst(rumble,2.1,.45);beep(185,.14,.28);beep(92,.32,.19,.06);return
 }
 if(k==='rocket'){
  blast.f.value=1640;burst(blast,.95,.38)
  burst(rumble,1.25,.24);beep(155,.11,.24);return
 }
 if(k==='flare'){
  blast.f.value=2350;burst(blast,.92,.58)
  beep(320,.08,.16);beep(210,.12,.14,.08);return
 }
 if(k==='hit'){
  blast.f.value=380;burst(blast,1.4,.18)
  burst(rumble,1.8,.22);beep(62,.14,.32);return
 }
 if(k==='bomb'){
  blast.f.value=880;burst(blast,.62,.45)
  beep(132,.18,.22);return
 }
 if(k==='boom'||k==='crash'||k==='cloud'||k==='touch'){
  const big=k==='boom'||k==='crash'
  if(big){blast.f.value=280;burst(blast,1.9,1.25)}
  burst(rumble,k==='cloud'?1.3:4.8,big?2.1:1.45)
  beep(big?42:47,big?.82:.65,big?.68:.56)
  if(k==='boom')beep(88,.28,.24,.03)
 }
 else if(k==='warn'){beep(540,.29,.3);beep(540,.29,.27,.3)}
 else{beep(880,.14);if(k==='gate'||k==='finish')beep(1320,.21,.15,.13)}
}
export function say(text){
 if(!a||!enabled)return
 burst(radio,.17,.55);beep(1120,.08)
 if(!window.speechSynthesis||!window.SpeechSynthesisUtterance)return
 let phrase=new SpeechSynthesisUtterance(text);phrase.lang='en-US';phrase.volume=.52;phrase.rate=1.08;phrase.pitch=.82
 phrase.onend=()=>burst(radio,.13,.36)
 try{speechSynthesis.cancel();speechSynthesis.speak(phrase)}catch{}
}
