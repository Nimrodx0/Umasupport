'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {filterCards,routeOf,normalHintIds,approvedEventSkillIds,matches,sortCards,
 eventCatalogState,goalCandidateIds,sortByGoalCandidates}=require('../src/card_search.js');

function fixture(){
 const skills={
  'hint:右回り○':{id:'hint:右回り○',name:'右回り○'},
  'skill:夢':{id:'skill:夢',name:'夢の走り'},
  'skill:金':{id:'skill:金',name:'金の技'},
  'skill:展開':{id:'skill:展開',name:'展開'},
 };
 const cards=[
  {id:'1',name:'［青い風］架空の子',character:'架空の子',rarity:'SSR',type:'スピード',sourceStatus:'verified_hints',
   hintsByStage:{'0':['hint:右回り○'],'1':['hint:右回り○'],'2':[],'3':[],'4':[]},
   hints:[],searchAliases:['blue wind'],referenceSkills:['金の技'],
   events:[{type:'choice',choices:[{rewards:[{skillId:'skill:金'}]}]}]},
  {id:'2',name:'［光］もう一人',character:'もう一人',rarity:'SR',type:'賢さ',sourceStatus:'verified_hints',
   hints:['skill:夢'],events:[]},
  {id:'3',name:'［花］三人目',character:'三人目',rarity:'SSR',type:'スピード',sourceStatus:'verified_hints',
   hints:['skill:金'],events:[{type:'auto',rewards:[{skillId:'skill:金'}],
    outcomes:[{rewards:[{skillId:'skill:展開'}]}]}]},
  {id:'4',name:'［灰］四人目',character:'四人目',rarity:'R',type:'根性',sourceStatus:'unverified',
   hints:['skill:夢'],events:[],referenceSkills:['skill:金']},
 ];
 return {cards,meta:{reviewedEventRecords:2},skillById:skills};
}
test('multi-filter combines text, rarity, type, ownership and normal-hint route',()=>{
 const m=fixture(),owned={'1':{status:'owned',stage:2},'2':{status:'unowned'}};
 assert.deepEqual(filterCards(m.cards,m,{query:'ｂｌｕｅ',skillQuery:'右回り',rarity:'SSR',type:'スピード',ownership:'owned',route:'hint'},owned).map(x=>x.id),['1']);
 assert.deepEqual([...normalHintIds(m.cards[0],m)],['hint:右回り○']);
 assert.ok(!matches(m.cards[3],m,{skillQuery:'夢'},{}),'unverified hints are not trusted');
 assert.deepEqual(filterCards(m.cards,m,{ownership:'unregistered'},owned).map(x=>x.id),['3','4']);
 assert.deepEqual(filterCards(m.cards,m,{query:'架空の子'},owned).map(x=>x.id),['1']);
});
test('reviewed event outcomes and choices participate, but historical referenceSkills never do',()=>{
 const m=fixture();
 assert.deepEqual(filterCards(m.cards,m,{skillQuery:'金の技',route:'event'}).map(c=>c.id),['1','3']);
 assert.deepEqual(filterCards(m.cards,m,{skillQuery:'展開',route:'event'}).map(c=>c.id),['3']);
 assert.deepEqual(filterCards(m.cards,m,{skillQuery:'金の技',route:'hint'}).map(c=>c.id),['3']);
 assert.deepEqual(filterCards(m.cards,m,{skillQuery:'金の技',route:'both'}).map(c=>c.id),['3']);
 assert.deepEqual([...approvedEventSkillIds(m.cards[2],m)].sort(),['skill:展開','skill:金'].sort());
 assert.equal(routeOf(m.cards[0],m,'金の技').kind,'event');
});
test('zero approved events is an empty event search, not a false proof of game absence',()=>{
 const m=fixture();m.meta.reviewedEventRecords=0;
 assert.deepEqual(filterCards(m.cards,m,{route:'event'}),[]);
 assert.deepEqual(filterCards(m.cards,m,{route:'both'}),[]);
 assert.deepEqual(filterCards(m.cards,m,{skillQuery:'金の技',route:'all'}).map(x=>x.id),['3']);
 assert.equal(approvedEventSkillIds(m.cards[0],m).size,0);
});
test('unknown skill IDs and unreviewed titles cannot bypass search filters',()=>{
 const m=fixture();
 m.cards[0].events.push({type:'auto',rewards:[{skillId:'skill:unverified'}]});
 m.cards[0].referenceSkills.push('skill:unverified');
 assert.equal(matches(m.cards[0],m,{skillQuery:'unverified',route:'all'}),false);
 assert.equal(matches(m.cards[0],m,{route:'nonsense'}),false);
 assert.equal(matches(m.cards[0],m,{query:'blue WIND'}),true);
});
test('563-card search reaches every card and never caps the result at 120',()=>{
 const m=fixture(),base=m.cards[0];
 const many=Array.from({length:563},(_,i)=>({...base,id:String(30001+i),name:'サポカ'+i}));
 assert.equal(filterCards(many,m,{},{}).length,563);
 assert.deepEqual(filterCards(many,m,{query:'サポカ562'},{}).map(c=>c.id),['30563']);
});

