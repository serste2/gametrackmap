import * as T from './lib/three.js';
const rad=Math.PI/180;
export const modes=['cloud','mixed','sun'];
const levels={cloud:[2.13,.37,.09],mixed:[1.78,1.64,.24],sun:[1.42,3.05,.42]};
export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function heading(m){
 return !m||Math.hypot(m[8],m[10])<.24?null:Math.atan2(-m[8],m[10])
}
// Solar time, east-positive longitude. Use UTC for astronomy, Rome for schedules.
export function solar(date,lat,lon){
 const start=Date.UTC(date.getUTCFullYear(),0,1),h=date.getUTCHours()+date.getUTCMinutes()/60+date.getUTCSeconds()/3600;
 const g=2*Math.PI*((date-start)/86400000-.5)/((Date.UTC(date.getUTCFullYear()+1,0,1)-start)/86400000);
 const c=Math.cos,s=Math.sin;
 const eq=229.18*(.000075+.001868*c(g)-.032077*s(g)-.014615*c(2*g)-.040849*s(2*g));
 const dec=.006918-.399912*c(g)+.070257*s(g)-.006758*c(2*g)+.000907*s(2*g)-.002697*c(3*g)+.00148*s(3*g);
 const a=(h*15+eq/4+lon-180)*rad,p=lat*rad;
 const east=-c(dec)*s(a),north=c(p)*s(dec)-s(p)*c(dec)*c(a);
 return {az:Math.atan2(east,north),el:Math.asin(s(p)*s(dec)+c(p)*c(dec)*c(a))}
}
const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit'});
export function modeAt(cfg,date,override){
 const pick=override||cfg.days?.[day.format(date)]||cfg.default;
 return modes.includes(pick)?pick:'mixed'
}
export function daylight(scene,root,body,renderer){
 const sky=new T.HemisphereLight(0xfffaff,0xffdbcd,1.8),sun=new T.DirectionalLight(0xfff0da,1.6);
 const rim=new T.DirectionalLight(0xc0eafa,.65);
 scene.add(sky,sun,sun.target,rim);rim.position.set(-1,2,-3);
 const ground=new T.Mesh(new T.PlaneGeometry(10,10),new T.ShadowMaterial({opacity:.25,depthWrite:false}));
 ground.rotation.x=-Math.PI/2;ground.position.y=.002;ground.receiveShadow=true;root.add(ground);
 if(renderer?.shadowMap){
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  sun.castShadow=true;sun.shadow.mapSize.set(512,512);
  Object.assign(sun.shadow.camera,{left:-2.3,right:2.3,top:2.3,bottom:-2.3,near:.2,far:14});
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.012;sun.shadow.bias=-.00035;
 }
 const q=new URLSearchParams(location.search);
 let cfg={latitude:43.11,longitude:12.39,default:'mixed'},override=modes.includes(q.get('light'))?q.get('light'):null;
 let simulated=q.has('at')?new Date(q.get('at')):null;
 if(!Number.isFinite(simulated?.getTime()))simulated=null;
 let offset=null,lastHeading=null,next=0,mode='mixed',dir=new T.Vector3(),strength=0,stamp=0,reading=0;
 function compass(e){
  if(!e.absolute||![e.alpha,e.beta,e.gamma].every(Number.isFinite))return;
  const a=e.alpha*rad,b=e.beta*rad,g=e.gamma*rad;
  const x=-Math.cos(a)*Math.sin(g)-Math.sin(a)*Math.sin(b)*Math.cos(g);
  const y=-Math.sin(a)*Math.sin(g)+Math.cos(a)*Math.sin(b)*Math.cos(g);
  if(Math.hypot(x,y)>.45){reading=Math.atan2(x,y);stamp=performance.now()}
 }
 async function refresh(){
  try{
   const res=await fetch('./lighting.json',{cache:'no-store'});
   if(res.ok){const data=await res.json();if(Number.isFinite(data.latitude)&&Number.isFinite(data.longitude)){cfg=data;next=0}}
  }catch{}
 }
 refresh();setInterval(()=>{if(!document.hidden)refresh()},60000);
 function listen(on){
  window[on?'addEventListener':'removeEventListener']('deviceorientationabsolute',compass);
  stamp=0;offset=null;lastHeading=null;next=0
 }
 function align(axis){
  lastHeading=axis;
  const bearing=Number.isFinite(cfg.backgroundBearing)?cfg.backgroundBearing*rad:
   stamp&&performance.now()-stamp<750?reading:null;
  offset=bearing==null?null:wrap(bearing-axis);next=0
 }
 function update(now,ar){
  if(now>=next||!next){
   next=now+10000;
   const date=simulated||new Date(),pos=solar(date,cfg.latitude,cfg.longitude);
   mode=modeAt(cfg,date,override);
   const az=pos.az-(ar?(offset??0):0);
   const angle=ar&&offset==null?pos.az+(lastHeading??0):az;
   const el=Math.max(.16,pos.el);
   dir.set(Math.sin(angle)*Math.cos(el),Math.sin(el),-Math.cos(angle)*Math.cos(el)).normalize();
   strength=Math.max(0,Math.min(1,pos.el/.18))*(ar&&offset==null?.55:1);
   sky.color.set(mode==='cloud'?0xe2edff:0xfffaff);
   sun.color.set(el<.45?0xffcc98:mode==='cloud'?0xe2efff:0xfff2d9);
  }
  const [ambient,direct,shadow]=levels[mode];
  sky.intensity=ambient+.45*(1-strength);sun.intensity=direct*strength;
  ground.visible=!!renderer?.shadowMap&&strength>.01;
  ground.material.opacity=shadow*strength;
  sun.target.position.copy(root.position);sun.target.position.y+=.8;
  sun.position.copy(sun.target.position).addScaledVector(dir,6);
  if(ground.visible)body.traverseVisible(o=>{if(o.isMesh&&o.material?.isMeshStandardMaterial&&!o.material.transparent)o.castShadow=true});
 }
 return {listen,align,update,get oriented(){return offset!=null}}
}
