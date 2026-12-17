const base='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304';
const models='https://storage.googleapis.com/mediapipe-models/';
let engine;
export function filters(){
 return engine??=(async()=>{
  const {FilesetResolver,ObjectDetector,ImageSegmenter}=await import(base+'/vision_bundle.mjs');
  const files=await FilesetResolver.forVisionTasks(base+'/wasm');
  const people=await ImageSegmenter.createFromOptions(files,{baseOptions:{modelAssetPath:models+'image_segmenter/selfie_segmenter/float16/1/selfie_segmenter.tflite',delegate:'CPU'},runningMode:'IMAGE',outputCategoryMask:false,outputConfidenceMasks:true});
  const vehicles=await ObjectDetector.createFromOptions(files,{baseOptions:{modelAssetPath:models+'object_detector/efficientdet_lite0/int8/1/efficientdet_lite0.tflite',delegate:'CPU'},runningMode:'IMAGE',scoreThreshold:.22,categoryAllowlist:['person','car','bus','truck','motorcycle','train']});
  return {people,vehicles}
 })().catch(e=>{engine=null;throw e})
}
function layer(){return document.createElement('canvas').getContext('2d',{willReadFrequently:true})}
function size(ctx,w,h){if(ctx.canvas.width!==w||ctx.canvas.height!==h){ctx.canvas.width=w;ctx.canvas.height=h}}
export function processor(out){
 const target=out.getContext('2d'),src=layer(),small=layer(),alpha=layer(),mask=layer(),soft=layer(),crop=layer();
 return function process(input,{people,vehicles}){
  const W=input.videoWidth||input.width,H=input.videoHeight||input.height;
  const scale=Math.min(1,1080/Math.max(W,H)),w=Math.round(W*scale),h=Math.round(H*scale);
  if(!w||!h)throw Error('empty');
  for(const ctx of [src,mask,soft,target])size(ctx,w,h);
  src.drawImage(input,0,0,w,h);
  const k=Math.min(1,384/Math.max(w,h));
  size(small,Math.round(w*k),Math.round(h*k));small.drawImage(src.canvas,0,0,small.canvas.width,small.canvas.height);
  const boxes=vehicles.detect(small.canvas).detections;
  const persons=boxes.filter(o=>o.categories[0].categoryName==='person');
  const unit=Math.max(w,h)/640;
  mask.clearRect(0,0,w,h);mask.filter='blur('+Math.max(1.2,2*unit)+'px)';
  function segment(input,x,y,cw,ch){
  let sum=0;
  const result=people.segment(input);
  try{
   const m=result.confidenceMasks[0],arr=m.getAsFloat32Array();size(alpha,m.width,m.height);
   const img=alpha.createImageData(m.width,m.height);
   for(let i=0;i<arr.length;i++){sum+=arr[i]/arr.length;img.data[4*i+3]=255*Math.max(0,Math.min(1,(arr[i]-.06)/.32))}
   alpha.putImageData(img,0,0)
  }finally{result.close()}
  for(const [dx,dy] of [[0,0],[-4,0],[4,0],[0,4],[0,-4]])mask.drawImage(alpha.canvas,x+dx*unit,y+dy*unit,cw,ch);
  return sum
  }
  segment(small.canvas,0,0,w,h);
  let extra=0;
  for(const obj of boxes){
   const b=obj.boundingBox;if(!b)continue;
   const x=b.originX/k,y=b.originY/k,bw=b.width/k,bh=b.height/k;
   if(obj.categories[0].categoryName==='person'){
    const side=1.16*Math.max(bw,bh),cx=x+bw/2,cy=y+bh/2;
    let coverage=0;
    if(extra++<3){
     size(crop,224,224);crop.clearRect(0,0,224,224);
     crop.drawImage(src.canvas,cx-side/2,cy-side/2,side,side,0,0,224,224);
     coverage=segment(crop.canvas,cx-side/2,cy-side/2,side,side)
    }
    if(coverage<.07){
     mask.beginPath();mask.roundRect(x-.1*bw,y-.06*bh,1.2*bw,1.12*bh,bw*.5);mask.fill()
    }
    mask.beginPath();mask.ellipse(cx,y+.14*bh,Math.max(6,bw*.39),Math.max(7,bh*.21),0,0,Math.PI*2);mask.fill();
    continue
   }
   mask.beginPath();mask.roundRect(x-.07*bw,y-.06*bh,bw*1.14,bh*1.18,unit*7);mask.fill()
  }
  mask.filter='none';soft.save();soft.clearRect(0,0,w,h);
  soft.fillStyle='#56716e';soft.fillRect(0,0,w,h);
  soft.filter='blur('+Math.max(9,16*unit)+'px)';
  if('filter' in target)soft.drawImage(src.canvas,0,0);soft.filter='none';
  soft.fillStyle='rgba(77,161,157,.19)';soft.fillRect(0,0,w,h);
  soft.globalCompositeOperation='destination-in';soft.drawImage(mask.canvas,0,0);soft.restore();
  target.drawImage(src.canvas,0,0);
  target.drawImage(soft.canvas,0,0);
  return boxes.length
 }
}
export function protect(video,onFail){
 const out=document.createElement('canvas');
 out.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#123033';
 video.style.visibility='hidden';video.after(out);
 const process=processor(out);
 let live=true,timer=0;
 function stop(){live=false;clearTimeout(timer);out.remove();out.width=0;video.style.removeProperty('visibility')}
 function fail(){if(live){out.width=0;onFail()}}
 filters().then(detector=>{
  function next(){
   if(!live)return;
   try{
    if(video.readyState>=2&&video.videoWidth&&!document.hidden)process(video,detector);
    timer=setTimeout(next,55)
   }catch{fail()}
  }
  next()
 },fail);
 return stop
}