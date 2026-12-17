// The bottom edge of the 1184 × 840 illustration meets the foreground at
// 79% of the viewport. Continue the drawn joints beyond that edge.
export function piazza(light,T){
 const point=new T.Vector3(), projected=new T.Vector3();
 let feet=[],ink,shade,width,height;
 function layout(w,h){
  width=w;height=h;
  if(!light.append)return;
  if(!ink){
   ink=document.createElement('canvas');shade=document.createElement('canvas');
   light.append(ink,shade)
  }
  const scale=Math.min(2,window.devicePixelRatio||1);
  for(const el of [ink,shade]){
   el.width=Math.round(w*scale);el.height=Math.round(h*scale);
   el.getContext('2d').setTransform(scale,0,0,scale,0,0)
  }
  const y=.79*h,u=Math.max(w/1184,h/835);
  light.style.setProperty('--facade',1184*u+'px');
  light.style.setProperty('--threshold',y-840*u+'px');
  const g=ink.getContext('2d');
  g.translate(w/2-592*u,y-.6);g.scale(u,u);
  const road=g.createLinearGradient(0,0,0,h*.22/u);
  road.addColorStop(0,'#fcebcf');road.addColorStop(1,'#e5cda9');
  g.beginPath();g.rect(0,0,1184,250);g.clip();g.fillStyle=road;g.fillRect(0,0,1184,250);
  const line=(x,y,a,b,weight)=>{
   g.beginPath();g.moveTo(x,y);g.quadraticCurveTo((x+a)/2+.7,(y+b)/2-.8,a,b);
   g.lineWidth=weight;g.strokeStyle='#59493499';g.stroke();
   g.beginPath();g.moveTo(x,y+weight);g.lineTo(a,b+weight);g.lineWidth=weight*.57;g.strokeStyle='#fff7e2';g.stroke()
  };
  const rows=[-22,13,39,72,123,192,282];
  for(let i=0;i<rows.length-1;i++){
   const a=rows[i],b=rows[i+1];
   const edge=(x,d)=>d+.031*(x-592);
   line(0,edge(0,b),1184,edge(1184,b),1.9+i*.22);
   for(let j=-1;j<16;j++){
    const start=(i%2?54:0)+j*115;
    const px=d=>start+(start-1510)*d/465;
    const x=px(a),z=px(b);
    line(x,edge(x,a),z,edge(z,b),1.95+i*.18)
   }
  }
 }
 function bind(obj){feet=['L','R'].map(s=>obj?.getObjectByName?.('Ankle.'+s))}
 function draw(camera,body){
  if(!shade)return;
  const g=shade.getContext('2d');
  g.clearRect(0,0,width,height);
  camera.updateMatrixWorld();body.updateWorldMatrix(true,true);
  function blur(p,rx,ry,alpha,shift=0){
   projected.copy(p).project(camera);
   const k=height*camera.projectionMatrix.elements[5]/(2*p.distanceTo(camera.position));
   g.save();g.translate((1+projected.x)*width/2+shift*k,(1-projected.y)*height/2);
   g.rotate(.033);g.scale(rx*k,ry*k);
   const fade=g.createRadialGradient(0,0,0,0,0,1);
   fade.addColorStop(0,'rgba(39,26,16,'+alpha+')');fade.addColorStop(1,'rgba(48,34,22,0)');
   g.fillStyle=fade;g.fillRect(-1,-1,2,2);g.restore()
  }
  body.getWorldPosition(point);point.y=0;blur(point,.62,.105,.36,.078);
  feet.forEach((bone,i)=>{
   if(bone)bone.localToWorld(point.set(0,0,.048));
   else body.localToWorld(point.set(i?-.16:.16,.1,.04));
   const lift=Math.max(0,point.y-.115);point.y=0;
   blur(point,.18,.052,.56*Math.exp(-lift*15));
   blur(point,.113,.025,.85*Math.exp(-lift*40))
  })
 }
 return {layout,bind,draw}
}
