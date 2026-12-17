// The unmodified stream is used only for target matching. Show a separate,
// pixelated copy of the exact frame inspected by the on-device detector.
const base='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304';
const model='https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/int8/1/efficientdet_lite0.tflite';
const labels=['person','bicycle','motorcycle','car','bus','truck','train','skateboard'];
let engine;
async function load(){
 const {FilesetResolver,ObjectDetector}=await import(base+'/vision_bundle.mjs');
 const files=await FilesetResolver.forVisionTasks(base+'/wasm');
 return ObjectDetector.createFromOptions(files,{baseOptions:{modelAssetPath:model,delegate:'CPU'},runningMode:'IMAGE',scoreThreshold:.22,categoryAllowlist:labels});
}
export function protect(video,onFail){
 const out=document.createElement('canvas'),frame=document.createElement('canvas'),tiny=document.createElement('canvas');
 out.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#123033';
 video.style.visibility='hidden';video.after(out);
 const ctx=out.getContext('2d'),src=frame.getContext('2d',{alpha:false}),low=tiny.getContext('2d');
 let live=true,timer=0;
 function stop(){
  live=false;clearTimeout(timer);out.remove();frame.width=tiny.width=out.width=0;
  video.style.removeProperty('visibility')
 }
 function fail(){if(live){ctx.clearRect(0,0,out.width,out.height);onFail()}}
 (engine??=load()).then(detector=>{
  function next(){
   if(!live)return;
   try{
    if(video.readyState>=2&&video.videoWidth&&!document.hidden){
     const f=Math.min(1,640/Math.max(video.videoWidth,video.videoHeight));
     const w=Math.round(video.videoWidth*f),h=Math.round(video.videoHeight*f);
     if(frame.width!==w||frame.height!==h||tiny.width===300){
      out.width=frame.width=w;out.height=frame.height=h;
      tiny.width=Math.ceil(w/14);tiny.height=Math.ceil(h/14)
     }
     src.drawImage(video,0,0,w,h);
     const {detections}=detector.detect(frame);
     for(const detection of detections){
      const b=detection.boundingBox;
      if(!b)continue;
      const rider=detection.categories[0]?.categoryName==='bicycle'||detection.categories[0]?.categoryName==='motorcycle';
      const dx=b.width*.22+10,dy=b.height*.2+10,r=rider?b.height*1.6:0;
      src.fillStyle='#15393e';src.fillRect(b.originX-dx,b.originY-dy-r,b.width+2*dx,b.height+2*dy+r)
     }
     low.drawImage(frame,0,0,tiny.width,tiny.height);
     ctx.imageSmoothingEnabled=false;ctx.drawImage(tiny,0,0,w,h)
    }
    timer=setTimeout(next,85)
   }catch{fail()}
  }
  next()
 },()=>{engine=null;fail()});
 return stop
}