test('explicit preview mode exposes selectable candidate events to route/skill filters without counting approvals',()=>{
 const m=fixture();
 m.meta.reviewedEventRecords=0;
 m.meta.runtimeSources={events:{mode:'preview'}};
 assert.equal(m.meta.reviewedEventRecords,0);
 assert.deepEqual(filterCards(m.cards,m,{route:'event'}).map(x=>x.id),['1','3']);
 assert.deepEqual(filterCards(m.cards,m,{skillQuery:'金の技',route:'event'}).map(x=>x.id),['1','3']);
 assert.equal(approvedEventSkillIds(m.cards[0],m).has('skill:金'),true);
 m.meta.runtimeSources.events.mode='preview-failed';
 assert.deepEqual(filterCards(m.cards,m,{route:'event'}),[]);
});

test('sorting is nonmutating and treats card IDs as IDs, never inferred release dates',()=>{
 const m=fixture(),original=m.cards.map(c=>c.id),owned={'2':{status:'owned'},'4':{status:'unowned'}};
 const order=mode=>sortCards(m.cards,mode,owned).map(c=>c.id);
 assert.deepEqual(order('source'),original);
 assert.deepEqual(order('id-desc'),['4','3','2','1']);
 assert.deepEqual(order('id-asc'),original);
 assert.deepEqual(order('rarity-desc'),['1','3','2','4']);
 assert.deepEqual(order('rarity-asc'),['4','2','1','3']);
 assert.deepEqual(order('owned-first'),['2','1','3','4']);
 assert.deepEqual(order('hints-desc'),['2','3','4','1']);
 assert.deepEqual(order('name-asc'),['2','1','3','4']);
 assert.deepEqual(order('type'),['1','3','4','2']);
 assert.deepEqual(m.cards.map(c=>c.id),original);
 assert.throws(()=>sortCards(m.cards,'release-desc'),/Unknown support-card sort/);
 assert.throws(()=>sortCards(m.cards,'calendar-guessed-from-id'),/Unknown support-card sort/);
});

