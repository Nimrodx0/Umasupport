'use strict';
// One-off, owner-approved special event correction. No source-site requests.
const {readCurrent,correctReviewed,verifyPublicRaw}=require('../src/d074_event_data_branch.cjs');
const {createSourceReader}=require('../src/d072_verified_umasim_source.cjs');
const {registryFromSkillText}=require('../src/official_gametora_skill_id_crosswalk.cjs');
const {digest,canonical}=require('../src/event_release_gate.cjs');
const {correction}=require('../src/d077_data_correction.cjs');
const core=require('../src/core.js');
const config=require('../config/historical-special-20261130.v1.json');
async function run({github,owner,repo,baseSha,mode}){
 if(owner!=='Nimrodx0'||repo!=='Umasupport'||!['plan','publish'].includes(mode)||config.ownerApproved!==true)throw Error('scope');
 const coord={github,owner,repo,baseSha},cur=await readCurrent(coord),x=config.observation;
 if(cur.head!==config.expectedHead||cur.manifest.cardCount!==568||cur.manifest.eventCount!==2541||cur.manifest.revision!==3)throw Error('data head changed; do not replay');
 const catalog=JSON.parse(cur.catalogText),approvals=JSON.parse(cur.approvalsText),card=catalog.cards.find(c=>c.cardId==='30080'),event=x.event;
 if(x.sourceEventId!==1410||x.sourceEventType!=='ny'||x.meaninglessChoices!==true||!x.htmlJsonSame||x.category!=='special'||x.historyCount!==0||x.publicationApproved!==false||
    !card||card.events.length!==x.existingEventCount||digest(card)!==x.priorCardSha256||digest(event)!==x.eventSha256||
    event.id!=='gt-json:30080:1410'||event.type!=='auto'||event.availabilityKind!=='special-trigger'||card.events.some(e=>e.id===event.id||e.name===event.name))throw Error('source or prior card changed');
 const reader=createSourceReader(github),observed=await reader.load(x.sourcePin),latest=await reader.latest();
 const reg=registryFromSkillText(latest.skillText),old=registryFromSkillText(observed.skillText),skill=reg.byId.get('201591');
 if(!skill||canonical(skill)!==canonical(old.byId.get('201591'))||reg.byName.get(skill.name)?.length!==1||!['normal','rare'].includes(skill.rarity)||canonical(event.rewards)!==canonical([{skillId:'skill:201591',kind:'hint',level:3,verifiedSkillName:skill.name}]))throw Error('skill identity');
 const evidenceUrls=[x.sourceUrl,'https://gametora.com/robots.txt','https://github.com/Nimrodx0/Umasupport/actions/runs/46336644625','https://github.com/Nimrodx0/Umasupport/actions/runs/46337036053','https://github.com/Nimrodx0/Umasupport/blob/'+baseSha+'/docs/decisions/log.md'];
 const evidence={card:[x.sourceUrl,'https://github.com/mee1080/umasim/blob/'+latest.pin.commit+'/data/support_card.txt'],event:[x.sourceUrl,evidenceUrls[3]],choices:[x.sourceUrl,evidenceUrls[3]],outcomes:[x.sourceUrl,'https://github.com/mee1080/umasim/blob/'+latest.pin.commit+'/data/skill_data.txt',evidenceUrls[3]],dependencies:[x.sourceUrl,evidenceUrls[3]],publication:evidenceUrls};
 const approval={cardId:'30080',eventId:event.id,eventSha256:x.eventSha256,reviewer:'Project owner 2026-11-30 conditional approval; assistant verified source facts',reviewedAt:'2026-11-30',checks:{card:true,event:true,choices:true,outcomes:true,dependencies:true,publication:true},evidence,publicationBasis:{kind:'original-factual-description',reason:'Owner approved correct direct GameTora source facts. Source explicitly marks choices immaterial, single unlabeled reward result, special-trigger; skill-path only, no source choice prose, raw JSON or images. No independent game verification or third-party permission asserted.'}};
 const bundle={cardId:'30080',expectedCardSha256:x.priorCardSha256,reason:'D-080 owner-approved single missing GameTora special-event path; preserve every existing event; choices immaterial in source, no guessed actual choice count',evidenceUrls,events:[...card.events,event],approvals:[approval]};
 const checked=correction({catalog,approvals,bundle});
 const after=checked.catalog.cards.find(c=>c.cardId==='30080');
 if(checked.changedEventKeys.length!==1||digest({...after,events:after.events.slice(0,-1)})!==digest(card)||after.events.at(-1).id!==event.id)throw Error('non-destructive correction');
 const routes=core.directRoutes({id:'30080',hints:[],events:after.events},{stage:4,choices:{},outcomes:{}}).filter(r=>r.eventId===event.id);
 if(routes.length!==1||routes[0].skillId!=='skill:201591'||routes[0].level!==3||routes[0].conditional!==true)throw Error('conditional route');
 const args={...coord,expectedHead:cur.head,bundle};
 const plan=await correctReviewed({...args,mode:'plan'});console.log('SPECIAL_PLAN='+JSON.stringify(plan));
 if(mode==='plan')return {head:cur.head,mode};
 const report=await correctReviewed({...args,mode:'publish'}),verified=await verifyPublicRaw({owner,repo,report});
 if(!verified.publicRawVerified||verified.manifest.cardCount!==568||verified.manifest.eventCount!==2542||verified.revision!==4)throw Error('publication scope mismatch');
 console.log('SPECIAL_PUBLISHED='+JSON.stringify(verified));
 return {head:report.head,mode};
}
module.exports={run};
