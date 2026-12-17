// Evaluation only. NVIDIA SegFormer-B0 ADE20K, converted by Xenova.
// https://github.com/NVlabs/SegFormer/blob/master/LICENSE
const cdn='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.21.0/dist/';
const path='https://huggingface.co/Xenova/segformer-b0-finetuned-ade-512-512/resolve/main/onnx/model_quantized.onnx';
let ort,session;
async function init(){
 ort=await import(cdn+'ort.wasm.min.mjs');
 ort.env.wasm.numThreads=1;ort.env.wasm.wasmPaths=cdn;
 const response=await fetch(path,{credentials:'omit'});
 if(!response.ok)throw Error('weights');
 const bytes=await response.arrayBuffer();
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 if(digest!=='9a98d6daf3d926869ab8cc4c2ed7374a2bc23b889bb7ca3b0915d15e3c4756bb')throw Error('checksum');
 session=await ort.InferenceSession.create(bytes,{executionProviders:['wasm']});
 postMessage({ready:true})
}
onmessage=async({data:{rgba,n}})=>{
 try{
 const start=performance.now(),size=n*n,input=new Float32Array(size*3);
 for(let i=0;i<size;i++){
  input[i]=(rgba[4*i]/255-.485)/.229;
  input[i+size]=(rgba[4*i+1]/255-.456)/.224;
  input[i+2*size]=(rgba[4*i+2]/255-.406)/.225
 }
 const x=new ort.Tensor('float32',input,[1,3,n,n]);
 const result=await session.run({[session.inputNames[0]]:x});
 const y=result[session.outputNames[0]],[,classes,h,w]=y.dims,a=y.data,len=h*w;
 const ids=new Uint8Array(len),margin=new Uint8Array(len);
 for(let i=0;i<len;i++){
  let first=-Infinity,second=-Infinity;
  for(let k=0;k<classes;k++){
   const v=a[k*len+i];
   if(v>first){second=first;first=v;ids[i]=k}else if(v>second)second=v
  }
  margin[i]=Math.min(255,Math.round((first-second)*32))
 }
 x.dispose();y.dispose();
 postMessage({ids,margin,w,h,ms:Math.round(performance.now()-start)},[ids.buffer,margin.buffer])
 }catch(e){postMessage({error:String(e)})}
};
init().catch(e=>postMessage({error:String(e)}))