test('new cards with no reviewed event records are missing-data, never confirmed zero game events',()=>{
 const m=fixture();m.meta.runtimeSources={events:{mode:'reviewed'}};
 assert.deepEqual(eventCatalogState(m.cards[0],m),{status:'recorded',count:1,preview:false});
 assert.deepEqual(eventCatalogState(m.cards[1],m),{status:'unrecorded',count:0,preview:false});
 m.meta.runtimeSources.events.mode='failed';
 assert.deepEqual(eventCatalogState(m.cards[1],m),{status:'unverified',count:null});
 assert.deepEqual([...approvedEventSkillIds(m.cards[0],m)],[],
  'A stale event record count must not defeat an explicit failed verification status');
 m.meta.runtimeSources.events.mode='preview';
 assert.deepEqual(eventCatalogState(m.cards[0],m),{status:'recorded',count:1,preview:true});
});
test('goal candidate ranking only uses stage-4 normal hints and source-backed event skills',()=>{
 const m=fixture();m.meta.runtimeSources={events:{mode:'reviewed'}};
 const goals=[{skillId:'skill:金',scope:'main'},
  {skillId:'skill:夢',scope:'inherit'},
  {skillId:'hint:右回り○',scope:'both'}];
 assert.deepEqual(goalCandidateIds(m.cards[0],m,goals,'main'),['skill:金'],
  'Earlier-stage-only hints cannot count as a 4-limit-break match');
 assert.deepEqual(goalCandidateIds(m.cards[0],m,goals,'inherit'),[]);
 assert.deepEqual(goalCandidateIds(m.cards[1],m,goals,'main'),[]);
 assert.deepEqual(goalCandidateIds(m.cards[1],m,goals,'inherit'),['skill:夢']);
 assert.deepEqual(goalCandidateIds(m.cards[2],m,goals,'main'),['skill:金'],
  'A hint and an event route to the same skill count as ONE goal candidate');
 assert.deepEqual(sortByGoalCandidates(m.cards,m,goals,'main').map(c=>c.id),['1','3','2','4'],
  'Equal score cards preserve original roster order');
 assert.deepEqual(sortByGoalCandidates(m.cards,m,goals,'inherit').map(c=>c.id),['2','1','3','4']);
 assert.deepEqual(sortByGoalCandidates(m.cards,m,[], 'main').map(c=>c.id),
  ['1','2','3','4']);
 assert.deepEqual(m.cards.map(c=>c.id),['1','2','3','4'],
  'Sorting must not mutate card data');
 const invalid=[{skillId:'unknown',scope:'both'},{skillId:'skill:金',scope:'other'}];
 assert.deepEqual(goalCandidateIds(m.cards[0],m,invalid,'main'),[]);
});
test('negative event skill effects never appear as recommended skill candidates',()=>{
 const m=fixture();m.meta.runtimeSources={events:{mode:'reviewed'}};
 m.cards[0].events[0].choices[0].rewards.push({skillId:'skill:展開',kind:'negative'});
 assert.equal(approvedEventSkillIds(m.cards[0],m).has('skill:展開'),false);
 assert.deepEqual(goalCandidateIds(m.cards[0],m,
  [{skillId:'skill:展開',scope:'both'}],'main'),[]);
 assert.deepEqual(filterCards(m.cards,m,{skillQuery:'展開',route:'event'}).map(c=>c.id),['3']);
});

test('new skill candidates exclude the other slots, retain stage-specific and all-branch IDs, ignore adverse and unverified data',()=>{
 const m=fixture(),s=require('../src/card_search.js');m.cardById=Object.fromEntries(m.cards.map(c=>[c.id,c]));
 m.cards[2].events[0].outcomes.push({rewards:[{skillId:'skill:夢',kind:'negative'}]});
 m.cards[2].hints.push('missing','skill:金');
 const d={slots:[{cardId:'1',stage:0},{cardId:'3',stage:4},{cardId:'4',stage:4}]};
 const before=JSON.stringify({m,d}),existing=s.deckPotentialIds(d,1,m);
 assert.deepEqual([...existing].sort(),['hint:右回り○','skill:金'].sort());
 assert.deepEqual(s.acquisitionCounts(m.cards[2],m,existing),{total:2,newCount:1});
 assert.deepEqual(s.acquisitionCounts(m.cards[1],m,existing),{total:1,newCount:1});
 assert.deepEqual(s.acquisitionCounts(m.cards[3],m,existing),{total:0,newCount:0});
 assert.deepEqual(s.acquisitionCounts(m.cards[0],m,existing),{total:1,newCount:0});
 assert.deepEqual(s.sortCards(m.cards).map(c=>c.id),['4','3','2','1']);
 assert.equal(JSON.stringify({m,d}),before);
});

test('new candidate counts intersect the matching IDs before excluding other deck slots; total is unchanged',()=>{
 const m=fixture(),s=require('../src/card_search.js'),card=m.cards[2],existing=new Set(['skill:金']);
 assert.deepEqual(s.acquisitionCounts(card,m,existing,null),{total:2,newCount:1});
 assert.deepEqual(s.acquisitionCounts(card,m,existing,new Set(['skill:金'])),{total:2,newCount:0});
 assert.deepEqual(s.acquisitionCounts(card,m,existing,new Set(['skill:展開','skill:夢'])),{total:2,newCount:1});
 assert.deepEqual(s.acquisitionCounts(card,m,existing,new Set()),{total:2,newCount:0});
});

