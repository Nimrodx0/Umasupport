'use strict';
// One-off owner-requested investigation of exactly the 25 historical exceptions.
// No production intake, no persistence of source JSON, no publication.
const fs=require('node:fs');
const crypto=require('node:crypto');
const {checkRobots}=require('../src/d069_card_json_transport.cjs');
const {extractBuildId,cardJsonUrl,inspectCardJson}=require('../src/official_gametora_card_json.cjs');
const read=p=>JSON.parse(fs.readFileSync('poc/'+p,'utf8'));
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const titleKey=s=>sha(s.normalize('NFKC').replace(/[\s\p{P}\p{S}]/gu,''));
const old=read('data/curation/adjudicated/30318-30320.v1.json').cards;
old.push(read('data/curation/adjudicated/30321.v1.json'));
const chain=read('data/curation/phase2_chain_event_headings.v1.json').cards;
const normal=read('preview/phase2-eight-events.v1.json').cards;
const satono=read('data/curation/adjudicated/30221_chain.v1.json');
const special=read('data/curation/adjudicated/30180_special_cornering.v1.json');
const repair=read('data/curation/adjudicated/30080_choice_repair.v1.json');
const targets=old.map(c=>({id:c.cardId,url:c.gameToraWebsite.url,expected:c.events.map(e=>({title:e.section==='CHAIN'?chain.find(x=>x.cardId===c.cardId).titles[e.ordinal-1]:normal.find(x=>x.cardId===c.cardId).events.find(x=>x.ordinal===e.ordinal).title,cat:e.section==='CHAIN'?'arrows':'random',ordinal:e.ordinal,choices:e.choiceCount,alternatives:e.alternatives}))}));
targets.push({id:satono.cardId,url:satono.gameToraWebsite.url,expected:satono.events.map(e=>({title:chain.find(x=>x.cardId===satono.cardId).titles[e.chainStageOrdinal-1],cat:'arrows',ordinal:e.chainStageOrdinal,choices:e.playerSelectableChoices,alternatives:[{effects:e.numericEffects,skillHints:e.skillHints}]}))});
targets.push({id:special.cardId,url:special.gameToraUrl,expected:[{title:special.eventTitle,cat:'special',ordinal:7,choices:0,alternatives:[{skillHints:[{skillNumericId:special.skillNumericId,hintLevel:special.hintLevel}]}]}]});
targets.push({id:repair.cardId,url:repair.gameToraWebsite.url,expected:[{id:repair.sourceEventLocalId,ordinal:6,choices:3,alternatives:repair.choices}]});
if(targets.length!==7||targets.reduce((n,c)=>n+c.expected.length,0)!==25)throw Error('scope mismatch');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let count=0,robots;
async function get(url,type,cap){
 const u=new URL(url);if(u.origin!=='https://gametora.com'||u.search||u.hash||u.username||u.password||++count>4)throw Error('request scope');
 if(count>1){checkRobots(robots,u.pathname);await sleep(6000);}
 const r=await fetch(url,{redirect:'manual',credentials:'omit',signal:AbortSignal.timeout(20000),headers:{'User-Agent':'Umasupport-readonly-card-json-probe/0.1'}});
 if(r.status!==200||r.url!==url||!String(r.headers.get('content-type')).toLowerCase().includes(type))throw Error('HTTP '+r.status+'; stop');
 const reader=r.body.getReader(),chunks=[];let n=0;try{while(true){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>cap)throw Error('response cap');chunks.push(Buffer.from(value));}}finally{await reader.cancel().catch(()=>{});}
 return Buffer.concat(chunks).toString('utf8');
}
const equal=(a,b)=>JSON.stringify(a.slice().sort())===JSON.stringify(b.slice().sort());
function compare(e,expected,levelDependent){
 const choiceMatch=e.groups.length===(expected.choices||1)&&e.groups.every(g=>g.labelPresent===(expected.choices>0));
 const groups=e.groups.map((g,i)=>({labelPresent:g.labelPresent,routes:g.routes.map(r=>({hints:r.hints.map(h=>[h.skillId,h.level]),hintMatch:!!expected.alternatives[i]&&equal(r.hints.map(h=>h.skillId+':'+h.level),(expected.alternatives[i].skillHints||[]).map(h=>'skill:'+h.skillNumericId+':'+h.hintLevel)),scalarMatch:expected.alternatives[i]?.effects?equal(r.effects.map(x=>x.kind+':'+x.delta),expected.alternatives[i].effects.map(x=>x.kind+':'+x.value)):null,unknown:r.unresolved.map(x=>({code:x.code,reason:x.reason})),stop:r.markers.some(m=>m.kind==='explicit-chain-stop')})),blockers:g.blockers}));
 return {sourceEventId:e.sourceEventId,cat:e.category,categoryOrdinal:e.categoryOrdinal,categoryMatch:expected.cat?e.category===expected.cat:null,choiceMatch,groups,meaninglessChoices:e.meaninglessChoices,historyCount:e.historyCount,levelDependent};
}
(async()=>{robots=await get('https://gametora.com/robots.txt','text/plain',100000);
 const followup=targets.filter(c=>['30180','30080'].includes(c.id));
 const first=followup[0],buildId=extractBuildId({html:await get(first.url,'text/html',512000),cardId:first.id,sourceUrl:first.url});
 for(const c of followup){const body=await get(cardJsonUrl({cardId:c.id,sourceUrl:c.url,buildId}),'application/json',512000);
 let obs;
 try{obs=inspectCardJson({body,cardId:c.id,sourceUrl:c.url,buildId});}
 catch(e){
  const root=JSON.parse(body),p=root.pageProps;
  if(String(p?.sourceData?.support_id)!==c.id || (p.itemData?.support_id!==undefined&&String(p.itemData.support_id)!==c.id))throw Error('card identity mismatch; stop');
  const doc=JSON.parse(p.eventData.ja);
  if(!doc||Array.isArray(doc)||typeof doc!=='object')throw Error('invalid document');
  const meta=Object.entries(doc).map(([cat,records])=>({cat:/^[a-zA-Z0-9_-]{1,40}$/.test(cat)?cat:'unknown',count:Array.isArray(records)?records.length:null,ids:Array.isArray(records)?records.map(x=>Number.isSafeInteger(x?.i)?x.i:null):[]}));
  const matches=[];for(const [cat,records] of Object.entries(doc)){if(!Array.isArray(records))continue;for(const event of records){if(c.expected.some(x=>x.id?event.i===x.id:typeof event.n==='string'&&titleKey(event.n)===titleKey(x.title)))matches.push({cat,event});}}
  console.log('EXCEPTION_SHAPE='+JSON.stringify({cardId:c.id,bodySha256:sha(body),buildId,categories:meta,matchedTargets:matches.length,levelDependent:p.isLevelDependent??null}));
  if(matches.length!==1)continue;
  const {cat,event}=matches[0];
  // Isolated event parsing for diagnosis only; preserve actual category separately.
  const knownCat=['random','arrows','special','dates'].includes(cat)?cat:'special';
  const isolated={...root,pageProps:{...p,eventData:{...p.eventData,ja:JSON.stringify({[knownCat]:[event]})}}};
  try{obs=inspectCardJson({body:JSON.stringify(isolated),cardId:c.id,sourceUrl:c.url,buildId});}
  catch{console.log('EXCEPTION_TARGET_PARSE_FAILED='+c.id);continue;}
  obs.bodySha256=sha(body);obs.events[0].category=cat;
 }
 const rows=c.expected.map(x=>{const matches=obs.events.filter(e=>x.id?e.sourceEventId===x.id:e.titleSha256===titleKey(x.title));return {ordinal:x.ordinal,matchCount:matches.length,...(matches.length===1?compare(matches[0],x,obs.levelDependent):{})};});
 console.log('EXCEPTION_PROBE='+JSON.stringify({cardId:c.id,sourceUrl:c.url,bodySha256:obs.bodySha256,buildId,totalEvents:obs.events.length,rows,publicationApproved:false}));}
 console.log('EXCEPTION_PROBE_COMPLETE='+count);
})().catch(e=>{console.error('PROBE_STOP '+String(e.message).slice(0,150));process.exitCode=1;});
