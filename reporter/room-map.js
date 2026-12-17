import * as T from './lib/three.js';
// Rolling depth samples in XR metres. No camera pixels, persistent map or upload.
export function roomMap(){
 const inv=new T.Matrix4(),world=new T.Matrix4(),p=new T.Vector3(),batch=[];
 let last=-Infinity;
 function reset(){batch.length=0;last=-Infinity}
 function sample(depth,view,now){
  while(batch.length&&now-batch[0].time>5000)batch.shift();
  if(!view||!depth.mesh.visible||now-last<240)return;
  last=now;inv.fromArray(view.projectionMatrix).invert();world.fromArray(view.transform.matrix);
  const pts=new Float32Array(32*24*3);
  let count=0;
  for(let j=0;j<24;j++)for(let i=0;i<32;i++){
   const x=(i+.5)/32,y=(j+.5)/24,z=depth.sample(x,y);
   if(!(z>.15&&z<7))continue;
   p.set(2*x-1,1-2*y,.5).applyMatrix4(inv);p.multiplyScalar(-z/p.z).applyMatrix4(world);
   pts[count++]=p.x;pts[count++]=p.y;pts[count++]=p.z
  }
  if(count>=60)batch.push({time:now,pts,count})
 }
 // Require multiple points in two frames. Reject stale points now seen through.
 function near(pt,r,depth){
  let frames=0;
  for(let b=batch.length-1;b>=0;b--){
   const {pts,count}=batch[b];let hits=0;
   for(let i=0;i<count;i+=3){
    const y=pts[i+1]-pt.y;
    if(y<.115||y>1.91||Math.abs(pts[i]-pt.x)>r||Math.abs(pts[i+2]-pt.z)>r)continue;
    p.fromArray(pts,i);
    if(depth.mesh.visible&&depth.difference(p)>.16)continue;
    if(++hits>=2){frames++;break}
   }
   if(frames>=2)return true
  }
  return false
 }
 return {sample,near,reset,get frames(){return batch.length},get points(){return batch.reduce((sum,b)=>sum+b.count/3,0)}}
}
// A full opaque pass before virtual content. No RGB or segmentation model.
export function veil(scene,depth){
 const u=depth.mesh.material.uniforms;
 const mat=new T.ShaderMaterial({depthWrite:false,depthTest:false,uniforms:{...u,ready:{value:false}},
 vertexShader:depth.mesh.material.vertexShader,
 fragmentShader:`
 varying vec2 depthUV;
 uniform sampler2D depthMap;
 uniform bool ready;
 uniform float units;
 void main(){
  vec3 ink=vec3(.039,.108,.13);
  gl_FragColor=vec4(ink,1.);
  if(!ready||any(lessThan(depthUV,vec2(0.)))||any(greaterThanEqual(depthUV,vec2(1.))))return;
  vec2 q=(floor(depthUV*vec2(96.,128.))+.5)/vec2(96.,128.);
  float z=texture2D(depthMap,q).r*units;
  if(!(z>.08&&z<30.))return;
  float tone=floor(16.*exp(-.30*z))/16.;
  gl_FragColor=vec4(mix(ink,vec3(.56,.82,.79),tone),1.);
 }`});
 const plane=new T.Mesh(new T.PlaneGeometry(2,2),mat);
 plane.frustumCulled=false;plane.renderOrder=-9999;plane.name='Room depth only';scene.add(plane);
 return {update(){mat.uniforms.ready.value=depth.mesh.visible},dispose(){plane.removeFromParent();plane.geometry.dispose();mat.dispose()}}
}