// Updates are time limited. Never turn a fetch time into a publication time.
export const WINDOW=3*3600000, KEEP=7*86400000;
export const effects={
 fog:['Malfeasance','Malfeasance','Irregolarità segnalate','Reported irregularities'],
 bots:['The Bots Ridge','The Bots Ridge','Disinformazione','Disinformation'],
 echo:['The Echo Tower','The Echo Tower','Affluenza e scrutinio','Turnout and counting'],
 fragment:['Data Fragments','Data Fragments','Novità sul voto','Election news']
};
// First ordinary poll per dossier. With no news use the original editorial order.
const codes=['gm','fi','fr','ng'];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function valid(a,now){
 return a&&codes.includes(a.country)&&Object.hasOwn(effects,a.kind)&&Number.isFinite(a.time)&&a.time<=now&&now-a.time<KEEP&&
  typeof a.publisher==='string'&&a.publisher.length>0&&typeof a.title==='string'&&a.title.length>0&&typeof a.url==='string'&&/^https:\/\/[^/?#\s]+\/\S+$/i.test(a.url)
}
export function rank(items,now){
 const rows=codes.map(code=>{
  const all=items.filter(a=>valid(a,now)&&a.country===code).sort((a,b)=>b.time-a.time);
  const recent=all.filter(a=>now-a.time<WINDOW);
  return {code,all,top:all[0],recent,signal:recent.find(a=>a.kind==='fog')||recent[0]}
 }).sort((a,b)=>(b.top?.time||0)-(a.top?.time||0));
 const alerts=rows.flatMap(r=>r.recent).sort((a,b)=>b.time-a.time);
 return {rows,alerts,main:alerts.find(a=>a.kind==='fog')||alerts[0]}
}
export function merge(previous,data,now){
 const seen=new Set(),out=[];
 // Retain a missed publisher's last response during an outage, including its original date.
 // Successful pulls replace that publisher's items (including withdrawn reports).
 for(const item of [...data.stories,...previous.filter(a=>data.missed.includes(a.publisher))]){
  if(valid(item,now)&&!seen.has(item.url)){seen.add(item.url);out.push(item)}
 }
 return out
}
export function newsWire(t,getFiles,onChange){
 let items=[],report=null,failed=false,active=false,timer=null,job=null,drift=0,preview='',demoUntil=0,sequence=0,nextPoll=0;
 const now=()=>Date.now()+drift;
 const label=k=>t(effects[k][0],effects[k][1]),subject=k=>t(effects[k][2],effects[k][3]);
 const lang=()=>t('it-IT','en-GB');
 const clock=(ts,day=false)=>new Intl.DateTimeFormat(lang(),{timeZone:'Europe/Rome',hour:'2-digit',minute:'2-digit',hourCycle:'h23',...(day?{day:'numeric',month:'short'}:{})}).format(ts);
 function age(ts){
  const n=Math.floor((now()-ts)/60000);
  if(n<1)return t('ora','now');
  if(n<60)return n+t(' min fa',' min ago');
  if(n<180)return Math.floor(n/60)+' h '+(n%60?String(n%60).padStart(2,'0')+' min ':'')+t('fa','ago');
  return clock(ts,true)
 }
 const state=()=>rank(items,now());
 function scene(screen,code){
  if(!active||!['meet','data','lead','fact','reply','method','quiz','book','won'].includes(screen))return null;
  if(screen==='meet'&&preview&&demoUntil>now())return {kind:preview,code:'',label:t('Prova','Preview')+' · '+label(preview)};
  const data=state(),item=screen==='meet'?data.main:data.rows.find(r=>r.code===code)?.signal;
  if(!item)return null;
  return {kind:item.kind,code:item.country,label:getFiles()[item.country].country+' · '+label(item.kind)+' · '+age(item.time)}
 }
 const wrap=(slot,body)=>'<div data-wire="'+slot+'">'+body+'</div>';
 function countryMenu(files,countFor){
  const {rows,alerts}=state();
  const head='<div class="wireTitle"><span>'+t('Elezioni','Elections')+' 2027</span><span>'+(alerts.length?t('Ultime 3 ore','Last 3 hours')+' · '+alerts.length:rows[0].top?t('Ultime notizie','Latest news'):t('4 paesi','4 countries'))+'</span></div>';
  return wrap('list',head+'<div class="countries">'+rows.map(({code:c,top,signal,recent})=>{
   const f=files[c],n=countFor(c);
   const pin=signal?'<span class="breaking"><i></i>'+esc(subject(signal.kind))+' · '+esc(age(signal.time))+'</span>':'';
   const lead=signal||top;
   const headline=lead?'<span class="wireLine">'+esc(lead.title)+'</span><span class="byline">'+esc(lead.publisher)+' · '+esc(age(lead.time))+(recent.length>1?' · +'+(recent.length-1):'')+'</span>':'';
   return '<button data-go="country-'+c+'"'+(signal?' class="fresh" data-effect="'+signal.kind+'"':'')+'><span class="day">'+f.date+'</span><span class="elect"><b>'+f.country+'</b><small>'+f.election+'</small></span><span class="meter" aria-label="'+n+'/3">'+[0,1,2].map(i=>'<i class="'+(i<n?'done':'')+'"></i>').join('')+'</span>'+pin+headline+'</button>'
  }).join('')+'</div>')
 }
 function story(a){
  const hot=now()-a.time<WINDOW;
  return '<article class="wireStory" data-effect="'+a.kind+'"><div class="newsType">'+(hot?'<i></i>':'')+esc(subject(a.kind))+' · '+esc(age(a.time))+'</div>'+
    '<a href="'+esc(a.url)+'" target="_blank" rel="noopener noreferrer">'+esc(a.title)+'</a><div class="byline">'+esc(a.publisher)+' · <time datetime="'+new Date(a.time).toISOString()+'">'+esc(clock(a.time,true))+'</time> · '+t('ora di Roma','Rome time')+'</div></article>'
 }
 function brief(c){
  const {all,signal}=state().rows.find(r=>r.code===c);
  if(!all.length)return wrap('news','');
  const lead=signal||all[0],rest=all.filter(a=>a!==lead);
  return wrap('news','<section class="brief"><div class="wireTitle">'+t('Dalla stampa','In the press')+' · '+getFiles()[c].country+'</div>'+story(lead)+
    (rest.length?'<details data-fold="more"><summary>'+t('Altre notizie','More reports')+' · '+rest.length+'</summary>'+rest.map(story).join('')+'</details>':'')+
    '<p>'+t('Titoli originali classificati automaticamente. Apri la fonte per verificare la segnalazione.','Original headlines sorted automatically. Open the source to check the report.')+'</p></section>')
 }
 function status(){
  const issue=failed||!report?.ok.length;
  const stamp=!failed&&report?.checkedAt?' · '+clock(report.checkedAt):'';
  const info=!report&&!failed?t('Controllo le fonti…','Checking sources…'):issue?t('Fonti non raggiungibili','Sources unavailable'):report.missed.length?t('Fonti disponibili','Feeds online')+' '+report.ok.length+'/'+(report.ok.length+report.missed.length):t('Fonti controllate','Sources checked');
  return wrap('status','<div class="feedStatus"><span>'+esc(info+stamp)+'</span><button type="button" class="minor" data-wirecmd="refresh">'+t('Aggiorna','Refresh')+'</button></div>'+
   '<details class="newsInfo" data-fold="sources"><summary>'+t('Come arrivano le notizie','How updates work')+'</summary><p>'+
    t('Ogni minuto cerco nei titoli delle testate. In alto trovi il paese con la notizia più recente degli ultimi sette giorni. Il segnale dura tre ore dalla pubblicazione. Gli orari sono quelli di Roma.',
      'Every minute I check publisher headlines. Countries with reports in the last seven days appear newest first. Signals last three hours from publication. Times are shown for Rome.')+'</p><p>'+
    t('La nebbia verde segnala un titolo su possibili irregolarità. Le categorie sono automatiche. Una segnalazione va verificata alla fonte.',
      'Green fog marks a headline about possible irregularities. Topics are assigned automatically. Check each report at its source.')+'</p>'+
    (report?.ok.length?'<p>'+t('Ultimo controllo riuscito per ','Last successful check for ')+esc(report.ok.join(', '))+'.</p>':'')+
    (report?.missed.length?'<p>'+t('Senza risposta da ','Unavailable feeds include ')+esc(report.missed.join(', '))+'.</p>':'')+
    (issue||report?.missed.length?'<p>'+t('Per le fonti non disponibili restano visibili gli ultimi titoli ricevuti, con la loro data originale.','For unavailable sources, the last headlines retain their original publication dates.')+'</p>':'')+'</details>')
 }
 function demo(){
  const running=preview&&demoUntil>now();
  return '<details class="newsInfo" data-fold="preview"><summary>'+t('Prova gli effetti del Canyon','Preview Canyon effects')+'</summary>'+
    '<p>'+t('Scegli un effetto per vederlo per 15 secondi. La prova non cambia la lista.','Pick a 15-second effect. The preview leaves the coverage unchanged.')+'</p>'+
    '<div class="demoControls">'+Object.keys(effects).map(key=>'<button data-effect="'+key+'" data-wirecmd="'+key+'" aria-pressed="'+!!(running&&key===preview)+'"><i></i>'+label(key)+'</button>').join('')+'</div></details>'
 }
 function schedule(){
  clearTimeout(timer);
  if(!active||document.hidden)return;
  const ts=now(),bounds=items.flatMap(a=>[a.time+WINDOW,a.time+KEEP,a.time+(Math.floor((ts-a.time)/60000)+1)*60000]);
  if(preview)bounds.push(demoUntil);
  const next=nextPoll||ts+60000;
  const wait=Math.max(50,Math.min(next,...bounds.filter(n=>n>ts))-ts+12);
  timer=setTimeout(()=>{if(preview&&demoUntil<=now())preview='';
   onChange();
   if(now()>=next)pull();else schedule()
  },wait);
  timer.unref?.()
 }
 async function pull(){
  if(!active||document.hidden||job)return;
  const token=++sequence,ctrl=job=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),12500);
  try{
   const res=await fetch('/api/elections',{signal:ctrl.signal,cache:'no-store'});
   if(!res.ok)throw Error('offline');
   const data=await res.json();
   if(token!==sequence||!active)return;
   if(!Number.isFinite(data.serverNow)||!Number.isFinite(data.checkedAt)||!Array.isArray(data.stories)||!Array.isArray(data.missed)||!Array.isArray(data.ok))throw Error('no data');
   drift=data.serverNow-Date.now();
   items=merge(items,data,now());report=data;failed=false
  }catch{if(token===sequence)failed=true}
  finally{
   clearTimeout(timeout);
   if(token===sequence){
    job=null;
    // UI timers can expire between polls. Keep a fixed retry deadline even offline.
    nextPoll=failed?now()+60000:Math.max(now()+15000,report.checkedAt+60000);
    onChange();schedule()
   }
  }
 }
 function watch(on,screen){
  if(screen!=='meet')preview='';
  if(active===on)return;
  active=on;
  if(!active){sequence++;job?.abort();job=null;clearTimeout(timer);return}
  pull()
 }
 function command(id){
  if(id==='refresh'){pull();return}
  if(!Object.hasOwn(effects,id))return;
  preview=preview===id&&demoUntil>now()?'':id;demoUntil=now()+15000;onChange();schedule()
 }
 return {watch,command,countryMenu,brief,scene,status,demo,resume(){if(active){onChange();pull()}}}
}
