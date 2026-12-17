// Public publisher feeds only. This endpoint never accepts a URL from a visitor.
const sources=[
 ['ng','The Punch','https://rss.punchng.com/v1/category/politics','punchng.com'],
 ['ng','Channels TV','https://www.channelstv.com/category/politics/feed/','channelstv.com'],
 ['gm','The Standard','https://standard.gm/feed/','standard.gm'],
 ['gm','Foroyaa','https://foroyaa.net/feed/','foroyaa.net'],
 ['fi','Yle News','https://feeds.yle.fi/uutiset/v1/recent.rss?publisherIds=YLE_NEWS','yle.fi'],
 ['fi','Yle Uutiset','https://feeds.yle.fi/uutiset/v1/recent.rss?publisherIds=YLE_UUTISET','yle.fi'],
 ['fr','Le Monde','https://www.lemonde.fr/politique/rss_full.xml','lemonde.fr'],
 ['fr','franceinfo','https://www.franceinfo.fr/politique.rss','franceinfo.fr']
];
const fold=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[‐‑–—-]/g,' ');
const hotWords={
 ng:/\b(?:inec|bvas|irev|nigeria[nrs]* (?:elections?|voters?)|2027 (?:general |presidential |governorship |senate |national assembly )?(?:elections?|polls?|primaries|race)|(?:elections?|polls?|voter registration|primaries) (?:in |for |ahead of )?(?:nigeria|2027)|electoral act)\b/,
 gm:/\b(?:national assembly|parliamentary|legislative|assembly seat|assembly polls|iec|gambian voters?)\b/,
 fi:/eduskuntavaal|ennakkoaanest|(?:parliamentary|general) election|finnish (?:polls|election|voters?)|elections? in finland/,
 fr:/\b(?:presidentielle(?:s)?(?: de)? 2027|(?:election |scrutin )?presidentiel(?:le)?(?:s)?\b.*(?:elysee|francais|france|2027)|elysee .{0,26}2027|2027 .{0,28}presidentielle|candidat.{0,30}elysee|course a l.elysee)\b/
};
function relevant(country,title,context=''){
 const h=fold(title),s=h+' '+fold(context.slice(0,320));
 if(!hotWords[country]||!hotWords[country].test(s))return false;
 const foreign=/\b(?:senegal|russia|us|british|american|kenya|ghana|uganda|sierra leone|south africa|israel|indian|united states|german|european|uk|swedish|turkey|turkish|portugal|poland|ukrain\w*|bresil|americain\w*|yhdysval\w*|ruotsin|unkarin|saksan|venajan|ranskan|viron|italian|espagnole|espagnol|senegalaise|algerienne|roumaine)\b/;
 if(foreign.test(h)&&!({fi:/eduskuntavaal|finland|finnish/,gm:/gambia|banjul/,ng:/nigeria|inec/,fr:/elysee|france|francaise/})[country].test(h))return false;
 if(country==='fi'&&!/eduskuntavaal|finnish (?:polls|election|voters?)|elections? in finland|finland.s (?:general|parliamentary) election/.test(s))return false;
 if(country==='gm'&&(!/election|voters?|polling|ballot|polls|campaign|constituenc|nominat|voting/.test(h)||(/presidential|council election|local government/.test(h)&&!/legislative|parliamentary|assembly/.test(h))))return false;
 if(country==='ng'&&/\b(?:2023|2024|2025|by election|off cycle|council polls)\b/.test(h)&&!h.includes('2027'))return false;
 return /election|voters?|electoral|ballot|polling|polls|voting|presidenti|elysee|eduskuntavaal|aanest|vaaliv|vaalipiir|inec|bvas|irev|primaries|campagne|scrutin|candidat|2027|parliamentary|assembly seat/.test(h);
}
// These are topic matches in a headline, never an adjudication of misconduct.
function classify(headline){
 const s=fold(headline);
 if(/disinforma|misinforma|fake news|fact check|false claim|deepfake|\bbots?\b|infox|intox\b|desinforma|fausse[s]? (?:information|nouvelle)|valeuut|valeinfo/.test(s))return 'bots';
 if(/malfeasance|malpractic|fraud|rigging|rigged|irregularit|ballot (?:stuff|snatch)|vote (?:buy|sell|trad)|briber|intimidat|voter suppression|electoral violence|poll violence|bourrage|achat de voix|trucage|corruption electorale|vaalivilp|vaalipeto|aanestysvilp|vaalihairin|painostus|lahjonta|vaalirikos/.test(s))return 'fog';
 if(/results?\b|counting|tally|turnout|resultats?|depouillement|participation|aanestysprosent|tulos|tulok|laskent/.test(s))return 'echo';
 return 'fragment'
}
function plain(x){
 return x.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/<[^>]{0,800}>/g,' ')
 .replace(/&(#x[\da-f]+|#\d+|lt|gt|amp|quot|apos|nbsp);/gi,(_,k)=>{
  if(k[0]!=='#')return {lt:'<',gt:'>',amp:'&',quot:'"',apos:"'",nbsp:' '}[k.toLowerCase()];
  const i=k[1].toLowerCase()==='x'?parseInt(k.slice(2),16):Number(k.slice(1));
  return i>0&&i<1114112?String.fromCodePoint(i):' '
 }).replace(/<[^>]{0,800}>/g,' ').replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/\s+/g,' ').trim()
}
const field=(s,k)=>plain(s.match(new RegExp('<'+k+'(?:\\s[^>]*)?>([\\s\\S]*?)</'+k+'>','i'))?.[1]||'');
function parseFeed(xml,source,now){
 const [country,publisher,,host]=source, stories=[];
 if(!/<(?:rss|feed|rdf:RDF)\b/i.test(xml))throw Error('not a feed');
 for(const part of xml.split(/<(?:item|entry)\b[^>]*>/i).slice(1,101)){
  const item=part.split(/<\/(?:item|entry)>/i,1)[0];
  const title=field(item,'title').slice(0,260);
  const published=field(item,'pubDate')||field(item,'published')||field(item,'dc:date');
  if(!/\d\d:\d\d/.test(published)||!/(?:GMT|UTC|Z|[+-]\d\d:?\d\d)$/i.test(published))continue;
  const time=Date.parse(published);
  if(!Number.isFinite(time)||time>now||now-time>=7*86400000||!relevant(country,title,field(item,'description')||field(item,'summary')))continue;
  let url;
  try{url=new URL(field(item,'link')||plain(item.match(/<link\b[^>]*href=["']([^"']+)/i)?.[1]||''))}catch{continue}
  if(!['https:','http:'].includes(url.protocol)||url.username||url.password||url.port||!(url.hostname===host||url.hostname.endsWith('.'+host)))continue;
  url.protocol='https:';url.hash='';
  for(const key of [...url.searchParams.keys()])if(/^utm_|^fbclid$/.test(key))url.searchParams.delete(key);
  if(url.href.length>1500)continue;
  stories.push({country,publisher,title,time,url:url.href,kind:classify(title)})
 }
 return stories.sort((a,b)=>b.time-a.time).slice(0,12)
}
async function readSource(source,requestFeed){
 const ctl=new AbortController(),timeout=setTimeout(()=>ctl.abort(),4800);
 try{
  const res=await requestFeed(source[2],{signal:ctl.signal,headers:{accept:'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9'},redirect:'follow'});
  if(!res.ok||!res.body)throw Error('no feed');
  const reader=res.body.getReader(),decoder=new TextDecoder();
  let total=0,xml='';
  for(;;){
   const {done,value}=await reader.read();
   if(done)break;
   total+=value.length;
   if(total>2200000){await reader.cancel();throw Error('feed too large')}
   xml+=decoder.decode(value,{stream:true})
  }
  return parseFeed(xml+decoder.decode(),source,Date.now())
 }finally{clearTimeout(timeout)}
}
async function collect(requestFeed=fetch){
 const results=await Promise.allSettled(sources.map(s=>readSource(s,requestFeed)));
 const ok=[],missed=[],stories=[],urls=new Set(),titles=new Set();
 results.forEach((result,i)=>{
  if(result.status==='rejected'){missed.push(sources[i][1]);return}
  ok.push(sources[i][1]);
  for(const item of result.value){
   const title=item.country+':'+fold(item.title);
   if(urls.has(item.url)||titles.has(title))continue;
   urls.add(item.url);titles.add(title);stories.push(item)
  }
 });
 return {checkedAt:Date.now(),ok,missed,stories:stories.sort((a,b)=>b.time-a.time)}
}
let cache, pending;
export default async function handler(req,res) {
 if(!['GET','HEAD'].includes(req.method))return res.status(405).end();
 if(!cache||Date.now()-cache.checkedAt>45000){
   pending??=collect().finally(()=>{pending=null});
   cache=await pending;
 }
 res.setHeader('Cache-Control','public, max-age=0, s-maxage=45, stale-while-revalidate=60');
 res.status(200).json({...cache,serverNow:Date.now()});
}
