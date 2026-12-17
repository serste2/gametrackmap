import {performanceTrack} from './performance.js?v=11';
import * as T from './lib/three.js';

const ease=(t,a,b)=>T.MathUtils.smoothstep(t,a,b);
const pulse=(t,a,b,c,d)=>ease(t,a,b)*(1-ease(t,c,d));
const at=(x,y,z)=>new T.Vector3(x,y,z);
const curve=(...p)=>new T.CatmullRomCurve3(p.map(v=>at(...v)));
// Native mesh coordinates. The hand reaches around the hip, clear of the head.
// The second curve starts at exactly the same grip in the side of the pack.
const free=curve([-.267,.866,.119],[-.319,.898,.015],[-.304,.989,-.128],[-.191,1.09,-.239]);
const draw=curve([-.191,1.09,-.239],[-.328,1.102,-.163],[-.412,1.004,.009],[-.368,.988,.214],[-.283,1.016,.303]);

// A continuous set of action weights shared by preview, WebXR and the rig.
// The clock belongs to the performance, so a quick tap cannot teleport a hand.
export function choreography(){
 let last=null,intro=null,outro=null,back=null,phase='',cue=-1,travel=1;
 const smoothed={},take=performanceTrack();
 function reset(){take.reset();last=intro=outro=back=null;phase='';cue=-1;travel=1;for(const k in smoothed)delete smoothed[k]}
 function frame(f,now,reduce=false,glance=0,space=1){
  const dt=last===null?1:Math.max(0,Math.min(.12,(now-last)*.001));
  last=now;
  function follow(name,value,rate=10){
   if(reduce||smoothed[name]==null)return smoothed[name]=value;
   return smoothed[name]+=(value-smoothed[name])*(1-Math.exp(-dt*rate))
  }
  const end=f.phase==='end',elapsed=Math.max(0,(now-f.since)*.001),time=reduce?0:now*.001;
  if(f.phase!==phase||f.since!==cue){
   if(end){
    if(phase!=='end'||outro==null){outro=f.since;travel=space;back=null}
    else if((now-outro)>4700){
     // Replaying the invitation while he is already pointing keeps both feet planted.
     const previous=(now-outro)*.001;
     outro=previous<16?now-5100:previous>18.8?now-2800:outro
    }
    intro=null
   }else{
    if(phase==='end'&&outro!==null){
     back={at:now,offset:smoothed.travel||0};
     intro=now+(back.offset>.02?1260:0);outro=null
    }else if(f.phase==='meet'&&f.retrieve)intro=f.since
   }
   phase=f.phase;cue=f.since
  }
  if(reduce){intro=outro=back=null}
  const i=intro==null?100:(now-intro)*.001;
  const e=outro==null?100:(now-outro)*.001;
  const waiting=back?(now-back.at)*.001:100;
  if(end&&e<2.86)travel=space;
  const step=end&&!reduce?travel:0;
  let lead=step*pulse(e,2.95,3.54,17.90,18.48);
  let trail=step*pulse(e,3.72,4.29,17.16,17.75);
  let stride=step*pulse(e,2.92,4.27,17.16,18.51);
  if(!end&&waiting<1.46){
   lead=back.offset*(1-ease(waiting,.77,1.4));trail=back.offset*(1-ease(waiting,.07,.66));
   stride=back.offset*(1-ease(waiting,.07,1.4))
  }
  const foot=(p)=>Math.sin(Math.PI*p);
  const amplitude=end?step:back?.offset||0;
  const liftL=amplitude?amplitude*foot(lead/amplitude):0,liftR=amplitude?amplitude*foot(trail/amplitude):0;
  const weight=end?step*(-.045*pulse(e,2.62,3.03,3.12,3.67)+.053*pulse(e,3.56,4.02,4.11,4.64)+.045*pulse(e,16.78,17.22,17.4,17.82)-.053*pulse(e,17.72,18.14,18.25,18.76)):0;
  smoothed.travel=stride;
  const hand=end?2-ease(e,.42,1.93)-ease(e,2.05,2.88):ease(i,.09,.91)+ease(i,1,2.44);
  const desired=follow('hand',hand,23);
  // Limit speed even when dialogue shortcuts interrupt pickup or pack-away.
  const prev=smoothed.pose??desired;
  const action=smoothed.pose=reduce?desired:T.MathUtils.clamp(desired,prev-2.1*dt,prev+2.1*dt);
  const grip=ease(action,1,1.25),reach=1-Math.abs(action-1),pack=1-grip;
  const opening=follow('open',follow('spread',f.open&&action>1.91?1:0,11),11);
  const chart=follow('chart',follow('present',f.data&&action>1.9?1:0,9),9);
  const think=follow('think',follow('ponder',!reduce&&['quiz','method','notebook'].includes(phase)?pulse(elapsed,.15,.93,2.29,3.24):0,11),10);
  const studying=pulse(elapsed%14,6.37,7.15,7.83,8.74);
  const read=follow('read',!reduce&&!end?Math.max(.66*studying,['lead','fact','data'].includes(phase)?pulse(elapsed,.04,.54,1.32,2.13):0):0,7);
  const explain=follow('explain',follow('invite',!reduce&&['lead','fact','reply','meet'].includes(phase)&&action>1.92?pulse(phase==='meet'?i:elapsed,phase==='meet'?2.51:.05,phase==='meet'?3.19:.64,phase==='meet'?3.78:1.55,phase==='meet'?4.51:2.36):0,11),10);
  const relax=reduce||!end?0:pulse(e,6.22,7.68,9.78,10.96)+.7*pulse(e,12.08,13.55,15.46,16.3);
  const guide=follow('guide',end?(reduce?1:ease(e,4.34,5.08)):0);
  const direct=follow('point',follow('pointArm',end?(reduce?1:pulse(e,4.22,5.04,15.46,16.52)):0,9),9);
  const turn=follow('turn',end?(reduce?1:pulse(e,3.88,4.73,15.57,16.72)):0);
  const look=follow('look',end?(reduce?1:pulse(e,3.69,4.45,6.51,7.36)+pulse(e,10.22,11.02,11.92,12.76)):0);
  const nod=follow('nod',!reduce&&phase==='reply'?Math.sin(2*Math.PI*ease(elapsed,.03,.87))*.115:0,19);
  const walk=liftL+liftR;
  const bend=amplitude?Math.sin(Math.PI*stride/amplitude)*amplitude:0;
  const capture=take.sample(dt,!!f.retrieve,reduce);
  const energy=follow('presence',!end&&elapsed<6.4?1:.18,2.4);
  const accent=(capture?.weight||0)*(.38+.62*energy)*(1-.88*turn)*(1-.8*reach)*(1-.58*walk);
  const wind=capture?capture.body.shift*accent*.79:0;
  const balance=weight+wind*(1-walk)*(1-reach)-.021*reach+.013*think;
  const right=action<1?free.getPoint(action):draw.getPoint(action-1);
  right.x+=balance*.76-.065*opening;
  right.y+=.007*Math.sin(time*2.15)*grip-.019*opening+.021*read-.018*grip;
  right.z+=.081*opening+.07*(liftL-liftR)-.019*read;
  if(capture){
   const b=capture.body,d=accent*grip*(1-.83*opening);
   right.y+=d*(b.bob*.82+b.free*.215);
   right.z+=d*(b.free*.075-b.rot*.031);
   right.x+=d*b.rot*.057
  }
  return {capture,accent,energy,right,action,reach,grip,pack,display:grip>.014,opening,chart,think,read,explain,
   direct,turn,look,guide,relax,walk,bend,lead,trail,liftL,liftR,balance,nod,end,offset:.32*stride,
   glance:follow('gaze',glance,5),room:follow('room',space,5),show:f.open}
 }
 return {frame,reset}
}

