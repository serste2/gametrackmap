import * as T from './lib/three.js';
import {filters,processor} from './privacy.js?v=19';
// Sample the WebXR-owned opaque texture only during its XRFrame.
// Never attach the camera image to our framebuffer or delete it.
export function readCamera(gl){
 const program=gl.createProgram(),vao=gl.createVertexArray(),fb=gl.createFramebuffer(),color=gl.createTexture();
 for(const [kind,source] of [[gl.VERTEX_SHADER,`#version 300 es
 out vec2 uv;
 void main(){vec2 p=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
 uv=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,0.,1.);}`],
 [gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;in vec2 uv;uniform sampler2D cameraTex;out vec4 col;
 void main(){col=vec4(texture(cameraTex,uv).rgb,1.);}`]]){
  const shader=gl.createShader(kind);gl.shaderSource(shader,source);gl.compileShader(shader);
  gl.attachShader(program,shader);gl.deleteShader(shader)
 }
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('camera program');
 const ctx=document.createElement('canvas').getContext('2d',{alpha:false});
 let pixels;
 function read(tex,width,height,limit=960){
  const k=Math.min(1,limit/Math.max(width,height)),w=Math.round(width*k),h=Math.round(height*k);
  const get=n=>gl.getParameter(n);
  const old=[get(gl.CURRENT_PROGRAM),get(gl.VERTEX_ARRAY_BINDING),get(gl.DRAW_FRAMEBUFFER_BINDING),get(gl.READ_FRAMEBUFFER_BINDING),get(gl.VIEWPORT),get(gl.ACTIVE_TEXTURE),get(gl.COLOR_WRITEMASK)];
  gl.activeTexture(gl.TEXTURE0);const bound=get(gl.TEXTURE_BINDING_2D);
  const enabled=[gl.BLEND,gl.SCISSOR_TEST,gl.DEPTH_TEST,gl.CULL_FACE,gl.STENCIL_TEST].filter(i=>gl.isEnabled(i));
  try{
   enabled.forEach(i=>gl.disable(i));gl.bindVertexArray(vao);gl.useProgram(program);
   gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.colorMask(true,true,true,true);gl.viewport(0,0,w,h);
   if(!pixels||w!==ctx.canvas.width||h!==ctx.canvas.height){
    ctx.canvas.width=w;ctx.canvas.height=h;pixels=ctx.createImageData(w,h);
    gl.bindTexture(gl.TEXTURE_2D,color);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,color,0)
   }
   if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('camera buffer');
   gl.bindTexture(gl.TEXTURE_2D,tex);gl.drawArrays(gl.TRIANGLES,0,3);
   gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(pixels.data.buffer));
   if(gl.getError()!==gl.NO_ERROR)throw Error('camera read');
   ctx.putImageData(pixels,0,0);return ctx.canvas
  }finally{
   gl.bindTexture(gl.TEXTURE_2D,bound);gl.activeTexture(old[5]);gl.useProgram(old[0]);gl.bindVertexArray(old[1]);
   gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,old[2]);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,old[3]);
   gl.viewport(...old[4]);gl.colorMask(...old[6]);enabled.forEach(i=>gl.enable(i))
  }
 }
 return {read,dispose(){gl.deleteTexture(color);gl.deleteFramebuffer(fb);gl.deleteProgram(program);gl.deleteVertexArray(vao);ctx.canvas.width=0}}
}
export function cameraBlur(scene,session,renderer,analysis){
 const gl=renderer.getContext(),binding=new XRWebGLBinding(session,gl),reader=readCamera(gl);
 const out=document.createElement('canvas'),process=processor(out),tex=new T.CanvasTexture(out);
 tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;
 const material=new T.ShaderMaterial({depthWrite:false,depthTest:false,uniforms:{picture:{value:tex}},
 vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:'varying vec2 v;uniform sampler2D picture;void main(){gl_FragColor=vec4(texture2D(picture,v).rgb,1.);}'});
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),material);quad.visible=false;quad.frustumCulled=false;quad.renderOrder=-9998;scene.add(quad);
 let next=0,detector=null,failed=false;
 filters().then(d=>detector=d,()=>failed=true);
 return {update(view,t){
  if(failed)return 'failed';
  if(!detector)return 'loading';
  if(!view?.camera)return 'failed';
  if(t<next&&quad.visible)return 'ready';
  const camera=view.camera,texture=binding.getCameraImage(camera);
  if(!texture)return 'failed';
  const src=reader.read(texture,camera.width,camera.height);analysis?.sample(src,view);process(src,detector);
  tex.needsUpdate=true;quad.visible=true;next=t+85;return 'ready'
 },dispose(){quad.removeFromParent();material.dispose();quad.geometry.dispose();tex.dispose();reader.dispose();out.width=0}}
}
