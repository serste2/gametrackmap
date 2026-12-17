import * as T from './lib/three.js';
// Sprites live in reporter space, with the same depth testing and anchor as the fragment.
// A shared tile of smooth noise gives each wisp its own moving silhouette.
const tau=2*Math.PI;
function noise(x,y){
 const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j;
 const hash=(a,b)=>{const s=Math.sin(a*143.2+b*72.01)*46291.52;return s-Math.floor(s)};
 const mix=(a,b,k)=>a+(b-a)*k*k*(3-2*k);
 return mix(mix(hash(i,j),hash(i+1,j),f),mix(hash(i,j+1),hash(i+1,j+1),f),g)
}
function texture(kind){
 const canvas=document.createElement('canvas'),n=160;
 canvas.width=canvas.height=n;
 const ctx=canvas.getContext('2d');
 if(kind==='fog'){
  const img=ctx.createImageData(n,n);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const u=x/n,v=y/n,r=(u-.5)**2+(v-.5)**2,falloff=Math.max(0,1-4*r);
   const p=u*4+noise(4*u,3*v),q=v*3+noise(3*u,4*v);
   const f=.5*noise(p,q)+.3*noise(2.4*p,2.4*q)+.15*noise(5*p,5*q)+.05*noise(12*p,12*q);
   const bright=Math.min(1,Math.max(0,(f-.3)*2.1));
   const a=4*(y*n+x);
   img.data[a]=16+130*bright**2;img.data[a+1]=133+122*bright;
   img.data[a+2]=72+18*bright;img.data[a+3]=255*Math.min(1,falloff**1.45*(.18+1.5*bright))
  }
  ctx.putImageData(img,0,0)
 }else if(kind==='ember'){
  const g=ctx.createRadialGradient(80,80,0,80,80,80);
  g.addColorStop(0,'#fcffbf');g.addColorStop(.24,'#cfff65');g.addColorStop(.5,'#87ff4490');g.addColorStop(1,'#30ff3600');
  ctx.fillStyle=g;ctx.fillRect(0,0,n,n)
 }else if(kind==='fragment'){
  ctx.translate(80,80);ctx.rotate(-.16);
  ctx.strokeStyle='#092b2b';ctx.lineWidth=7;ctx.fillStyle='#ffdc00';
  ctx.beginPath();ctx.roundRect(-64,-42,128,84,6);ctx.fill();ctx.stroke();
  ctx.fillStyle='#142c40';ctx.fillRect(-45,-31,68,9);
  ctx.beginPath();ctx.arc(44,-25,7,0,tau);ctx.fill();
  ctx.fillStyle='white';for(let i=0;i<3;i++){ctx.fillRect(-45,16*i-11,6,9);ctx.fillRect(-31,16*i-11,75-i*6,9)}
 }else if(kind==='echo'){
  for(const [w,c] of [[11,'#18607f55'],[6,'#15ffff'],[2,'#eeffff']]){
   ctx.beginPath();ctx.lineWidth=w;ctx.strokeStyle=c;ctx.arc(80,80,68,0,tau);ctx.stroke()
  }
 }else{
  ctx.fillStyle='#280f56';ctx.fillRect(2,54,149,54);
  ctx.fillStyle='#b848ff';ctx.fillRect(10,48,124,46);ctx.fillRect(70,116,76,11);
  ctx.fillStyle='#ffe0ff';ctx.fillRect(13,59,61,17);
  ctx.fillStyle='#fa2785';ctx.fillRect(85,33,63,12);ctx.fillRect(36,83,72,17)
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;return map
}
export function canyon(body){
 const group=new T.Group();group.name='Canyon signals';group.visible=false;body.add(group);
 const maps=new Map(),tmp=new T.Vector3(),eye=new T.Vector3(),scale=new T.Vector3();
 let current='',start=0,live=[];
 function change(kind,t){
  for(const s of live){group.remove(s);s.material.dispose()}
  current=kind;live=[];start=t;
  group.visible=!!kind;if(!kind)return;
  const count={fog:38,bots:19,echo:6,fragment:12}[kind];
  for(let i=0;i<count;i++){
   const name=kind==='fog'&&i>=16?'ember':kind;
   if(!maps.has(name))maps.set(name,texture(name));
   const s=new T.Sprite(new T.SpriteMaterial({map:maps.get(name),transparent:true,opacity:0,depthWrite:false,depthTest:true,toneMapped:false}));
   s.renderOrder=10+(name==='ember'?1:0);s.userData.canyon=name;
   group.add(s);live.push(s)
  }
 }
 function update(kind,seconds,reduce){
  if(current!==kind)change(kind,seconds);
  if(!kind)return;
  const t=reduce?2.45:seconds-start,fade=Math.min(1,t*2.9);
  for(const [i,s] of live.entries()){
   const seed=i*.61803398875%1,side=i%2?1:-1;
   let a=t*.49+i*2.4,p=(seed+t*(.118+.009*(i%4)))%1;
   let x,y,z,w,h,opacity,angle=0;
   switch(s.userData.canyon){
    case 'fog':{
     const low=i<8;
     if(low){x=.59*Math.sin(a);z=.375*Math.cos(a);y=.095+.21*seed+.06*Math.sin(2*a);w=.92;h=.49}
     else{x=side*(.42+.082*Math.cos(a));z=-.18+.19*Math.sin(a);y=.27+1.16*p;w=.66+.24*Math.cos(a*.5);h=.72}
     angle=.44*Math.cos(a*.67)+side*.32;
     opacity=low?.63+.14*Math.cos(a):.77*Math.sin(Math.PI*p);
     break
    }
    case 'ember':
     x=side*(.31+.3*(i%7)/7+.095*Math.sin(a));z=.24*Math.cos(a);y=.125+1.28*p;w=h=.022+.027*(i%5)/5;opacity=.96*Math.sin(Math.PI*p);
     break;
    case 'bots':
     x=side*(.39+.23*seed+.042*Math.round(2*Math.sin(8*a)));z=.29*Math.cos(a);
     y=.09+1.56*p;w=.085+.15*seed;h=.07+seed*.12;opacity=(.61+.28*Math.sin(4*a))*Math.sin(Math.PI*p);break;
    case 'echo':
     p=(t*.42+i/6)%1;x=0;y=.06+.75*p;z=-.09;w=.34+1.45*p;h=w*.29;opacity=Math.sin(Math.PI*p)*.83;break;
    default:
     x=side*(.43+.16*Math.cos(a));y=.09+1.49*p;z=Math.sin(a)*.4;angle=.56*Math.sin(2*a);w=h=.065+.084*seed;opacity=.96*Math.sin(Math.PI*p)
   }
   s.position.set(x,y,z);s.scale.set(w,h,1);s.material.opacity=opacity*fade;s.material.rotation=angle
  }
 }
 function paint(canvas,camera){
  if(!group.visible)return;
  const ctx=canvas.getContext('2d'),W=canvas.width,H=canvas.height;
  group.getWorldScale(scale);group.getWorldPosition(eye).applyMatrix4(camera.matrixWorldInverse);
  ctx.save();
  for(const s of live){
   s.getWorldPosition(tmp).applyMatrix4(camera.matrixWorldInverse);
   if(tmp.z>-.04)continue;
   const ratio=-H*.5*camera.projectionMatrix.elements[5]*scale.y/tmp.z;
   const front=tmp.z>eye.z;
   tmp.applyMatrix4(camera.projectionMatrix);
   const w=ratio*s.scale.x,h=ratio*s.scale.y;
   ctx.setTransform(1,0,0,1,(1+tmp.x)*W*.5,(1-tmp.y)*H*.5);
   ctx.rotate(-s.material.rotation);ctx.globalAlpha=s.material.opacity;
   ctx.globalCompositeOperation=front?'source-over':'destination-over';
   ctx.drawImage(s.material.map.image,-w/2,-h/2,w,h)
  }
  ctx.restore()
 }
 return {update,paint}
}