// The grip is calculated from the solved wrist, never interpolated separately.
export function animateCard(player,m,f,loaded,bundled,t,reduce){
 const {shard,arrow,nodes,bars}=player;
 shard.visible=m.display;
 const scale=(1+1.16*m.opening)*m.grip;
 shard.scale.setScalar(scale);if(bundled)shard.scale.z=.48*m.grip;
 if(loaded){
  shard.rotation.set(-.164+.104*m.opening,.18,-.072*(1-m.opening),'YXZ');
  if(bundled&&m.contact){
   if(m.carry)shard.quaternion.premultiply(m.carry);
   shard.position.copy(m.contact).multiplyScalar(1.94/1.75);
   if(m.origin)shard.position.add(m.origin);
   shard.position.add(at(-.011*scale,.1015*scale,.009*shard.scale.z).applyQuaternion(shard.quaternion))
  }else shard.position.set(-.45,1.18,.32)
 }else shard.rotation.set(1.4,0,.15);
 nodes.forEach((node,i)=>{
  const selected=f.topic===i&&f.open;
  const strip=node.userData.strip;
  strip.material.color.set(selected?0xdd005c:(f.visited&(1<<i))?0x135e51:0xffffec);
  strip.scale.y=m.show?1.38:1;
 });
 if(bundled){
  bars.visible=m.chart>.03;
  bars.scale.setScalar(m.chart);
  bars.position.y=1.56-.17*(1-m.chart)+(reduce?0:.006*Math.sin(t*2.4))
 }
 arrow.visible=m.guide>.08;
 arrow.scale.setScalar(m.guide);
 arrow.position.x=.53+.36*m.room+(reduce?0:Math.sin(t*3.1)*.018);
 arrow.position.y=1.812;
}
