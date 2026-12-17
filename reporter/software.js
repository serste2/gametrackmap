// A small CPU rasterizer for the same articulated model on devices without WebGL.
import * as T from './lib/three.js';
export function raster(canvas){
 const ctx=canvas.getContext('2d',{alpha:true});let image,depth,cache=new WeakMap();
 const pv=new T.Matrix4(),m=new T.Matrix4(),normal=new T.Matrix3(),v=new T.Vector3(),n=new T.Vector3();
 const textures=new WeakMap(),skinMatrix=new T.Matrix4(),skinNormal=new T.Matrix3();
 function textureOf(map){
  if(!map?.image)return null;
  if(textures.has(map))return textures.get(map);
  const c=document.createElement('canvas'),source=map.image;
  c.width=source.width;c.height=source.height;
  const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(source,0,0);
  const image=g.getImageData(0,0,c.width,c.height);
  textures.set(map,image);return image
 }
 const color=new T.Color(),sat=x=>Math.min(255,255*Math.sqrt(Math.max(0,x)));
 return function draw(scene,camera,w,h){
  let scale=Math.min(1.6,900/Math.max(w,h)),W=Math.round(w*scale),H=Math.round(h*scale);
  if(!image||canvas.width!==W||canvas.height!==H){
   canvas.width=W;canvas.height=H;image=ctx.createImageData(W,H);depth=new Float32Array(W*H)
  }
  let pixels=image.data;pixels.fill(0);depth.fill(2);
  scene.updateMatrixWorld();camera.updateMatrixWorld();pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  scene.traverseVisible(o=>{
   if(!o.isMesh)return;
   let geo=o.geometry,mat=o.material,attr=geo.attributes,idx=geo.index?.array,N=attr.position.count;
   m.multiplyMatrices(pv,o.matrixWorld);normal.getNormalMatrix(o.matrixWorld);
   if(!cache.has(geo))cache.set(geo,new Float32Array(N*6));
   const tex=textureOf(mat.map),uv=attr.uv?.array;
   const rig=o.isSkinnedMesh?o.skeleton:null;
   if(rig)rig.update();
   let a=cache.get(geo),em=mat.emissiveIntensity||0;
   for(let i=0;i<N;i++){
    let j=i*6;
    v.fromBufferAttribute(attr.position,i);n.fromBufferAttribute(attr.normal,i);
    if(rig){
     // Bone matrices are world-space. Convert back to the mesh frame before
     // applying the model-view-projection transform, including the sidestep.
     const e=skinMatrix.elements;e.fill(0);
     for(let q=4*i;q<4*i+4;q++){
      const weight=attr.skinWeight.array[q];if(weight<=0)continue;
      const start=attr.skinIndex.array[q]*16;
      for(let k=0;k<16;k++)e[k]+=weight*rig.boneMatrices[start+k]
     }
     skinMatrix.premultiply(o.bindMatrixInverse).multiply(o.bindMatrix);
     v.applyMatrix4(skinMatrix);n.applyMatrix3(skinNormal.setFromMatrix4(skinMatrix))
    }
    v.applyMatrix4(m);a[j]=(v.x+1)*W*.5;a[j+1]=(1-v.y)*H*.5;a[j+2]=v.z;
    n.applyNormalMatrix(normal);
    let sunlight=Math.max(0,-n.x*.49+n.y*.74+n.z*.48),rim=Math.max(0,n.x*.2+n.y*.47-n.z*.8),side=Math.max(0,n.x*.77+n.y*.28+n.z*.43);
    let c=attr.color?color.fromBufferAttribute(attr.color,i):mat.color;
    let f=mat.isMeshBasicMaterial?1:.42+.11*n.y+.77*sunlight+.28*side;
    if(tex){
     const key=Math.max(0,-n.x*.56+n.y*.67+n.z*.48);
     const intensity=.77+.34*key+.10*side;
     a[j+3]=intensity;a[j+4]=uv[2*i]*(tex.width-1);a[j+5]=uv[2*i+1]*(tex.height-1);
     continue
    }
    if(rig&&attr.color){
     const key=Math.max(0,-n.x*.56+n.y*.67+n.z*.48);
     const intensity=.77+.34*key+.10*side;
     c.convertLinearToSRGB();
     a[j+3]=255*c.r*intensity;a[j+4]=255*c.g*intensity;a[j+5]=255*c.b*intensity;
     continue
    }
    a[j+3]=sat(c.r*f+(em?mat.emissive.r*em:0)+rim*.025);
    a[j+4]=sat(c.g*(f+.18*rim)+(em?mat.emissive.g*em:0)+rim*.055);
    a[j+5]=sat(c.b*(f+.23*rim)+(em?mat.emissive.b*em:0)+rim*.072)
   }
   for(let k=0;k<(idx?idx.length:N);k+=3){
    let u=(idx?idx[k]:k)*6,b=(idx?idx[k+1]:k+1)*6,c=(idx?idx[k+2]:k+2)*6;
    let x=a[u],y=a[u+1],bx=a[b]-x,by=a[b+1]-y,cx=a[c]-x,cy=a[c+1]-y,det=bx*cy-cx*by;
    if(Math.abs(det)<.01)continue;
    let left=Math.max(0,Math.ceil(x+Math.min(0,bx,cx))),right=Math.min(W-1,Math.floor(x+Math.max(0,bx,cx)));
    let low=Math.max(0,Math.ceil(y+Math.min(0,by,cy))),high=Math.min(H-1,Math.floor(y+Math.max(0,by,cy)));
    for(let py=low;py<=high;py++)for(let px=left;px<=right;px++){
     let f=((px-x)*cy-(py-y)*cx)/det,g=(bx*(py-y)-by*(px-x))/det;
     if(f<0||g<0||f+g>1)continue;
     let h=1-f-g,z=h*a[u+2]+f*a[b+2]+g*a[c+2],pos=py*W+px;if(z>depth[pos])continue;
     depth[pos]=z;let off=pos*4;
     if(tex){
      const U=Math.round(h*a[u+4]+f*a[b+4]+g*a[c+4]),V=Math.round(h*a[u+5]+f*a[b+5]+g*a[c+5]);
      const at=(U+tex.width*V)*4,intensity=h*a[u+3]+f*a[b+3]+g*a[c+3];
      for(let q=0;q<3;q++)pixels[off+q]=tex.data[at+q]*intensity
     }else for(let q=0;q<3;q++)pixels[off+q]=h*a[u+3+q]+f*a[b+3+q]+g*a[c+3+q];
     pixels[off+3]=255*mat.opacity
    }
   }
  });ctx.putImageData(image,0,0)
 }
}
