import {semantic,evaluation} from './semantic.js?v=23';
import {protect} from './privacy.js?v=19';
import {daylight} from './light.js?v=16';
import {contact} from './contact.js?v=21';
import {depthLayer} from './surroundings.js?v=22';
import {profile,triggers} from './profiles.js?v=15';
import {piazza} from './piazza.js';
import {canyon} from './canyon.js?v=9';
import {recognition} from './references.js?v=15';
import * as T from './lib/three.js';
import {actor} from './actor.js?v=9';
import {floorRoom} from './floor.js?v=23';
import {choreography,animateCard} from './motion.js?v=11';
const $=s=>document.getElementById(s);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
export function buildScene(onPick,onStatus,onRoom=()=>{}){
 const paving=piazza($('light'),T);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(),anchor=new T.Group(),body=new T.Group(),turntable=new T.Group();
 scene.add(anchor);anchor.add(turntable);turntable.add(body);
 const player=actor(body),performanceRig=choreography(),weather=canyon(body);
 let frameWidth=1.62,focusX=0;
 let permit=null,show=false;
 anchor.visible=false;
 let demo=null;
 function stopDemo(){
  if(!demo)return;
  demo.glass.dispose();demo.depth.dispose();demo=null
 }
 function preview(){
  if(!permit||!show||room.active||!renderer?.capabilities.isWebGL2)return;
  stopDemo();
  const depth=depthLayer();scene.add(depth.mesh);
  demo={depth,glass:contact(scene,depth,profile.glass),start:performance.now(),pixels:new Float32Array(192*192)}
 }
 function simulate(now,dist){
  const u=(now-demo.start)/5200;
  if(u>1){stopDemo();return}
  const {pixels,depth,glass}=demo;
  const mid=.5+(u-.5)*.62/Math.max(.5,camera.aspect);
  pixels.fill(0);
  for(let y=0;y<192;y++)for(let x=0;x<192;x++){
   const r=Math.hypot((x/192-mid)*camera.aspect,Math.max(0,Math.abs(y/192-.43)-.115));
   if(r<.055)pixels[y*192+x]=dist-.29+r*5.2
  }
  camera.updateMatrixWorld();
  depth.sync({width:192,height:192,data:pixels.buffer,rawValueToMeters:1,normDepthBufferFromNormView:{matrix:new T.Matrix4().elements}},
   {projectionMatrix:camera.projectionMatrix.elements,transform:{inverse:{matrix:camera.matrixWorldInverse.elements}}},'float32');
  glass.update(body)
 }
 let feed=null,manualPoint=null;
 function closeFeed(){
  if(!feed)return;
  feed.stream?.getTracks().forEach(t=>t.stop());feed.v.pause();feed.v.srcObject=null;
  feed.analysis?.dispose();feed.undo?.();feed.v.remove();feed=null;manualPoint=null;$('light').style.removeProperty('visibility')
 }
 async function liveCamera(){
  closeFeed();const v=document.createElement('video');v.muted=true;v.playsInline=true;
  v.style.cssText='display:none';canvas.before(v);
  const a=feed={v};
  const failed=()=>{if(feed!==a)return;closeFeed();onStatus('maskFailed')};
  try{
   $('light').style.visibility='hidden';
   a.undo=protect(v,failed);
   const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}},audio:false});
   if(feed!==a){stream.getTracks().forEach(t=>t.stop());return}
   a.stream=stream;v.srcObject=stream;stream.getVideoTracks()[0].addEventListener('ended',failed);await v.play();if(feed===a&&evaluation())a.analysis=semantic(stage)
  }catch{failed()}
 }
 function display(visible){
   if(!visible)stopDemo();
   show=Boolean(permit&&visible);
   if(!room.active)anchor.visible=show&&!sess;
   canvas.hidden=!show||room.active
 }
 function lock(){
   performanceRig.reset();aim=rot=0;drag=null;permit=null;display(false);stop()
 }
 const host=player.shard.parent,origin=player.shard.position.clone();
 let loaded=null,job=0;
 function restore(){
   if(!loaded)return;
   loaded.dispose();loaded=null;paving.bind(null);
   player.root.visible=true;host.add(player.shard);player.shard.position.copy(origin);
   player.root.add(player.bars,player.arrow,player.ring,player.shadow)
 }
 async function loadModel(file,bundled=false){
   const current=++job;
   if(!file){restore();return null}
   if(!permit)return null;
   if(!renderer&&!bundled)throw Error('webgl');
   if(file.size>48*1024*1024)throw Error('size');
   const {readModel}=await import('./model.js?v=11');
   const fresh=await readModel(await file.arrayBuffer(),bundled);
   if(current!==job){fresh.dispose();return null}
   restore();loaded=fresh;paving.bind(fresh.pivot);body.add(fresh.pivot,player.shard,player.bars,player.arrow,player.ring,player.shadow);
   player.root.visible=false;aim=0;
   return {bundled,triangles:fresh.triangles,mb:fresh.mb}
 }
 const canvas=$('canvas'),stage=$('stage'),video=$('video');
 let renderer=null,soft=null,last=0;
 try{renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.85))}catch(e){import('./software.js?v=8').then(m=>soft=m.raster(canvas))}
 const lighting=daylight(scene,anchor,body,renderer);
 const flags={talk:0,won:false,data:false,look:0,phase:'home',since:0,topic:-1,visited:0,open:false};
 let sess=null,w,h,drag,rot=0,aim=0,looking=0;
 const probe=new T.Vector3();
 const room=floorRoom({lighting,renderer,scene,root:anchor,body,turntable,player,update,walking:()=>flags.phase==='end',reset,onRoom,onPick,hitPart,onPin:performanceRig.reset});
 function view(){
   if(room.active)return;
   w=stage.clientWidth;h=stage.clientHeight;if(!w||!h)return;
   paving.layout(w,h);renderer?.setSize(w,h,false);camera.aspect=w/h;
   camera.fov=28;camera.near=.04;camera.far=100;camera.updateProjectionMatrix()
 }
 new ResizeObserver(view).observe(stage);view();
 function update(now,dt,glance=0,space=1){
   lighting.update(now,room.active);
   const t=now*.001,k=reduced.matches?1:1-Math.exp(-dt*11);
   const motion=performanceRig.frame(flags,now,reduced.matches,glance,space);
   if(room.active)motion.opening*=.24;
   motion.voice=flags.talk>now&&flags.speech?flags.speech.sample(now):null;
   body.position.x=motion.offset*1.94/1.8;
   looking+=((now<flags.look?1:0)-looking)*k;
   if(flags.data)player.graph(flags.chart,flags.bar);
   player.update(t,flags.talk>now,looking,flags.won,flags.data,reduced.matches);
   if(loaded)loaded.update(t,dt,flags.talk>now,reduced.matches,flags.data,motion);
   weather.update(flags.effect||'',t,reduced.matches);
   animateCard(player,motion,flags,!!loaded,!!loaded?.bundled,t,reduced.matches);
 }
 function tick(now){
   requestAnimationFrame(tick);
   if(!show||!permit||room.active||sess||document.hidden||!w||!h||now-last<(renderer?20:62))return;
   const dt=Math.min(.09,(now-last)/1000);last=now;
   update(now,dt);
   rot+=(aim-rot)*(reduced.matches?1:1-Math.exp(-dt*11));
   turntable.rotation.y=rot;
   const width=flags.phase==='end'?2.48:flags.open||flags.data?2.16:1.62;
   const ease=reduced.matches?1:1-Math.exp(-dt*4.8);
   frameWidth+=(width-frameWidth)*ease;
   const dist=Math.max(2.55,Math.min(3.55,frameWidth/camera.aspect))/(2*Math.tan(camera.fov*Math.PI/360));
   focusX+=((body.position.x*.89+(flags.phase==='end'?.095:0))-focusX)*ease;
   const cx=focusX;
   camera.position.set(cx,1.52,dist);camera.lookAt(cx,1.52,0);
   camera.setViewOffset(w,h,0,h*(1.52/(dist*2*Math.tan(camera.fov*Math.PI/360))-.367),w,h);
   player.ring.visible=player.shadow.visible=false;
   if(feed?.analysis&&feed.v.readyState>=2)feed.analysis.sample(feed.v);
   if(!feed)paving.draw(camera,body);
   else if(manualPoint){
    const scale=dist*2*Math.tan(camera.fov*Math.PI/360);
    camera.setViewOffset(w,h,(.5-manualPoint.x)*w,h*(1.52/scale+.5-manualPoint.y),w,h)
   }
   if(demo)simulate(now,dist);
   if(renderer)renderer.render(scene,camera);else if(soft){soft(scene,camera,w,h);weather.paint(canvas,camera)}
 }
 requestAnimationFrame(tick);
 function reset(){
   aim=rot=0;anchor.visible=!!permit&&show;anchor.position.set(0,0,0);anchor.rotation.set(0,0,0);
   turntable.scale.setScalar(1);turntable.rotation.set(0,rot,0);view()
 }
 function stop(){
   closeFeed();stopDemo();
   let a=sess;sess=null;
   if(a){clearTimeout(a.timer);a.stream?.getTracks().forEach(x=>x.stop());
    if(a.controller){
      const ctrl=a.controller;ctrl.onUpdate=null;
      try{ctrl.dispose()}catch{}
      setTimeout(()=>{
       ctrl.worker?.terminate();
       const tracker=ctrl.tracker;
       for(const list of [tracker?.featurePointsListT,tracker?.imagePixelsListT,tracker?.imagePropertiesListT]){
        list?.forEach(t=>t.dispose?.())
       }
      },350)
    }
   }
   video.pause();video.srcObject=null;a?.unmask?.();reset()
 }
 function fail(a,code){if(a!==sess)return;stop();onStatus(code)}
 function note(a,code){if(a!==sess)return;onStatus(code)}
 async function track(a,input,bytes,Controller){
   if(a!==sess)return;
   const width=input.videoWidth||input.width,height=input.videoHeight||input.height;
   if(!a.photo){input.width=width;input.height=height}
   const observe=recognition(profile.views);
   const ctrl=a.controller=new Controller({inputWidth:width,inputHeight:height,warmupTolerance:2,missTolerance:0,maxTrack:1,
     onUpdate:event=>{
      if(sess!==a||a.found||document.hidden||(!a.photo&&video.paused))return;
      const view=observe(event);
      if(!view||!triggers.includes(view))return;
      a.found=true;
      queueMicrotask(()=>{
       if(sess!==a||document.hidden)return;
       stop();permit=view;onStatus('found',view)
      })
     }
   });
   const metadata=ctrl.addImageTargetsFromBuffer(bytes);
   if(metadata.dimensions.length!==profile.views.length)throw Error('Target set');
   view();await ctrl.dummyRun(input);if(sess!==a)return;
   clearTimeout(a.timer);a.timer=setTimeout(()=>{note(a,'help');a.timer=setTimeout(()=>fail(a,'unmatched'),60000)},12000);
   if(a.photo){
    clearTimeout(a.timer);a.timer=setTimeout(()=>fail(a,'unmatched'),15000)
   }
   ctrl.worker.onerror=()=>fail(a,'unsupported');
   note(a,'seek');ctrl.processVideo(input)
 }
 async function start(masked=false){
   if(room.active)return;
   lock();
   if(!renderer||!isSecureContext||!navigator.mediaDevices?.getUserMedia){onStatus('unsupported');return}
   const a=sess={};anchor.visible=false;
   a.timer=setTimeout(()=>fail(a,'timeout'),48000);
   let error='denied';
   try{
    if(masked)a.unmask=protect(video,()=>fail(a,"maskFailed"));
    note(a,'access');
    const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:800},height:{ideal:600}},audio:false});
    if(sess!==a){stream.getTracks().forEach(tr=>tr.stop());return}
    a.stream=stream;video.srcObject=stream;stream.getVideoTracks()[0].addEventListener('ended',()=>fail(a,'paused'));
    await video.play();if(sess!==a)return;
    if(!video.videoWidth)await new Promise(resolve=>video.addEventListener('loadedmetadata',resolve,{once:true}));
    if(sess!==a)return;note(a,'loading');error='unsupported';
    const [mod,bytes]=await Promise.all([import('./lib/mindar-image.prod.js'),fetch(profile.targets).then(r=>{if(!r.ok)throw Error('Target');return r.arrayBuffer()})]);
    await track(a,video,bytes,mod.Controller)
   }catch(e){console.warn('AR',e.name);fail(a,error)}
 }
 function hitPart(view,x,y,width,height,visible){
  // Project independent touch targets from real 3D geometry in either camera.
  function distance(obj,dx=0,dy=0,dz=0){
    obj.localToWorld(probe.set(dx,dy,dz));
    if(visible&&!visible(probe))return Infinity;
    probe.project(view);
    if(probe.z< -1||probe.z>1)return Infinity;
    return Math.hypot((probe.x+1)*width/2-x,(1-probe.y)*height/2-y)
  }
  if(player.shard.visible&&flags.open){
   let best=Infinity,index=-1;
   for(const [i,node] of player.nodes.entries()){
    const d=Math.min(distance(node),distance(node,-.076),distance(node,.076));if(d<best){best=d;index=i}
   }
   if(best<Math.max(26,height*.058))return 'topic'+index
  }
  if(player.bars.visible&&flags.data){
    const column=i=>Math.min(...[-.45,0,.45].map(y=>distance(player.columns[i],0,y,.03)),distance(player.bars,i?.09:-.09,0,.03));
    const a=column(0),b=column(1);
    if(Math.min(a,b)<Math.max(30,height*.094))return a<b?'bar0':'bar1'
  }
  if(player.shard.visible&&Math.min(distance(player.shard),distance(player.shard,.11),distance(player.shard,-.11))<Math.max(34,height*.083))return 'fragment';
  return ''
 }
 function pick(x,y){
  if(!permit||!show||!anchor.visible||room.active)return;
  const r=canvas.getBoundingClientRect();
  if(feed&&!manualPoint){manualPoint={x:Math.min(.78,Math.max(.22,(x-r.left)/r.width)),y:Math.min(.98,Math.max(.8,(y-r.top)/r.height))};return}
  onPick(hitPart(camera,x-r.left,y-r.top,w,h)||'reporter')
 }
 canvas.onpointerdown=e=>{if(!show||!permit||!anchor.visible)return;drag={x:e.clientX,y:e.clientY,a:aim,id:e.pointerId};canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{if(drag&&drag.id===e.pointerId)aim=drag.a+(e.clientX-drag.x)*.014};
 canvas.onpointerup=e=>{if(!drag)return;if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7)pick(e.clientX,e.clientY);drag=null};
 canvas.onpointercancel=()=>drag=null;
 canvas.onkeydown=e=>{
  if(e.key==='Enter'||e.key===' '){e.preventDefault();if(permit&&show&&anchor.visible)onPick('reporter')}
  if(e.key==='ArrowRight')aim+=.3;if(e.key==='ArrowLeft')aim-=.3
 };
 async function photo(file){
   if(room.active||!file)return;
   lock();
   if(!renderer){onStatus('unsupported');return}
   const a=sess={photo:true};
   note(a,'access');
   const url=URL.createObjectURL(file);
   a.timer=setTimeout(()=>fail(a,'timeout'),30000);
   try{
    const img=new Image();img.src=url;await img.decode();
    if(sess!==a)return;
    const input=document.createElement('canvas'),scale=Math.min(1,960/Math.max(img.naturalWidth,img.naturalHeight));
    input.width=Math.max(1,Math.round(img.naturalWidth*scale));
    input.height=Math.max(1,Math.round(img.naturalHeight*scale));
    input.getContext('2d').drawImage(img,0,0,input.width,input.height);
    note(a,'loading');
    const [mod,r]=await Promise.all([import('./lib/mindar-image.prod.js'),fetch(profile.targets)]);
    if(!r.ok)throw Error('Target');
    await track(a,input,await r.arrayBuffer(),mod.Controller);
   }catch{fail(a,'unmatched')}finally{URL.revokeObjectURL(url)}
 }
 return {testRoom(){if(new URLSearchParams(location.search).get("room")==="1")permit=triggers[0]},liveCamera,closeFeed,get cameraLive(){return !!feed},moveCamera(){manualPoint=null},preview,canPreview:!!renderer?.capabilities.isWebGL2,photo,start,stop,lock,display,get matched(){return permit},room,flags,loadModel,webgl:!!renderer,turn(){aim+=Math.PI/2},front(){aim=0},get live(){return !!sess},get visible(){return anchor.visible}}
}

