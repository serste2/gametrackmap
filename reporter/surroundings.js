import {roomMap,veil} from './room-map.js?v=19';
import {contact} from './contact.js?v=21';
import {profile} from './profiles.js?v=15';
import * as T from './lib/three.js';

// Use the same metre bias for rendering and picking. WebXR depth is measured
// from the camera plane, not along a unit ray. Unknown samples are transparent.
export const margin=z=>.012+z*.008;
// Filter only within the current frame to avoid a ghost trail when somebody walks past.
// A coherent four-neighbour patch can repair a dropout or spike. Never average across
// a discontinuity. A one-pixel-wide vertical or horizontal edge keeps its depth.
export function refine(src,w,h,units,out){
 const lo=.08/units,hi=40/units;
 out.set(src);
 if(w*h>650000)return;
 for(let y=1;y<h-1;y++)for(let i=y*w+1,end=i+w-2;i<end;i++){
  const z=src[i],a=src[i-1],b=src[i+1],c=src[i-w],d=src[i+w];
  const min=Math.min(a,b,c,d),max=Math.max(a,b,c,d);
  if(!(min>lo&&max<hi&&max-min<.032/units+.019*min))continue;
  const mean=(a+b+c+d)*.25;
  if(!(z>lo&&z<hi)||Math.abs(z-mean)>.085/units+mean*.04)out[i]=mean;
  else if(Math.abs(z-mean)<.022/units+.012*mean)out[i]=.6*z+.4*mean
 }
}
export function depthLayer(){
 const uniforms={depthMap:{value:null},uvMap:{value:new T.Matrix4()},units:{value:1}};
 const material=new T.ShaderMaterial({
  uniforms,colorWrite:false,depthTest:true,depthWrite:true,
  vertexShader:`
    varying vec2 depthUV;
    uniform mat4 uvMap;
    void main(){
      gl_Position=vec4(position.xy,0.,1.);
      vec2 viewUV=vec2(.5+.5*position.x,.5-.5*position.y);
      depthUV=(uvMap*vec4(viewUV,0.,1.)).xy;
    }`,
  fragmentShader:`
    varying vec2 depthUV;
    uniform mat4 projectionMatrix;
    uniform sampler2D depthMap;
    uniform float units;
    void main(){
      if(any(lessThan(depthUV,vec2(0.)))||any(greaterThan(depthUV,vec2(1.)))) discard;
      float z=texture2D(depthMap,depthUV).r*units;
      if(!(z>.08 && z<40.)) discard;
      z+=.012+.008*z;
      float clipZ=-projectionMatrix[2][2]*z+projectionMatrix[3][2];
      gl_FragDepth=clamp(.5+.5*clipZ/z,0.,1.);
      gl_FragColor=vec4(0.);
    }`
 });
 const mesh=new T.Mesh(new T.PlaneGeometry(2,2),material);
 mesh.name='RealWorldDepth';mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=-2000;
 let width=0,height=0,raw=null;
 const uv=new T.Vector3(),eyeFromWorld=new T.Matrix4(),projection=new T.Matrix4(),p=new T.Vector3();
 function clear(){mesh.visible=false}
 function sync(info,view,format){
  clear();
  if(!info?.data||!info.normDepthBufferFromNormView?.matrix||!view?.projectionMatrix||!view.transform?.inverse?.matrix)return;
  const w=info.width,h=info.height,n=w*h;
  if(!Number.isInteger(n)||n<=0||n>4194304||!(info.rawValueToMeters>0))return;
  const src=format==='float32'?new Float32Array(info.data):new Uint16Array(info.data);
  if(src.length!==n)return;
  if(width!==w||height!==h){
   width=w;height=h;
   uniforms.depthMap.value?.dispose();
   raw=new Float32Array(n);
   const tex=new T.DataTexture(raw,w,h,T.RedFormat,T.FloatType);
   tex.minFilter=tex.magFilter=T.NearestFilter;tex.flipY=false;
   uniforms.depthMap.value=tex
  }
  // XR's own buffer may be detached at the end of the animation callback.
  refine(src,w,h,info.rawValueToMeters,raw);
  uniforms.units.value=info.rawValueToMeters;
  uniforms.uvMap.value.fromArray(info.normDepthBufferFromNormView.matrix);
  eyeFromWorld.fromArray(view.transform.inverse.matrix);projection.fromArray(view.projectionMatrix);
  uniforms.depthMap.value.needsUpdate=true;
  mesh.visible=true
 }
 function sample(x,y){
  if(!mesh.visible)return 0;
  uv.set(x,y,0).applyMatrix4(uniforms.uvMap.value);
  if(uv.x<0||uv.x>=1||uv.y<0||uv.y>=1)return 0;
  const z=raw[Math.floor(uv.y*height)*width+Math.floor(uv.x*width)]*uniforms.units.value;
  return z>.08&&z<40?z:0
 }
 function difference(pt){
  if(!mesh.visible)return null;
  p.copy(pt).applyMatrix4(eyeFromWorld);
  const z=-p.z;
  if(z<=.08)return null;
  p.applyMatrix4(projection);
  if(Math.abs(p.x)>1||Math.abs(p.y)>1)return null;
  const scene=sample(.5+.5*p.x,.5-.5*p.y);
  return scene?scene+margin(scene)-z:null
 }
 return {mesh,sync,clear,sample,difference,dispose(){
  mesh.removeFromParent();mesh.geometry.dispose();material.dispose();uniforms.depthMap.value?.dispose();raw=null
 }}
}

