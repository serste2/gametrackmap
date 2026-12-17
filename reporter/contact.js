// AR only. Sample the live scalar depth map, never camera RGB.
import * as T from './lib/three.js';
const vertex='varying vec3 vSurface; varying vec4 vGlassClip; varying float vGlassZ;\n';
const project='#include <project_vertex>\nvSurface=position;vGlassClip=gl_Position; vGlassZ=-mvPosition.z;';
const fragment=`
varying vec3 vSurface; varying vec4 vGlassClip;
varying float vGlassZ;
uniform sampler2D glassDepth;
uniform mat4 glassUV;
uniform float glassUnits,glassWidth,glassStrength;
uniform vec3 glassColor;
uniform float pulse,hasRange;
float dots(){
 // Material coordinates keep the grains attached when the viewer moves.
 vec3 p=vSurface*85.;
 p.xy=mat2(.866,.5,-.5,.866)*p.xy;
 vec3 k=floor(p);
 float seed=fract(52.982*fract(dot(k,vec3(.06711,.005837,.03179))));
 vec3 jitter=fract(seed*vec3(19.2,32.4,47.7))-.5;
 float d=length(fract(p)-.5+jitter*.5);
 return smoothstep(.29,.56,d)*.78+.22*seed;
}
float signedGap(){
 if(hasRange<.5)return 99.;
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
  glassStrength:{value:style.opacity},glassActive:{value:0},pulse:{value:0},hasRange:{value:0}};
 const patched=new Map(),layers=new Map();
 function patch(m){
  if(patched.has(m)||!m.isMeshStandardMaterial)return;
  const old=m.onBeforeCompile,key=m.customProgramCacheKey;
  patched.set(m,()=>{m.onBeforeCompile=old;m.customProgramCacheKey=key;m.needsUpdate=true});
  m.customProgramCacheKey=()=>key.call(m)+'-contact-v21';
  m.onBeforeCompile=function(s,r){
   old.call(this,s,r);Object.assign(s.uniforms,uniforms);
   s.vertexShader=vertex+s.vertexShader.replace('#include <project_vertex>',project);
   s.fragmentShader=fragment+'uniform float glassActive;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    if(glassActive>.5){
     float gap=signedGap();
     float edge=1.-smoothstep(.012,glassWidth*1.65,abs(gap));
     float power=max(edge,pulse*(hasRange>.5?.24:.68));
     if(power>.001){
      float grain=dots();
      if(grain>1.-smoothstep(.24,1.,power)*.65)discard;
      float grey=dot(outgoingLight,vec3(.2126,.7152,.0722));
      outgoingLight=mix(outgoingLight,vec3(grey),power*.88);
      outgoingLight+=glassColor*power*(.09+.5*(1.-grain));
     }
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
  float grain=dots();
  if(grain>.44)discard;
  gl_FragColor=vec4(glassColor,glassStrength*2.6*(1.-smoothstep(0.,glassWidth,-g)));
  #include <colorspace_fragment>
 }`});
 function update(body,amount=0){
  for(const copy of layers.values())copy.visible=false;
  uniforms.hasRange.value=depth.mesh.visible?1:0;
  uniforms.pulse.value=amount;
  uniforms.glassActive.value=body&&(depth.mesh.visible||amount>.001)?1:0;
  if(!uniforms.glassActive.value)return;
  body.updateWorldMatrix(true,true);
  body.traverseVisible(o=>{
   if(!o.isMesh||o.isInstancedMesh||o.material?.transparent||!o.material?.isMeshStandardMaterial)return;
   patch(o.material);
   if(!depth.mesh.visible||o.geometry.attributes.position.count<500)return;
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

