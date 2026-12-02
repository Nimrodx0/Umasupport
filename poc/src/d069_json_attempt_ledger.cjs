'use strict';
// Transport-independent attempt controller. Store must atomically compare
// the entire prior state and persist the next state before reporting true.
// A reservation never expires automatically: a crash may follow a visit.
// No default network implementation, no scheduling or publication.
const {canonical,digest}=require('./event_release_gate.cjs');
const {inspect}=require('./d069_json_review_bridge.cjs');
const {gitBlobSha}=require('./current_umasim_roster_delta.cjs');
const {partitionBatches}=require('./direct_pending_review.cjs');
const fail=m=>{throw Error('D069 JSON attempt: '+m);};
const ID=/^[1-9]\d{4}$/,SHA=/^[a-f0-9]{64}$/,GIT=/^[a-f0-9]{40}$/;
const same=(a,b)=>canonical(a)===canonical(b);
const recovery=require('./d077_intake_recovery.cjs');
const states=new Set(['reserved','awaiting-fact-review','held','not-listed','uncertain']);
function empty(){return {schemaVersion:1,dataKind:'d069-json-attempt-ledger',revision:0,rows:[]};}
function verify(x){
 if(x?.schemaVersion!==1||x.dataKind!=='d069-json-attempt-ledger'||
    !Number.isSafeInteger(x.revision)||x.revision<0||!Array.isArray(x.rows)||x.rows.length>1000||
    Object.keys(x).sort().join(',')!=='dataKind,revision,rows,schemaVersion')fail('ledger shape');
 const seen=new Set();
 for(const r of x.rows){
  if(!r||!['cardId,packetSha256,sourcePin,status','cardId,packetSha256,retry,sourcePin,status','cardId,failureCode,packetSha256,sourcePin,status','cardId,failureCode,packetSha256,retry,sourcePin,status'].includes(Object.keys(r).filter(k=>k!=='attempt'&&k!=='diagnostic'&&k!=='absenceReason').sort().join(','))||
     Object.hasOwn(r,'failureCode')&&(r.status!=='uncertain'||!['network-transient','source-refused','rate-limited','unclassified'].includes(r.failureCode))||
     r.retry!==undefined&&(!r.retry||Object.keys(r.retry).sort().join(',')!=='approvalSha256,priorRowSha256,priorStatus'||!SHA.test(r.retry.approvalSha256||'')||!SHA.test(r.retry.priorRowSha256||'')||!['not-listed','uncertain'].includes(r.retry.priorStatus))||
     (r.absenceReason!==undefined&&(r.status!=='not-listed'||r.absenceReason!=='events-not-listed'))||
     (r.diagnostic!==undefined&&(r.status!=='uncertain'||!require('./d069_card_json_transport.cjs').validDiagnostic(r.diagnostic)))||
     !recovery.validAttempt(r)||!ID.test(r.cardId||'')||seen.has(r.cardId)||!states.has(r.status)||
     Object.keys(r.sourcePin||{}).sort().join(',')!=='cardBlob,commit,skillBlob'||
     !Object.values(r.sourcePin).every(z=>typeof z==='string'&&GIT.test(z))||
     (['awaiting-fact-review','held'].includes(r.status)?!SHA.test(r.packetSha256||''):r.packetSha256!==null))
   fail('attempt row shape');
  seen.add(r.cardId);
 }
 return x;
}
function planBatch({plan,ledger,targetIds,sourcePin,policy,existingCatalog}={}){
 verify(ledger);
 if(plan?.dataKind!=='d069-event-driven-intake-plan'||plan.schemaVersion!==1||
    plan.siteAccessAuthorized!==false||plan.publicationApproved!==false||
    policy?.automaticScheduledSiteAccessAllowed!==true||policy.automaticPublicationAllowed!==false||
    policy.sourceVisitLimitPerInvocation!==2||
    !GIT.test(sourcePin?.skillBlob||'')||
    Object.keys(sourcePin||{}).sort().join(',')!=='cardBlob,commit,skillBlob'||
    !Object.values(sourcePin).every(z=>typeof z==='string'&&GIT.test(z))||
    !same(plan.sourcePin,{commit:sourcePin.commit,cardBlob:sourcePin.cardBlob})||
    existingCatalog?.schemaVersion!==1||!Array.isArray(existingCatalog.cards)||
    !Array.isArray(plan.eligibleIds)||!Array.isArray(plan.heldIds)||
    !same(plan.batches,partitionBatches(plan.eligibleIds,2))||
    plan.eligibleIds.some(id=>plan.heldIds.includes(id)))fail('plan or policy mismatch');
 if(!Array.isArray(targetIds)||targetIds.length>2||
    new Set(targetIds).size!==targetIds.length||targetIds.some(id=>!ID.test(id)||!plan.eligibleIds.includes(id)))
  fail('explicit batch scope');
 const imported=new Set(existingCatalog.cards.map(c=>c.cardId)),attempted=new Set(ledger.rows.map(r=>r.cardId));
 if(targetIds.some(id=>imported.has(id)))fail('already imported');
 return {selectedIds:targetIds.filter(id=>!attempted.has(id)),
  previouslyAttemptedIds:targetIds.filter(id=>attempted.has(id)),
  siteAccessAuthorized:false,publicationApproved:false};
}
async function runBatch({plan,targetIds,sourcePin,policy,existingCatalog,skillText,store,observeBatch,retryApproval=null,now=null,automatic=false}={}){
 if(typeof skillText!=='string'||gitBlobSha(skillText)!==sourcePin?.skillBlob||
    typeof store?.load!=='function'||typeof store.compareAndSet!=='function'||typeof observeBatch!=='function')
  fail('pinned inputs and atomic store required');
 const before=structuredClone(verify(await store.load()));
 const selection=planBatch({plan,ledger:before,targetIds,sourcePin,policy,existingCatalog});
 let ids=selection.selectedIds;
 if(automatic){
  if(retryApproval!==null||targetIds.length!==1||!recovery.date(now))fail('automatic single-card scope');
  const row=before.rows.find(r=>r.cardId===targetIds[0]);
  if(row&&recovery.due(row,now))ids=targetIds.slice();
 }
 if(retryApproval!==null){
  if(targetIds.length!==1||targetIds[0]!==retryApproval.cardId||selection.previouslyAttemptedIds.length!==1)fail('retry target scope');
  ids=targetIds.slice();
 }
 if(!ids.length)return {...selection,results:[],stopReason:null,reviewPackets:[]};
 const automaticRow=automatic?{cardId:ids[0],sourcePin:structuredClone(sourcePin),status:'reserved',packetSha256:null,attempt:recovery.reserve(before.rows.find(r=>r.cardId===ids[0]),now)}:null;
 const reservation=automatic?{...before,revision:before.revision+1,rows:before.rows.some(r=>r.cardId===ids[0])?before.rows.map(r=>r.cardId===ids[0]?automaticRow:r):[...before.rows,automaticRow]}:retryApproval===null?{...before,revision:before.revision+1,rows:[...before.rows,...ids.map(cardId=>({cardId,sourcePin:structuredClone(sourcePin),status:'reserved',packetSha256:null}))]}:require('./d069_reviewed_retry.cjs').reserveRetry({ledger:before,approval:retryApproval,sourcePin,existingCatalog,now});
 verify(reservation);
 if(await store.compareAndSet(structuredClone(before),structuredClone(reservation))!==true)fail('reservation conflict; no observation');
 let results,stopReason=null,reviewPackets=[],retryAfter=null;
 try{
  // The caller is responsible for a separately reviewed transport.
  // Only in-memory raw responses enter this callback contract.
  const transport=require('./d069_card_json_transport.cjs');
  const raw=await observeBatch(ids.slice());
  if(!Array.isArray(raw)||raw.length!==ids.length||raw.some((r,i)=>r?.cardId!==ids[i]))throw transport.annotate(new Error('Response contract'),'response-contract');
  results=raw.map(r=>{
   if(r.status==='not-listed'){
    if(!['cardId,status','absenceReason,cardId,status'].includes(Object.keys(r).sort().join(','))||r.absenceReason!==undefined&&r.absenceReason!=='events-not-listed')fail('not-listed shape');
    return {cardId:r.cardId,status:'not-listed',packetSha256:null,...(r.absenceReason?{absenceReason:r.absenceReason}:{})};
   }
   if(r.status!=='json'||Object.keys(r).sort().join(',')!=='body,buildId,cardId,sourceUrl,status')fail('response shape');
   let packet;
   try{packet=inspect({body:r.body,buildId:r.buildId,cardId:r.cardId,sourceUrl:r.sourceUrl,sourcePin,skillText,existingCatalog,retainIdentifyingTitles:true});}
   catch(e){throw transport.annotate(e,'packet-conversion','source');}
   reviewPackets.push(packet);
   return {cardId:r.cardId,status:packet.status==='held'?'held':'awaiting-fact-review',packetSha256:digest(packet)};
  });
 }catch(error){
  // Failure after any partial access means the whole reserved batch is
  // uncertain. No source strings or exception messages are persisted.
  const transport=require('./d069_card_json_transport.cjs');
  const failureCode=transport.failureCode(error),diagnostic=transport.diagnostic(error);
  retryAfter=transport.retryAfter(error);
  results=ids.map(cardId=>({cardId,status:'uncertain',packetSha256:null,failureCode,diagnostic}));
  stopReason='observation-failed';reviewPackets=[];
 }
 const finished={...reservation,revision:reservation.revision+1,rows:reservation.rows.map(r=>{
  const x=results.find(z=>z.cardId===r.cardId);
  return x?{...r,status:x.status,packetSha256:x.packetSha256,...(x.failureCode?{failureCode:x.failureCode}:{}),...(x.diagnostic?{diagnostic:x.diagnostic}:{}),...(x.absenceReason?{absenceReason:x.absenceReason}:{}),...recovery.finish(r,x,now,retryAfter)}:r;
 })};
 verify(finished);
 if(await store.compareAndSet(structuredClone(reservation),structuredClone(finished),structuredClone(reviewPackets))!==true)fail('completion conflict; reservation remains non-retryable');
 return {...selection,selectedIds:ids,results,stopReason,reviewPackets};
}
// Daily roster-only reporting, no observer call. The persistent attempt
// register is additional to the manual review holds and does not remove
// a pending card before actual approved catalog append.
function excludeAttempted(plan,ledger){
 verify(ledger);
 if(plan?.dataKind!=='d069-event-driven-intake-plan'||plan.siteAccessAuthorized!==false||
    plan.publicationApproved!==false||!Array.isArray(plan.eligibleIds)||!Array.isArray(plan.heldIds)||
    !same(plan.batches,partitionBatches(plan.eligibleIds,2)))fail('invalid daily plan');
 const pending=new Set([...plan.eligibleIds,...plan.heldIds]),attempts=ledger.rows.filter(r=>pending.has(r.cardId));
 const attemptedIds=attempts.map(r=>r.cardId),eligibleIds=plan.eligibleIds.filter(id=>!attemptedIds.includes(id));
 return {...plan,eligibleIds,batches:partitionBatches(eligibleIds,2),nextBatchIds:eligibleIds.slice(0,2),
  remainingIds:eligibleIds.slice(2),heldIds:[...new Set([...plan.heldIds,...attemptedIds])].sort(),
  status:eligibleIds.length?'ready-new-card-intake':'no-eligible-cards',
  attemptedIds,attemptStates:attempts.map(r=>({cardId:r.cardId,status:r.status,packetSha256:r.packetSha256,...(r.failureCode?{failureCode:r.failureCode}:{}),...(r.diagnostic?{diagnostic:r.diagnostic}:{}),...(r.absenceReason?{absenceReason:r.absenceReason}:{}),...(r.attempt?{attempt:r.attempt}:{})}))};
}
module.exports={empty,verify,planBatch,runBatch,excludeAttempted};
