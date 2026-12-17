// Snapshot prepared 16 Dec 2026. Totals refer to national rolls, not turnout.
export const roll2023=93469008, roll2027=100679324;
export const delta=roll2027-roll2023, growth=delta*100/roll2023;
export const sources=[
 ['https://www.inecnigeria.org/elections/calendar/','INEC · Calendario elettorale 2027','INEC · 2027 election calendar'],
 ['https://radionigeria.frcn.gov.ng/news/inec-releases-final-voters-register-puts-eligible-voters-at-100-7-million','Radio Nigeria · Registro del 2027, 15 dicembre 2026','Radio Nigeria · 2027 roll, 15 December 2026'],
 ['https://www.channelstv.com/2026/12/15/inec-presents-final-100-68-million-voter-register-to-political-parties-in-abuja-ahead-of-2027-polls/','Channels TV · Presentazione dell’INEC ad Abuja','Channels TV · INEC briefing in Abuja'],
 ['https://wp1.inecnigeria.org/wp-content/uploads/2024/02/2023-GENERAL-ELECTION-REPORT-1.pdf#page=154','INEC · Rapporto sulle elezioni del 2023 (PDF)','INEC · 2023 general election report (PDF)']
];

const ndi='https://www.ndi.org/sites/default/files/2026-12/FINAL-Nigeria-2026-PEAM-Statement.pdf';
const press='https://www.inecnigeria.org/press/';
const ndiSource=page=>[ndi+'#page='+page,'NDI · 05.12.2026 · PDF'];
const yiaga=['https://yiaga.org/news/press-statement-yiaga-africa-preliminary-statement-on-the-inec-mock-accreditation-and-results-upload-exercise-1795900363','Yiaga Africa · 28.11.2026'];
const lists=['https://www.inecnigeria.org/elections/2027-general-elections-update','INEC · 2027'];
export const topics=[
 {title:['Il registro','The voter roll'],entries:[
  [['Prima dei controlli','Before checks'],['103,4 milioni','103.4 million'],
   ['Ho due cifre sulla scrivania. Il registro provvisorio contava 103.428.715 iscritti. Quello verificato ne conta 100.679.324. Tra i due totali ci sono 2.749.391 iscrizioni di differenza.','Two figures landed on my desk. The preliminary roll listed 103,428,715 people. The verified roll lists 100,679,324. That’s a net drop of 2,749,391.'],[sources[2][0],'Channels TV · 15.12.2026'],[sources[1][0],'Radio Nigeria · 15.12.2026']],
  [['Perché cambiano i numeri?','Why did it change?'],['13 dic','13 Dec'],
   ['Il 13 dicembre l’INEC ha pubblicato le registrazioni annullate, consultabili un seggio alla volta. Tra i motivi ci sono duplicati, errori di digitazione e decessi confermati.','On 13 December INEC published invalidated records, searchable one polling unit at a time. Reasons include duplicates, typing errors and confirmed deaths.'],[press+'display-of-the-list-of-invalidated-records','INEC · 13.12.2026']],
  [['Chi poteva controllare?','Who could check?'],['9–15 ott','9–15 Oct'],
   ['Le persone potevano cercare il proprio nome negli elenchi esposti dal 9 al 15 ottobre. Il 26 ottobre è arrivato anche il servizio online. Prova a pensare a chi non poteva spostarsi quella settimana.','People could look for their names on printed lists from 9 to 15 October. An online service followed on 26 October. Think of someone unable to travel that week.'],ndiSource(8)],
  [['Ritirare la tessera','Collecting a voter card'],['7–13 dic','7–13 Dec'],
   ['La tessera elettorale si chiama PVC. Dal 7 al 13 dicembre l’INEC ne ha organizzato il ritiro nei quartieri. Per il periodo dal 14 al 31 dicembre ha indicato gli uffici locali, esclusi i festivi.','The voter card is called a PVC. INEC arranged collection at ward level from 7 to 13 December, then at local government offices from 14 to 31 December, excluding public holidays.'],[press+'devolution-of-permanent-voter-card-pvc-collection-to-registration-areas-wards-na','INEC · 06.12.2026']]
 ]},
 {title:['La prova ai seggi','The rehearsal'],entries:[
  [['Quanto era grande la prova?','How big was the test?'],['17.676 seggi','17,676 units'],
   ['Il 28 novembre la Nigeria ha simulato la verifica degli elettori e l’invio dei verbali in 17.676 seggi, due per ogni circoscrizione locale. Era una prova generale.','On 28 November Nigeria tested voter accreditation and the upload of results in 17,676 mock polling units, two per ward. This was a rehearsal.'],ndiSource(10),yiaga],
  [['Il campione','The sample'],['300 seggi','300 units'],
   ['Yiaga Africa ha osservato un campione di 300 seggi. Ha controllato anche l’accessibilità. Quando citiamo le sue osservazioni, dobbiamo dire quanti seggi ha visitato.','Yiaga Africa monitored a sample of 300 polling units. Accessibility was one of its checks. When we report the findings, we need to say how many sites the observers visited.'],yiaga],
  [['Ritardi al mattino','Morning delays'],['36%','36%'],
   ['L’apertura era prevista alle otto e mezza. Un’ora dopo risultava aperto il 36 per cento dei seggi osservati da Yiaga Africa, secondo il rapporto NDI. A quale gruppo si riferisce la percentuale?','Opening was scheduled for eight thirty. An hour later, 36 percent of the sites observed by Yiaga Africa were open, according to NDI. Which group does that percentage describe?'],ndiSource(10),yiaga],
  [['Dov’è il verbale?','Where is the form?'],['EC8A','EC8A'],
   ['Il verbale di seggio si chiama EC8A. Durante la prova alcuni dati digitati non coincidevano con la scansione. Secondo gli osservatori questo ha impedito di inviare alcune immagini al portale IReV.','The polling unit result form is called EC8A. During the test, some typed results failed to match the scan. Observers reported that this blocked some images from reaching the IReV results portal.'],ndiSource(9)]
 ]},
 {title:['Chi si elegge','On the ballot'],entries:[
  [['La Camera','The House'],['360 seggi','360 seats'],
   ['Nel calendario del 16 gennaio 2027 trovo anche la Camera dei rappresentanti. Per assegnare i suoi 360 seggi serve il risultato di ogni collegio.','The 16 January 2027 schedule also lists the House of Representatives. To account for its 360 seats we need each constituency’s result.'],ndiSource(6),lists],
  [['Il Senato','The Senate'],['109 seggi','109 seats'],
   ['Facciamo il conto. Tre senatori per ciascuno dei 36 Stati fanno 108. Il territorio della capitale federale elegge un altro senatore. Ecco come si arriva a 109.','Let’s count. Three senators from each of the 36 states make 108. The Federal Capital Territory elects one more. That’s how we get to 109.'],ndiSource(6),lists],
  [['Le elezioni negli Stati','State elections'],['28 su 36','28 of 36'],
   ['Il calendario del 6 febbraio 2027 riporta 28 elezioni per la carica di governatore. Controlla il calendario di ciascuno dei 36 Stati.','There are 28 governorship contests scheduled for 6 February. Nigeria has 36 states. To see which voters have a governor on their ballot, we need the state calendars.'],ndiSource(7),[sources[0][0],'INEC · 2027']],
  [['La rappresentanza','Representation'],['9,6%','9.6%'],
   ['Nel rapporto del 5 dicembre il National Democratic Institute stima che le donne rappresentino il 9,6 per cento delle candidature. Per sapere quante sono state elette ci serve un altro documento, il risultato dello scrutinio.','In its 5 December assessment the National Democratic Institute puts women at 9.6 percent of candidates. We need a different source to count elected women. Let’s check the results by seat.'],ndiSource(14)]
 ]}
];

