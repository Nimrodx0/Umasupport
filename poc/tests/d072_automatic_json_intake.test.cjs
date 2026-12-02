'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const {runAutomatic}=require('../src/d072_automatic_json_intake.cjs');
const {empty}=require('../src/d069_json_attempt_ledger.cjs');
const {gitBlobSha}=require('../src/current_umasim_roster_delta.cjs');
const {canonical}=require('../src/event_release_gate.cjs');
const policy=require('../config/direct-event-intake-policy.v1.json');
function fixture(ids){
 const skillText=JSON.stringify(Array.from({length:101},(_,i)=>({id:String(990001+i),name:'Synthetic '+i,rarity:'normal',group:i})));
 const sourcePin={commit:'a'.repeat(40),cardBlob:'b'.repeat(40),skillBlob:gitBlobSha(skillText)};
 let ledger=empty(),loads=0,visits=[],factory=0,now='2026-11-28T00:00:00.000Z';
 const store={load:async()=>structuredClone(ledger),compareAndSet:async(old,next,packets=[])=>{
  if(canonical(old)!==canonical(ledger))return false;
  require('../src/d069_github_attempt_store.cjs').transition(old,next);ledger=structuredClone(next);return true;
 }};
 const plan={dataKind:'d069-event-driven-intake-plan',schemaVersion:1,sourcePin:{commit:sourcePin.commit,cardBlob:sourcePin.cardBlob},eligibleIds:ids,heldIds:[],batches:require('../src/direct_pending_review.cjs').partitionBatches(ids),siteAccessAuthorized:false,publicationApproved:false};
 const args={plan,sourcePin,policy,existingCatalog:{schemaVersion:1,cards:[]},store,clock:()=>now,
  loadSkillText:async()=>{loads++;return skillText;},
  observerFactory:opts=>{factory++;a.equal(opts.automaticAuthorized,true);a.deepEqual(Object.keys(opts).sort(),['automaticAuthorized','knownIds']);return async batch=>{
   visits.push(batch);return batch.map(cardId=>({cardId,status:'not-listed'}));
  };}};
 return {args,counts:()=>({loads,visits,factory}),ledger:()=>ledger,advance:hours=>{now=new Date(Date.parse(now)+hours*3600000).toISOString();}};
}
test('no new IDs means no skill fetch, observer creation or site access',async()=>{
 const f=fixture([]),r=await runAutomatic(f.args);
 a.equal(r.sourceRequestsPerformed,false);a.deepEqual(f.counts(),{loads:0,visits:[],factory:0});
});
test('only new unattempted IDs, all sequential batches, no revisit on replay',async()=>{
 const ids=['39995','39996','39997'],f=fixture(ids);
 const r=await runAutomatic(f.args);a.deepEqual(r.attemptedIds,ids);
 a.deepEqual(f.counts().visits,ids.map(id=>[id]));
 a.equal(f.ledger().rows.length,3);a.equal(r.publicationApproved,false);
 a.equal((await runAutomatic(f.args)).sourceRequestsPerformed,false);
 a.equal(f.counts().loads,1);
});
test('stop at first failed batch, later IDs remain unattempted',async()=>{
 const f=fixture(['39995','39996','39997']);let calls=0;
 const r=await runAutomatic({...f.args,observerFactory:()=>async()=>{calls++;throw Error('source refused');}});
 a.equal(calls,1);a.equal(r.stopReason,'observation-failed');
 a.deepEqual(r.attemptedIds,['39995']);
 a.ok(f.ledger().rows.every(x=>x.status==='uncertain'));
});

test('explicit source refusal stops future new-card automatic attempts without another request',async()=>{
 const f=fixture(['39995','39996','39997']);let requests=0;
 const {createObserver}=require('../src/d069_card_json_transport.cjs');
 const first=await runAutomatic({...f.args,observerFactory:opts=>createObserver({...opts,sleep:async()=>{},fetchImpl:async()=>{
  requests++;return new Response('refused',{status:403});
 }})});
 a.equal(first.stopReason,'observation-failed');
 a.equal(requests,1);
 a.ok(f.ledger().rows.every(x=>x.status==='uncertain'&&x.failureCode==='source-refused'));
 const ids=['39997','39998'],plan={...f.args.plan,eligibleIds:ids,batches:require('../src/direct_pending_review.cjs').partitionBatches(ids)};
 const before=structuredClone(f.ledger());
 const second=await runAutomatic({...f.args,plan});
 a.deepEqual(second,{attemptedIds:[],stopReason:'prior-source-refused',sourceRequestsPerformed:false,publicationApproved:false});
 a.equal(requests,1);a.equal(f.counts().loads,1);a.equal(f.counts().factory,0);a.deepEqual(f.ledger(),before);
});

