// The browser owns TTS. When it exposes word boundaries we can re-anchor
// the line there. Inside a word, timings and sound classes are estimates.
// Pose channels: jaw opening, lip rounding, upper-lip lift, tongue, lip seal, lower-lip tuck.
const shapes={
 rest:[0,0,0,0,0],seal:[0,0,0,0,1],A:[1,.04,.68,.13,0],
 E:[.54,-.48,.96,.35,0],I:[.25,-.67,.77,.45,0],
 O:[.67,.79,.48,.12,0],U:[.33,1,.28,.22,0],
 teeth:[.12,-.20,.69,.15,0,1],tip:[.25,-.21,.53,1,0],
 hiss:[.16,.19,.61,.52,0],soft:[.32,.08,.28,.14,0],th:[.185,-.15,.62,1,0],back:[.36,.1,.51,.36,0]
};
for(const shape of Object.values(shapes))if(shape.length===5)shape.push(0);
// An audio take with phoneme timings can drive the same rig as browser speech.
const phones={
 pau:'rest',hh:'soft',ax:'soft',er:'soft',ah:'A',ae:'A',ay:'A',aa:'A',aw:'A',eh:'E',ey:'E',
 ih:'I',iy:'I',ow:'O',ao:'O',oy:'O',uh:'U',uw:'U',sh:'hiss',ch:'hiss',zh:'hiss',jh:'hiss',th:'th',dh:'th',ng:'back'
};
function phoneme(c){
 if('bmp'.includes(c))return 'seal';
 if('fv'.includes(c))return 'teeth';
 if('lndtr'.includes(c))return 'tip';
 if('szjx'.includes(c))return 'hiss';
 if('aeiou'.includes(c))return c.toUpperCase();
 if(c==='y')return 'I';
 if(c==='w')return 'U';
 if(/[0-9]/.test(c))return 'E';
 if(/[a-z]/.test(c))return 'back';
 return 'rest'
}
const clamp=v=>Math.max(0,Math.min(1,v));
export function speechTrack(line,language='it',timings=null){
 const events=[],offsets=[];
 let length=0;
 if(timings?.length){
  // Time-coded phone onsets, in seconds. Use a short sustain on longer vowels.
  for(const [code,start,end] of timings){
   if(!(end>start))continue;
   const name=phones[code]||phoneme(code),pose=shapes[name];
   const half=(end-start)*500,mid=1000*start+half;
   const hold=Math.max(0,half-(name==='seal'?15:48));
   events.push({mid:mid-hold,pose});
   if(hold>0)events.push({mid:mid+hold,pose});
   length=end*1000
  }
 }else for(let i=0;i<line.length;i++){
  const ch=line[i].normalize('NFD')[0].toLowerCase();
  const next=(line[i+1]||'').toLowerCase(),prev=(line[i-1]||'').toLowerCase();
  let shape=phoneme(ch),span=0;
  if(language==='en'){
   const digraph={th:'th',sh:'hiss',ch:'hiss',ph:'teeth',ee:'I',oo:'U',ie:'I',ou:'O',ow:'O',ea:'I',ng:'back'};
   if(digraph[ch+next])shape=digraph[ch+next];
   if(digraph[prev+ch]){shape=digraph[prev+ch];span=36}
   if(ch==='e'&&i>1&&!/[a-z]/i.test(next)&&/[bdfgklmnprstv]/.test(prev)){shape='rest';span=15}
   if(ch==='a'&&!/[a-z]/i.test(next)&&!/[a-z]/.test(prev))shape='soft'
  }else{
   if(ch==='h'){shape=next?phoneme(next):'rest';span=10}
   if((ch==='c'||ch==='g')&&/[ie]/.test(next))shape='hiss';
   if(ch==='i'&&/[cg]/.test(prev)&&/[aeou]/.test(next)){shape=phoneme(next);span=18}
  }
  if(ch===prev&&/[a-z]/.test(ch)&&!span)span=43;
  span=span||(shape==='rest'?(/[.!?…]/.test(ch)?295:/[,;:]/.test(ch)?143:39):
   shape==='seal'?89:shape.length===1?101:shape==='teeth'?76:51);
  offsets.push(length);
  if(shape==='seal'){
   events.push({mid:length+span*.23,pose:shapes.seal},{mid:length+span*.78,pose:shapes.seal})
  }else events.push({mid:length+span*.5,pose:shapes[shape]});
  length+=span
 }
 events.unshift({mid:0,pose:shapes.rest});events.push({mid:length+46,pose:shapes.rest});
 let at=0,base=0,speed=1;
 function boundary(i,now){
  if(offsets[i]==null)return;
  if(now-at>155&&offsets[i]>base+80){
   const ratio=(offsets[i]-base)/(now-at);
   speed=speed*.62+Math.max(.66,Math.min(1.48,ratio))*.38
  }
  base=offsets[i];at=now
 }
 function sample(now){
  const t=(now-at)*speed+base;
  if(t<=0||t>=length+46)return shapes.rest;
  let lo=0,hi=events.length-1;
  while(hi-lo>1){const mid=(lo+hi)>>1;if(events[mid].mid<t)lo=mid;else hi=mid}
  const a=events[lo],b=events[hi];
  const f=clamp((t-a.mid)/(b.mid-a.mid)),s=f*f*(3-2*f);
  return a.pose.map((value,i)=>value+(b.pose[i]-value)*s)
 }
 return {boundary,sample,length,delay(ms){at+=ms},start(now){at=now;base=0;speed=1}}
}
export function faceControls(joints){
 const {Jaw:jaw,UpperLip:upper,LowerLip:lower,Tongue:tongue,TongueTip:tip}=joints;
 const top=upper.position.clone(),bottom=lower.position.clone(),root=tongue.position.clone();
 // Three points along the upper lip. Preserve the cupid's bow when the jaw drops.
 const wings=[-1,1].map(side=>{const bone=joints[side<0?'UpperLip.R':'UpperLip.L'];return bone?{side,bone,rest:bone.position.clone()}:null}).filter(Boolean);
 const tissue=[-1,1].map(side=>{
  const suffix=side<0?'.R':'.L',cheek=joints['Cheek'+suffix],brow=joints['Brow'+suffix];
  const corner=joints['Corner'+suffix],eye=joints['Gaze'+suffix];
  return cheek&&brow?{side,corner,eye,lip:corner?.position.clone(),iris:eye?.position.clone(),cheek,brow,cp:cheek.position.clone(),bp:brow.position.clone()}:null
 }).filter(Boolean);
 const lids=['.L','.R'].map((side,i)=>{
  const up=joints['LidUpper'+side],down=joints['LidLower'+side];
  return up&&down?{up,down,top:up.position.y,bottom:down.position.y,lag:i*.006}:null
 }).filter(Boolean);
 let padL=0,padR=0;
 let previousRead=0,previousLook=0;
 const current=shapes.rest.slice();
 return function set(dt,voice,reduce,expression={}){
  const desired=reduce||!voice?shapes.rest:voice;
  const k=reduce?1:1-Math.exp(-dt*(desired[4]>.3?65:35));
  for(let i=0;i<current.length;i++)current[i]+=((desired[i]||0)-current[i])*k;
  const [a,round,lift,lingual,seal,tuck]=current;
  const {beat=0,think=0,read=0,explain=0,time=0,take=null,speaking=0,look=0,glance=0,attention=0,turn=0}=reduce?{}:expression;
  // Eyes lead the deliberate turn towards the document or invitation.
  const anticipation=dt>0&&dt<.2?Math.min(.11/dt,6):0;
  const eyeRead=clamp(read+(read-previousRead)*anticipation);
  const eyeLook=clamp(look+(look-previousLook)*anticipation);
  previousRead=read;previousLook=look;
  const b=take?.body,c=take?.face;
  const accent=take?Math.max(-.15,Math.min(.11,b.emphasis*.5+c.emphasis*.35))*attention:0;
  // The target dialogue owns the lip seal, rounding and vowel. Recorded speech
  // modulates their intensity and asymmetry, never substitutes the source words.
  const gape=Math.max(0,a-.5*seal)*(1+accent),pucker=Math.max(0,round);
  jaw.rotation.x=.175*gape;
  upper.position.copy(top);lower.position.copy(bottom);
  const spread=Math.max(0,-round);
  // Head-relative portrait landmarks modulate the target vowels. Keep
  // closures independent of the words spoken in the capture.
  const live=take?take.weight*speaking:0;
  const wide=live*((c?.wide??.5)-.5)*(1-seal)*(1-pucker);
  const bow=live*((c?.bow??.5)-.5)*lift*(1-seal);
  upper.position.y+=.0026*bow+.0011*lift;
  upper.position.y+=.00495*lift+.00068*gape-.00065*seal;
  upper.position.z+=.0059*pucker+.0009*seal+.0005*lift;
  upper.rotation.x=-.096*lift+.071*seal-.083*pucker;
  upper.scale.x=1-.235*round+.058*wide;upper.scale.y=1+.088*pucker+.062*seal-.061*lift;
  for(const {side,bone,rest} of wings){
   bone.position.copy(rest);
   bone.position.x+=side*(.0047*spread-.0054*pucker+.002*wide-.0005*seal);
   bone.position.y+=(.0064+side*.00024)*lift+.0014*spread-.00048*seal+.00026*gape+.0017*bow;
   bone.position.z+=.00475*pucker+.00066*seal+.00048*lift;
   if(take){
    const key=side===1?'L':'R';
    bone.position.y+=(.0016*b['lift'+key]+.0011*c['lift'+key])*attention*(1-seal)*lift
   }
   bone.rotation.x=-.082*lift-.063*pucker+.052*seal;
   bone.rotation.z=side*(.043*spread-.045*pucker);
   bone.scale.x=1-.21*round+.055*wide;bone.scale.y=upper.scale.y
  }
  const smile=key=>take?take.weight*clamp(.78*b['sm'+key]+c['sm'+key]*.37+.082)*
   (.84+.16*speaking)*(1-.75*read)*(1-.88*think)*(1-.48*turn)*(1-.57*pucker):0;
  // Close in 93 ms, rest 33 ms and re-open over 166 ms.
  // Uneven intervals, one partial blink and a small delay between sides.
  for(const lid of lids){
   const t=(time-lid.lag)%23.7;
   let blink=0;
   for(const at of [1.71,5.08,8.48,8.87,13.64,18.16,21.4]){
    const x=t-at;
    if(x<0||x>.292)continue;
    const k=clamp(x<.093?x/.093:1-(x-.126)/.166);
    blink=k*k*(3-2*k)*(at===8.87?.73:1)
   }
   const key=lid.lag?'R':'L';
   if(take)blink=clamp(c['blink'+key]*1.12);
   const micro=take?clamp(.13*b['sq'+key]+.125*c['sq'+key]+.066*smile(key)):0;
   const squint=.156*read+.088*think+micro;
   const rim=live*((c?.['rim'+key]??.5)-.5);
   const close=reduce?0:blink+(1-blink)*clamp(squint+.09*smile(key)+.13*rim);
   lid.up.position.y=lid.top-.0103*close;
   lid.down.position.y=lid.bottom+.0032*close+.0024*rim*(1-blink)
  }
  for(const {side,corner,eye,lip,iris,cheek,brow,cp,bp} of tissue){
   const key=side===1?'L':'R',joy=smile(key);
   // The cheek pad follows the mouth with a softer attack and release.
   const pull=live*((c?.['pull'+key]??.5)-.5)*(1-seal);
   const target=.0032*live*((c?.['pad'+key]??.5)-.5)+.002*spread+.0014*lift+.002*joy-.001*gape;
   const last=side===1?padL:padR;
   const pad=reduce?0:last+(target-last)*(1-Math.exp(-dt*17));
   if(side===1)padL=pad;else padR=pad;
   if(corner){
    corner.position.copy(lip);
    corner.position.x+=side*(joy*.00445+spread*.00365-.00475*pucker+.003*wide);
    corner.position.y+=joy*.0075+.0045*pull-.0014*gape+.0007*spread-.00085*pucker-.00055*think;
    corner.position.z+=-.00145*joy+.00265*pucker
   }
   if(eye){
    eye.position.copy(iris);
    const x=take?(.0011*b.gx+.00105*c.gx)*attention:0;
    const y=take?(-.00115*b.gy-.0011*c.gy)*attention:0;
    const dx=Math.min(.0022,Math.max(-.0022,x+.0018*eyeLook-.0019*eyeRead+.0011*glance-.00053*think));
    eye.position.x+=dx;eye.position.y+=Math.min(.0011,Math.max(-.00125,y-.00125*eyeRead+.0006*think));
    eye.position.z-=side*.18*dx
   }
   cheek.position.copy(cp);
   cheek.position.y+=pad+.0032*joy+.00135*lift+.00135*spread+.0007*explain-.00031*gape;
   cheek.position.x+=side*(.0011*spread-.00085*pucker);
   cheek.position.z+=.62*pad+.00145*joy+.00095*pucker+.00055*lift;
   brow.position.copy(bp);
   const tension=take?attention*(b['br'+key]+.72*c['br'+key]):0;
   brow.position.y+=Math.max(-.0028,Math.min(.0041,.005*tension))+.00077*beat+.00173*explain-(.0017+side*.00135)*think-.0012*read;
   brow.rotation.z=side*(-.034*tension+.017*beat-.035*think-.021*read)
  }
  lower.position.y+=.00048*seal+.0023*pucker-.0014*gape*(1-tuck)+.00145*tuck;
  lower.position.z+=.0072*pucker+.0007*seal-.0051*tuck;
  lower.rotation.x=.21*tuck;
  lower.scale.x=1-.23*round+.055*wide;
  tongue.position.copy(root);tongue.position.y+=.0019*lingual;
  tongue.position.z+=.002*lingual-.001*pucker;
  tip.rotation.x=-.37*lingual
 }
}