test('local-new and cross-deck-new partition direct candidate IDs; only the replaced slot is excluded',()=>{
 const m=fixture(),s=require('../src/card_search.js');m.cardById=Object.fromEntries(m.cards.map(c=>[c.id,c]));
 const own={slots:[{cardId:'3',stage:4},{cardId:'1',stage:0}]};
 const other={slots:[{cardId:'3',stage:4},{cardId:'3',stage:4},{cardId:'2',stage:4}]};
 const card=m.cards[2],existing=s.deckPotentialIds(own,0,m),opposite=s.deckPotentialIds(other,-1,m);
 const before=JSON.stringify({own,other,m});
 assert.deepEqual(s.deckAcquisitionCounts(card,m,existing,opposite),{total:2,newCount:1,bothNewCount:0,crossReduction:1});
 assert.deepEqual(s.deckAcquisitionCounts(card,m,existing,new Set()),{total:2,newCount:1,bothNewCount:1,crossReduction:0});
 assert.deepEqual(s.deckAcquisitionCounts(card,m,existing,opposite,new Set(['skill:金'])),{total:2,newCount:0,bothNewCount:0,crossReduction:0});
 assert.deepEqual(s.deckAcquisitionCounts(card,m,existing,opposite,new Set(['skill:展開'])),{total:2,newCount:1,bothNewCount:0,crossReduction:1});
 assert.deepEqual(s.deckAcquisitionCounts(m.cards[1],m,existing,opposite),{total:1,newCount:1,bothNewCount:0,crossReduction:1});
 assert.deepEqual(s.deckAcquisitionCounts(card,m,new Set(),new Set(['skill:金'])),{total:2,newCount:2,bothNewCount:1,crossReduction:1});
 assert.deepEqual(s.deckAcquisitionCounts(card,m,new Set(),new Set(['skill:金']),new Set(['skill:展開'])),{total:2,newCount:1,bothNewCount:1,crossReduction:0});
 assert.deepEqual(s.deckAcquisitionCounts(m.cards[3],m,existing,opposite),{total:0,newCount:0,bothNewCount:0,crossReduction:0});
 assert.deepEqual([...s.deckPotentialIds(own,1,m)].sort(),['skill:展開','skill:金'].sort());
 assert.equal(JSON.stringify({own,other,m}),before);
});
test('opposite deck current stage and exact IDs matter, not names or hierarchy',()=>{
 const m=fixture(),s=require('../src/card_search.js');m.cardById=Object.fromEntries(m.cards.map(c=>[c.id,c]));
 const candidate={...m.cards[1],hints:['hint:右回り○','skill:夢','skill:金']};
 const other={slots:[{cardId:'1',stage:0}]};
 assert.deepEqual(s.deckAcquisitionCounts(candidate,m,new Set(),s.deckPotentialIds(other,-1,m)),{total:3,newCount:3,bothNewCount:1,crossReduction:2});
 other.slots[0].stage=4;
 assert.deepEqual(s.deckAcquisitionCounts(candidate,m,new Set(),s.deckPotentialIds(other,-1,m)),{total:3,newCount:3,bothNewCount:2,crossReduction:1});
 m.meta.reviewedEventRecords=0;
 assert.deepEqual(s.deckAcquisitionCounts(candidate,m,new Set(),s.deckPotentialIds(other,-1,m)),{total:3,newCount:3,bothNewCount:3,crossReduction:0});
});

