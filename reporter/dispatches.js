import {sources,roll2023,roll2027,topics} from './election.js?v=5';

export const festival='https://www.journalismfestival.com/faq/';
export const issue='2026-12-16';
const gmTime=['https://iec.gm/electoral-calendar-2026-2027/','IEC Gambia'];
const gmHouse=['https://assembly.gm/index.php/about/elections','National Assembly'];
const frTime=['https://www.service-public.gouv.fr/particuliers/actualites/A15053','Service Public · 02.07.2026'];
const frRules=['https://www.service-public.gouv.fr/particuliers/vosdroits/F1940','Service Public · 27.11.2026'];
const fiTime=['https://www.hel.fi/en/decision-making/get-involved/elections-and-voting','Helsinki'];
const fiDist=['https://www.finlex.fi/fi/lainsaadanto/2026/968','Finlex · 968/2026'];
const fiSeats=['https://valtioneuvosto.fi/-/1410853/eduskuntavaalit-kustakin-vaalipiirista-valittavien-kansanedustajien-maarat-nyt-selvilla-','Oikeusministeriö · 02.11.2026'];
const ngReg=[sources[2][0],'Channels TV · 15.12.2026'];
const ngMock=topics[1].entries[2].slice(3);
const ngVote=[[sources[0][0],'INEC'],topics[2].entries[2][3]];
export const ages=[28928259,42030157,23429144,7261794];
export const constituencies=[['Helsinki',23],['Uusimaa',37],['Varsinais-Suomi',18],['Satakunta',8],['Häme',13],['Pirkanmaa',20],['Kaakkois-Suomi',15],['Savo-Karjala',15],['Vaasa',16],['Keski-Suomi',10],['Oulu',18],['Lappi',6],['Åland',1]];
// Each clue is selectable. The first field is the short key, the second is
// the reporter's observation. All examples are clearly separate from results.
function lead(name,prompt,samples,question,options,answer,hint,report,refs,widget='inspect'){
 return {name,prompt,samples,question,options,answer,hint,report,refs,widget}
}
export function dossiers(t){
 return {
 gm:{
  country:t('Gambia','The Gambia'),date:t('10 apr','10 Apr'),election:t('Assemblea nazionale','National Assembly'),
  pitch:t('Ho 58 posti in aula e solo 53 collegi. Mi aiuti a scrivere il titolo per il voto del 10 aprile?','I have 58 seats in the chamber but only 53 constituencies. Help me write a headline for the 10 April vote.'),
  graph:{labels:[t('Eletti','Elected'),t('Nominati','Appointed')],values:[53,5],max:60,unit:t('Composizione dell’Assemblea','Assembly composition'),
   speech:[t('I 53 collegi assegnano un seggio ciascuno. Qualcuno ha contato anche le nomine.','Each of the 53 constituencies returns one member. Someone counted appointments too.'),t('Il presidente nomina cinque membri. Li includerei nella composizione dell’aula.','The president appoints five members. I’d include them in the chamber total.')]},
  lines:[
   lead(t('Che cosa si vota?','Which election?'),
    t('Ho trovato una foto di una fila al seggio. La didascalia dice «presidenziali, 10 aprile». Controlla le date dell’IEC con me.','I found a photo of a queue at a polling station. The caption says “Presidential election, 10 April.” Check the IEC dates with me.'),
    [[t('5 dic 2026','5 Dec 2026'),t('Presidenziali nel calendario dell’IEC. La foto da sola non identifica l’elezione.','The IEC lists a presidential election. The photo alone can’t identify the contest.')],
     [t('9 apr 2027','9 Apr 2027'),t('Giornata di silenzio elettorale. L’ultimo giorno di campagna in calendario è l’8 aprile.','Cooling-off day. The last scheduled campaign day is 8 April.')],
     [t('10 apr 2027','10 Apr 2027'),t('L’IEC indica il rinnovo dell’Assemblea nazionale. Per datare la foto ci serve ancora l’originale.','The IEC lists the National Assembly election. We still need the original photo to date it.')]],
    t('Che cosa possiamo confermare per il 10 aprile?','What can we confirm for 10 April?'),
    [t('La foto ritrae le presidenziali','The photo shows the presidential vote'),t('È la data prevista per le legislative','It’s the scheduled parliamentary vote')],
    1,t('Confronta dicembre e aprile. Il calendario identifica la consultazione. Per la foto chiederei i metadati.','Compare December and April. The schedule identifies the contest. I’d request the photo metadata.'),
    t('Il 10 aprile è la data delle legislative nel calendario IEC. Per pubblicare la foto dobbiamo ancora verificarne la provenienza.','The IEC schedules the parliamentary election for 10 April. We still need to verify the photo’s origin before publication.'),[gmTime]),
   lead(t('I cinque seggi in più','Five extra seats'),
    t('In redazione hanno scritto «58 deputati eletti». Tocca le due categorie per ricostruire l’Assemblea.','Our draft says “58 members elected.” Tap both groups to reconstruct the Assembly.'),
    [[t('Collegi','Constituencies'),t('53 rappresentanti scelti nei collegi.','53 members chosen in constituencies.'),53],
    [t('Nomine','Appointments'),t('5 membri nominati dal presidente.','5 members appointed by the president.'),5]],
    t('Quanti seggi dipendono dal voto nei collegi?','How many seats depend on constituency votes?'),
    ['53','58'],0,t('Hai contato anche le nomine del presidente. Togli quel gruppo dal totale.','You included the presidential appointments. Deselect that group.'),
    t('L’Assemblea ha 58 membri. Gli elettori ne scelgono 53, il presidente ne nomina 5.','The Assembly has 58 members. Voters elect 53 and the president appoints five.'),[gmHouse],'sum'),
   lead(t('Vincere con il 40%','Winning with 40%'),
    t('Proviamo con un collegio immaginario. Cento voti validi, tre candidati. Tocca i nomi per confrontare i loro voti.','Try an imaginary constituency. One hundred valid votes, three candidates. Tap the names to compare their totals.'),
    [['A · 40',t('A è in testa con 40 voti su 100.','A leads with 40 votes out of 100.')],['B · 35',t('B ha cinque voti in meno di A.','B trails A by five votes.')],['C · 25',t('C è terzo con un quarto dei voti.','C is third with a quarter of the vote.')]],
    t('Chi ottiene il seggio in questo esempio?','Who takes this seat in our example?'),
    [t('Nessuno, serve più del 50%','Nobody, it takes over 50%'),t('A, con 40 voti','A, with 40 votes')],1,
    t('Guarda chi ha più voti nel singolo collegio. Qui basta la maggioranza relativa.','Look for the largest tally in this constituency. A plurality is enough here.'),
    t('In ogni collegio vince chi prende più voti. Nel nostro esempio A conquisterebbe il seggio con il 40%.','Most votes wins in each constituency. In our example A would take the seat with 40%.'),[gmHouse],'sample')
  ]},
 fi:{
  country:t('Finlandia','Finland'),date:t('7–13, 18 apr','7–13, 18 Apr'),election:t('Parlamento','Parliament'),
  pitch:t('Un seggio aperto il 12 aprile e le elezioni il 18. Le due date possono essere entrambe giuste? Vediamo dove è stata scattata la foto.','A polling station open on 12 April and an election on the 18th. Can both dates be right? Let’s check where the picture was taken.'),
  graph:{labels:['Helsinki','Uusimaa'],values:[23,37],max:40,unit:t('Seggi parlamentari assegnati ai collegi','Seats allocated to constituencies'),
   speech:[t('A Helsinki spettano 23 seggi. Apri la tabella completa per confrontarli con quelli degli altri collegi.','Helsinki has 23 seats. Open the full table to compare it with other districts.'),t('L’Uusimaa ha 37 seggi, 14 più di Helsinki. Siamo ancora alla ripartizione territoriale.','Uusimaa has 37 seats, 14 more than Helsinki. We’re looking at geographic allocation.')]},
  lines:[
   lead(t('La foto del 12 aprile','The 12 April photo'),t('La didascalia dice «voto anticipato, 12 aprile». Prova a cambiare luogo.','The caption reads “Advance voting, 12 April.” Try changing the location.'),
    [[t('In Finlandia','In Finland'),t('Dal 7 al 13 aprile sono previsti sette giorni di voto anticipato. Il 12 rientra nella finestra.','Seven days of advance voting are scheduled from 7 to 13 April. The 12th falls inside that window.')],
     [t('All’estero','Abroad'),t('All’estero il periodo previsto va dal 7 al 10 aprile. Per una foto del 12 chiederei spiegazioni.','The scheduled overseas period runs from 7 to 10 April. I’d ask for more evidence about a photo dated the 12th.')],
     [t('Giorno del voto','Election day'),t('Il voto ordinario è previsto domenica 18 aprile, il giorno dopo la chiusura del festival.','Election day is Sunday 18 April, the day after the festival closes.')]],
    t('Dove è compatibile con il calendario la data del 12?','Where does the 12th fit the schedule?'),
    [t('In un seggio in Finlandia','At a polling station in Finland'),t('In un seggio all’estero','At a polling station abroad')],0,
    t('Controlla il termine del voto all’estero. È tre giorni prima di quello in Finlandia.','Check when overseas voting ends. It finishes three days earlier than in Finland.'),
    t('Il 12 aprile è compatibile con il voto anticipato in Finlandia. Verificherei comunque luogo e autore della foto.','12 April fits advance voting in Finland. I’d still verify the location and the photographer.'),[fiTime]),
   lead(t('Il seggio mancante','The missing seat'),t('I dodici collegi elencati nel decreto sommano 199 seggi. Il Parlamento ne ha 200. Apri il prospetto e trova il tredicesimo collegio.','The twelve districts listed in the decree add up to 199 seats. Parliament has 200. Open the breakdown and find the thirteenth district.'),
    [[t('Decreto','Decree'),t('Il decreto 968/2026 elenca dodici collegi, da Helsinki alla Lapponia.','Decree 968/2026 lists twelve constituencies from Helsinki to Lapland.'),199],
    ['Åland',t('Il prospetto del ministero riporta anche le isole Åland, con un seggio.','The ministry’s breakdown adds the Åland Islands with one seat.'),1]],
    t('Che cosa spiega il seggio mancante?','What accounts for the missing seat?'),
    [t('Un risultato annullato','A cancelled result'),t('Il collegio delle Åland','The Åland constituency')],1,
    t('Stiamo leggendo una ripartizione precedente al voto. Cerca Åland nella seconda fonte.','These allocations predate the vote. Look for Åland in the second source.'),
    t('I 199 seggi dei dodici collegi più il seggio delle Åland fanno 200. I due documenti hanno coperture diverse.','The twelve districts’ 199 seats plus Åland’s one make 200. The two documents have different scopes.'),[fiDist,fiSeats],'seats'),
   lead(t('Un seggio cambia collegio','A seat changes districts'),t('Rispetto al 2023 un collegio guadagna un seggio e un altro lo perde. Controlla le due variazioni.','Compared with 2023, one district gains a seat and another loses one. Check both changes.'),
    [['Varsinais-Suomi',t('Da 17 a 18 seggi. Il ministero ha usato i dati demografici del 31 ottobre 2026.','From 17 to 18 seats. The ministry used population records from 31 October 2026.'),1],
    ['Häme',t('Da 14 a 13 seggi. La ripartizione è precedente al voto di aprile.','From 14 to 13 seats. The allocation predates the April vote.'),-1]],
    t('Che cosa è cambiato?','What changed?'),[t('La distribuzione territoriale','The geographic distribution'),t('Il totale dei parlamentari','The size of Parliament')],0,
    t('Somma le variazioni. Quanto fa un seggio in più e uno in meno?','Add the changes. What does one gain and one loss give us?'),
    t('Varsinais-Suomi guadagna un seggio e Häme ne perde uno. Il Parlamento resta di 200 membri.','Varsinais-Suomi gains a seat and Häme loses one. Parliament keeps its 200 members.'),[fiSeats,fiDist],'delta')
  ]},
 fr:{
  country:t('Francia','France'),date:t('17–18 apr','17–18 Apr'),election:t('Presidenziali','Presidential election'),
  pitch:t('Sabato 17 o domenica 18? Ho due date per il primo turno. Prima di correggere il pezzo, controlliamo il luogo.','Saturday the 17th or Sunday the 18th? Two dates for round one. Before we correct the story, let’s check the location.'),
  graph:{labels:[t('Schede','Ballots'),t('Voti validi','Valid votes')],values:[100,90],max:100,unit:t('Esempio inventato · conteggio di prova','Fictional example · practice count'),
   speech:[t('Nel nostro esempio ci sono cento schede nell’urna. Sei sono bianche e quattro nulle.','Our example has a hundred ballots. Six are blank and four are invalid.'),t('Restano novanta voti validi. Quanti ne servirebbero per superare la metà?','That leaves ninety valid votes. How many would it take to get more than half?')]},
  lines:[
   lead(t('Due date per il primo turno','Two dates for round one'),
    t('Immagina l’ultimo giorno del festival. Stiamo preparando un lancio su una foto di un seggio in Martinica. Quale data cerchi?','It’s the festival’s last day in our story. We’re writing a caption for a polling station in Martinique. Which date are you looking for?'),
    [[t('Parigi','Paris'),t('A Parigi il primo turno è previsto per domenica 18 aprile.','Paris is scheduled to vote on Sunday 18 April.')],
    [t('Martinica','Martinique'),t('In Martinica è previsto sabato 17 aprile per via del fuso orario.','In Martinique the scheduled date is Saturday 17 April because of the time difference.')],
    [t('Guadalupa','Guadeloupe'),t('Anche in Guadalupa il calendario prevede sabato 17 aprile.','Guadeloupe is also scheduled for Saturday 17 April.')]],
    t('Una foto dalla Martinica datata 17 aprile è plausibile?','Could a polling photo from Martinique be dated 17 April?'),
    [t('Sì, controllo il luogo esatto','Yes, I’ll check the exact location'),t('No, in Francia si vota solo il 18','No, France only votes on the 18th')],0,
    t('Controlla il calendario per la Martinica. Sarebbe un errore applicare ovunque l’orario di Parigi.','Check Martinique’s calendar. We can’t apply the Paris schedule everywhere.'),
    t('Martinica e Guadalupa votano il 17 aprile secondo il calendario. A Parigi è previsto il 18. Una data da sola non autentica la foto.','Martinique and Guadeloupe are scheduled for 17 April, Paris for the 18th. A date alone can’t authenticate a photo.'),[frTime]),
   lead(t('La maggioranza di che cosa?','A majority of what?'),
    t('Immagina 100 schede, di cui 6 bianche e 4 nulle. Tocca le due categorie da escludere per calcolare la soglia.','Imagine 100 ballots, with 6 blank and 4 invalid. Tap the two categories to exclude and calculate the threshold.'),
    [[t('Bianche','Blank'),t('Le schede bianche si contano a parte.','Blank ballots are counted separately.'),-6],[t('Nulle','Invalid'),t('Le schede nulle restano fuori dai voti validi.','Invalid ballots are excluded from valid votes.'),-4]],
    t('Con quanti voti si supera la metà in questo esempio?','How many votes put a candidate over half in this example?'),
    [t('45 voti','45 votes'),t('46 voti','46 votes'),t('51 voti','51 votes')],1,
    t('Devi superare la metà dei voti validi. Riparti da 100, togli 6 e 4 e dividi per due.','You need more than half of valid votes. Start with 100, subtract 6 and 4 and divide by two.'),
    t('Nell’esempio restano 90 voti validi. Quarantacinque è la metà esatta. La maggioranza assoluta comincia a 46.','Our example has 90 valid votes. Forty-five is exactly half. An absolute majority starts at 46.'),[frRules],'majority'),
   lead(t('Il ballottaggio è certo?','Is a runoff certain?'),t('Vedo una seconda data in calendario. La redazione mi chiede se i candidati torneranno sicuramente alle urne.','There’s a second date on the calendar. My editor wants to know whether a second round is certain.'),
    [[t('Primo turno','Round one'),t('Se una persona ottiene più della metà dei voti validi, è eletta al primo turno.','A candidate with over half of valid votes wins in the first round.')],
    [t('1 maggio','1 May'),t('In Martinica e Guadalupa, il secondo turno è previsto per sabato 1° maggio, se necessario.','If needed, the second round in Martinique and Guadeloupe is scheduled for Saturday 1 May.')],
    [t('2 maggio','2 May'),t('A Parigi l’eventuale secondo turno cade domenica 2 maggio, due settimane dopo il primo.','Paris would vote again on Sunday 2 May, two weeks after the first round.')]],
    t('Come lo scriviamo prima dello scrutinio?','How do we word it before the count?'),
    [t('È previsto un eventuale secondo turno','A second round is scheduled if needed'),t('Due candidati sono già al ballottaggio','Two candidates are already in the runoff')],0,
    t('La data è disponibile. Per stabilire se servirà la seconda votazione controlla la soglia al primo turno.','We have the date. Check the first-round threshold to decide whether another vote is needed.'),
    t('Se nessuno supera metà dei voti validi, i due candidati in testa possono accedere al secondo turno.','If nobody wins over half of valid votes, the two leading candidates can enter the second round.'),[frTime,frRules])
  ]},
 ng:{
  country:'Nigeria',date:t('16 gen · 6 feb','16 Jan · 6 Feb'),election:t('Federali e statali','Federal and state votes'),
  pitch:t('Apro il fascicolo preparato prima del voto. Le fasce d’età pubblicate da Channels TV danno un totale diverso dal registro. Rifacciamo il conto?','Let’s reopen the pre-election file. The age groups printed by Channels TV give a different total from the voter roll. Can we reproduce that?'),
  graph:{labels:['2023','2027'],values:[roll2023,roll2027],max:110000000,unit:t('Iscritti nei registri nazionali','National voter rolls'),
   speech:[t('Nel 2023 gli iscritti erano 93.469.008. Confrontali con il registro del 2027.','In 2023 there were 93,469,008 registered voters. Compare that with the 2027 roll.'),t('Il registro per il 2027 conta 100.679.324 iscritti. L’aumento netto è di 7.210.316.','The 2027 roll lists 100,679,324 people. The net increase is 7,210,316.')]},
  lines:[
   lead(t('Il registro torna?','Does the roll add up?'),t('Somma le quattro fasce d’età che Channels TV ha pubblicato il 15 dicembre 2026. Poi confrontale con i 100.679.324 iscritti annunciati.','Add the four age groups printed by Channels TV on 15 December 2026. Compare the sum with the announced 100,679,324 registered voters.'),
    ages.map((n,i)=>[['18–34','35–49','50–69','70+'][i],t('Fascia selezionata dalla tabella di Channels TV.','Age bracket from the Channels TV breakdown.'),n]),
    t('Che cosa mandiamo in redazione?','What do we tell the newsroom?'),
    [t('Abbiamo trovato 970.030 voti falsi','We found 970,030 fake votes'),t('Le fasce superano il totale di 970.030. Chiediamo la tabella originale','The age groups exceed the total by 970,030. Ask for the original table')],1,
    t('Stiamo verificando una tabella sugli iscritti. Non abbiamo schede votate, né una spiegazione dello scarto.','This is a table about registration. We have neither cast ballots nor an explanation for the gap.'),
    t('Le fasce pubblicate sommano 101.649.354. Lo scarto è 970.030. Chiediamo all’INEC la tabella originale e le eventuali rettifiche.','The published groups total 101,649,354. The gap is 970,030. Let’s request the original table and any corrections from INEC.'),[ngReg,[sources[1][0],'Radio Nigeria']],'ages'),
   lead(t('La prova ai seggi','The rehearsal'),t('«Alle nove e mezza era aperto il 36% dei seggi». In questa frase mancano due dettagli. Segui il campione.','“At 9:30, 36% of polling stations were open.” Two details are missing. Trace the sample.'),
    [[t('17.676','17,676'),t('Il 28 novembre 2026 l’INEC ha svolto una simulazione in 17.676 seggi.','INEC ran a rehearsal at 17,676 polling units on 28 November 2026.')],['300',t('Yiaga Africa ha osservato un campione di 300 seggi durante la prova.','Yiaga Africa observed a sample of 300 polling units during the test.')],['36%',t('Il NDI riporta questa percentuale per i seggi osservati da Yiaga alle 9.30, un’ora dopo l’apertura prevista.','NDI gives this percentage for the sites observed by Yiaga at 9:30, an hour after scheduled opening.')]],
    t('A quali seggi si riferisce il 36%?','Which sites does 36% refer to?'),[t('Al campione di Yiaga durante la prova','Yiaga’s sample in the rehearsal'),t('A tutti i seggi durante le elezioni','All polling stations on election day')],0,
    t('Cerca chi ha fatto la rilevazione e quando. Il 28 novembre era una simulazione.','Check who collected the data and when. The November exercise was a rehearsal.'),
    t('Alle 9.30 della prova risultava aperto il 36% dei seggi osservati da Yiaga, secondo il NDI.','At 9:30 during the rehearsal, 36% of the sites observed by Yiaga were open, according to NDI.'),ngMock),
   lead(t('Quali Stati votano?','Which states vote?'),t('Il calendario separa voto federale e voto statale. Prova a ricostruire quante elezioni per i governatori rientrano nel turno generale.','The calendar separates federal and state votes. Work out how many governorships are on the general election schedule.'),
    [[t('16 gennaio','16 January'),t('Presidenza e Assemblea nazionale. Il turno federale riguarda i 36 Stati e il territorio della capitale.','President and National Assembly. The federal vote covers all 36 states and the Federal Capital Territory.')],
    [t('6 febbraio','6 February'),t('Il calendario distingue governatori e assemblee statali. I mandati dei governatori di otto Stati seguono un altro ciclo.','The schedule distinguishes governors from state assemblies. Eight governors’ terms follow a different cycle.')],
    [t('8 eccezioni','8 exceptions'),'Anambra, Bayelsa, Edo, Ekiti, Imo, Kogi, Ondo, Osun.']],
    t('Quanti governatori sono nel calendario del 6 febbraio?','How many governors are on the 6 February schedule?'),['36','28'],1,
    t('Parti dai 36 Stati. Togli gli otto in cui il mandato segue un calendario diverso.','Start with 36 states. Subtract the eight whose terms follow a different schedule.'),
    t('Nel turno generale sono previsti 28 governatori. Per gli altri otto Stati controlliamo le date separatamente.','The general schedule covers 28 governorships. We check the other eight state calendars separately.'),ngVote)
  ]}
 }
}
