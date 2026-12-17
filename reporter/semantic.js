import * as T from './lib/three.js';
import {readCamera} from './xr-blur.js?v=23';
export const evaluation=()=>typeof location!=='undefined'&&new URLSearchParams(location.search).get('semantic')==='1';
const names=['','Pavimento','Arredi','Finestra','Porta','Parete','Edificio','Esterno','Specchio'];
const english=['','Floor','Furniture','Window','Door','Wall','Building','Outdoor','Mirror'];
const group=new Uint8Array(150);
[[3,28],[7,10,15,19,23,24,30,31,33,35,37,44,45,47,50,56,62,64,65,69,70,71,73],[8],[14,58],[0],[1,25,48],[6,9,11,13,52],[27]].forEach((list,k)=>list.forEach(i=>group[i]=k+1));
export function semantic(parent,renderer,session,privateView=false){
 const el=document.createElement('div'),xr=!!renderer;
 el.style.cssText='position:absolute;z-index:5;pointer-events:none;left:50%;transform:translateX(-50%);top:'+(xr?'calc(68px + env(safe-area-inset-top))':'16%')+';background:#102823ed;color:#c5ffe6;font:600 12px/1.35 system-ui;padding:6px 10px;border-radius:12px;width:max-content;max-width:90%;text-align:center';
 parent.append(el);
 const en=()=>document.documentElement.lang==='en';
 function label(it,eng){el.textContent='B0 · '+(en()?eng:it)}
 label('Caricamento locale…','Loading…');
 let worker,reader,binding,alive=true,ready=false,busy=false,next=0,meta,history=[],failed=false,timer;
 const ctx=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
 const stop=()=>{clearTimeout(timer);worker?.terminate();reader?.dispose();reader=null;history=[];ready=false};
 function fail(){if(!alive||failed)return;failed=true;stop();label(xr?'Non disponibile · solo geometria':'Non disponibile','Unavailable'+(xr?' · geometry only':''))}
 try{
  worker=new Worker(new URL('./seg-worker.js?v=23',import.meta.url),{type:'module'});
  timer=setTimeout(fail,45000);
  worker.onerror=fail;
  worker.onmessage=({data})=>{
   if(failed||!alive)return;
   clearTimeout(timer);
   if(data.error){fail();return}
   if(data.ready){ready=true;label('Inquadra la stanza','Scan your room');return}
   const {ids,w,h,margin,ms}=data,counts=new Uint32Array(9);
   for(let i=0;i<ids.length;i++){ids[i]=group[ids[i]];counts[ids[i]]++}
   const classes=[1,2,3,4,8,5,6,7].filter(i=>counts[i]>ids.length*.014).slice(0,4);
   const titles=en()?english:names;
   el.textContent='B0 · '+(classes.map(i=>titles[i]).join(' · ')||(en()?'Uncertain':'Incerto'))+' · '+ms+' ms';
   history.unshift({...meta,w,h,ids,margin});history.length=Math.min(2,history.length);
   busy=false;next=performance.now()+Math.max(120,Math.min(800,ms*.55))
  }
 }catch{fail()}
 function sample(input,view){
  if(!ready||busy||performance.now()<next||document.hidden||!alive)return;
  try{
   if(!input){
    if(!view.camera||!globalThis.XRWebGLBinding?.prototype?.getCameraImage){fail();return}
    binding??=new XRWebGLBinding(session,renderer.getContext());
    reader??=readCamera(renderer.getContext());
    input=reader.read(binding.getCameraImage(view.camera),view.camera.width,view.camera.height,320)
   }
   const n=256;
   if(ctx.canvas.width!==n)ctx.canvas.width=ctx.canvas.height=n;
   ctx.drawImage(input,0,0,n,n);
   const rgba=ctx.getImageData(0,0,n,n).data;
   meta={time:performance.now(),matrix:view?new T.Matrix4().fromArray(view.projectionMatrix).multiply(new T.Matrix4().fromArray(view.transform.inverse.matrix)):null};
   busy=true;timer=setTimeout(fail,10000);worker.postMessage({n,rgba},[rgba.buffer])
  }catch{fail()}
 }
 // Reproject a proposed world point into its original camera frames.
 function furniture(pt){
  if(history.length<2)return false;
  return history.every(({time,matrix,w,h,ids,margin})=>{
   if(!matrix||performance.now()-time>1900)return false;
   const p=pt.clone().applyMatrix4(matrix);
   if(Math.abs(p.x)>.95||Math.abs(p.y)>.95||Math.abs(p.z)>1)return false;
   const i=Math.floor((1-p.y)*h/2)*w+Math.floor((1+p.x)*w/2);
   let count=0;
   for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){
    const j=i+y*w+x;if(ids[j]===2&&margin[j]>24)count++
   }
   return count>=7
  })
 }
 return {sample,furniture,reset(){history=[]},dispose(){alive=false;stop();el.remove()}}
}
