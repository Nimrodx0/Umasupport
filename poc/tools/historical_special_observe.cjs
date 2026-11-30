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
 const c=targets.find(x=>x.id==='30080'),current=await readCurrent({github,owner,repo});
 const catalog=JSON.parse(current.catalogText),card=catalog.cards.find(x=>x.cardId===c.id);
 const reader=createSourceReader(github),source=await reader.latest();
 let n=0,robots;
 async function get(url,type,cap){
  const u=new URL(url);
  if(u.origin!=='https://gametora.com'||u.search||u.hash||u.username||u.password||++n>3)throw Error('request scope');
  if(n>1){checkRobots(robots,u.pathname);await sleep(6000);}
  const r=await fetch(url,{redirect:'manual',credentials:'omit',signal:AbortSignal.timeout(20000),headers:{'User-Agent':'Umasupport-readonly-card-json-probe/0.1'}});
  if(r.status!==200||r.url!==url||!String(r.headers.get('content-type')).toLowerCase().includes(type))throw Error('HTTP '+r.status+'; stop');
  const rd=r.body.getReader(),chunks=[];let size=0;
  try{while(true){const {done,value}=await rd.read();if(done)break;size+=value.length;if(size>cap)throw Error('response cap');chunks.push(Buffer.from(value));}}finally{await rd.cancel().catch(()=>{});}
  return Buffer.concat(chunks).toString('utf8');
 }
 robots=await get('https://gametora.com/robots.txt','text/plain',100000);
 const html=await get(c.url,'text/html',512000),buildId=extractBuildId({html,cardId:c.id,sourceUrl:c.url});
 const body=await get(cardJsonUrl({cardId:c.id,sourceUrl:c.url,buildId}),'application/json',512000);
 if(sha(body)!=='99208cd58685db9ff1f68269b405df379033079e260ca0e7b581b22efd6c55f8')throw Error('source changed');
 const root=JSON.parse(body),p=root.pageProps,doc=JSON.parse(p.eventData.ja);
 const boot=JSON.parse([...html.matchAll(/<script\b(?=[^>]*\bid=["']__NEXT_DATA__["'])[^>]*>([\s\S]*?)<\/script\s*>/gi)][0][1]).props.pageProps;
 if(String(p.sourceData?.support_id)!==c.id||JSON.stringify(doc)!==JSON.stringify(JSON.parse(boot.eventData.ja)))throw Error('source identity drift');
 const event=doc.special.find(e=>e.i===1410);
 if(!event||doc.special.filter(e=>e.i===1410).length!==1||card.events.some(e=>key(e.name)===key(event.n))||typeof event.n!=='string'||event.n.length>80||/[\r\n\u0000-\u001f]/.test(event.n))throw Error('event identity');
 const observation=inspectCardJson({body,cardId:c.id,sourceUrl:c.url,buildId});
 const e=observation.events.find(e=>e.sourceEventId===1410);
 if(e.category!=='special'||e.meaninglessChoices!==true||e.historyCount!==0||e.groups.length!==1||e.groups[0].labelPresent||e.groups[0].routes.length!==1||e.groups[0].blockers.length)throw Error('source shape');
 const r=e.groups[0].routes[0];
 if(r.unresolved.length||r.directGrants.length||r.statusCandidates.length||r.markers.length||r.hints.length!==1||r.hints[0].skillId!=='skill:201591'||r.hints[0].level!==3)throw Error('unexpected reward');
 // Source states choices are immaterial; retain a single candidate route and
 // special-trigger availability. Do not fabricate game choice count.
 const reg=require('../src/official_gametora_skill_id_crosswalk.cjs').registryFromSkillText(source.skillText),skill=reg.byId.get('201591');
 if(!skill||!['normal','rare'].includes(skill.rarity)||reg.byName.get(skill.name)?.length!==1)throw Error('skill identity');
 const result={id:'gt-json:30080:1410',name:event.n,type:'auto',availabilityKind:'special-trigger',rewards:[{skillId:'skill:201591',kind:'hint',level:3,verifiedSkillName:skill.name}]};
 const core=require('../src/core.js'),routes=core.directRoutes({id:'30080',hints:[],events:[result]},{stage:4,choices:{},outcomes:{}}).filter(x=>x.eventId===result.id);
 if(routes.length!==1||routes[0].skillId!=='skill:201591'||routes[0].level!==3||routes[0].conditional!==true)throw Error('conditional path');
 console.log('SPECIAL_SOURCE='+JSON.stringify({sourceUrl:c.url,buildId,bodySha256:sha(body),htmlJsonSame:true,sourceEventType:e.eventType,category:e.category,meaninglessChoices:e.meaninglessChoices,historyCount:e.historyCount,sourceEventId:e.sourceEventId,sourceTitleDigest:e.titleSha256,sourcePin:source.pin,event:result,eventSha256:digest(result),priorCardSha256:digest(card),existingEventCount:card.events.length,omittedNonSkillEffects:r.effects.length+r.dynamicEffects.length,publicationApproved:false}));
}
module.exports={run};
