import {dossiers,festival,issue,constituencies} from './dispatches.js?v=5';
import {roll2023,roll2027,delta,growth,sources,topics} from './election.js?v=5';

const link=([url,label])=>'<a href="'+url+'" target="_blank" rel="noopener noreferrer">'+label+'</a>';
const small=(id,label)=>'<button class="minor" data-go="'+id+'">'+label+'</button>';
const input=(id,label,active)=>'<button data-go="'+id+'" aria-pressed="'+active+'">'+label+'</button>';
const timestamp=t=>'<time datetime="'+issue+'">'+t('16 dic 2026','16 Dec 2026')+'</time>';
export function totalFor(line,mask){
 return line.samples.reduce((sum,row,i)=>sum+((1<<i)&mask?row[2]||0:0),line.widget==='majority'?100:0)
}
export function newsroom(t,fmt,svg,action,wire){
 const countries=Object.keys(dossiers(t));
 let code='',topic=0,entry=0,bar=-1,hint='',saved=false,won=false,justClosed=false,ledger={},resume='meet';
 function current(){return ledger[code]??={checked:0,opened:0,read:new Set(),masks:[0,0,0]}}
 const count=mask=>(mask&1)+((mask>>1)&1)+((mask>>2)&1);
 function choose(id,screen){
  const files=dossiers(t);
  if(id.startsWith('country-')&&countries.includes(id.slice(8))){
   code=id.slice(8);id='data';topic=0;entry=0
  }
  if(id==='meet'||id==='home')code='';
  if(id==='replay'){
   ledger={};saved=won=false;code='';topic=entry=0;id='meet'
  }
  if(id==='notebook')resume=screen;
  if(id==='resume')id=resume;
  if(id==='data'&&!code)id='meet';
  const file=files[code],state=code?current():null;
  hint='';bar=-1;justClosed=false;
  if(!file&&/^(topic|bar|entry|answer|sample|end|lead|archive|fact)/.test(id))return 'meet';
  if(/^bar[01]$/.test(id)){bar=+id.at(-1);id='data'}
  if(/^topic[012]$/.test(id)){
   topic=+id.at(-1);state.opened|=1<<topic;entry=0;id='lead'
  }else if(/^sample[0-9]+$/.test(id)){
   const index=+id.slice(6),line=file.lines[topic];
   if(index>=line.samples.length)return screen;
   const bit=1<<index;
   state.masks[topic]=['sample','inspect'].includes(line.widget)?bit:state.masks[topic]^bit;
   id='lead'
  }else if(/^answer[012]$/.test(id)){
   const line=file.lines[topic];
   if(+id.at(-1)===line.answer){
    const was=state.checked;
    state.checked|=1<<topic;
    justClosed=state.checked===7&&was!==7;
    id=justClosed?'end':'reply'
   }else{hint='retry';id='lead'}
  }
  if(id==='end'&&state?.opened!==7)id='data';
  if(id==='archive'){entry=0;id='fact'}
  if(/^entry[0-7]$/.test(id)){entry=+id.at(-1);id='fact'}
  if(id==='fact'&&code==='ng')state.read.add(topic*8+entry);
  if(['group','number'].includes(id)){hint=id;id='quiz'}
  if(id==='won')won=true;
  if(id==='save'){saved=true;id='book'}
  if(id==='meet')resume='meet';
  return id
 }
 function view(screen){
  const files=dossiers(t),file=files[code],state=code?current():null;
  const line=file?.lines[topic];
  let over='',txt='',after='',items='',before='',title='',speak='';
  const get=(s)=>t(...s);
  const countriesLink=()=>small('meet',t('Cambia elezione','Switch election'));
  const fragment=()=>small('data',t('Torna al frammento','Back to fragment'));
  const bookLink=()=>small('notebook',t('Taccuino','Notebook')+' · '+notes);
  const notes=countries.reduce((sum,c)=>sum+count(ledger[c]?.checked||0),saved?1:0);
  const refs=a=>'<div class="cite">'+t('Fonti','Sources')+' · '+a.map(link).join(' · ')+'</div>';
  const list=a=>Array.from(new Map(a.map(r=>[r[0],r])).values());
  const links=(...elems)=>'<nav class="miniNav">'+elems.join('')+'</nav>';
  const stamp=()=>'<div class="stamp">'+t('Documenti verificati al ','Documents checked on ')+timestamp(t)+' · '+t('Calendari e regole, senza risultati in diretta.','Schedules and rules. No live results.')+'</div>';
  const briefing=()=>'<details class="refs"><summary>'+t('Fonti e data di verifica','Sources and verification date')+'</summary>'+stamp()+
    list([[festival,'International Journalism Festival · Perugia'],...(file?[file]:Object.values(files)).flatMap(c=>c.lines.flatMap(l=>l.refs))]).map(link).join('')+
    (code==='ng'?sources.map(([url,it,en])=>link([url,t(it,en)])).join('')+'<p class="note">'+fmt(roll2027)+' − '+fmt(roll2023)+' = '+fmt(delta)+'<br>'+fmt(delta)+' ÷ '+fmt(roll2023)+' × 100 ≈ '+fmt(growth)+'%</p>':'')+'</details>';
  const progress=()=>'<div class="count"><span>'+t('Righe aperte','Rows opened')+' <b>'+count(state.opened)+'/3</b></span><span>'+t('Verifiche','Checks')+' <b>'+count(state.checked)+'/3</b></span></div>';
  const finish=()=>state.opened===7?action('end',t('Concludi l’incontro','End encounter'),'tick','primary'):'';
  const archive=()=>code==='ng'?small('archive',t('Schede Nigeria','Nigeria files')+' · '+state.read.size+'/24'):'';
  const visibleNote=(n)=>'<div class="little">'+n+'</div>';
  const sectionName=()=>file.country+' / '+file.date+' 2027';
  const countryMenu=()=>wire?wire.countryMenu(files,c=>count(ledger[c]?.checked||0)):'<div class="countries">'+countries.map(c=>{
    const f=files[c],n=count(ledger[c]?.checked||0);
    return '<button data-go="country-'+c+'"><span class="day">'+f.date+'</span><span><b>'+f.country+'</b><small>'+f.election+'</small></span><span class="meter" aria-label="'+n+'/3">'+[0,1,2].map(i=>'<i class="'+(i<n?'done':'')+'"></i>').join('')+'</span></button>'
  }).join('')+'</div>';
  function evidence(){
   const mask=state.masks[topic],sum=totalFor(line,mask),example=['majority','sample'].includes(line.widget);
   const one=['inspect','sample'].includes(line.widget);
   let heading=example?t('Esempio inventato','Fictional example'):t('Controlla i dati','Check the data');
   let body='<div class="proof"><div class="micro">'+heading+'</div><div class="values '+(line.samples.length===4?'four':'')+'">'+
    line.samples.map(([label,_,value],i)=>input('sample'+i,label+(value!==undefined?'<b>'+(line.widget==='delta'&&value>0?'+':'')+fmt(value)+'</b>':''),!!(mask&(1<<i)))).join('')+'</div>';
   const active=line.samples.filter((r,i)=>mask&(1<<i));
   if(one)body+='<div class="finding">'+(active[0]?.[1]||t('Tocca una voce per sentire il reporter.','Tap a label to hear the reporter.'))+'</div>';
   else {
    let metric=t('Totale','Total')+'  '+fmt(sum);
    if(line.widget==='ages'){
     metric=t('Somma','Sum')+'  '+fmt(sum)+(mask===15?'  ·  '+t('Scarto','Gap')+' +'+fmt(sum-roll2027):'  ·  '+active.length+'/4');
    }else if(line.widget==='majority'){
     metric=t('Restano ','Remaining ')+fmt(sum)+'  ·  '+t('Metà ','Half ')+fmt(sum/2);
    }else if(line.widget==='delta')metric=t('Variazione netta ','Net change ')+(sum>0?'+':'')+sum;
    body+='<div class="result">'+metric+'</div>';
    if(active.length&&line.widget!=='ages')body+='<div class="finding">'+active.map(r=>r[1]).join(' ')+'</div>';
    if(line.widget==='seats')body+='<details><summary>'+t('Tutti i 13 collegi','All 13 constituencies')+'</summary><div class="seatlist">'+constituencies.map(([district,n])=>'<div>'+district+' <b>'+n+'</b></div>').join('')+'</div></details>';
   }
   return body+'</div>'
  }
  if(screen==='meet'){
   over=t('Perugia / 14–17 aprile 2027','Perugia / 14–17 April 2027');
   txt=t('Ho quattro storie da controllare prima di mandarle in redazione. Da quale elezione partiamo?','I have four stories to check before I file. Which election should we start with?');
   before=countryMenu()+(wire?wire.status()+wire.demo():'');
   after=(notes?links(bookLink()):'')+briefing()
  }else if(screen==='data'){
   over=sectionName();
   const graph=file.graph;
   txt=bar<0?file.pitch:graph.speech[bar];
   before=(wire?wire.brief(code):'')+'<div class="slots">'+file.lines.map((l,i)=>'<button data-go="topic'+i+'"><b>0'+(i+1)+'</b>'+l.name+((state.checked>>i)&1?svg('tick'):(state.opened>>i)&1?'<i></i>':'')+'</button>').join('')+'</div>'+progress()+
    '<div class="chart"><div class="micro">'+graph.unit+'</div><div class="rolls">'+graph.labels.map((label,i)=>input('bar'+i,label+'<strong>'+fmt(graph.values[i])+'</strong><i style="width:'+100*graph.values[i]/graph.max+'%"></i>',bar===i)).join('')+'</div></div>';
   if(code==='ng')before+='<div class="count"><span>'+t('Variazione netta','Net change')+' <b>+'+fmt(delta)+' (+'+fmt(growth)+'%)</b></span>'+state.read.size+'/24 '+t('schede','files')+'</div>';
   items=finish();
   after=links(countriesLink(),code==='ng'?small('quiz',t('Scegli il titolo','Pick a headline')):'',bookLink())+
     (code==='ng'?'<div class="indexNav">'+topics.map((r,i)=>small('files'+i,get(r.title))).join('')+'</div>':'')+briefing()
  }else if(screen==='lead'){
   title='<div class="over">'+file.country+' · 0'+(topic+1)+' / 03</div><h2 class="factTitle">'+line.name+'</h2>';
   txt=line.prompt;
   before=evidence()+'<h3 class="question">'+line.question+'</h3>';
   if(hint)before+='<p class="hint">'+line.hint+'</p>';
   items=line.options.map((s,i)=>action('answer'+i,'<span>'+String.fromCharCode(65+i)+'</span>'+s,'','pick')).join('');
   after=links(fragment(),archive(),countriesLink())+refs(line.refs)+(state.opened===7?finish():'');
   const mask=state.masks[topic];
   speak=hint?line.hint:mask?line.samples.filter((r,i)=>mask&(1<<i)).map(r=>r[2]===undefined?r[1]:line.widget==='ages'?r[0]+' '+fmt(r[2]):r[1]).join(' '):txt+' '+line.question;
   if(!hint&&line.widget==='ages'&&mask===15)speak=t('Il totale è 101.649.354. Lo scarto è 970.030. Che cosa possiamo scrivere?','The sum is 101,649,354. The gap is 970,030. What can we report?');
  }else if(screen==='reply'){
   over=file.country+' / '+t('Verifica salvata','Check saved');
   txt=line.report;
   before=refs(line.refs)+progress();
   const next=file.lines.findIndex((l,i)=>!(state.checked&(1<<i)));
   items=next<0?finish():action('topic'+next,file.lines[next].name,'talk','primary');
   after=links(fragment(),archive(),bookLink(),countriesLink());
  }else if(screen==='fact'){
   const data=topics[topic].entries,row=data[entry];
   title='<div class="over">Nigeria / '+get(topics[topic].title)+'</div><h2 class="factTitle">'+get(row[0])+'</h2>';
   txt=get(row[2]);
   before=refs(row.slice(3))+'<div class="factgrid">'+data.map((r,i)=>input('entry'+i,'<span>'+get(r[1])+(state.read.has(topic*8+i)?' ✓':'')+'</span>'+get(r[0]),entry===i)).join('')+'</div>'+
    '<div class="count">'+t('Schede lette','Files read')+' '+state.read.size+'/24</div>';
   items=action('topic'+topic,line.name,'talk','primary');
   after=links(fragment(),...topics.map((r,i)=>i===topic?'':small('files'+i,get(r.title))))+briefing()
  }else if(screen==='method'){
   over=t('Abuja / 15 dicembre 2026','Abuja / 15 December 2026');
   txt=t('L’INEC ha presentato alle forze politiche il registro degli elettori per il 2027. Con questo documento possiamo contare le persone iscritte. Quale fonte useresti per l’affluenza?','INEC presented the 2027 register to political parties. This document tells us how many people registered. What source would you need for turnout?');
   before=refs([[sources[1][0],'Radio Nigeria'],ngChannel()]);
   items=action('quiz',t('Scegli il titolo','Choose a headline'),'talk','primary');after=links(fragment(),countriesLink())
  }else if(screen==='quiz'){
   over=t('Nigeria / Archivio del 15 dicembre 2026','Nigeria / Archive for 15 December 2026');
   txt=t('Torniamo al giorno della pubblicazione del registro. Ci sono '+fmt(roll2027)+' persone in elenco. Che titolo puoi scrivere quel giorno?','Go back to the day the roll was published. There are '+fmt(roll2027)+' names. Which headline could you write that day?');
   if(hint){speak=hint==='group'?t('Un registro precedente al voto non misura l’affluenza.','A pre-election roll cannot measure turnout.'):t('Il totale include anche chi era già iscritto.','The total includes previously registered voters.');before='<p class="hint">'+speak+'</p>'}
   items=['group','won','number'].map((k,i)=>action(k,'<span>'+String.fromCharCode(i+65)+'</span>'+[t('Oltre 100 milioni alle urne','Over 100 million turn out'),t('Oltre 100 milioni di iscritti nelle liste','Over 100 million on the voter roll'),t('Oltre 100 milioni di nuovi iscritti','Over 100 million new registrations')][i],'','pick')).join('');
   after=links(small('method',t('Da dove arriva il dato?','Where did it come from?')),fragment())
  }else if(screen==='won'||screen==='book'){
   over=screen==='won'?t('Nigeria / Titolo verificato','Nigeria / Headline verified'):t('Nigeria / Titolo salvato','Nigeria / Headline saved');
   txt=t('«Oltre cento milioni di iscritti nelle liste elettorali della Nigeria». L’affluenza si verifica sui dati del voto.','“Nigeria’s voter roll tops one hundred million.” We need voting records to verify turnout.');
   before=visibleNote(fmt(roll2027)+' · INEC · 15.12.2026')+refs([ngChannel()]);
   items=screen==='won'?action('save',t('Salva nel taccuino','Save to notebook'),'tick','primary'):action('notebook',t('Apri il taccuino','Open notebook'),'card','primary');
   after=links(fragment(),countriesLink())
  }else if(screen==='notebook'){
   title='<div class="over">CCIJ / IJF 2027</div><h2>'+t('Taccuino','Notebook')+'</h2>';
   txt=notes?t('Ecco le verifiche di questo incontro. Per rileggere una fonte, tocca il suo nome.','Here are the checks from this encounter. Tap a source to read it.'):t('Quando rispondi a una domanda, salvo qui la verifica con la sua fonte.','Once you solve a question I’ll save the finding and its source here.');
   before=(saved?visibleNote('<b>Nigeria · '+fmt(roll2027)+'</b> '+t('iscritti per il 2027','registered for 2027')+' · '+link(ngChannel())):'')+
    countries.map(c=>files[c].lines.map((l,i)=>ledger[c]?.checked&(1<<i)?visibleNote('<b>'+files[c].country+' · '+l.name+'</b><p>'+l.report+'</p>'+refs(l.refs)):'').join('')).join('');
   items=action('resume',t('Riprendi','Resume'),'talk','primary');after=links(countriesLink())
  }else if(screen==='end'){
   over=t('Corso Matteotti / Ritrovo CCIJ','Corso Matteotti / CCIJ meeting point');
   txt=t('Vuoi giocare ancora un po’ con i Data Fragments e scoprire cosa può andare storto durante le elezioni? La Game Room è da quella parte. Ti aspetto dentro The Data Vault Canyon, in Fortnite!','Want to play with more Data Fragments and see what can go wrong during elections? The Game Room is that way. Meet me inside The Data Vault Canyon in Fortnite!');
   if(justClosed)before=visibleNote('<b>'+file.country+' · 3/3</b> '+line.report+' '+refs(line.refs));
   before+='<p class="note">'+t('Direzione simulata. La sala è ancora da assegnare.','Simulated direction. The room has yet to be assigned.')+'</p>';
   items=action('meet',t('Segui un’altra elezione','Investigate another election'),'talk','primary')+action('point',t('Ripeti il gesto','Replay the gesture'),'retry');
   after=links(bookLink(),small('map',t('Mappa del percorso','Game Track map')),small('replay',t('Ricomincia da zero','Start over')));
   speak=txt;
  }
  function ngChannel(){return [sources[2][0],'Channels TV']}
  return {over,txt,after,items,before,title,speak:speak||txt}
 }
 function navigate(id,screen){
  if(/^files[012]$/.test(id)&&code==='ng'){
   topic=+id.at(-1);current().opened|=1<<topic;id='archive'
  }
  return choose(id,screen)
 }
 function flags(screen){
  const file=dossiers(t)[code],s=code?current():null;
  const open=!!file&&['data','lead','fact','reply'].includes(screen);
  return {open,topic:open&&screen!=='data'?topic:-1,visited:s?.checked||0,
   data:screen==='data'&&!!file,chart:file?.graph,bar,won:won||!!s?.checked,code}
 }
 return {navigate,view,flags}
}
