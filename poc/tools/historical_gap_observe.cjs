'use strict';
// Owner-approved one-off historical gap: seven exact IDs, not recurring intake.
// Read-only observation. Persist no source HTML/JSON or option wording.
const {checkRobots}=require('../src/d069_card_json_transport.cjs');
const {extractBuildId,cardJsonUrl,inspectCardJson}=require('../src/official_gametora_card_json.cjs');
const {readCurrent}=require('../src/d074_event_data_branch.cjs');
const {createSourceReader}=require('../src/d072_verified_umasim_source.cjs');
const {inspect}=require('../src/d069_json_review_bridge.cjs');
const {ordinaryChainEvidence,prepareSourceCandidate}=require('../src/d073_json_adoption.cjs');
const {digest}=require('../src/event_release_gate.cjs');
const crypto=require('node:crypto');
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const key=s=>sha(s.normalize('NFKC').replace(/[\s\p{P}\p{S}]/gu,''));
const targets=[
 ['30318','rice-shower'],['30319','narita-brian'],['30320','admire-groove'],['30321','duramente'],
 ['30221','satono-diamond'],['30180','group'],['30080','sasami-anshinzawa']
].map(([id,slug])=>({id,url:'https://gametora.com/ja/umamusume/supports/'+id+'-'+slug}));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function run({github,owner,repo}){
 const current=await readCurrent({github,owner,repo}),catalog=JSON.parse(current.catalogText);
 const source=await createSourceReader(github).latest();
 let n=0,robots;
 async function get(url,type,cap){
  const u=new URL(url);
  if(u.origin!=='https://gametora.com'||u.search||u.hash||u.username||u.password||++n>12)throw Error('request scope');
  if(n>1){checkRobots(robots,u.pathname);await sleep(6000);}
  const r=await fetch(url,{redirect:'manual',credentials:'omit',signal:AbortSignal.timeout(20000),headers:{'User-Agent':'Umasupport-readonly-card-json-probe/0.1'}});
  if(r.status!==200||r.url!==url||!String(r.headers.get('content-type')).toLowerCase().includes(type))throw Error('HTTP '+r.status+'; stop');
  const rd=r.body.getReader(),chunks=[];let size=0;
  try{while(true){const {done,value}=await rd.read();if(done)break;size+=value.length;if(size>cap)throw Error('response cap');chunks.push(Buffer.from(value));}}finally{await rd.cancel().catch(()=>{});}
  return Buffer.concat(chunks).toString('utf8');
 }
 robots=await get('https://gametora.com/robots.txt','text/plain',100000);
 const first=targets[0],buildId=extractBuildId({html:await get(first.url,'text/html',512000),cardId:first.id,sourceUrl:first.url});
 for(const [i,c] of targets.entries()){
  const card=catalog.cards.find(x=>x.cardId===c.id);
  const body=await get(cardJsonUrl({cardId:c.id,sourceUrl:c.url,buildId}),'application/json',512000);
  if(i<4){
   if(card)throw Error('already imported');
   const packet=inspect({body,cardId:c.id,sourceUrl:c.url,buildId,skillText:source.skillText,sourcePin:source.pin,existingCatalog:catalog,retainIdentifyingTitles:true});
   if(packet.status!=='awaiting-independent-fact-review'||packet.events.length!==5||packet.events.filter(e=>e.category==='arrows').length!==3||packet.events.filter(e=>e.category==='random').length!==2)throw Error('normal scope drift '+c.id+' '+packet.reasonCodes.join(','));
   const row={cardId:c.id,sourcePin:source.pin,status:'awaiting-fact-review',packetSha256:digest(packet)};
   const ledger={schemaVersion:1,dataKind:'d069-json-attempt-ledger',revision:1,rows:[row]};
   const input={dataKind:'d073-source-title-input',schemaVersion:1,cardId:c.id,packetSha256:digest(packet),titles:null,chainEvidence:ordinaryChainEvidence(packet)};
   const prepared=prepareSourceCandidate({packet,ledger,input,skillText:source.skillText,existingCatalog:catalog});
   console.log('HISTORICAL_CANDIDATE='+JSON.stringify({packet,input,receipt:prepared.receipt,eventDigests:prepared.candidate.eventDigests}));
  }else{
   if(!card)throw Error('expected existing card');
   // Confirm public page bootstrap and Next data independently, no title matching to GameWith.
   const html=await get(c.url,'text/html',512000);
   if(extractBuildId({html,cardId:c.id,sourceUrl:c.url})!==buildId)throw Error('build drift');
   const boot=JSON.parse([...html.matchAll(/<script\b(?=[^>]*\bid=["']__NEXT_DATA__["'])[^>]*>([\s\S]*?)<\/script\s*>/gi)][0][1]).props.pageProps;
   const root=JSON.parse(body),p=root.pageProps;
   if(String(p.sourceData?.support_id)!==c.id||String(boot.sourceData?.support_id)!==c.id||typeof p.eventData?.ja!=='string'||typeof boot.eventData?.ja!=='string')throw Error('identity');
   const doc=JSON.parse(p.eventData.ja),bootDoc=JSON.parse(boot.eventData.ja);
   const same=JSON.stringify(doc)===JSON.stringify(bootDoc);
   const rows=[];
   for(const [cat,es] of Object.entries(doc)){
    if(!Array.isArray(es))throw Error('event collection');
    for(const e of es){
     if(typeof e.n!=='string'||!Number.isSafeInteger(e.i))throw Error('event identity');
     const matched=card.events.filter(x=>key(x.name)===key(e.n)).map(x=>x.id);
     let facts=null;
     try{
      // Isolate each event for diagnostics only, do not reinterpret unknown category.
      const isolated={...root,pageProps:{...p,eventData:{...p.eventData,ja:JSON.stringify({[['random','arrows','special','dates'].includes(cat)?cat:'special']:[e]})}}};
      const o=inspectCardJson({body:JSON.stringify(isolated),cardId:c.id,sourceUrl:c.url,buildId}).events[0];
      facts={blockers:o.blockers,historyCount:o.historyCount,meaninglessChoices:o.meaninglessChoices,groups:o.groups.map(g=>({labelPresent:g.labelPresent,blockers:g.blockers,routes:g.routes.map(r=>({hints:r.hints.map(h=>[h.skillId,h.level]),unresolved:r.unresolved.map(u=>u.reason),markers:r.markers.map(m=>m.kind)}))}))};
     }catch{facts={parseFailed:true};}
     rows.push({id:e.i,cat,matched,facts});
    }
   }
   const matched=new Set(rows.flatMap(r=>r.matched));
   console.log('HISTORICAL_EXCEPTION='+JSON.stringify({cardId:c.id,bodySha256:sha(body),buildId,htmlJsonSame:same,levelDependent:p.isLevelDependent??null,rows,unmatchedPublic:card.events.filter(e=>!matched.has(e.id)).map(e=>e.id)}));
  }
 }
 console.log('HISTORICAL_OBSERVED='+JSON.stringify({head:current.head,pin:source.pin,requests:n}));
}
module.exports={run};
