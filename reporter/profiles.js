// Add a profile here. Assets are relative to /reporter/. Text pairs are [IT, EN].
// For new images, compile a MindAR file and list its views in compilation order.
// Use bundled:false for a standalone rigged GLB with its own Idle animation.
import {views} from './references.js?v=6';
const base={
 model:'./Field-Reporter-Android.glb?v=11',bundled:true,height:1.80,
 targets:'./targets.mind?v=6',views,
 glass:{color:0x79e8dc,width:.09,opacity:.14}
};
const key=new URLSearchParams(location.search).get('experience');
export const profiles={reporter:base};
if(key==='witness'){
 const res=await fetch(new URL('./witness.json',import.meta.url));
 if(!res.ok)throw Error('Missing WITNESS profile');
 profiles.witness={...base,...await res.json()}
}
export const profile=Object.hasOwn(profiles,key)?profiles[key]:profiles.reporter;
export const custom=!!profile.entries;
export const triggers=profile.views.filter(v=>!profile.triggerIds||profile.triggerIds.includes(v.id));
export function interview(t,action,p=profile){
 let seen=new Set(),idx=-1;
 const local=a=>t(...a),escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 const values=p.entries.slice(0,2).map(e=>e.value);
 const chart={values,max:Math.max(1,...values)};
 function navigate(id,current){
  if(id==='replay'){seen.clear();idx=-1;return 'meet'}
  if(id==='meet'||id==='data'){idx=-1;return id}
  if(id==='finish'&&seen.size===p.entries.length)return 'closing';
  if(/^(topic|bar)\d+$/.test(id)){
   const i=Number(id.match(/\d+/)[0]);
   if(p.entries[i]){idx=i;seen.add(i);return 'entry'+i}
  }
  return current
 }
 function view(s){
  const first=s==='meet',last=s==='closing',entry=p.entries[idx];
  const line=local(first?p.intro:last?p.closing:entry?entry.line:p.question);
  const items=first?action('data',t('Apri il frammento','Open fragment'),'cube','primary'):
   last?action('replay',t('Ricomincia','Replay')):p.entries.map((e,i)=>action('topic'+i,(seen.has(i)?'✓ ':'')+escape(local(e.label))+(e.value!=null?' · '+Number(e.value):''))).join('')+
   (seen.size===p.entries.length?action('finish',t('Concludi','Finish'),'','primary'):'');
  return {title:'<div class="over">'+escape(p.title)+' · '+escape(local(p.source))+'</div><h2>'+escape(p.actor)+'</h2>',
   txt:escape(line),items,before:'',after:'',over:'',speak:line}
 }
 function flags(s){
  const open=s==='data'||s.startsWith('entry');
  return {open,topic:open?idx:-1,visited:[...seen].reduce((a,i)=>a|(1<<i),0),data:open,chart,bar:idx<2?idx:-1,won:false,code:''}
 }
 return {navigate,view,flags}
}
