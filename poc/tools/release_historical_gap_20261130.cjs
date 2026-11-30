'use strict';
// One-off owner-approved historical gap. No GameTora network access in release.
// All candidates and approval decisions are bound to previously observed facts.
const {readCurrent,appendReviewed,verifyPublicRaw}=require('../src/d074_event_data_branch.cjs');
const {createSourceReader}=require('../src/d072_verified_umasim_source.cjs');
const {prepareSourceCandidate}=require('../src/d073_json_adoption.cjs');
const {generate}=require('../src/d073_publication_decision.cjs');
const {digest,canonical}=require('../src/event_release_gate.cjs');
const {discoverNewCardsFromUmaSim,appendApprovedNewCards}=require('../src/new_card_event_incremental.cjs');
const {buildModel,parseSupportCards}=require('../src/live_loader.js');
const {preflight}=require('../src/public_event_catalog.js');
const {registryFromSkillText}=require('../src/official_gametora_skill_id_crosswalk.cjs');
const config=require('../config/historical-gap-20261130.v1.json');
const same=(a,b)=>canonical(a)===canonical(b);
const ids=['30318','30319','30320','30321'];
async function run({github,owner,repo,baseSha,mode}){
 if(owner!=='Nimrodx0'||repo!=='Umasupport'||!['plan','publish'].includes(mode)||!same(config.items.map(x=>x.packet.cardId),ids)||config.ownerApproved!==true)throw Error('scope');
 const coord={github,owner,repo,baseSha};
 const reader=createSourceReader(github),release=await reader.latest(),baseline=await reader.baseline(),pinnedSkillText=await reader.historicalSkill();
 const current=await readCurrent(coord);
 if(current.head!==config.expectedHead)throw Error('initial head changed; do not replay release');
 const discovery=discoverNewCardsFromUmaSim({previousSupportText:baseline.supportText,currentSupportText:release.supportText});
 const roster=parseSupportCards(release.supportText).cards,skills=registryFromSkillText(release.skillText);
 let head=current.head;
 for(let offset=0;offset<4;offset+=2){
  const batch=config.items.slice(offset,offset+2),target=ids.slice(offset,offset+2);
  const stage=async({evidence,existingCatalog,existingApprovals})=>{
   if(!same(evidence,batch.map(x=>x.input)))throw Error('input drift');
   const prepared=[],proofs=[];
   for(const record of batch){
    const {packet,input,receipt,eventDigests}=record,id=packet.cardId,source=await reader.load(packet.sourcePin);
    const oldRoster=parseSupportCards(source.supportText).cards,oldSkills=registryFromSkillText(source.skillText);
    if(!roster.has(id)||!oldRoster.has(id)||!same(roster.get(id),oldRoster.get(id))||packet.events.length!==5)throw Error('historical roster drift');
    const ledger={schemaVersion:1,dataKind:'d069-json-attempt-ledger',revision:1,rows:[{cardId:id,sourcePin:packet.sourcePin,status:'awaiting-fact-review',packetSha256:digest(packet)}]};
    const actual=prepareSourceCandidate({packet,input,ledger,skillText:source.skillText,existingCatalog});
    if(!same(actual.receipt,receipt)||!same(actual.candidate.eventDigests,eventDigests))throw Error('observed facts changed');
    const skillIds=[...new Set(packet.events.flatMap(e=>e.groups.flatMap(g=>g.routes.flatMap(r=>r.hints.map(h=>h.skillId.slice(6))))))].sort();
    for(const s of skillIds)if(!skills.byId.has(s)||!oldSkills.byId.has(s)||!same(skills.byId.get(s),oldSkills.byId.get(s)))throw Error('skill drift');
    prepared.push({packet,prepared:actual});
    proofs.push({cardId:id,packetSha256:receipt.packetSha256,sourcePin:packet.sourcePin,releasePin:release.pin,matchedSkillIds:skillIds});
   }
   const decisions=prepared.map(({packet,prepared:{receipt,candidate}})=>({schemaVersion:1,cardId:packet.cardId,packetSha256:receipt.packetSha256,receiptSha256:digest(receipt),eventDigestsSha256:digest({events:candidate.eventDigests}),reviewer:'Project owner 2026-11-30 explicit approval; assistant verified direct source facts',reviewedAt:'2026-11-30',accessConditionsReviewed:true,publicationApproved:true,evidenceUrls:[packet.sourceUrl,'https://gametora.com/robots.txt','https://github.com/Nimrodx0/Umasupport/actions/runs/46336644625','https://github.com/Nimrodx0/Umasupport/issues/302'],publicationBasis:{kind:'original-factual-description',reason:'Owner approved these 20 historical events; bounded public-source GET, independently represented skill paths and short identifying names only; no raw JSON, source option prose or images. No third-party permission asserted.'}}));
   const newApprovals=generate({items:prepared,decisions});
   const candidates=prepared.map(({prepared:{candidate}})=>({source:'GameTora-original-site',cardId:candidate.card.cardId,sourceSiteTextCopied:false,publicationApproved:false,appEventSchemaAdoptable:false,siteEventPanelCount:5,convertedEventCount:5,unresolvedEventCount:0,events:candidate.card.events}));
   const model=buildModel(release.supportText);
   // Explicit existing-roster gaps, not invented new-ID discovery.
   const result=appendApprovedNewCards({discovery,existingCatalog,existingApprovals,newApprovals,model,skillText:release.skillText,pinnedSkillText,pendingCardIds:target,candidates,allowReviewedLegacy:true});
   preflight(model,result.catalog,{skillText:release.skillText,pinnedSkillText,fullRegistry:true,allowReviewedLegacy:true});
   if(!same(result.newCardIds,target)||result.appendedEventCount!==10)throw Error('unexpected append scope');
   return {...result,proofs,releasePin:release.pin,independentReviewReceipts:[],sourceFactReceipts:prepared.map(x=>x.prepared.receipt)};
  };
  // PR plan uses the main code SHA and unchanged data head. Publishing is
  // restricted to the explicitly approved main push and exact prior head.
  const args={...coord,expectedHead:head,evidence:batch.map(x=>x.input),intake:{stage}};
  const planned=await appendReviewed({...args,mode:'plan'});
  console.log('HISTORICAL_PLAN='+JSON.stringify(planned));
  if(mode==='publish'){
   const report=await appendReviewed({...args,mode:'publish'});
   const checked=await verifyPublicRaw({owner,repo,report});
   if(!checked.publicRawVerified)throw Error('raw verification failed');
   head=report.head;console.log('HISTORICAL_PUBLISHED='+JSON.stringify(checked));
  }
 }
 return {head,mode};
}
module.exports={run};
