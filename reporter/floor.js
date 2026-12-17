import {semantic,evaluation} from './semantic.js?v=23';
import {cameraBlur} from './xr-blur.js?v=23';
import {heading,wrap} from './light.js?v=16';
import {profile} from './profiles.js?v=15';
import * as T from './lib/three.js';
import {surroundings} from './surroundings.js?v=22';

// The 3D preview fits the model into a studio frame. WebXR world units are metres.
export const LIFE_HEIGHT=profile.height, STUDIO_HEIGHT=1.94;
const up=Math.cos(12*Math.PI/180);
export function floorCheck(matrix,eye,compact=false){
 if(!matrix||!Number.isFinite(matrix[5]+matrix[12]+matrix[13]+matrix[14]+eye.x+eye.y+eye.z))return 'search';
 // Column Y of a hit pose is the surface normal. Avoid walls, ceilings and high counters.
 if(matrix[5]<up)return 'level';
 const drop=eye.y-matrix[13],range=Math.hypot(matrix[12]-eye.x,matrix[14]-eye.z);
 if(drop<.86||drop>2.42)return 'lower';
 if(range<(compact?.8:1.10))return 'near';
 if(range>5.8)return 'far';
 return 'candidate'
}
function target(){
 const g=new T.Group();
 function ring(inner,outer,color,y,arc=Math.PI*2,start=0){
  const mesh=new T.Mesh(new T.RingGeometry(inner,outer,Math.max(12,Math.floor(arc*16)),1,start,arc),
   new T.MeshBasicMaterial({color,side:T.DoubleSide,toneMapped:false}));
  mesh.rotation.x=-Math.PI/2;mesh.position.y=y;g.add(mesh);return mesh
 }
 ring(.302,.345,0x112b26,.001);
 const band=ring(.31,.337,0xfffcf4,.003);
 for(let i=0;i<4;i++)ring(.346,.374,0xfffcf4,.003,.29,Math.PI*.5*i-.145);
 ring(0,.034,0x112b26,.001);ring(0,.024,0xfcf9f0,.003);
 // Preview real height without scaling the character to fit the phone.
 const gauge=new T.Group();g.add(gauge);
 const ink=new T.MeshBasicMaterial({color:0x81ffda,transparent:true,opacity:.72,depthWrite:false,toneMapped:false});
 function tick(y,w,h){
  const bar=new T.Mesh(new T.BoxGeometry(w,h,.008),ink);
  bar.position.y=y;gauge.add(bar)
 }
 tick(LIFE_HEIGHT/2,.006,LIFE_HEIGHT);
 for(let y=.30;y<LIFE_HEIGHT-.01;y+=.30)tick(y,.08,.008);
 tick(LIFE_HEIGHT,.21,.012);
 gauge.visible=false;
 g.visible=false;
 return {g,gauge,ready(v){band.material.color.set(v?0x55ffd0:0xffcc48)}}
}
function groundShadow(){
 const size=64,a=new Uint8Array(size*size*4);
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const x=(i+.5)/size*2-1,y=(j+.5)/size*2-1;
  const k=4*(j*size+i);
  a[k]=6;a[k+1]=15;a[k+2]=19;
  a[k+3]=Math.round(70*Math.max(0,1-x*x-y*y)**2+114*Math.exp(-((Math.abs(x)-.27)**2*45+(y-.29)**2*8)))
 }
 const map=new T.DataTexture(a,size,size);map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;
 const mesh=new T.Mesh(new T.PlaneGeometry(1.09,.76),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false}));
 mesh.rotation.x=-Math.PI/2;mesh.position.set(0,.003,-.06);mesh.visible=false;
 return mesh
}
export function floorRoom({lighting,renderer,scene,root,turntable,player,update,reset,onRoom,onPick,hitPart,body,onPin,walking}){
 const xr=renderer?.xr;
 const camera=new T.PerspectiveCamera(60,1,.04,40);
 const mark=target(),shade=groundShadow();scene.add(mark.g);root.add(shade);
 const point=new T.Vector3(),eye=new T.Vector3(),want=new T.Vector3();
 let current=null;
 function tell(s,code,m=0){
  if(current!==s)return;
  const distance=Math.round(m*10)/10;
  const mode=code==='ready'?s.space?.mode:'';
  if(s.message===code&&s.distance===distance&&s.mode===mode)return;
  s.mode=mode;
  s.message=code;s.distance=distance;onRoom(code,distance)
 }
 function release(s){
  s.rayId=(s.rayId||0)+1;s.tapSource?.cancel();s.tapSource=null;s.pending=false;
  s.generation++;s.fade=0;s.touch=false;s.nextCheck=0;s.lost=false;
  try{s.anchor?.delete()}catch{}
  s.anchor=null;s.placed=false;s.confirm=false;s.ready=false;s.since=null;s.lastHit=null;
  root.visible=mark.g.visible=shade.visible=false;turntable.rotation.y=0;s.direction=null;
 }
 function finish(s,reason){
  if(current!==s)return;
  if(s.privateView)document.getElementById('roomUI').style.removeProperty('background');s.analysis?.dispose();s.blur?.dispose();lighting.listen(false);release(s);s.space?.dispose();current=null;
  try{s.source?.cancel()}catch{}
  s.base?.removeEventListener('reset',s.rebase);
  if(xr){xr.setAnimationLoop(null);xr.enabled=false}
  player.ring.visible=player.shadow.visible=true;
  reset();onRoom(reason||'ended')
 }
 function relocate(){
  const s=current;if(!s?.source)return;
  release(s);s.axis=null;s.look=null;s.analysis?.reset();s.space.memory.reset();s.start=performance.now();tell(s,s.free?'survey':'levelView')
 }
 function confirm(){
  const s=current;
  if(s?.message==='frameScene'&&s.axis==null&&Number.isFinite(s.look)){
   s.axis=s.look;lighting.align(s.axis);s.start=performance.now();tell(s,'lowerAim');return
  }
  if(!s?.ready||s.placed||!mark.g.visible)return;
  want.copy(mark.g.position);s.confirm=true
 }
 function pin(s,hit,frame,at){
  // Pin the feet in world coordinates and face the viewer from the very first frame.
  root.position.copy(at);turntable.rotation.y=0;
  root.rotation.set(0,Math.atan2(eye.x-at.x,eye.z-at.z),0);
  root.visible=shade.visible=true;mark.g.visible=false;
  s.tapSource?.cancel();s.tapSource=null;s.placed=true;s.clearAt=null;s.nextCheck=0;s.confirm=false;s.ready=false;
  const token=++s.generation;
  // Create the native anchor on the active XR frame. Without anchors the local
  // world pose stays fixed until a space reset or an explicit reposition.
  try{
   const promise=hit.createAnchor?hit.createAnchor():frame.createAnchor?.(new XRRigidTransform({x:at.x,y:at.y,z:at.z}),s.base);
   if(promise)Promise.resolve(promise).then(a=>{
     if(s!==current||token!==s.generation){a.delete();return}
     s.anchor=a
   }).catch(()=>{})
  }catch{}
  onPin?.();tell(s,'placed')
 }
 function invalid(s,label){
  s.since=null;s.ready=false;s.confirm=false;mark.g.visible=false;
  tell(s,label)
 }
 function probe(s,t,frame){
  let hits=[],floor=null,hit,matrix,reason='search',best=Infinity;
  try{hits=frame.getHitTestResults(s.tapSource||s.source)}catch{}
  if(s.floor){
   let fp;try{fp=frame.getPose(s.floor,s.base)}catch{}
   const y=fp?.transform?.position?.y;
   if(!fp?.emulatedPosition&&Number.isFinite(y)&&eye.y-y>.6)floor=y
  }
  // Prefer a measured floor. With no floor reference, use the lowest
  // plausible horizontal surface and remember it across later furniture hits.
  for(const candidate of hits){
   let pose;try{pose=candidate.getPose(s.base)}catch{continue}
   if(!pose||pose.emulatedPosition)continue;
   const m=pose.transform.matrix,y=m[13];
   const status=floorCheck(m,eye,s.free);
   if(status!=='candidate'){if(reason==='search')reason=status;continue}
   if(floor!==null?Math.abs(y-floor)>.15:
     ((s.floorY!=null&&y>s.floorY+.14)||(s.floorY==null&&eye.y-y<1.02))){
    reason='lower';continue
   }
   // An independent floor reference wins over semantic uncertainty.
   if(floor===null&&s.analysis?.furniture(point.set(m[12],y,m[14]))&&
      (s.floorY==null||y>s.floorY+.06)){
    reason='furniture';continue
   }
   const score=floor===null?y:Math.abs(y-floor);
   if(score<best){best=score;hit=candidate;matrix=m}
  }
  if(!hit){invalid(s,reason==='search'&&t-s.start>8500?'helpFloor':reason);return}
  if(floor!==null)s.floorY=floor;
  point.set(matrix[12],matrix[13],matrix[14]);
  const deviation=wrap(Math.atan2(point.x-eye.x,eye.z-point.z)-s.axis);
  if(!s.free&&Math.abs(deviation)>.16){invalid(s,deviation>0?'backLeft':'backRight');return}
  const issue=s.space.check(point,Math.atan2(eye.x-point.x,eye.z-point.z),s.free);
  if(issue){invalid(s,issue);return}
  const pos=mark.g.position;
  if(s.since===null||t-s.lastHit>(s.free?2200:900)||pos.distanceTo(point)>.16||Math.abs(pos.y-point.y)>.05){
   pos.copy(point);s.since=t;s.confirm=false
  }else if(!s.free||pos.distanceTo(point)>.025)pos.lerp(point,s.free?.19:.43);
  s.lastHit=t;
  mark.g.visible=true;s.ready=t-s.since>=(s.free?190:400);mark.ready(s.ready);
  if(s.ready&&floor===null)s.floorY=s.floorY==null?point.y:Math.min(s.floorY,point.y);
  mark.gauge.visible=s.free&&s.ready;
  mark.gauge.rotation.y=Math.atan2(eye.x-pos.x,eye.z-pos.z);
  if(s.confirm&&s.ready){
   s.confirm=false;
   if(want.distanceTo(point)<.19){pin(s,hit,frame,point);return}
  }
  tell(s,s.ready?'ready':'steady',Math.hypot(pos.x-eye.x,pos.z-eye.z))
 }
 function draw(s,t,frame){
  if(current!==s||!frame||!s.source)return;
  s.space.glass.update(null);
  const cover=on=>{if(s.privateView)document.getElementById('roomUI').style.background=on?'#102f33':'transparent'};
  const pose=frame.getViewerPose(s.base);
  if(!pose||pose.emulatedPosition){
   s.view=null;cover(true);root.visible=false;s.space.capture(frame,null,s.base);invalid(s,'relocalize');return
  }
  eye.copy(pose.transform.position);
  if(!s.privateView)s.analysis?.sample(null,pose.views[0]);
  s.space.capture(frame,pose,s.base);
  if(s.privateView&&s.space.mode!=='depth'){
   s.confirm=false;s.since=null;s.view=null;
   cover(true);root.visible=mark.g.visible=false;s.ready=false;
   tell(s,'noRange');renderer.render(scene,camera);return
  }
  if(s.privateView){
   let result='failed';
   try{result=s.blur.update(pose.views[0],t)}catch{}
   if(result!=='ready'){
    cover(true);root.visible=mark.g.visible=false;s.ready=false;
    if(result==='loading'){tell(s,'filterLoad');return}
    if(!s.exiting){s.exiting=true;s.reason='depthMissing';s.session.end().catch(()=>finish(s,s.reason))}
    return
   }
  }
  if(s.placed){
   let tracked=!s.lost;
   if(s.anchor){
    let ap;
    try{ap=frame.getPose(s.anchor.anchorSpace,s.base)}catch{}
    if(ap&&!ap.emulatedPosition){
     tracked=true;s.lost=false;const p=ap.transform.position,d=root.position.distanceTo(p);
     if(!s.free||d>.12)root.position.copy(p);
     else if(d>.009)root.position.lerp(p,1-Math.exp(-Math.max(0,t-s.last)*.009))
    }
    else tracked=false;
   }
   root.visible=tracked;
   if(!tracked)tell(s,'relocalize');
   if(tracked){
    const dt=Math.min(.08,Math.max(0,(t-s.last)/1000));
    // Eye position, not device compass or the normal of the scanned image.
    // Turning the phone in place changes neither the anchor nor the bearing.
    const dx=eye.x-root.position.x,dz=eye.z-root.position.z;
    const yaw=root.rotation.y+turntable.rotation.y;
    const bearing=dx*dx+dz*dz>.04?Math.atan2(dx,dz):yaw;
    const target=s.direction??bearing;
    const delta=Math.atan2(Math.sin(target-yaw),Math.cos(target-yaw));
    const change=s.free&&s.direction==null&&Math.abs(delta)<.05?0:delta*(1-Math.exp(-dt*(s.free?4:8)));
    turntable.rotation.y+=T.MathUtils.clamp(change,-dt*2.9,dt*2.9);
    const facing=root.rotation.y+turntable.rotation.y;
    const space=s.space.clearance(root.position,facing,walking?.()??true);
    const toward=bearing-facing;
    const glance=Math.sin(toward)*Math.max(0,Math.cos(toward*.5)**2);
    update(t,dt,glance,space);
    // Contact changes appearance only. Never release or relocate the anchor here.
    if(t>=(s.nextCheck||0)){
     s.nextCheck=t+90;
     s.touch=s.space.blocked(root.position,body,player)
    }
    s.fade=(s.fade||0)+((s.touch?1:0)-(s.fade||0))*(1-Math.exp(-dt*(s.touch?16:4.6)));
    tell(s,'placed');
    s.space.glass.update(body,s.fade);
    const offset=body.position.x*LIFE_HEIGHT/STUDIO_HEIGHT;
    shade.position.set(offset*Math.cos(turntable.rotation.y),.003,-.06-offset*Math.sin(turntable.rotation.y));
    shade.rotation.z=turntable.rotation.y
   }
  }else{
   s.look=heading(pose.transform.matrix);
   if(s.free){
    const v=pose.views[0];s.view=v?{inv:new T.Matrix4().fromArray(v.projectionMatrix).invert(),world:new T.Matrix4().fromArray(v.transform.matrix)}:null;
    if(s.pending)invalid(s,'steady');
    else if(t-s.start<850)invalid(s,'survey');
    else probe(s,t,frame)
   }
   else if(s.axis==null)invalid(s,s.look==null?'levelView':'frameScene');
   else if(s.look==null)invalid(s,'levelView');
   else if(Math.abs(wrap(s.look-s.axis))>.16)invalid(s,wrap(s.look-s.axis)>0?'backLeft':'backRight');
   else if(pose.transform.matrix[9]<.12)invalid(s,'lowerAim');
   else probe(s,t,frame)
  }
  s.last=t;
  renderer.render(scene,camera);cover(false)
 }
 async function start(free=false,privateView=false){
  if(current)return;
  if(!xr||!globalThis.isSecureContext||!navigator.xr?.requestSession){onRoom('noXR');return}
  const overlay=document.getElementById('roomUI');
  const s=current={free,privateView,generation:0,last:0,since:null};
  root.visible=false;player.ring.visible=player.shadow.visible=false;
  root.position.set(0,0,0);root.rotation.set(0,0,0);
  turntable.rotation.set(0,0,0);turntable.scale.setScalar(LIFE_HEIGHT/STUDIO_HEIGHT);
  if(privateView)overlay.style.background='#102f33';
  lighting.listen(true);tell(s,'opening');
  try{
   // Keep requestSession directly on the user gesture after the card scanner exits.
   const session=s.session=await navigator.xr.requestSession('immersive-ar',{
    requiredFeatures:['hit-test','dom-overlay',...(privateView?['depth-sensing','camera-access']:[])],optionalFeatures:['anchors','mesh-detection','local-floor','plane-detection',...(privateView?[]:['depth-sensing',...(evaluation()?['camera-access']:[])])],
    depthSensing:{usagePreference:['cpu-optimized'],dataFormatPreference:['luminance-alpha','float32'],depthTypeRequest:['smooth','raw'],matchDepthView:true},
    domOverlay:{root:overlay}
   });
   if(current!==s){await session.end();return}
   if(privateView&&(!globalThis.XRWebGLBinding?.prototype?.getCameraImage||session.environmentBlendMode==='additive'||!renderer.capabilities?.isWebGL2||session.depthUsage!=='cpu-optimized')){s.reason='depthMissing';await session.end();finish(s,s.reason);return}
   session.addEventListener('end',()=>queueMicrotask(()=>finish(s,s.reason)),{once:true});
   xr.enabled=true;xr.setReferenceSpaceType('local');
   await xr.setSession(session);
   if(current!==s)return;
   if(evaluation())s.analysis=semantic(overlay,renderer,session,privateView);
   if(privateView)s.blur=cameraBlur(scene,session,renderer,s.analysis);
   s.base=xr.getReferenceSpace();
   s.space=surroundings(scene,session,renderer.capabilities?.isWebGL2,privateView);
   // Prefer an independently reported floor height when the runtime has one.
   session.requestReferenceSpace('local-floor').then(space=>{if(current===s)s.floor=space}).catch(()=>{});
   s.rebase=e=>{
    if(current!==s)return;
    s.floorY=null;
    if(!s.placed){relocate();return}
    s.analysis?.reset();s.space.memory.reset();
    if(e?.transform?.inverse?.matrix){
     const delta=new T.Matrix4().fromArray(e.transform.inverse.matrix);
     root.position.applyMatrix4(delta);
     root.rotation.y+=Math.atan2(delta.elements[8],delta.elements[10])
    }else s.lost=true
   };
   s.base.addEventListener('reset',s.rebase);
   const viewer=await session.requestReferenceSpace('viewer');
   const source=await session.requestHitTestSource({space:viewer,entityTypes:['plane']});
   if(!source)throw Error('hit-test');
   if(current!==s){source.cancel();return}
   s.source=source;s.start=performance.now();
   xr.setAnimationLoop((t,frame)=>draw(s,t,frame));
   tell(s,'levelView')
  }catch(e){
   if(current!==s)return;
   s.reason=privateView&&e.name!=='NotAllowedError'&&e.name!=='SecurityError'?'depthMissing':['SecurityError','NotAllowedError'].includes(e.name)?'xrDenied':e.name==='NotSupportedError'?'noXR':'xrFailed';
   try{await s.session?.end()}catch{}
   finish(s,s.reason)
  }
 }
 async function end(){
  const s=current;if(!s)return;
  try{await s.session?.end()}catch{}
  finish(s)
 }
 function tap(x,y,w,h){
  const s=current;
  if(!s?.placed){
   if(!s?.free){if(s?.axis!=null)confirm();return}
   if(!s.view||s.pending||!w||!h||s.message==='survey')return;
   if(!globalThis.XRRay){tell(s,'centerOnly');return}
   const d=new T.Vector3(x/w*2-1,1-y/h*2,.5).applyMatrix4(s.view.inv).transformDirection(s.view.world);
   if(d.y>-.08){tell(s,'lower');return}
   const origin=new T.Vector3().setFromMatrixPosition(s.view.world);
   s.tapSource?.cancel();s.tapSource=null;s.pending=true;s.rayId=(s.rayId||0)+1;
   const token=s.rayId;
   invalid(s,'steady');
   Promise.resolve().then(()=>s.session.requestHitTestSource({space:s.base,entityTypes:['plane'],
    offsetRay:new XRRay({x:origin.x,y:origin.y,z:origin.z,w:1},{x:d.x,y:d.y,z:d.z,w:0})})).then(src=>{
     if(s!==current||token!==s.rayId||s.placed){src.cancel();return}
     s.tapSource=src;s.pending=false;s.start=performance.now()-1600
   }).catch(()=>{if(s===current&&token===s.rayId){s.pending=false;tell(s,'centerOnly')}});return
  }
  if(!root.visible||!w||!h)return;
  // DOM overlay coordinates and the single Android XR view share a viewport.
  const view=xr.getCamera().cameras[0]||camera;
  const nx=2*x/w-1,ny=1-2*y/h;
  const part=hitPart(view,x,y,w,h,s.space.visible);
  if(part){onPick(part);return}
  const ray=new T.Raycaster();ray.setFromCamera({x:nx,y:ny},view);
  const local=ray.ray.clone().applyMatrix4(new T.Matrix4().copy(body.matrixWorld).invert());
  const contact=local.intersectBox(new T.Box3(new T.Vector3(-.44,0,-.27),new T.Vector3(.44,STUDIO_HEIGHT,.36)),new T.Vector3());
  if(contact&&s.space.visible(contact.applyMatrix4(body.matrixWorld)))onPick('reporter')
 }
 function aimAtRoom(){
  const s=current;
  if(!s?.placed||!root.visible)return false;
  const cameraView=xr.getCamera().cameras[0]||camera;
  const gaze=new T.Vector3(0,0,-1).transformDirection(cameraView.matrixWorld);
  if(Math.hypot(gaze.x,gaze.z)<.45)return false;
  s.direction=Math.atan2(-gaze.z,gaze.x);
  return true
 }
 function resetDirection(){if(current)current.direction=null}
 return {start,end,confirm,get survey(){return current?.space?.survey||[0,0,0]},get oriented(){return lighting.oriented},relocate,tap,aimAtRoom,resetDirection,get sensing(){return current?.space?.mode||"floor"},get active(){return !!current},get placed(){return !!current?.placed}}
}