const wallMaterial=()=>new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false,depthWrite:true});
function polygonMesh(plane,material){
 const outline=Array.from(plane.polygon,p=>new T.Vector2(p.x,p.z));
 if(outline.length<3||outline.some(a=>!Number.isFinite(a.x+a.y)))return;
 const triangles=T.ShapeUtils.triangulateShape(outline,[]);
 if(!triangles.length)return;
 const geo=new T.BufferGeometry().setFromPoints(outline.map(p=>new T.Vector3(p.x,0,p.y)));
 geo.setIndex(triangles.flat());
 const obj=new T.Mesh(geo,material);
 obj.name='RealWorldWall';obj.matrixAutoUpdate=false;obj.renderOrder=-1900;
 obj.userData.stamp=plane.lastChangedTime;
 return obj
}
// Optional native XR scene meshes supply finite occluders for furniture and
// irregular surfaces. Do not retain an object when the runtime drops its pose.
function environment(scene,material){
 const objects=new Map(),targets=[],box=new T.Box3(),pt=new T.Vector3(),ray=new T.Raycaster();
 function drop(m,o){scene.remove(o);o.geometry.dispose();objects.delete(m)}
 function capture(frame,pose,space){
  targets.length=0;let set;
  try{set=pose&&frame.detectedMeshes}catch{}
  for(const [m,o] of objects)if(!set?.has(m))drop(m,o);
  if(!set)return;
  for(const m of set){
   let o=objects.get(m);if(o)o.visible=false;
   try{
    const hit=frame.getPose(m.meshSpace,space);
    if(!hit?.transform?.matrix||hit.emulatedPosition)continue;
    if(!o||o.userData.time!==m.lastChangedTime){
     if(o)drop(m,o);
     const v=m.vertices,ii=m.indices;
     if(!v?.length||!ii?.length||v.length%3||ii.length%3||v.length>1500000||ii.length>3000000)continue;
     const geometry=new T.BufferGeometry();
     geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(v),3));
     geometry.setIndex(new T.BufferAttribute(new Uint32Array(ii),1));
     geometry.computeBoundingBox();
     o=new T.Mesh(geometry,material);
     o.name='RealWorldMesh';o.renderOrder=-1950;o.matrixAutoUpdate=false;
     o.userData={time:m.lastChangedTime,label:m.semanticLabel||'',bounds:new T.Box3()};
     objects.set(m,o);scene.add(o)
    }
    o.matrix.fromArray(hit.transform.matrix);o.updateMatrixWorld(true);
    o.userData.bounds.copy(o.geometry.boundingBox).applyMatrix4(o.matrix);
    o.visible=true;targets.push(o)
   }catch{}
  }
 }
 const dir=new T.Vector3(0,-1,0);
 function occupied(base){
  if(!targets.length)return false;
  box.min.copy(base).addScalar(-.22);box.min.y=base.y+.11;
  box.max.copy(base).addScalar(.22);box.max.y=base.y+1.81;
  for(const obj of targets){
   const b=obj.userData.bounds;
   if(!box.intersectsBox(b))continue;
   if(box.containsBox(b))return true;
   // Narrow phase: sample the actual surface. Large scanned rooms are never
   // rejected on the strength of the mesh's enclosing bounding box alone.
   for(const dx of [-.14,0,.14]){
    pt.copy(base);pt.x+=dx;pt.y+=1.82;
    ray.set(pt,dir);ray.far=1.71;
    if(ray.intersectObject(obj,false).length)return true
   }
  }
  return false
 }
 return {capture,targets,occupied,dispose(){for(const [m,o] of objects)drop(m,o);targets.length=0}}
}
export function surroundings(scene,session,webgl2,privateView=false){
 const depth=depthLayer(),walls=new Map(),paint=wallMaterial();
 const environmentMesh=environment(scene,paint);
 scene.add(depth.mesh);
 const memory=roomMap(),shield=privateView?veil(scene,depth):null;
 const glass=contact(scene,depth,profile.glass);
 const eye=new T.Vector3(),sample=new T.Vector3(),ray=new T.Raycaster();
 const polygonTargets=[];
 const guard=volumeGuard(depth,polygonTargets,environmentMesh.targets);
 let format;
 try{if(webgl2&&session.depthUsage==='cpu-optimized')format=session.depthDataFormat}catch{}
 function remove(plane,obj){obj.removeFromParent();obj.geometry.dispose();walls.delete(plane)}
 function capture(frame,pose,space){
  depth.clear();polygonTargets.length=0;environmentMesh.capture(frame,pose,space);
  if(pose?.transform?.position)eye.copy(pose.transform.position);
  // A phone has a single view. Never reuse its depth map across stereo eyes.
  if(format&&pose?.views?.length===1&&frame.getDepthInformation){
   try{
    const view=pose.views[0];guard.view(view);depth.sync(frame.getDepthInformation(view),view,format)
   }catch{depth.clear()}
  }
  shield?.update();
  memory.sample(depth,pose?.views?.[0],performance.now());
  let detected;
  try{detected=pose&&frame.detectedPlanes}catch{}
  for(const [plane,obj] of walls)if(!detected?.has(plane))remove(plane,obj);
  if(!detected)return;
  for(const plane of detected){
   let obj=walls.get(plane);
   if(obj)obj.visible=false;
   try{

    const hit=frame.getPose(plane.planeSpace,space);
    const mat=hit?.transform?.matrix;
    if(!mat||hit.emulatedPosition)continue;
    if(!obj||obj.userData.stamp!==plane.lastChangedTime){
     if(obj)remove(plane,obj);
     obj=polygonMesh(plane,paint);
     if(!obj)continue;
     walls.set(plane,obj);scene.add(obj)
    }
    obj.matrix.fromArray(mat);obj.matrixWorldNeedsUpdate=true;obj.updateMatrixWorld(true);obj.visible=true;
    obj.userData.wall=Math.abs(mat[5])<=.27;polygonTargets.push(obj)
   }catch{ /* Ignore a plane while the runtime refines it. */ }
  }
 }
 // The silhouette is finite: the player can use a doorway or stand beside
 // the end of a wall. Use only its actual height and projected edge segments.
 const a=new T.Vector3(),b=new T.Vector3(),u=new T.Vector3();
 function wallNear(pt,r){
  for(const obj of polygonTargets){
   if(!obj.userData.wall)continue;
   const attr=obj.geometry.attributes.position;
   a.fromBufferAttribute(attr,attr.count-1).applyMatrix4(obj.matrixWorld);
   let min=a.y,max=a.y,d2=Infinity;
   for(let i=0;i<attr.count;i++){
    b.fromBufferAttribute(attr,i).applyMatrix4(obj.matrixWorld);
    min=Math.min(min,b.y);max=Math.max(max,b.y);
    u.subVectors(b,a);u.y=0;
    const t=T.MathUtils.clamp(((pt.x-a.x)*u.x+(pt.z-a.z)*u.z)/(u.lengthSq()||1),0,1);
    d2=Math.min(d2,(a.x+u.x*t-pt.x)**2+(a.z+u.z*t-pt.z)**2);
    a.copy(b)
   }
   if(max>pt.y+.09&&min<pt.y+1.86&&d2<r*r)return true
  }
  return false
 }
 function occupied(pt,yaw){
  if(!depth.mesh.visible)return false;
  let count=0;
  // Do not mistake the floor for an obstacle. Require multiple samples
  // near body depth, not a single noisy pixel or a foreground passer-by.
  for(const y of [.35,.65,.95,1.25,1.55])for(const x of [0,-.19,.19]){
   sample.set(pt.x+x*Math.cos(yaw),pt.y+y,pt.z-x*Math.sin(yaw));
   const dz=depth.difference(sample);
   if(dz!==null&&dz>-.44&&dz<.39&&++count>=2)return true
  }
  return false
 }
 function check(pt,yaw,compact=false){
  if(wallNear(pt,compact?.24:.61))return 'wall';
  if(memory.near(pt,compact?.19:.47,depth)||guard.blocked(pt,null,null,compact?yaw:null)||environmentMesh.occupied(pt))return 'occupied';
  return ''
 }
 const side=new T.Vector3();
 let nextSweep=0,blocking=false;
 function clearance(pt,yaw,walking=true){
  if(!walking)return 1;
  const now=performance.now(),sweep=now>=nextSweep;
  if(sweep){nextSweep=now+160;blocking=false}
  if(blocking&&environmentMesh.targets.length)return 0;
  for(const x of [.48,.84,1.15]){
   side.set(pt.x+x*Math.cos(yaw),pt.y,pt.z-x*Math.sin(yaw));
   if((sweep&&memory.near(side,.35,depth))||wallNear(side,.29)||occupied(side,yaw))return 0;
   if(sweep&&environmentMesh.occupied(side)){blocking=true;return 0}
  }
  return 1
 }
 function visible(world){
  const gap=depth.difference(world);
  if(gap!=null&&gap<0)return false;
  if(!polygonTargets.length&&!environmentMesh.targets.length)return true;
  u.subVectors(world,eye);ray.far=u.length()-.02;ray.set(eye,u.normalize());
  return !ray.intersectObjects(polygonTargets,false).length&&!ray.intersectObjects(environmentMesh.targets,false).length
 }
 return {glass,memory,get survey(){return [memory.points,polygonTargets.filter(o=>o.userData.wall).length,environmentMesh.targets.length]},get detailed(){return depth.mesh.visible&&memory.frames>=3||environmentMesh.targets.length>0||polygonTargets.some(o=>o.userData.wall)},blocked:(base,body,player)=>guard.blocked(base,body,player)||memory.near(base,.21,depth),capture,check,clearance,visible,
  get mode(){return depth.mesh.visible?'depth':environmentMesh.targets.length?'mesh':polygonTargets.length?'planes':'floor'},
  dispose(){memory.reset();shield?.dispose();glass.dispose();for(const [plane,obj] of walls)remove(plane,obj);environmentMesh.dispose();paint.dispose();depth.dispose()}
 }
}