test('ordinary acquisition has no DOM parser, browser or display comparison dependency',()=>{
 const fs=require('node:fs'),path=require('node:path');
 for(const file of ['d072_automatic_json_intake.cjs','d069_card_json_transport.cjs','d069_json_attempt_ledger.cjs','d069_review_packet_archive.cjs']){
  const source=fs.readFileSync(path.join(__dirname,'../src',file),'utf8');
  a.doesNotMatch(source,/require\(['"].*(?:d072_display_corroboration|route_dom_extractor|playwright|live_event_assembler)/);
  a.doesNotMatch(source,/observeHtml|domObservation|displayObserver/);
 }
 const workflow=fs.readFileSync(path.join(__dirname,'../../.github/workflows/derived-github-pending-intake.yml'),'utf8');
 a.doesNotMatch(workflow,/playwright|chromium|needs_display_browser/i);
});

test('finite delayed retry of unlisted card, no request between attempts',async()=>{
 const f=fixture(['39995']);
 for(const hours of [0,24,24,24,24,24,24,24]){
  f.advance(hours);
  a.deepEqual((await runAutomatic(f.args)).attemptedIds,['39995']);
  a.equal((await runAutomatic(f.args)).sourceRequestsPerformed,false);
 }
 a.equal(f.ledger().rows[0].attempt.count,8);
 f.advance(1000);a.equal((await runAutomatic(f.args)).sourceRequestsPerformed,false);
});
test('rate limit honors Retry-After and stops requests for all cards until cooldown',async()=>{
 const f=fixture(['39995','39996']);
 const {createObserver}=require('../src/d069_card_json_transport.cjs');
 // Use a deterministic relative wait injected by the real response parser's clock.
 let requests=0;
 const args={...f.args,clock:()=>new Date().toISOString(),observerFactory:opts=>createObserver({...opts,sleep:async()=>{},fetchImpl:async()=>{requests++;return new Response('rate limit',{status:429,headers:{'retry-after':'172800'}});}})};
 const r=await runAutomatic(args);a.equal(r.stopReason,'observation-failed');a.equal(requests,1);
 a.equal(f.ledger().rows[0].failureCode,'rate-limited');
 a.ok(Date.parse(f.ledger().rows[0].attempt.nextAt)>=Date.now()+47*3600000);
 a.equal((await runAutomatic(args)).stopReason,'rate-limit-cooldown');a.equal(requests,1);
});
test('later card failure does not discard earlier completed result',async()=>{
 const f=fixture(['39995','39996','39997']);
 const r=await runAutomatic({...f.args,observerFactory:()=>async ([id])=>{if(id==='39996')throw Error('bad shape');return [{cardId:id,status:'not-listed'}];}});
 a.deepEqual(r.attemptedIds,['39995','39996']);
 a.deepEqual(f.ledger().rows.map(x=>x.status),['not-listed','uncertain']);
 a.deepEqual((await runAutomatic(f.args)).attemptedIds,['39997']);
});

test('hard refusal clearance is exact row-bound and history remains intact',()=>{
 const {activeRefusal,due}=require('../src/d077_intake_recovery.cjs'),{digest}=require('../src/event_release_gate.cjs');
 const row={cardId:'39999',status:'uncertain',failureCode:'source-refused',packetSha256:null};
 const ledger={rows:[row]};
 a.equal(activeRefusal(ledger,{schemaVersion:1,resolved:[]}),true);
 a.equal(activeRefusal(ledger,{schemaVersion:1,resolved:[{rowSha256:digest(row),reason:'reviewed access restored'}]}),false);
 a.equal(activeRefusal({rows:[{...row,cardId:'39998'}]},{schemaVersion:1,resolved:[{rowSha256:digest(row),reason:'reviewed'}]}),true);
 const timed={...row,attempt:{count:1,startedAt:'2026-11-28T00:00:00.000Z',nextAt:null}};
 a.equal(due(timed,'2026-11-29T00:00:00.000Z',{schemaVersion:1,resolved:[]}),false);
 a.equal(due(timed,'2026-11-29T00:00:00.000Z',{schemaVersion:1,resolved:[{rowSha256:digest(timed),reason:'reviewed'}]}),true);
});
test('health distinguishes temporary retry and actionable holds, missing acceptance is retried',async()=>{
 const {health,pendingAcceptance}=require('../src/d077_daily_health.cjs');
 const f=fixture(['39995']);await runAutomatic(f.args);
 const q={rows:[{cardId:'39995',status:'not-listed'}]},auto={stopReason:null};
 a.deepEqual(health({ledger:f.ledger(),queue:q,auto,now:f.args.clock()}).alerts,[]);
 for(let i=0;i<7;i++){f.advance(24);await runAutomatic(f.args);}
 a.match(health({ledger:f.ledger(),queue:q,auto}).alerts[0],/retry exhausted/);
 const snapshot={head:'a'.repeat(40),manifest:{revision:2}};
 const github={rest:{repos:{getCombinedStatusForRef:async()=>({data:{statuses:[]}})}}};
 a.equal(await pendingAcceptance({github,owner:'o',repo:'r',snapshot}),true);
 github.rest.repos.getCombinedStatusForRef=async()=>({data:{statuses:[{context:'umasupport/data-acceptance',state:'success'}]}});
 a.equal(await pendingAcceptance({github,owner:'o',repo:'r',snapshot}),false);
});

test('unlisted retry uses JST daily slots, ends after day seven even if a run was missed',async()=>{
 const f=fixture(['39995']);
 f.advance(4); // 13:00 JST initial run
 await runAutomatic(f.args);
 f.advance(23); // 12:00 JST following day, earlier than initial run
 a.deepEqual((await runAutomatic(f.args)).attemptedIds,['39995']);
 a.equal((await runAutomatic(f.args)).sourceRequestsPerformed,false);
 f.advance(6*24);
 a.deepEqual((await runAutomatic(f.args)).attemptedIds,['39995']);
 a.equal(f.ledger().rows[0].attempt.count,3);
 a.equal(require('../src/d077_intake_recovery.cjs').exhausted(f.ledger().rows[0],f.args.clock()),true);
 f.advance(24);
 a.equal((await runAutomatic(f.args)).sourceRequestsPerformed,false);
});
test('network failures retain 24/48/96-hour intervals and four total attempts',async()=>{
 const f=fixture(['39995']),{createObserver}=require('../src/d069_card_json_transport.cjs');
 const args={...f.args,observerFactory:opts=>createObserver({...opts,sleep:async()=>{},fetchImpl:async()=>{throw new TypeError('temporary');}})};
 for(const hours of [0,24,48,96]){
  f.advance(hours);
  a.deepEqual((await runAutomatic(args)).attemptedIds,['39995']);
  a.equal((await runAutomatic(args)).sourceRequestsPerformed,false);
 }
 a.equal(f.ledger().rows[0].attempt.count,4);
 f.advance(1000);a.equal((await runAutomatic(args)).sourceRequestsPerformed,false);
});

test('card-local failure is durable and later cards continue without weakening global stop',async()=>{
 const f=fixture(['39995','39996','39997']);
 const {annotate}=require('../src/d069_card_json_transport.cjs');
 const r=await runAutomatic({...f.args,observerFactory:()=>async ([id])=>{
  if(id==='39995')throw annotate(Error('private raw content'),'card-json-parse','card');
  return [{cardId:id,status:'not-listed'}];
 }});
 a.deepEqual(r.attemptedIds,['39995','39996','39997']);a.equal(r.stopReason,null);
 a.deepEqual(r.cardFailures,[{cardId:'39995',failureCode:'unclassified',diagnostic:{stage:'card-json-parse',scope:'card',httpStatus:null}}]);
 a.deepEqual(f.ledger().rows[0].diagnostic,r.cardFailures[0].diagnostic);
 a.equal(f.ledger().rows[0].attempt.nextAt,null);
 a.doesNotMatch(JSON.stringify(f.ledger()),/private raw content/);
 const {health}=require('../src/d077_daily_health.cjs');
 const queue={rows:[{cardId:'39995',status:'uncertain'}]};
 const h=health({ledger:f.ledger(),queue,auto:r});
 a.equal(h.outcome,'action-required');a.match(h.alerts[0],/card-json-parse/);
 a.equal(health({ledger:f.ledger(),queue,auto:r,report:{branchWritten:true,selectedIds:['39996']}}).outcome,'partial-publication');
});

test('diagnostic retry is restricted to exact old unknown row and is not generic retry permission',()=>{
 const {diagnosticRetry,due}=require('../src/d077_intake_recovery.cjs'),{digest}=require('../src/event_release_gate.cjs');
 const row={cardId:'39995',sourcePin:{commit:'a'.repeat(40),cardBlob:'b'.repeat(40),skillBlob:'c'.repeat(40)},status:'uncertain',packetSha256:null,failureCode:'unclassified',attempt:{count:1,startedAt:'2026-11-28T00:00:00.000Z',firstAt:'2026-11-28T00:00:00.000Z',nextAt:null}};
 const now='2026-11-29T00:00:00.000Z',config={schemaVersion:1,approvals:[{cardId:row.cardId,rowSha256:digest(row),notBefore:now,reason:'bounded diagnosis after instrumenting'}]};
 a.equal(diagnosticRetry(row,now,config),true);
 a.equal(diagnosticRetry(row,'2026-11-28T23:59:59.000Z',config),false);
 a.equal(diagnosticRetry({...row,failureCode:'source-refused'},now,config),false);
 a.equal(diagnosticRetry({...row,attempt:{...row.attempt,count:2}},now,config),false);
 a.equal(diagnosticRetry({...row,diagnostic:{stage:'unknown',scope:'source',httpStatus:null}},now,config),false);
 a.equal(due(row,now),false);
 const actual={cardId:'10150',sourcePin:{commit:'38c8759a5d4a24f9485d6c36d15eb5edbf7b66bc',cardBlob:'d74f056e56f196ed0fa2b4aa3dc4990343f70cf3',skillBlob:'0395cf1bc3bfc00c5ffe0764aea4e0fc502b0138'},status:'uncertain',packetSha256:null,attempt:{count:1,startedAt:'2026-12-01T21:57:30.757Z',nextAt:null,firstAt:'2026-12-01T21:57:30.757Z'},failureCode:'unclassified'};
 a.equal(due(actual,'2026-12-02T16:05:00.000Z'),true);
 a.equal(due({...actual,attempt:{...actual.attempt,count:2}},'2026-12-02T16:05:00.000Z'),false);
});

test('legacy diagnostic approval cannot be used to authorize a refusal',()=>{
 const {diagnosticRetry}=require('../src/d077_intake_recovery.cjs'),{digest}=require('../src/event_release_gate.cjs');
 const r={cardId:'39995',status:'uncertain',failureCode:'source-refused',packetSha256:null};
 const now='2026-12-02T16:05:00.000Z';
 a.equal(diagnosticRetry(r,now,{schemaVersion:1,approvals:[{cardId:r.cardId,rowSha256:digest(r),notBefore:now,reason:'synthetic'}]}),false);
});

test('second diagnostic retry is tied to exact observed listing failure, not other stages',()=>{
 const {due}=require('../src/d077_intake_recovery.cjs');
 const r={cardId:'10150',sourcePin:{commit:'38c8759a5d4a24f9485d6c36d15eb5edbf7b66bc',cardBlob:'d74f056e56f196ed0fa2b4aa3dc4990343f70cf3',skillBlob:'0395cf1bc3bfc00c5ffe0764aea4e0fc502b0138'},status:'uncertain',packetSha256:null,attempt:{count:2,startedAt:'2026-12-02T22:38:38.997Z',nextAt:null,firstAt:'2026-12-01T21:57:30.757Z'},failureCode:'unclassified',diagnostic:{stage:'listing-parse',scope:'source',httpStatus:null}};
 const now='2026-12-02T22:40:00.000Z';a.equal(due(r,now),true);
 a.equal(due({...r,diagnostic:{...r.diagnostic,stage:'bootstrap-parse'}},now),false);
 a.equal(due({...r,attempt:{...r.attempt,count:3}},now),false);
});

test('unpublished events follow the same daily seven-day window and never publish',async()=>{
 const f=fixture(['39995']);const args={...f.args,observerFactory:()=>async ([cardId])=>[{cardId,status:'not-listed',absenceReason:'events-not-listed'}]};
 const {health}=require('../src/d077_daily_health.cjs');
 for(let i=0;i<8;i++){
  if(i)f.advance(24);a.deepEqual((await runAutomatic(args)).attemptedIds,['39995']);
  const r=f.ledger().rows[0];a.equal(r.absenceReason,'events-not-listed');a.equal(r.packetSha256,null);
  a.equal(health({ledger:f.ledger(),queue:{rows:[{cardId:'39995',status:'not-listed'}]},auto:{stopReason:null},now:f.args.clock()}).alerts.length,i===7?1:0);
  a.equal((await runAutomatic(args)).sourceRequestsPerformed,false);
 }
});
test('R Believe exact legacy row starts daily retry from actual JSON date, not listing failures',()=>{
 const {due,reserve,diagnosticApproval}=require('../src/d077_intake_recovery.cjs');
 const r={cardId:'10150',sourcePin:{commit:'38c8759a5d4a24f9485d6c36d15eb5edbf7b66bc',cardBlob:'d74f056e56f196ed0fa2b4aa3dc4990343f70cf3',skillBlob:'0395cf1bc3bfc00c5ffe0764aea4e0fc502b0138'},status:'uncertain',packetSha256:null,attempt:{count:3,startedAt:'2026-12-02T22:45:25.556Z',nextAt:null,firstAt:'2026-12-01T21:57:30.757Z'},failureCode:'unclassified',diagnostic:{stage:'card-json-parse',scope:'card',httpStatus:null}};
 const now='2026-12-03T15:00:00.000Z';a.ok(diagnosticApproval(r));a.equal(due(r,'2026-12-03T14:59:59.999Z'),false);
 a.equal(due(r,now),true);a.deepEqual(reserve(r,now),{count:2,startedAt:now,nextAt:null,firstAt:r.attempt.startedAt});
 a.equal(due({...r,cardId:'39995'},now),false);
 a.equal(due({...r,attempt:{...r.attempt,count:4}},now),false);
});