test('maximum excludes mutually exclusive event choices, results, terminal and incompatible continuations',()=>{
 const s=require('../src/card_search.js'),m=fixture();
 for(const id of ['A','B','C','D','E','F','G','H'])m.skillById[id]={id,name:id};
 const reward=(...ids)=>ids.map(skillId=>({skillId,kind:'hint',level:1}));
 const card={id:'max',sourceStatus:'verified_hints',hints:['B'],events:[
  {id:'end',type:'auto',requires:{all:[{eventId:'start',choiceId:'go'},{eventId:'middle',outcomeId:'yes'}]},rewards:reward('D')},
  {id:'start',type:'choice',choices:[{id:'stop',terminal:true,rewards:reward('A','E')},{id:'go',rewards:reward('B')}]},
  {id:'middle',type:'auto',requires:{all:[{eventId:'start'}]},outcomes:[{id:'yes',rewards:reward('C')},{id:'no',terminal:true,rewards:reward('F')}]},
  {id:'independent',type:'choice',choices:[{id:'one',rewards:reward('D')},{id:'two',rewards:reward('G')}]},
  {id:'gated',type:'choice',requires:{all:[{eventId:'start'}]},choices:[
   {id:'one',requires:{all:[{eventId:'middle',outcomeId:'yes'}]},outcomes:[
    {id:'yes',requires:{any:[{all:[{eventId:'middle',outcomeId:'yes'}]}]},rewards:reward('H')},
    {id:'no',requires:{any:[{all:[{eventId:'start',choiceId:'go'},{eventId:'middle',outcomeId:'yes'}]}]},rewards:reward('C')}]}
  ]}
 ]};
 assert.equal(s.potentialSkillIds(card,m).size,8);
 const g=s.feasibleSkillGroups(card,m),best=s.maximumSkillSet(g);
 assert.equal(best.size,5);assert.deepEqual([...best].sort(),['B','C','D','G','H']);
 assert.deepEqual(s.deckAcquisitionCounts(card,m,new Set(['B','C','D','H']),new Set(['G'])),{total:5,newCount:3,bothNewCount:2,crossReduction:1});
 assert.equal(s.deckAcquisitionCounts(card,m,new Set(),new Set(),new Set(['A','E','F'])).newCount,2);
});
test('deck baseline maximizes unique coverage jointly instead of greedily choosing each card',()=>{
 const m=fixture(),s=require('../src/card_search.js');
 const a={id:'a',sourceStatus:'verified_hints',hints:[],events:[{id:'e',type:'choice',choices:[{id:'first',rewards:[{skillId:'skill:金'}]},{id:'second',rewards:[{skillId:'skill:夢'}]}]}]};
 const b={id:'b',sourceStatus:'verified_hints',hints:['skill:金'],events:[]};
 m.cardById={a,b};
 const d={slots:[{cardId:'a',stage:4},{cardId:'b',stage:4}]};
 assert.deepEqual([...s.deckMaximumIds(d,-1,m)].sort(),['skill:夢','skill:金'].sort());
 assert.equal(s.deckMaximumIds(d,1,m).size,1);
 m.meta.reviewedEventRecords=0;
 assert.deepEqual([...s.deckMaximumIds(d,-1,m)],['skill:金']);
});
test('separate maxima may select different routes, and negative effects never inflate them',()=>{
 const m=fixture(),s=require('../src/card_search.js');
 const card={sourceStatus:'verified_hints',hints:[],events:[{id:'event',type:'choice',choices:[
  {id:'a',rewards:[{skillId:'skill:金'},{skillId:'skill:夢'}]},
  {id:'b',rewards:[{skillId:'skill:展開'},{skillId:'hint:右回り○',kind:'negative'}]}
 ]}]};
 assert.deepEqual(s.deckAcquisitionCounts(card,m,new Set(),new Set(['skill:金','skill:夢'])),{total:2,newCount:2,bothNewCount:1,crossReduction:1});
 assert.deepEqual(s.deckAcquisitionCounts(card,m,new Set(['skill:金','skill:夢'])),{total:2,newCount:1,bothNewCount:1,crossReduction:0});
});

test('maximum distinct-ID solver agrees with exhaustive enumeration on small overlapping groups',()=>{
 const {maximumSkillSet}=require('../src/card_search.js');
 let seed=17;const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
 for(let n=0;n<100;n++){
  const groups=Array.from({length:5},()=>Array.from({length:3},()=>new Set(Array.from({length:8},(_,i)=>String(i)).filter(()=>rand()<0.3))));
  const accept=id=>Number(id)%2===0||n%2===0;
  let best=0;
  function walk(i,set){if(i===groups.length){best=Math.max(best,set.size);return;}for(const opt of groups[i])walk(i+1,new Set([...set,...[...opt].filter(accept)]));}
  walk(0,new Set());assert.equal(maximumSkillSet(groups,accept).size,best);
 }
 // Disjoint alternatives should not require traversing 2^36 paths.
 const groups=Array.from({length:36},(_,i)=>[new Set(['a'+i]),new Set(['b'+i])]);
 assert.equal(maximumSkillSet(groups).size,36);
});