// World-space clearance independent of the screen-space occlusion pass.
const GAP=.08;
export function volumeGuard(depth,planes,meshes){
 const bands=Array.from({length:24},()=>new T.Box3()),bounds=new T.Box3();
 const p=new T.Vector3(),tri=new T.Triangle(),inv=new T.Matrix4(),world=new T.Matrix4();
 function view(v){
  inv.fromArray(v.projectionMatrix).invert();
  world.fromArray(v.transform.matrix)
 }
 function blocked(base,body,player,yaw=null){
  if(!depth.mesh.visible&&!planes.length&&!meshes.length)return false;
  bounds.makeEmpty();
  for(const box of bands)box.makeEmpty();
  if(body){
   body.updateWorldMatrix(true,true);
   body.traverseVisible(o=>{
    if(!o.isMesh||o.parent?.name==="Canyon signals"||o===player.shadow||o===player.ring||o===player.arrow||o===player.bars||o.material?.depthTest===false)return;
    const attr=o.geometry?.attributes.position;
    if(!attr)return;
    for(let i=0;i<attr.count;i++){
     o.getVertexPosition(i,p).applyMatrix4(o.matrixWorld);
     const k=Math.floor((p.y-base.y)*10);
     if(k>=0&&k<bands.length)bands[k].expandByPoint(p)
    }
   })
  }else{
   // Reserve space for the first pose, backpack and extended forearms.
   for(let i=0;i<18;i++){
    // Measured first pose in metres, including pack and the forward hand.
    if(yaw!==null){
     const x=i<8?.25:i<15?.38:.21;
     const back=i<8?.12:i<15?.25:.12,front=i<8?.24:i<9?.30:i<11?.49:i<15?.29:.22;
     const c=Math.cos(yaw),s=Math.sin(yaw),mid=(front-back)/2,d=(front+back)/2;
     const dx=Math.abs(c)*x+Math.abs(s)*d,dz=Math.abs(s)*x+Math.abs(c)*d;
     bands[i].min.set(base.x+s*mid-dx,base.y+i*.1,base.z+c*mid-dz);
     bands[i].max.set(base.x+s*mid+dx,base.y+(i+1)*.1,base.z+c*mid+dz);
     continue
    }
    const r=i<7?.29:i<15?.51:.24;
    bands[i].min.set(base.x-r,base.y+i*.1,base.z-r);
    bands[i].max.set(base.x+r,base.y+(i+1)*.1,base.z+r)
   }
  }
  // Bridge long triangles between sparsely tessellated vertex rings.
  let last=-1;
  for(let i=0;i<bands.length;i++)if(!bands[i].isEmpty()){
   if(last>=0)for(let k=last+1;k<i;k++){
    const band=bands[k].copy(bands[last]).union(bands[i]);
    band.min.y=base.y+k*.1;band.max.y=band.min.y+.1
   }
   last=i
  }
  for(const b of bands)if(!b.isEmpty()){
   b.expandByScalar(yaw===null?GAP:.04);
   b.min.y=Math.max(base.y+(yaw===null?.055:.085),b.min.y);
   bounds.union(b)
  }
  if(bounds.isEmpty())return false;
  for(const list of [planes,meshes])for(const obj of list){
   if(obj.userData.bounds&&!bounds.intersectsBox(obj.userData.bounds))continue;
   const g=obj.geometry,a=g.attributes.position,ix=g.index;
   const read=(v,i)=>v.fromBufferAttribute(a,ix?ix.getX(i):i).applyMatrix4(obj.matrixWorld);
   for(let i=0,n=ix?ix.count:a.count;i+2<n;i+=3){
    read(tri.a,i);read(tri.b,i+1);read(tri.c,i+2);
    if(Math.max(tri.a.y,tri.b.y,tri.c.y)<bounds.min.y||!bounds.intersectsTriangle(tri))continue;
    for(const b of bands)if(!b.isEmpty()&&b.intersectsTriangle(tri))return true
   }
  }
  if(!depth.mesh.visible)return false;
  let hits=0;
  for(let j=0;j<96;j++)for(let i=0;i<72;i++){
   const x=(i+.5)/72,y=(j+.5)/96,z=depth.sample(x,y);
   if(!(z>.08))continue;
   p.set(2*x-1,1-2*y,.5).applyMatrix4(inv);
   p.multiplyScalar(-z/p.z).applyMatrix4(world);
   if(!bounds.containsPoint(p))continue;
   const k=Math.floor((p.y-base.y)*10);
   for(let l=Math.max(0,k-1);l<=Math.min(23,k+1);l++)
    if(bands[l].containsPoint(p)){if(++hits>=(yaw===null?2:5))return true;break}
  }
  return false
 }
 return {view,blocked}
}

