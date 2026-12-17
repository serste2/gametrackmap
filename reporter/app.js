import {newsWire} from './coverage.js?v=9';
import {dossiers} from './dispatches.js?v=5';
import {speechTrack} from './voice.js?v=11';
import {profile,custom,triggers as views,interview} from './profiles.js?v=15';
import {buildScene} from './stage.js?v=23';
import {newsroom} from './desk.js?v=19';
import {roll2027} from './election.js?v=5';
const testB0=new URLSearchParams(location.search).get('semantic')==='1';
const lab=new URLSearchParams(location.search).get('room')==='1';
const $=s=>document.getElementById(s);
const svg=k=>'<svg aria-hidden="true"><use href="#'+k+'"/></svg>';
let lang=new URL(location.href).searchParams.get('lang')==='en'?'en':'it',screen='home',state='',captions=true,spoken='',voiceId=0,toastId;
let app,roomState='',range=0,showSheet=false;

let firstOffer=true,lastPhase='',aligning=false;
let selected=0;
const playing=()=>!!app?.matched&&!['home','scan','prepare','error'].includes(screen);
const viewName=v=>v[lang];
function thumbnails(){
 return '<div class="thumbnails">'+views.map((v,i)=>'<button data-go="reference'+i+'" aria-label="'+text('Ingrandisci','Enlarge')+' · '+viewName(v)+'"><img alt="" src="'+v.file+'"><span>'+viewName(v)+'</span></button>').join('')+'</div>'
}
const text=(it,en)=>lang==='en'?en:it;
const copy={
 furniture:['Possibile mobile. Inquadra il pavimento accanto.','Possible furniture. Aim at the floor beside it.'],
 survey:['Da fermo, inquadra lentamente i lati, i mobili e il pavimento. Poi tocca un punto libero.','Stand still. Slowly scan both sides, furniture and the floor. Tap a clear spot.'],
 limitedRoom:['Solo piano rilevato. Inquadra anche le pareti. Se non cambia, esci e usa la camera schermata.','Floor only. Scan nearby walls. If unchanged, exit and use the masked camera.'],
 noRange:['Profondità assente. Vista coperta. Riinquadra la stanza o esci.','Depth unavailable. View covered. Rescan the room or exit.'],
 centerOnly:['Punta il centro del display al suolo.','Aim the centre of the screen at the floor.'],
 filterLoad:['Preparo le sagome sul dispositivo…','Preparing silhouettes on this device…'],
 depthMissing:['Filtro AR non disponibile. Servono fotocamera WebXR e profondità. La prova in video non è in scala.','AR blur unavailable. WebXR camera and depth required. Video preview is not to scale.'],maskFailed:['Filtro non disponibile. Scansione fermata. Puoi usare la foto della cartolina.','Filter unavailable. Scan stopped. Choose a postcard image instead.'],enlarge:['Apri immagine','Open image'],models:['Modello','Model'],move:['Sposta','Move'],
 frameScene:['Centra il portale o l’area sullo sfondo. In prova scegli un punto fisso.','Centre the doorway or site in the background. For testing, choose any fixed landmark.'],
 levelView:['Alza il telefono verso lo sfondo.','Raise the phone towards the background.'],
 lowerAim:['Ora abbassa il telefono verso il suolo senza girarti.','Now tilt down towards the ground without turning.'],
 backLeft:['← Ruota a sinistra per tornare verso lo sfondo scelto.','← Turn left to face your chosen background.'],
 backRight:['Ruota a destra per tornare verso lo sfondo scelto →','Turn right to face your chosen background →'],
 opening:['Avvio AR…','Starting AR…'],search:['Inquadra il pavimento','Aim at the floor'],
 helpFloor:['Cerca una zona illuminata con dettagli visibili. Muovi lentamente il telefono da un lato all’altro.','Look for a well-lit, textured area. Move your phone slowly from side to side.'],
 wall:['Troppo vicino a una parete. Sposta il cerchio verso uno spazio libero.','Too close to a wall. Move the ring into a clear space.'],
 occupied:['Qualcosa occupa questo punto. Attendi o scegli un altro spazio.','Something occupies this spot. Wait or choose another space.'],
 depth:['Profondità attiva. Il cerchio è sul pavimento?','Depth active. Is the ring on the floor?'],
 mesh:['Geometria dell’ambiente rilevata. Il cerchio è sul pavimento?','Room surfaces detected. Is the ring on the floor?'],
 planes:['Pareti rilevate. Il cerchio è sul pavimento?','Walls detected. Is the ring on the floor?'],
 level:['Cerca una superficie orizzontale','Look for a level surface'],
 lower:['Tieni il telefono al petto e punta verso il pavimento, lontano dai mobili.','Hold your phone at chest height and aim at the floor away from furniture.'],
 near:['Punta un po’ più lontano','Aim a little farther away'],far:['Scegli un punto più vicino','Pick a closer spot'],
 steady:['Tieni fermo il telefono','Hold the phone steady'],ready:['Il cerchio è sul pavimento?','Is the ring on the floor?'],
 relocalize:['Riinquadra la stessa zona per ritrovare la posizione.','Aim at the same spot to recover tracking.'],
 noXR:['Per la scala reale apri questa pagina direttamente in Chrome su un Android compatibile con ARCore e con Google Play Services per AR attivo.','For life-size AR, open this page directly in Chrome on an ARCore-compatible Android with Google Play Services for AR enabled.'],
 xrDenied:['Chrome non ha concesso l’accesso alla realtà aumentata. Controlla i permessi del sito e riapri la demo in Chrome.','AR access was denied. Check the site permissions and reopen the demo in Chrome.'],
 xrFailed:['Avvio AR interrotto. Chiudi le altre app che usano la fotocamera e riprova.','AR could not start. Close other camera apps and try again.'],
 team:['Squadra','Team'],show:['Immagini di prova','Test images'],exit:['Esci','Exit'],rotate:['Ruota il reporter','Rotate reporter'],
 access:['Consenti la fotocamera','Allow camera access'],loading:['Preparo il lettore…','Preparing the scanner…'],seek:['Inquadra una delle tre immagini','Frame one of the three images'],help:['Avvicinati lentamente. Evita i riflessi.','Move closer slowly. Avoid glare.'],
 denied:['La fotocamera non è disponibile. Controlla i permessi del sito e riprova.','The camera is unavailable. Check your site permissions and try again.'],
 unsupported:['Per riconoscere le immagini occorrono fotocamera e WebGL. Apri questa pagina nel browser del telefono e riprova.','Recognition needs camera access and WebGL. Open this page in your phone’s browser and try again.'],
 timeout:['La fotocamera non ha risposto in tempo. Riprova.','The camera took too long to start. Try again.'],
 unmatched:['Nessuna delle tre immagini è stata riconosciuta. Controlla il riferimento e riprova con una buona illuminazione.','No match for the three references. Check the image and try again in better light.'],
 paused:['Fotocamera in pausa. Riavvia la scansione per ritrovare il riferimento.','The camera is paused. Restart the scan to find the image.']
};
const tr=k=>text(...copy[k]);
const name={reporter:'Field Reporter',editor:'Editor',scientist:'Data Scientist'};
function avatar(key){return '<span class="portrait"><img src="'+key+'.jpg" alt="'+name[key]+'"></span>'}
function notify(line){$('toast').hidden=false;$('toast').textContent=line;clearTimeout(toastId);toastId=setTimeout(()=>$('toast').hidden=true,3400)}
let captionTimer,captionLine='';
const ccViews=['stage','roomUI'].map(id=>{
 const el=document.createElement('span');el.hidden=true;el.lang=lang;
 el.style.cssText='position:absolute;left:50%;transform:translateX(-50%);bottom:'+(id==='stage'?'6%':'24%')+';width:max-content;max-width:90%;font:600 clamp(13px,2.1vw,18px)/1.32 system-ui;color:white;background:rgba(7,26,30,.88);padding:5px 10px;border-radius:6px;pointer-events:none;z-index:6;text-align:center;white-space:normal';
 $(id).append(el);return el
});
function showCC(){
 ccViews.forEach((el,i)=>{el.textContent=captionLine;el.lang=lang;
  el.hidden=!captions||!captionLine||!playing()||(i===1?(!app.room.active||!app.room.placed||showSheet):app.room.active)})
}
function voiceStop(){clearTimeout(captionTimer);captionLine='';ccViews.forEach(el=>el.hidden=true);if(app){app.flags.talk=0;app.flags.speech=null}}
function say(){
 voiceStop();if(!spoken||!playing())return;
 const tmp=document.createElement('template');tmp.innerHTML=spoken;
 const line=tmp.content.textContent.trim().replace(/\s+/g,' ');if(!line)return;
 const now=performance.now(),timeline=speechTrack(line,lang);
 timeline.start(now);app.flags.look=now+700;app.flags.speech=timeline;app.flags.talk=now+timeline.length;
 const chunks=[];for(const word of line.split(' ')){
  if(!chunks.length||chunks.at(-1).length+word.length>53)chunks.push(word);
  else chunks[chunks.length-1]+=' '+word
 }
 let i=0;
 function step(){captionLine=chunks[i++]||'';showCC();
  if(captionLine)captionTimer=setTimeout(step,Math.max(1800,captionLine.length*Math.max(60,timeline.length/line.length)))}
 step()
}
function ccButton(b){
 b.textContent='CC';b.style.fontWeight='bold';b.style.opacity=captions?'1':'.62';
 b.title=text(captions?'Nascondi sottotitoli':'Mostra sottotitoli',captions?'Hide subtitles':'Show subtitles');
 b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',String(captions))
}
function toggleCC(){captions=!captions;tools();if(captions&&!captionLine)say();else showCC()}
function action(id,label,icon='',kind=''){return '<button class="action '+kind+'" data-go="'+id+'">'+(icon?svg(icon):'')+label+'</button>'}
function tools(){
 for(let n of document.querySelectorAll('[data-i]'))n.textContent=tr(n.dataset.i);
 if(roomState)roomLabels();
 $('it').setAttribute('aria-pressed',lang==='it');$('en').setAttribute('aria-pressed',lang==='en');
 const label=(el,v)=>{el.title=v;el.setAttribute('aria-label',v)};
 label($('home'),text('Perugia Game Track · Inizio','Perugia Game Track · Home'));label($('roster'),tr('team'));
 ccButton($('sound'));
 label($('canvas'),text('Tocca il reporter per parlargli. Trascina per ruotarlo.','Tap the reporter to talk. Drag to rotate.'));
 label($('fit'),document.body.classList.contains('big')?tr('exit'):text('Espandi scena','Expand scene'));
}
const fmt=n=>n.toLocaleString(lang==='it'?'it-IT':'en-GB',{maximumFractionDigits:2});
const wire=custom?{scene:()=>null,watch(){},resume(){}}:newsWire(text,()=>dossiers(text),refreshWire);
function signal(){
 const active=playing()?wire.scene(screen,app.flags.code):null;
 app.flags.effect=active?.kind||'';
 for(const id of ['wireBadge','xrBadge']){
  const el=$(id);
  el.hidden=!active||(id==='xrBadge'?(!app.room.active||!app.room.placed||roomState!=='placed'||showSheet):app.room.active);
  if(!active)continue;
  el.setAttribute('data-effect',active.kind);el.textContent=active.label;
  el.setAttribute('aria-label',active.label+' · '+(active.code?text('Apri le notizie','Open news'):text('Termina la prova','Stop preview')));
  el.onclick=()=>active.code?go('country-'+active.code):wire.command(active.kind)
 }
}
function refreshWire(){
 if(!playing())return;
 signal();
 if(!['meet','data'].includes(screen))return;
 // Replace only news sections. Preserve focus, progress, open disclosures,
 // scroll positions, the voice clock and the actor's current gesture.
 const panel=app.room.active?$('roomDialogue'):$('dialogue');
 if(!panel.querySelector)return;
 const fresh=document.createElement('div');
 fresh.innerHTML=desk.view(screen).before;
 const focus=document.activeElement,restoreFocus=focus?.closest?.('[data-wire]');
 const key=focus?.getAttribute?.('data-go')||focus?.getAttribute?.('data-wirecmd');
 const folds=[...panel.querySelectorAll('details[data-fold][open]')].map(d=>d.dataset.fold);
 const parent=app.room.active?panel:$('desk');
 const y=parent.scrollTop;
 for(const next of fresh.querySelectorAll('[data-wire]')){
  const prev=panel.querySelector('[data-wire="'+next.dataset.wire+'"]');
  if(!prev||prev.innerHTML===next.innerHTML)continue;
  for(const fold of next.querySelectorAll('details[data-fold]'))fold.open=folds.includes(fold.dataset.fold);
  prev.replaceWith(next)
 }
 for(const b of panel.querySelectorAll('.demoControls button')){
  const mode=wire.scene(screen,app.flags.code);
  b.setAttribute('aria-pressed',String(!!mode&&!mode.code&&mode.kind===b.dataset.wirecmd))
 }
 if(restoreFocus&&!focus.isConnected){
  const dst=key?[...panel.querySelectorAll('[data-go],[data-wirecmd]')].find(el=>(el.dataset.go||el.dataset.wirecmd)===key):focus.href?[...panel.querySelectorAll('a')].find(a=>a.href===focus.href):panel.querySelector('[data-fold="'+focus.parentNode?.dataset?.fold+'"] summary');
  dst?.focus({preventScroll:true})
 }
 parent.scrollTop=y;
}
let desk=custom?interview(text,action):newsroom(text,fmt,svg,action,wire);
function sheet(open){
 showSheet=open;showCC();signal();
 $('roomDialogue').hidden=!open;
 $('roomHint').hidden=!app.room?.placed||open||roomState!=='placed';
 $('roomHint').textContent=screen==='end'?text('Corso Matteotti · Direzione simulata','Corso Matteotti · Simulated direction'):screen==='meet'?text('Scegli un’elezione','Choose an election'):text('Mostra il dialogo','Show dialogue');
 if(custom)$('roomHint').textContent=text('Apri il dialogo','Open dialogue');
 if(aligning)$('roomHint').textContent=text('Punta il telefono verso la sala e tocca qui per fissare la direzione.','Aim the phone towards the room and tap here to set the direction.');
 $('xrOpen').innerHTML=svg(open?'x':'talk')+text(open?'Riduci':'Dialogo',open?'Minimize':'Dialogue')
}
$('roomDialogue').style.cssText='scrollbar-width:none;contain:paint;clip-path:inset(0 round 14px)';
function roomLabels(){
 const code=roomState;
 $('xrLanguage').textContent=lang==='it'?'EN':'IT';
 $('xrLanguage').setAttribute('aria-label',text('English','Italiano'));
 ccButton($('xrAudio'));
 $('xrClose').setAttribute('aria-label',text('Esci dalla realtà aumentata','Exit AR'));
 if(!code)return;
 const placed=app.room.placed;
 const ready=code==='ready';
 $('floorAim').hidden=placed||ready||code==='steady'||code==='opening';
 $('roomControls').hidden=!placed;
 $('floorInstructions').hidden=placed&&code==='placed';
 $('place').hidden=!ready&&code!=='frameScene';
 $('place').textContent=code==='frameScene'?text('Conferma sfondo','Confirm background'):text('Posiziona qui','Place here');
 $('floorTitle').textContent=ready?text('Punto a ','Spot at ')+fmt(range)+' m':text('Corso Matteotti · Prova AR','Corso Matteotti · AR test');
 $('floorMsg').textContent=code==='placed'?'':tr(ready&&app.room.sensing!=='floor'?app.room.sensing:code);
 if(lab&&!placed)$('floorTitle').textContent=ready?text('Punto a ','Spot at ')+fmt(range)+' m':text('Scansione ambiente','Room scan');
 if(ready&&lab)$('floorMsg').textContent=text('Asta di 1,80 m · Conferma o cambia punto','1.80 m guide · Confirm or tap another spot');
 if(ready&&lab&&app.room.sensing==='floor')$('floorMsg').textContent=text('Solo piano · verifica che sia il pavimento e che lo spazio sia libero.','Plane only · check the floor and clearance yourself.');
 else if(ready)$('floorMsg').textContent+=' · '+(app.room.oriented?text('Luce orientata','Aligned lighting'):text('Luce simulata','Simulated lighting'));
 sheet(placed&&showSheet)
}
function roomStatus(code,distance=0){
 const previous=roomState;
 range=distance;
 if(['depthMissing','noXR','xrDenied','xrFailed','ended'].includes(code)){
  aligning=false;roomState='';$('roomUI').hidden=true;sheet(false);voiceStop();
  if(code==='ended'){state='';if(!app.matched)screen='home';else if(!playing())screen='prepare'}
  else {state=code;screen='error'}
  render(false);return
 }
 roomState=code;$('roomUI').hidden=false;signal();
 if(code==='opening'){sheet(false);voiceStop()}
 if(code==='placed'&&previous!=='relocalize'){
   if(['prepare','home','error','scan'].includes(screen))screen=resumable;
   if(screen==='meet'){firstOffer=true;lastPhase=''}
   if(screen==='end')lastPhase='';
   state='';render();sheet(false)
 }else if(code==='placed'&&!lastPhase){screen=resumable;render()}
 if(!app.room.placed&&previous==='placed'){sheet(false);voiceStop()}
 roomLabels()
}
function openRoom(privateView=false){
 if(!app.matched||app.room.active||app.live)return;
 if(!['home','prepare','error','scan'].includes(screen))resumable=screen;
 app.stop();app.room.start(lab,privateView)
}
function render(speak=true){
 if(!app.matched&&!['home','scan','error'].includes(screen))screen='home';
 const ar=app.live,home=screen==='home',scan=screen==='scan',interactive=playing();
 app.display(interactive);
 document.body.classList.toggle('locked',!interactive);
 document.body.classList.toggle('waiting',!app.matched);
 $('roster').hidden=$('sound').hidden=$('models').hidden=$('fit').hidden=!interactive;
 $('enlarge').hidden=!home;
 $('stage').style.backgroundImage='url("'+(app.matched&&!interactive?app.matched.file:'card.webp')+'")';
 document.documentElement.lang=lang;
 document.body.classList.toggle('ar',ar);document.body.classList.toggle('play',!home);
 $('return').hidden=home;$('marker').hidden=ar||home;
 $('mode').textContent=ar?'AR':'Corso Matteotti';
 tools();let txt='',title='',items='',markup='',before='',after='',person='reporter',over='',speech='';
 const choose=action('photo',text('Scegli una foto','Choose a photo'),'cube');
 const startAR=action('ar',text('Avvia la scansione','Start scanning'),'scan','primary');
 const enter=action('floor',text('Inquadra lo sfondo','Frame the background'),'pin','primary');
 const protectedAR=action('depthRoom',text('AR · sagome sfumate','AR · soft silhouettes'),'pin','primary');
 const liveOption=navigator.mediaDevices?.getUserMedia?action('videoRoom',text('Video filtrato · senza scala','Filtered video · not to scale'),'scan'):'';
 const flat=action('continue',text('Continua in 3D','Continue in 3D'),'cube');
 if(home){
  title='<h1>Field <span>Reporter</span></h1>';
  txt=text('Inquadra la cartolina, la veduta urbana o il grifone. Quando l’app riconosce una delle tre immagini, puoi far comparire il reporter sul pavimento.','Scan the postcard, the streetscape or the griffin. Once the app recognises one of the three images, you can place the reporter on the floor.');
  if(custom){
   title='<h1>'+profile.title+'</h1>';
   txt=text('Prova del format con una guida e dati simulati. Scansiona o seleziona l’immagine qui sotto.','Format demo with a guide and simulated data. Scan or select the image below.');
  }
  before=thumbnails();
  txt=text('Scansiona o seleziona una foto della cartolina, della veduta urbana o del grifone per incontrare il reporter in 3D.','Scan or select a picture of the postcard, streetscape or griffin to meet the reporter in 3D.');
  items=(navigator.mediaDevices?.getUserMedia?startAR+action('mask',text('Scansione schermata','Masked scan'),'scan'):'')+choose+'<a class="action" href="../?lang='+lang+'">'+text('Mappa','Map')+'</a>';
  after='<p class="note">'+text('Scansione schermata · sfocatura locale delle persone e dei veicoli rilevati. Possibili omissioni. In AR scegli le sagome sfumate.','Masked scan · local blur on detected people and vehicles. May miss objects. Choose soft silhouettes in AR.')+'</p>';
  after+='<p class="note">'+text('Su un solo dispositivo puoi usare uno screenshot dell’immagine. La foto resta sul dispositivo.','On one device, use a screenshot of the image. Your photo stays on this device.')+'</p>'
 }else if(scan){
  title='<h2>'+text('Trova il riferimento','Find the image')+'</h2>';
  txt=text('Tieni ferma la fotocamera sulla cartolina, sulla veduta urbana o sul grifone. Basta una delle tre immagini.','Hold your camera steady on the postcard, the streetscape or the griffin. Any one of them will work.');
  before='<p class="note">'+text('Le immagini della fotocamera restano sul dispositivo.','Camera frames stay on your device.')+'</p>';
  if(fromPhoto){title='<h2>'+text('Verifica della foto','Checking the photo')+'</h2>';txt=text('Cerco una delle tre immagini.','Looking for one of the three images.')}
  if(masked)txt=text('Filtro sperimentale · centra la cartolina. Il riconoscimento usa il fotogramma originale in locale.','Experimental filter · centre the postcard. Matching uses the original frame locally.');
  if(custom&&!fromPhoto)txt=text('Inquadra il riferimento scelto.','Frame your chosen reference.');
  items=action('home',text('Annulla scansione','Cancel scan'),'x');
 }else if(screen==='prepare'){
  title='<div class="over">'+text('Immagine riconosciuta','Image recognised')+' · '+viewName(app.matched)+'</div><h2>'+text('Scegli dove farlo apparire','Choose where to place him')+'</h2>';
  txt=text('Centra il portale o l’area della tappa. Conferma lo sfondo e abbassa il telefono verso il selciato a 2–3 metri, senza girarti. Quando il cerchio è verde, posiziona il personaggio.','Centre the doorway or site. Confirm your background, then tilt down towards the ground 2–3 metres ahead without turning. Place the character when the ring turns green.');
  items=enter+flat;
  if(!floorAvailable||masked){
   title='<h2>'+text('Immagine riconosciuta','Image recognised')+'</h2>';
   txt=text('Incontra Ajibola sul selciato di Perugia. Puoi ruotarlo e interagire con il frammento.','Meet Ajibola on the paving stones in Perugia. Rotate him and explore the fragment.');
   if(custom)txt=text("Apri l’incontro in 3D.","Open the encounter in 3D.");
   items=flat
  }
  if(lab||masked){
   title='<h2>'+text('Prova nel tuo ambiente','Try your space')+'</h2>';
   txt=text('Inquadra il pavimento e tocca un punto libero da 80 cm in poi. Conferma il cerchio verde. Per vedere Ajibola intero (1,80 m), prova a circa 2 m. Le sagome sfumate sono sperimentali e possono mancare persone o veicoli. Il video filtrato è solo un’anteprima.','In AR, scan your surroundings while standing still. Tap a clear floor spot at least 80 cm away. Confirm the green ring and tilt up to see his face. Ajibola is 1.80 m tall in AR. Experimental blur may miss people or vehicles. Filtered video is a preview only.');
   if(testB0){
    title='<h2>SegFormer B0</h2>';
    txt=text('Test di valutazione · Analisi locale della camera. Inquadra prima il pavimento, poi i mobili. Conferma il cerchio verde. Se B0 non è disponibile in AR, prova il video filtrato.','Evaluation · On-device camera analysis. Scan the floor, then the furniture. Confirm the green ring. If B0 is unavailable in AR, try filtered video.')
   }
   items=(floorAvailable?protectedAR+(masked?'':action('floor',text('AR · camera normale','AR · regular camera'),'pin')):'')+liveOption+flat;
  }else if(floorAvailable)items=protectedAR+action('floor',text('AR senza filtro','Unfiltered AR'),'pin')+flat;
 }else if(screen==='error'){
  const xr=!!app.matched&&['depthMissing','noXR','xrDenied','xrFailed'].includes(state);
  title='<h2>'+text(xr?'AR in scala reale':'Scansione interrotta',xr?'Life-size AR':'Scan interrupted')+'</h2>';
  txt=tr(state);items=xr?(state==='noXR'?flat:enter+flat):masked?action('mask',text('Riprova con filtro','Retry masked scan'))+choose:startAR+choose
  if(app.matched&&['depthMissing','xrFailed','xrDenied','noXR','maskFailed'].includes(state))items=(!masked&&floorAvailable&&state==='depthMissing'?action('floor',text('Prova AR senza filtro','Try unfiltered AR'),'pin'):'')+liveOption+flat;
 }else{
  const v=desk.view(screen);({txt,title,items,before,after,over,speak:speech}=v)
 }
 if(!home&&!scan&&!title)title='<div class="portraitRow">'+avatar(person)+'<div><div class="over">'+over+'</div><h2>Field Reporter</h2></div></div>';
 spoken=speech||txt;
 markup=title+'<p>'+txt+'</p>'+before+'<div class="actions">'+items+'</div>'+after;


 if(app.room?.active){
  if(screen==='end'){try{localStorage.setItem('ijf-2027-pilot-fragment','1')}catch{}}
  if(screen==='end')markup+=action('align',text('Imposta la direzione della sala','Set the room direction'),'pin');
  $('roomDialogue').innerHTML=markup;$('roomDialogue').scrollTop=0;roomLabels()
 }else if(interactive){
  if(app.canPreview)markup+='<button class="minor" data-go="glass">'+text('Simula attraversamento · 5 s','Simulate crossing · 5 s')+'</button>';
  if(app.cameraLive)markup+=action('retrySpot',text('Sposta sullo schermo','Move on screen'))+action('closeLive',text('Chiudi camera','Close camera'));
  else if(floorAvailable&&!masked)markup+='<button class="minor" style="display:block" data-go="floor">'+text('Posiziona sul pavimento','Place on the floor')+'</button>'
 }
 $('dialogue').innerHTML='<div>'+markup+'</div>';$('desk').scrollTop=0;
 const flags=app.flags;
 if(lastPhase!==screen){
   flags.fromOpen=flags.open;flags.since=performance.now();lastPhase=screen;
   flags.retrieve=screen==='meet'&&firstOffer;
   if(screen==='meet')firstOffer=false
 }
 flags.phase=screen;
 Object.assign(flags,desk.flags(screen));
 wire.watch(interactive,screen);signal();
 $('canvas').setAttribute('aria-label',text('Tocca il frammento o usa i controlli del dialogo. Trascina per ruotare.','Tap the fragment or use the dialogue controls. Drag to rotate.'));
 $('tag').lastChild.textContent=custom?profile.title:flags.code?'CCIJ / '+flags.code.toUpperCase():'05 / CCIJ';

 if(speak&&interactive)say();
 updateOverlay()
}
function updateOverlay(){
 let msg=app.live&&state&&(state!=='found'||!app.visible);
 $('target').hidden=!app.live||app.visible;
 $('feedback').textContent=msg?tr(state):'';$('feedback').hidden=!msg;
 $('turn').hidden=!!msg||!playing();
}
let resumable='meet';
function status(key){
 state=key;
 if(['maskFailed','denied','unsupported','timeout','paused','unmatched'].includes(key)){
  big(false);screen='error';render(false);return
 }
 if(key==='access'){screen='scan';render(false)}
 if(key==='found'&&screen==='scan'&&app.matched){
  selected=views.indexOf(app.matched);
  big(false);screen='prepare';render(false);
  if(!activeModel&&!waiting)loadDefault();
  if(typeof window.scrollY==='number')scrollTo(0,0)
 }
 updateOverlay()
}
function big(val){document.body.classList.toggle('big',val&&playing());tools()}
function sheetIfAR(){if(app.room?.active)sheet(false)}
function go(id){
 if(id==='glass'){app.preview();return}
 const preserve=/^(sample|bar|entry|answer)/.test(id),prevScreen=screen;
 const panel=app.room?.active?$('roomDialogue'):$('desk');
 const y=panel.scrollTop;
 big(false);voiceStop();
 if(id==='home'&&lab){app.stop();app.testRoom();screen='prepare';render(false);return}
 if(id==='home'){
  app.lock();$('assetProgress').hidden=true;state='';firstOffer=true;resumable='meet';screen='home';selected=0;lastPhase='';
  desk=custom?interview(text,action):newsroom(text,fmt,svg,action,wire);
  if($('pop').open)$('pop').close();
  $('inside').innerHTML='';$('roomDialogue').innerHTML='';
  render(false);scrollTo(0,0);return
 }
 if(/^reference\d+$/.test(id)&&views[Number(id.slice(9))]){selected=Number(id.slice(9));popupView('marker');return}
 if(id==='photo'){
  const picker=document.createElement('input');picker.type='file';picker.accept='image/*';
  picker.onchange=()=>{if(picker.files[0]){masked=false;fromPhoto=true;resumable='meet';app.photo(picker.files[0])}};
  picker.click();return
 }
 if(id==='ar'||id==='mask'){masked=id==='mask';fromPhoto=false;if(!app.live&&!app.room.active){resumable='meet';app.start(masked)}return}
 if(!app.matched||app.live)return;
 if(id==='depthRoom'){openRoom(true);return}
 if(id==='videoRoom'){
  app.stop();state='';screen=resumable;app.liveCamera();render();notify(text('Tocca in basso per sistemare i piedi. Filtro sperimentale.','Tap near the bottom to position the feet. Experimental filter.'));return
 }
 if(id==='retrySpot'){app.moveCamera();notify(text('Tocca il nuovo punto','Tap a new spot'));return}
 if(id==='closeLive'){app.closeFeed();render(false);return}
 if(id==='floor'){if(!masked)openRoom();return}
 if(id==='continue'&&['prepare','error'].includes(screen)){app.stop();state='';id=resumable}
 else if(!playing())return;
 if(id==='map'){window.open('https://serste2.github.io/gametrackmap/#tappa-bots-ridge','_blank','noopener');return}
 if(id==='align'&&app.room?.active){aligning=true;sheet(false);return}
 if(id==='point'&&screen==='end'){app.flags.since=performance.now()-2700;sheetIfAR();return}
 if(screen==='end'&&app.room?.active&&id!=='notebook'){aligning=false;app.room.resetDirection()}
 if(id==='replay'||(id==='meet'&&screen==='end'))firstOffer=true;
 if(screen==='lead'&&/^(topic|answer|sample)/.test(id)){app.flags.since=performance.now();app.flags.fromOpen=true}
 id=desk.navigate(id,screen);
 screen=id;app.front();render();
 if(app.room?.active)sheet(true);
 if(preserve&&screen===prevScreen){
  panel.scrollTop=y;
  const repeat=panel.querySelector?.('[data-go="'+id+'"]');
  if(repeat&&document.activeElement===document.body)repeat.focus({preventScroll:true});
  if(id.startsWith('answer'))panel.querySelector?.('.hint')?.scrollIntoView({block:'nearest'});
  return
 }
 if(typeof window.scrollY==='number'&&window.scrollY>0)scrollTo(0,0)
}
function touchActor(k){
 if(!playing())return;
 if(aligning)return;
 if(app.room?.active)sheet(true);
 if(screen==='end'){say();return}
 if(custom&&k==='fragment'){go('data');return}
 if(k==='fragment'){if(screen==='meet'){if(app.room?.active)sheet(true);say();app.front()}else go('data');return}
 if(k.startsWith('topic')||k.startsWith('bar')){go(k);return}
 if(app.room?.active){sheet(true);say();return}
 if(screen==='meet'&&!document.body.classList.contains('big')){say();app.front();return}
 go('meet')
}
function popupView(kind){
 if(app.live||app.room.active||(!playing()&&kind!=='marker'))return;
 voiceStop();
 const pop=$('pop');pop.classList.remove('model');pop.classList.toggle('post',kind==='marker');
 if(kind==='marker'){
  const view=views[selected];
  $('inside').innerHTML='<div class="paper"><img src="'+view.file+'" alt="'+viewName(view)+'"><div><div class="over">05 / CCIJ · Corso Matteotti</div><h2>'+viewName(view)+'</h2><p>'+text(...view.caption)+'</p><div class="switchView">'+views.map((v,i)=>'<button data-ref="'+i+'" aria-pressed="'+(i===selected)+'">'+viewName(v)+'</button>').join('')+'</div><div id="qr"></div><nav><button class="minor" id="print">'+text('Stampa','Print')+'</button><a href="'+view.file+'" download>'+text('Scarica','Download')+'</a></nav><p class="note">'+text('Apri l’app con il QR sul telefono, avvia la scansione e inquadra l’immagine. La veduta e il dettaglio sono riferimenti di prova.','Open the app with the QR on your phone, start scanning and frame the image. The streetscape and detail are test references.')+'</p></div></div>';
  $('inside').querySelectorAll('[data-ref]').forEach(b=>b.onclick=()=>{selected=Number(b.dataset.ref);popupView('marker')});
  $('print').onclick=()=>print();
  let qr=qrcode(0,'M');const link=new URL(location.href);link.hash='';link.searchParams.set('lang',lang);qr.addData(link.href);qr.make();$('qr').innerHTML=qr.createSvgTag({cellSize:4,margin:16,scalable:true});
 }else{
  let crew=(k,s)=>'<div class="portraitRow">'+avatar(k)+'<div><h3>'+name[k]+'</h3><p>'+s+'</p></div></div>';
  $('inside').innerHTML='<div class="over">CCIJ / THE DATA VAULT CANYON</div><h2>'+text('La squadra','The team')+'</h2>'+crew('reporter',text('Ti accompagna su The Bots Ridge. Porta il kit da campo e ti aiuta a proteggere i frammenti.','He joins you on The Bots Ridge, carries the field kit and helps protect the fragments.'))+crew('editor',text('Dalla redazione ti affida la missione di recuperare i dati dell’inchiesta.','From the newsroom, the Editor sends you to recover the investigation’s data.'))+crew('scientist',text('Dopo il salvataggio, la Data Scientist ti guida nella ricostruzione dei dati.','Once rescued, the Data Scientist helps you restore the data.'))+'<hr><p class="note">'+text('Ritratti UEFN di CCIJ, 4 dicembre 2026. Modello 3D e dialoghi adattati per la demo. Le inchieste toccano Gambia, Finlandia, Francia e Nigeria. Le simulazioni sono contrassegnate. Sottotitoli facoltativi.','CCIJ portraits from UEFN, 4 December 2026. 3D model and dialogue adapted for this demo. Investigate elections in The Gambia, Finland, France and Nigeria. Simulations are labelled. Optional subtitles.')+'</p>';
 }
 if(!pop.open)pop.showModal()
}
let masked=false,floorAvailable=false,fromPhoto=false;
if(custom)document.title=profile.title;
app=buildScene(touchActor,status,roomStatus);
(async()=>{
 try{floorAvailable=!!(app.webgl&&await navigator.xr?.isSessionSupported('immersive-ar'))}catch{}
 if(floorAvailable&&['home','prepare'].includes(screen))render(false)
})();
$('home').onclick=$('return').onclick=()=>go('home');
$('enlarge').onclick=()=>{selected=0;popupView('marker')};$('marker').onclick=()=>popupView('marker');$('roster').onclick=()=>popupView('team');
$('pop').onclick=e=>{if(e.target===$('pop'))$('pop').close()};
$('fit').onclick=()=>big(!document.body.classList.contains('big'));
$('turn').onclick=()=>{if(playing())app.turn()};
$('sound').onclick=toggleCC;
for(let l of ['en','it'])$(l).onclick=()=>{lang=l;render()};
$('roomUI').addEventListener('beforexrselect',e=>e.preventDefault());
$('roomTouch').onclick=e=>{
 const b=$('roomTouch').getBoundingClientRect();app.room.tap(e.clientX-b.left,e.clientY-b.top,b.width,b.height)
};
$('place').onclick=()=>app.room.confirm();
$('xrLanguage').onclick=()=>{lang=lang==='it'?'en':'it';if(app.room.placed)render();else tools()};
$('xrClose').onclick=()=>app.room.end();
$('move').onclick=()=>{aligning=false;voiceStop();sheet(false);app.room.relocate()};
$('roomHint').onclick=()=>{
 if(!aligning){sheet(true);return}
 if(!app.room.aimAtRoom()){
  $('roomHint').textContent=text('Tieni il telefono verticale e riprova.','Hold your phone upright and try again.');return
 }
 aligning=false;app.flags.since=performance.now()-2700;sheet(false)
};
$('xrOpen').onclick=()=>{aligning=false;sheet(!showSheet)};
$('xrAudio').onclick=toggleCC;
$('roomDialogue').onclick=$('dialogue').onclick=e=>{const b=e.target.closest('[data-go],[data-wirecmd]');if(b?.dataset.wirecmd)wire.command(b.dataset.wirecmd);else if(b)go(b.dataset.go)};
window.addEventListener('keydown',e=>{if(e.key==='Escape')big(false)});
function pause(){app.closeFeed();if(app.room?.active)return;voiceStop();if(app.live){if(screen!=='scan')resumable=screen;app.stop();status('paused')}}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else wire.resume()});
window.addEventListener('pagehide',()=>{if(app.room?.active)app.room.end();else pause()});render(false);
function openLink(){
 if(app.room.active||app.live)return;
 const i=views.findIndex(v=>location.hash==='#'+v.id);
 if(i>=0){selected=i;popupView('marker');return}
 if(!playing())return;
 if(['#3d','#aprile','#april'].includes(location.hash))go('meet');
 if(/^#(ng|gm|fr|fi)$/.test(location.hash))go('country-'+location.hash.slice(1));
 if(!custom&&location.hash==='#model')modelPicker()
}
window.addEventListener('hashchange',openLink);
openLink();
const defaultFile=profile.model;
let activeModel=null,sequence=0,waiting=false;
function modelStatus(){
 if(waiting)return text('Carico il reporter…','Loading reporter…');
 if(!activeModel)return text('È attiva la versione semplificata.','The simplified version is active.');
 return (activeModel.bundled?'Blender · 2048 × 2048 · ':'')+fmt(activeModel.triangles)+' '+text('triangoli','triangles')+' / '+activeModel.mb+' MiB'
}
function progress(val){
 waiting=val;
 $('assetProgress').hidden=!val||!app.matched;
 $('assetProgress').textContent=val?modelStatus():'';
 document.body.classList.toggle('loadingMesh',val&&!activeModel);
 if($('pop').open&&$('pop').classList.contains('model')){
   $('fileStatus').textContent=modelStatus();
   $('fallback').hidden=waiting||!!activeModel?.bundled
 }
}
async function loadDefault(){
 if(!app.matched)return;
 const token=++sequence,ctrl=new AbortController();
 const timeout=setTimeout(()=>ctrl.abort(),35000);
 progress(true);
 try{
  const res=await fetch(defaultFile,{signal:ctrl.signal});
  if(!res.ok)throw Error('fetch');
  const file=await res.blob();
  if(token!==sequence)return;
  const info=await app.loadModel(file,profile.bundled);
  if(token===sequence&&info)activeModel=info
 }catch{
  if(app.matched&&token===sequence)notify(text('Caricamento non riuscito. Riprova da Modello.','Loading failed. Retry under Model.'))
 }finally{clearTimeout(timeout);if(token===sequence)progress(false)}
}
function modelPicker(){
 if(!playing())return;
 voiceStop();
 const pop=$('pop');pop.classList.remove('post');pop.classList.add('model');
 const files=['01-Front','02-Right','03-Back','04-Left'];
 const titles=text(['Fronte','Destra','Retro','Sinistra'],['Front','Right','Back','Left']);
 const angles=files.map((f,i)=>{
   const path='views/Field-Reporter-'+f+'.png';
   return '<a href="'+path+'" download><img src="'+path+'" alt="Field Reporter · '+titles[i]+'">'+titles[i]+'</a>'
 }).join('');
 const status=modelStatus();
 $('inside').innerHTML='<div class="over">The Bots Ridge / CCIJ</div><h2>Field Reporter</h2><p>'+text('Le quattro viste usate in Meshy 7.5 sono scaricabili. Il retro e parte del fianco sinistro sono ricostruiti dai fotogrammi.','Tap to download any of the four views used in Meshy 7.5. The back and part of the left side were inferred from the footage.')+'</p><div class="angles">'+angles+'</div><p id="fileStatus" role="status">'+status+'</p><div class="fileactions"><a class="action primary" href="'+defaultFile+'" download="Field-Reporter-Android.glb">'+text('Scarica GLB mobile','Download mobile GLB')+'</a><label class="action">'+svg('cube')+text('Carica GLB','Load GLB')+'<input type="file" id="fileGlb" accept=".glb,model/gltf-binary"></label>'+'<button id="fallback" class="minor">'+text('Ripristina il reporter','Restore reporter')+'</button></div><p class="note">'+text('Il GLB è in posa A. I gesti sono animati nella demo. Puoi provare un altro GLB con texture incorporate e senza Draco. Rimane sul dispositivo.','The GLB uses an A-pose. Gestures run in the demo. Try another GLB with embedded textures and no Draco compression. It stays on this device.')+'</p>';
 const report=$('fileStatus');
 $('fallback').hidden=waiting||!!activeModel?.bundled;
 $('fileGlb').parentElement.hidden=!app.webgl;
 $('fallback').onclick=loadDefault;
 $('fileGlb').onchange=async e=>{
   const file=e.target.files[0];if(!file)return;
   const token=++sequence;progress(true);
   report.textContent=text('Leggo il modello…','Reading model…');
   try{
    const info=await app.loadModel(file);
    if(token===sequence&&info){activeModel=info;progress(false);pop.close();render(false);notify(info.triangles.toLocaleString(lang)+' '+text('triangoli','triangles')+' / '+info.mb+' MiB')}
   }catch(error){
     if(token!==sequence)return;progress(false);
     report.textContent=error.message==='webgl'?text('WebGL non disponibile su questo dispositivo.','WebGL unavailable on this device.'):text('Non riesco ad aprire il file. Usa un GLB standard fino a 48 MB, con texture incorporate.','Can’t open the file. Use a standard GLB up to 48 MB with embedded textures.');
     e.target.value=''
   }
 };
 if(!pop.open)pop.showModal()
}
$('models').onclick=modelPicker;

if(lab){
 app.testRoom();screen='prepare';render(false);loadDefault();
 const status=document.createElement('div');status.hidden=true;status.style.cssText='position:absolute;top:calc(68px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);white-space:nowrap;pointer-events:none;color:white;background:#102f33dd;border-radius:12px;padding:4px 9px;font:12px system-ui';
 $('roomUI').append(status);
 setInterval(()=>{
  status.hidden=testB0||!app.room.active||app.room.placed||roomState==='ready';
  if(status.hidden)return;
  const [points,walls,meshes]=app.room.survey;
  status.textContent=points||walls||meshes?text(points+' campioni · '+walls+' piani verticali · '+meshes+' mesh',points+' samples · '+walls+' vertical planes · '+meshes+' meshes'):text('Cerco superfici e volumi','Looking for surfaces and volumes')
 },500)
}