// Additional evidence in the editor's December 2026 file. Keep the two versions
// of the roll and the CVR cohorts distinct, even if a report conflates them.
const channels=[sources[2][0],'Channels TV · 15.12.2026'];
const staffing=['https://yiaga.org/news/press-statement-nationwide-mock-accreditation-activation','Yiaga Africa · 27.11.2026'];
topics[0].entries.push(
 [['Il controllo per sesso','Checking the split by sex'],['48.576.523','48,576,523'],
 ['Channels TV riporta 48.576.523 donne e 52.102.801 uomini nel registro. Se li sommiamo ritroviamo esattamente il totale pubblicato. Proviamo con le fasce di età.',
 'Channels TV lists 48,576,523 women and 52,102,801 men. Together they match the published roll exactly. Let’s run the same check by age.'],channels],
 [['I conti per età','Adding the age groups'],['+970.030','+970,030'],
 ['Le quattro fasce riportate da Channels TV il 15 dicembre sommano 101.649.354. Lo scarto riguarda la tabella pubblicata. Per spiegarlo chiederei all’INEC i dati originali e le eventuali rettifiche.',
 'The four age groups printed by Channels TV on 15 December add up to 101,649,354. The discrepancy is in the published breakdown. I’d ask INEC for the original table and any corrections.'],channels],
 [['Quando ci si iscriveva?','When did people register?'],['3 fasi','3 stages'],
 ['Tra agosto 2025 e luglio 2026 ci sono state tre fasi di registrazione. Anche chi era già iscritto poteva aggiornare i dati. Un aggiornamento e una nuova iscrizione sono operazioni diverse.',
 'Registration ran in three phases from August 2025 to July 2026. People already registered could update their details. An update and a new registration are different transactions.'],ndiSource(8)],
 [['Solo le nuove iscrizioni','New registrations only'],['9.162.888','9,162,888'],
 ['A settembre l’INEC segnalava 10.772.421 nuove iscrizioni da verificare. A novembre ne indicava 9.162.888 dopo i controlli. Qui stiamo seguendo soltanto le nuove iscrizioni.',
 'In September INEC reported 10,772,421 new registrations awaiting checks. In November it reported 9,162,888 after checks. We’re following only the new registrations here.'],ndiSource(8)]
);
topics[1].entries.push(
 [['Quante persone per dispositivo?','How many per device?'],['850','850'],
 ['Il BVAS serve a verificare l’identità al seggio. Per il 2027 l’INEC ha previsto un dispositivo ogni 850 iscritti. Nel 2023 il parametro era uno ogni mille. Per misurare le code servono anche i tempi di attesa.',
 'Polling staff use BVAS devices to check identity. INEC planned one for every 850 registered voters in 2027, compared with one per 1,000 in 2023. We’d need waiting times to measure queues.'],ndiSource(9)],
 [['La consegna ai seggi','Delivery to the polls'],['57.000','57,000'],
 ['L’INEC ha annunciato l’acquisto di 57.000 nuovi dispositivi BVAS. Prima di scrivere che tutti funzionavano chiederei i registri delle consegne e i verbali dei seggi.',
 'INEC announced the purchase of 57,000 new BVAS devices. Before saying they all worked, I’d ask to see delivery logs and polling station reports.'],ndiSource(9)],
 [['Quali materiali?','Which materials?'],['95%','95%'],
 ['All’inizio di dicembre l’INEC riferiva di aver prodotto e consegnato agli Stati il 95% dei materiali non sensibili. Le schede elettorali rientrano invece tra i materiali sensibili.',
 'In early December INEC reported producing and delivering 95% of non-sensitive supplies to the states. Ballot papers belong to the separate category of sensitive supplies.'],ndiSource(10)],
 [['Chi elabora le segnalazioni?','Who processes reports?'],['347 + 60','347 + 60'],
 ['Per la prova Yiaga Africa annunciava 347 osservatori e un gruppo di 60 addetti ai dati. Il numero di persone impiegate non ci dice da solo quanti seggi sono stati osservati.',
 'Yiaga Africa announced 347 observers and 60 data clerks for the exercise. A staffing figure alone tells us little about the number of polling units observed.'],staffing]
);
topics[2].entries.push(
 [['Le liste definitive','The final lists'],['31 ott','31 Oct'],
 ['Nell’archivio dell’INEC del 31 ottobre 2026 ci sono cinque elenchi. Si può cercare una candidatura alla presidenza, al Senato, alla Camera, al governo di uno Stato o alla sua assemblea.',
 'INEC’s 31 October 2026 archive separates five lists. You can look up a candidate for president, Senate, House, state governor or state assembly.'],lists],
 [['Il tempo per verificare','Time to check'],['150 → 60','150 → 60'],
 ['Secondo il NDI, con la legge elettorale del 2026 l’anticipo richiesto per pubblicare le liste dei candidati scende da 150 a 60 giorni. Sono 90 giorni in meno per controllarle se si arriva alla scadenza.',
 'NDI reports that the 2026 Electoral Act cut the required lead time for candidate lists from 150 to 60 days. That leaves 90 fewer days for scrutiny if lists appear at the deadline.'],ndiSource(7)],
 [['Fuori dal turno generale','Off-cycle states'],['8 Stati','8 states'],
 ['Anambra, Bayelsa, Edo, Ekiti, Imo, Kogi, Ondo e Osun seguono un altro calendario per i governatori. Secondo il NDI, i loro mandati non erano in scadenza con il turno generale.',
 'Anambra, Bayelsa, Edo, Ekiti, Imo, Kogi, Ondo and Osun have different calendars for governor. NDI explains that their governors’ terms were due to end outside the general election cycle.'],ndiSource(7)],
 [['Chi osserva la campagna?','Who watches the campaign?'],['821','821'],
 ['Prima del voto Yiaga Africa ha distribuito 821 osservatori di lungo periodo nelle 774 aree di governo locale. Questa rete segue la fase preelettorale. Per la prova di novembre c’era un campione a parte.',
 'Yiaga Africa deployed 821 long-term observers across 774 local government areas before the elections. The November rehearsal used a separate sample.'],ndiSource(13)]
);
