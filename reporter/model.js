import * as T from './lib/three.js';
import {presenter} from './gesture.js?v=11';
import {GLTFLoader} from './lib/GLTFLoader.js';

// Import a self-contained GLB without sending it off the device.
export async function readModel(bytes,bundled=false){
 if(bytes.byteLength>48*1024*1024 || bytes.byteLength<28)throw Error('size');
 const b=new DataView(bytes);
 if(b.getUint32(0,true)!==0x46546c67||b.getUint32(4,true)!==2||b.getUint32(16,true)!==0x4e4f534a)throw Error('glb');
 const json=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,b.getUint32(12,true))));
 for(const item of [...json.buffers||[],...json.images||[]]){
  if(item.uri && !item.uri.startsWith('data:'))throw Error('external')
 }
 const manager=new T.LoadingManager();
 manager.setURLModifier(u=>{if(!/^(blob:|data:)/i.test(u))throw Error('external');return u});
 const gltf=await new GLTFLoader(manager).parseAsync(bytes,'');
 let root=gltf.scene;let triangles=0;
 root.traverse(o=>{
  if(o.isLight)o.visible=false;
  if(o.isMesh){
   triangles+=Math.floor((o.geometry.index?.count||o.geometry.attributes.position.count)/3);
   for(const mat of [o.material].flat()){
    if(mat.map)mat.map.anisotropy=2;
    if(mat.metalness>.8&&!mat.metalnessMap)mat.metalness=.05
   }
  }
 });
 root.updateMatrixWorld(true);
 const box=new T.Box3().setFromObject(root,true),center=box.getCenter(new T.Vector3()),height=box.max.y-box.min.y;
 if(!triangles||!Number.isFinite(height)||height<1e-5)throw Error('mesh');
 // Some embedded browsers restrict blob URLs. Decode directly from the GLB in that case.
 if(bundled){
  const skin=root.getObjectByName('FieldReporter')?.material;
  if(skin&&!skin.map){
   const image=json.images[0],view=json.bufferViews[image.bufferView],offset=28+b.getUint32(12,true)+(view.byteOffset||0);
   const bmp=await createImageBitmap(new Blob([new Uint8Array(bytes,offset,view.byteLength)],{type:image.mimeType}));
   const map=new T.Texture(bmp);map.colorSpace=T.SRGBColorSpace;map.flipY=false;map.anisotropy=2;map.needsUpdate=true;
   skin.map=map;skin.needsUpdate=true
  }
 }
 const rig=bundled?presenter(root):null;
 if(bundled && !rig)throw Error("asset");
 const pivot=new T.Group(),unit=new T.Group();
 pivot.add(unit);unit.add(root);
 const scale=1.94/height;
 unit.scale.setScalar(scale);unit.position.set(-center.x*scale,-box.min.y*scale,-center.z*scale);
 let mixer=null;
 const idle=gltf.animations.find(a=>/idle|breath|standing/i.test(a.name));
 if(idle){mixer=new T.AnimationMixer(root);mixer.clipAction(idle).play()}
 return {pivot,triangles,bundled,mb:(bytes.byteLength/1048576).toFixed(2),update(t,dt,talk,reduce,data=false,motion){
  if(rig){rig.pose(t,dt,talk,data,reduce,motion);if(motion)motion.origin=unit.position;return}
  if(reduce)return;
  if(mixer)mixer.update(dt);
  else{pivot.scale.y=1+.0025*Math.sin(t*2.7);pivot.rotation.z=.005*Math.sin(t*1.72);}
  pivot.rotation.y=talk ? .018*Math.sin(t*3.1):0
 },dispose(){
  rig?.dispose();mixer?.stopAllAction();pivot.removeFromParent();
  const bag=new Set();root.traverse(o=>{if(o.isMesh){
    bag.add(o.geometry);
    for(const a of [o.material].flat()){for(const attr of Object.values(a))if(attr?.isTexture)bag.add(attr);bag.add(a)}
  }});for(const item of bag){if(item.isTexture)item.image?.close?.();item.dispose()}
 }};
}
