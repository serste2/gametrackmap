import {faceControls} from './voice.js?v=11';
import * as T from './lib/three.js';

const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const q=()=>new T.Quaternion();
const rot=(x,y,z)=>q().setFromEuler(new T.Euler(x,y,z,'YXZ'));
const ramp=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);
const bound=T.MathUtils.clamp;

// Native rest positions and weights are part of the Blender asset. Both
// meshes share one skeleton. Imported user models retain their own clips.
export function presenter(model){
 const figure=model.getObjectByName('FieldReporter'),anatomy=model.getObjectByName('Anatomy');
 if(!figure?.isSkinnedMesh||!anatomy?.isSkinnedMesh)return null;
 const skeleton=figure.skeleton;
 const joints={};
 for(const b of skeleton.bones){
  b.name=b.userData.jointName||b.name;joints[b.name]=b
 }
 if(!joints.TongueTip||!joints['Thumb3.R']||!joints['Little3.L'])return null;
 figure.frustumCulled=anatomy.frustumCulled=false;
 const {Pelvis:pelvis,Spine:spine,Chest:chest,Head:head,Neck:neck}=joints;
 const articulate=faceControls(joints);
 const arms=[],legs=[];
 for(const s of [-1,1]){
  const side=s<0?'.R':'.L',joint=name=>joints[name+side];
  const digits=['Index','Middle','Ring','Little','Thumb'].map(n=>[1,2,3].map(i=>joint(n+i)));
  arms.push({s,collar:joint('Clavicle'),shoulder:joint('Shoulder'),elbow:joint('Elbow'),wrist:joint('Wrist'),digits});
  legs.push({s,hip:joint('Hip'),knee:joint('Knee'),foot:joint('Ankle')})
 }
 // Map the captured palm basis into the native wrist axis and thumb side.
 function frame(forward,side){
  forward.normalize();side.addScaledVector(forward,-side.dot(forward)).normalize();
  return q().setFromRotationMatrix(new T.Matrix4().makeBasis(forward,side,v().crossVectors(forward,side)))
 }
 const restPalm=frame(joints['Middle1.L'].position.clone(),
   joints['Index1.L'].position.clone().sub(joints['Little1.L'].position)).invert();
 const lastPalm=q(),wristTarget=v(),wristPose=q(),elbowAxis=v();
 let continuous=false;
 const flexions=[0,0,0,0];
 let lastWrist=false,blendArm=0;
 function fingers({s,digits},m,breath,free,dt){
  const b=m.capture?.body;
  free=s>0?free:0;
  const [index,middle,ring,little,thumb]=digits;
  const grasp=s<0?m.grip:0,point=s>0?m.direct:0,think=s>0?m.think:0;
  const offer=s>0?Math.max(m.explain,m.chart):0;
  for(const [i,d] of [index,middle,ring,little].entries()){
   // The photographed rest mesh is already curled. Do not bend it twice.
   const show=point*(i===0?1:0);
   let closing=[.055,.16,.205,.226][i]*grasp+[0,.42,.46,.49][i]*point+.11*think;
   let extend=show+.30*offer;
   if(free){
    const raw=b[['index','middle','ring','little'][i]];
    const curl=flexions[i]+bound((raw-flexions[i])*(1-Math.exp(-dt*15)),-dt*2.7,dt*2.7);
    flexions[i]=curl;
    const bent=bound((curl-.82)*.46,0,.535);
    closing+=(bent-closing)*free;
    extend+=(bound((1.03-curl)*1.41,0,1.08)-extend)*free
   }
   if(s>0&&!free)flexions[i]=.88;
   d[0].rotation.set((1.45-i)*(.037*offer-.017*point),0,s*(.19*extend-.78*closing));
   d[1].rotation.z=s*(.285*extend-.93*closing);
   d[2].rotation.z=s*(.092*extend-.42*closing)
  }
  thumb[0].rotation.set(.045*grasp+.095*point-.035*offer,-s*(.12*point+.065*grasp),s*(.13*grasp+.21*point));
  if(free){
   thumb[0].rotation.y-=free*bound((b.spread-.053)*5.1,-.16,.19);
   thumb[0].rotation.z+=free*.084
  }
  thumb[1].rotation.z=s*(.09*point+.06*think+.096*grasp);
  thumb[2].rotation.z=s*(.08*point+.034*grasp)
 }
 // Solve a two-bone chain in native mesh space. A consistent outward elbow
 // plane prevents flips. The wrist uses the solved position, even at full reach.
 function solve(a,b,c,origin,target,pole,parentQ,orientation){
  const u=b.position.length(),w=c.position.length();
  const line=target.clone().sub(origin);
  const d=bound(line.length(),Math.abs(u-w)+.012,u+w-.001);
  line.normalize();
  pole.addScaledVector(line,-pole.dot(line)).normalize();
  const along=(u*u-w*w+d*d)/(2*d);
  const joint=line.clone().multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,u*u-along*along)));
  const upper=q().setFromUnitVectors(b.position.clone().normalize(),joint.clone().normalize());
  const lower=q().setFromUnitVectors(c.position.clone().normalize(),line.clone().multiplyScalar(d).sub(joint).normalize());
  a.quaternion.copy(parentQ).invert().multiply(upper);
  b.quaternion.copy(upper).invert().multiply(lower);
  c.quaternion.copy(lower).invert().multiply(orientation);
  return line.multiplyScalar(d).add(origin)
 }
 let speaking=0;
 function pose(t,dt,talk,data,reduce,m){
  if(!m)return;
  if(reduce){t=0;talk=false;speaking=0}
  speaking+=(+!!talk-speaking)*(1-Math.exp(-dt*8));
  const {think,turn,look,direct,read,reach,walk,balance,glance,chart,explain}=m;
  const take=m.capture,b=take?.body,c=take?.face;
  const engaged=Math.max(.08+.21*m.energy,speaking,m.explain*.93,m.chart*.8);
  const emphasis=take?m.accent:0;
  const requested=take?bound(take.weight*engaged*(1-m.think)*(1-m.direct)*(1-reach)*(1-m.walk)*(1-m.turn)*(1-.6*m.chart)*(m.end?0:1),0,1):0;
  blendArm=reduce?0:blendArm+bound(requested-blendArm,-dt*2.33,dt*2.32);
  const free=take?blendArm:0;
  const breath=reduce?0:Math.sin(t*2.03)+.23*Math.sin(t*3.1);
  const beat=take?bound(4.5*b.emphasis+1.6*c.emphasis,-.82,.94)*speaking:0;
  const pass=m.liftL-m.liftR;
  const twist=-.115*reach+.41*turn-.088*read+.068*chart-.082*pass+(take ? .73*emphasis*b.rot : 0);
  pelvis.position.set(balance,.865-.003*walk-.026*m.bend-.001*Math.abs(breath),.036+.018*walk);
  pelvis.rotation.set(.008*walk,.25*twist,-.04*pass-.24*balance);
  // Limit pelvis height by the planted leg. This avoids stretching the foot
  // up off the ground in the wide phase of the step.
  for(const leg of legs){
   const {s,hip,knee,foot}=leg;
   const step=s>0?m.lead:m.trail,lift=s>0?m.liftL:m.liftR;
   const target=leg.goal=v(.16*s+(.32*step-m.offset)*1.75/1.8,.098+.061*lift,.012+.058*lift);
   const p=hip.position.clone().applyQuaternion(pelvis.quaternion).add(pelvis.position);
   const length=knee.position.length()+foot.position.length()-.0011;
   const dy=Math.sqrt(Math.max(.01,length*length-(p.x-target.x)**2-(p.z-target.z)**2));
   pelvis.position.y-=Math.max(0,p.y-target.y-dy)
  }
  for(const {hip,knee,foot,goal,s} of legs){
   const origin=hip.position.clone().applyQuaternion(pelvis.quaternion).add(pelvis.position);
   const lift=s>0?m.liftL:m.liftR;
   solve(hip,knee,foot,origin,goal,v(.10*s,0,1),pelvis.quaternion,rot(-.087*lift,.068*s*lift,0))
  }
  spine.rotation.set(.038*reach+.028*think+.011*walk,twist*.31,-.033*reach+.17*balance);
  chest.rotation.set(.011*breath+.055*think+.046*reach+.017*read+.009*beat,twist*.44+.014*breath,.016*breath-.049*direct+.028*think+.061*pass);
  // Capture is in camera coordinates. Subtract the torso turn already inherited by the neck.
  const roll=take?emphasis*(.80*b.lean+.075*c.roll):0;
  chest.rotation.z+=roll;
  const attention=emphasis*(1-.84*look)*(1-.70*read)*(1-.58*think);
  const yaw=(take?attention*(.76*b.yaw+.45*c.yaw-.66*b.rot):0)+.55*glance*(1-look)*(1-read)-.036*reach+.74*look-.38*read+.16*chart+.066*think-.14*turn;
  const pitch=(take?attention*(.86*b.pitch+.55*c.pitch):0)+.018+.017*breath+.036*beat+.093*think+.20*reach+.253*read+m.nod;
  neck.rotation.set(pitch*.32,yaw*.34,.02*think);
  head.rotation.set(pitch*.68,yaw*.66+.018*breath,.08*think-.033*read-.031*beat);
  if(take)head.rotation.z+=attention*(b.roll*.66+c.roll*.43)-roll*.82;
  articulate(dt,talk?m.voice:null,reduce,{beat,think,read,explain,time:t,take,speaking,look,glance,attention,turn});
  const spineWorld=spine.position.clone().applyQuaternion(pelvis.quaternion).add(pelvis.position);
  const spineQ=pelvis.quaternion.clone().multiply(spine.quaternion);
  const chestWorld=chest.position.clone().applyQuaternion(spineQ).add(spineWorld);
  const chestQ=spineQ.multiply(chest.quaternion);
  for(const arm of arms){
   const {collar,shoulder,elbow,wrist,s}=arm;
   fingers(arm,m,breath,free,dt);
   const lift=s>0?.114*direct+.081*think+.059*chart+.054*explain:.058*m.opening+.08*reach;
   const shrug=take?(b.bob*3.1+s*b.lean*.27)*emphasis:0;
   collar.rotation.set(0,s*(s>0?-.134*think-.08*direct:.16*reach),s*(lift+shrug+.016*breath));
   const origin=shoulder.position.clone().applyQuaternion(collar.quaternion).add(collar.position).applyQuaternion(chestQ).add(chestWorld);
   const parent=chestQ.clone().multiply(collar.quaternion);
   if(s<0){
    const hold=ramp(1.12,1.78,m.action);
    const hand=rot(-.14,-.095,-.09).slerp(rot(-.58,.16,1.46),reach).slerp(rot(-1.28,.116,.32),hold);
    if(take)hand.multiply(rot(.036*emphasis*b.free,.087*emphasis*b.rot,.11*emphasis*b.lean));
    const actual=solve(shoulder,elbow,wrist,origin,m.right,v(-.43-.45*reach,-.83,-.93),parent,hand);
    // The file rests on the top of the right index finger. Include its
    // metacarpal rotation in the grip as the hand closes.
    m.carry=hand.clone().multiply(rot(-1.28,.116,.32).invert());
    const [base,knuckle]=arm.digits[0];
    m.contact=knuckle.position.clone().add(v(0,-.004,.009)).applyQuaternion(base.quaternion)
      .add(base.position).applyQuaternion(hand).add(actual);
   }else{
    const emphasis=.033*beat,relax=m.relax*m.room;
    const target=v(.279+.011*breath+balance,.868+.009*breath+emphasis*.4,.116+.047*speaking-.091*pass);
    target.lerp(v(.323,.978,.227),reach);
    target.lerp(v(.239,1.102+emphasis,.338),explain);
    target.lerp(v(.415,1.112+emphasis,.255),chart);
    target.lerp(v(.051+balance,1.36,.219),think);
    target.lerp(v(.349+.352*m.room-.053*relax,1.306+.103*m.room-.089*relax+.016*beat,.149-.103*m.room+.074*relax),direct);
    const hand=rot(-.092,.052,-.066).slerp(rot(-.47,.31,.06),reach)
     .slerp(rot(-1.43,-.68,.014),explain).slerp(rot(-1.36,.41,.19),chart)
     .slerp(rot(-2.943,-.54,-.27),think).slerp(rot(-.13,.14,1.383+.127*relax),direct);
    const pole=v(.39+.19*think,-1,-.60-.33*direct);
    if(free>0){
     const x=Math.max(b.wx,.075+.068*m.opening);
     // Keep the near wrist in front of the chest and out of the expanded dossier.
     target.lerp(v(x+balance*.7,b.wy+b.bob,Math.max(b.wz,.249)),free);
     pole.lerp(v(.48+2*(b.elbow-.21),-.89,-.71),free);
     const capturePalm=frame(v(b.forwardx,b.forwardy,b.forwardz),v(b.sidex,b.sidey,b.sidez)).multiply(restPalm);
     if(lastWrist)lastPalm.rotateTowards(capturePalm,dt*6.3);
     else lastPalm.copy(capturePalm);
     lastWrist=true;
     hand.slerp(lastPalm,free*.90)
    }else lastWrist=false;
    // A phrase can end halfway through a hand beat. Do not snap to the
    // packing or chin pose on the first frame after a fast tap.
    if(!continuous||reduce||!take||take.weight===0||dt>.18){
     wristTarget.copy(target);wristPose.copy(hand);elbowAxis.copy(pole)
    }else{
     const catchup=1-Math.exp(-dt*20);
     const d=wristTarget.distanceTo(target);
     wristTarget.lerp(target,Math.min(catchup,dt*(1.37-.73*ramp(1.13,1.3,wristTarget.y))/Math.max(.0001,d)));
     wristPose.rotateTowards(hand,Math.min(dt*4.29,catchup*wristPose.angleTo(hand)));
     elbowAxis.lerp(pole,catchup)
    }
    continuous=!reduce&&!!take;
    solve(shoulder,elbow,wrist,origin,wristTarget,elbowAxis.clone(),parent,wristPose);
   }
  }
 }
 return {pose,dispose:()=>skeleton.dispose()};
}
