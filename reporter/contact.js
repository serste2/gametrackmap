// AR only. Sample the live scalar depth map, never camera RGB.
import * as T from './lib/three.js';
const vertex='varying vec4 vGlassClip; varying float vGlassZ;\n';
const project='#include <project_vertex>\nvGlassClip=gl_Position; vGlassZ=-mvPosition.z;';
const fragment=`
varying vec4 vGlassClip;
varying float vGlassZ;
uniform sampler2D glassDepth;
uniform mat4 glassUV;
uniform float glassUnits,glassWidth,glassStrength;
uniform vec3 glassColor;
float signedGap(){
 vec2 uv=.5+.5*vec2(1.,-1.)*vGlassClip.xy/vGlassClip.w;
 uv=(glassUV*vec4(uv,0.,1.)).xy;
 if(any(lessThan(uv,vec2(0.)))||any(greaterThanEqual(uv,vec2(1.))))return 99.;
 float z=texture2D(glassDepth,uv).r*glassUnits;
 return z>.08&&z<40.?z-vGlassZ:99.;
}
`;
export function contact(scene,depth,style){
 const src=depth.mesh.material.uniforms;
 const uniforms={glassDepth:src.depthMap,glassUV:src.uvMap,glassUnits:src.units,
  glassColor:{value:new T.Color(style.color)},glassWidth:{value:style.width},
  glassStrength:{value:style.opacity},glassActive:{value:0}};
 const patched=new Map(),layers=new Map();
 function patch(m){
  if(patched.has(m)||!m.isMeshStandardMaterial)return;
  const old=m.onBeforeCompile,key=m.customProgramCacheKey;
  patched.set(m,()=>{m.onBeforeCompile=old;m.customProgramCacheKey=key;m.needsUpdate=true});
  m.customProgramCacheKey=()=>key.call(m)+'-contact-v1';
  m.onBeforeCompile=function(s,r){
   old.call(this,s,r);Object.assign(s.uniforms,uniforms);
   s.vertexShader=vertex+s.vertexShader.replace('#include <project_vertex>',project);
   s.fragmentShader=fragment+'uniform float glassActive;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    if(glassActive>.5){
     float gap=signedGap();
     float edge=1.-smoothstep(.0,glassWidth,abs(gap));
     float grain=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.005837))));
     if(grain<edge*.54)discard;
     outgoingLight=mix(outgoingLight,glassColor,.28*edge);
    }
    #include <opaque_fragment>`);
  };m.needsUpdate=true
 }
 const film=new T.ShaderMaterial({uniforms,transparent:true,depthTest:false,depthWrite:false,
 vertexShader:vertex+`
 #include <common>
 #include <morphtarget_pars_vertex>
 #include <skinning_pars_vertex>
 void main(){
  
  #include <skinbase_vertex>
  #include <begin_vertex>
  #include <morphtarget_vertex>
  #include <skinning_vertex>
  `+project+`
 }`,fragmentShader:fragment+`
 void main(){
  float g=signedGap();
  if(g>0.||g< -glassWidth)discard;
  gl_FragColor=vec4(glassColor,glassStrength*(1.-smoothstep(0.,glassWidth,-g)));
  #include <colorspace_fragment>
 }`});
 function update(body){
  for(const copy of layers.values())copy.visible=false;
  uniforms.glassActive.value=body&&depth.mesh.visible?1:0;
  if(!uniforms.glassActive.value)return;
  body.updateWorldMatrix(true,true);
  body.traverseVisible(o=>{
   if(!o.isMesh||o.isInstancedMesh||o.material?.transparent||!o.material?.isMeshStandardMaterial)return;
   patch(o.material);
   if(o.geometry.attributes.position.count<500)return;
   let copy=layers.get(o);
   if(!copy){
    copy=o.isSkinnedMesh?new T.SkinnedMesh(o.geometry,film):new T.Mesh(o.geometry,film);
    if(o.isSkinnedMesh){copy.skeleton=o.skeleton;copy.bindMatrix.copy(o.bindMatrix);copy.bindMode=o.bindMode}
    copy.morphTargetInfluences=o.morphTargetInfluences;
    copy.matrixAutoUpdate=false;copy.frustumCulled=false;copy.renderOrder=1800;
    layers.set(o,copy);scene.add(copy)
   }
   copy.matrix.copy(o.matrixWorld);copy.matrixWorldNeedsUpdate=true;copy.visible=true
  })
 }
 return {update,dispose(){
  for(const undo of patched.values())undo();
  for(const copy of layers.values())copy.removeFromParent();
  film.dispose()
 }}
}
