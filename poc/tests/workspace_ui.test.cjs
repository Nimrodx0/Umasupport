const {test}=require('node:test');
const assert=require('node:assert/strict');
const core=require('../src/core.js');
const settings=require('../src/settings.js');
const {matrixCells,pageFromHash}=require('../src/workspace_ui.js');
test('page routes are bounded and events identify exactly one deck',()=>{
 assert.deepEqual(pageFromHash('#events/inherit'),{kind:'deck-events',deckKey:'inherit',route:'events/inherit'});
 assert.equal(pageFromHash('#skills').kind,'catalog');
 assert.equal(pageFromHash('#compare').route,'compare');
 assert.equal(pageFromHash('#events/arbitrary').route,'workspace');
});
test('matrix projects all 12 slots without recounting IDs, gold/white or conditional routes',()=>{
 const skills=[{id:'gold',name:'金',tier:'gold',lowerId:'white'},{id:'white',name:'白',tier:'white'}];
 const card={id:'one',hints:['white'],events:[{id:'e',name:'分岐',type:'choice',choices:[{id:'go',label:'進行',outcomes:[{id:'success',label:'成功',rewards:[{skillId:'gold',level:1}]},{id:'stop',label:'打ち切り',terminal:true,rewards:[]}]}]}]};
 const data={skills,skillById:Object.fromEntries(skills.map(s=>[s.id,s])),cardById:{one:card}};
 const slot=choices=>({cardId:'one',stage:4,choices,outcomes:{}});
 const main=core.aggregate({slots:[slot({e:'go'}),slot({})]},data);
 const inherit=core.aggregate({slots:[slot({e:'go'})]},data);
 const before=JSON.stringify({main,inherit});
 const gold=matrixCells({main:main.gold,inherit:inherit.gold});
 assert.equal(gold.length,12);assert.equal(main.gold.count,1);assert.equal(main.white.count,1);
 assert.equal(gold[0].event,true);assert.equal(gold[0].conditionalOnly,true);
 assert.equal(gold[1].event,false,'unselected route stays absent');
 assert.equal(gold[6].event,true);assert.equal(gold[6].conditional,true);
 const white=matrixCells({main:main.white,inherit:inherit.white});
 assert.equal(white.filter(c=>c.hint).length,3,'same ID appears in each occupied slot');
 assert.equal(white.filter(c=>c.event).length,0,'gold does not become direct white');
 assert.equal(JSON.stringify({main,inherit}),before,'projection is read-only');
});
test('matrix preference round-trips through current settings and preserves old views',()=>{
 const deck={id:'d',name:'test',slots:Array.from({length:6},()=>({cardId:null,stage:4,choices:{}}))};
 const base={version:3,ownedCards:{},decks:{main:[deck],inherit:[{...deck,id:'i'}]},activeDecks:{main:'d',inherit:'i'},nextDeckId:1,goalSets:[{id:'g',name:'g',goals:[]}],currentGoalSet:'g',density:'compact'};
 for(const view of ['integrated','split','matrix'])assert.equal(settings.parse({...base,view},{cardById:{},skillById:{}}).view,view);
});

test('D-084 multi-select is OR within an axis, and removing the last choice clears it',()=>{
 const {toggleChoice,choices}=require('../src/workspace_ui.js');
 const search=require('../src/card_search.js');
 let sel=toggleChoice('all','SSR');sel=toggleChoice(sel,'SR');
 assert.deepEqual(choices(sel),['SSR','SR']);
 const cards=[{id:'a',rarity:'SSR',type:'スピード'},{id:'b',rarity:'SR',type:'賢さ'},{id:'c',rarity:'R',type:'賢さ'},{id:'d',rarity:'SR',type:'根性'}];
 assert.deepEqual(search.filterCards(cards,{}, {rarity:sel,type:['スピード','賢さ']}).map(c=>c.id),['a','b']);
 assert.equal(toggleChoice(toggleChoice(sel,'SSR'),'SR'),'all');
});
test('D-084 replacement delta is read-only, excludes cross-deck overlap, and uses goal coverage',()=>{
 const {replacementDelta}=require('../src/workspace_ui.js');
 const skills=[{id:'a',name:'A',tier:'white'},{id:'b',name:'B',tier:'white'}];
 const cardById={old:{id:'old',hints:['a'],events:[]},next:{id:'next',hints:['b'],events:[]}};
 const data={skills,skillById:Object.fromEntries(skills.map(s=>[s.id,s])),cardById};
 const slot=id=>({cardId:id,stage:4,choices:{},outcomes:{}});
 const decks={main:{slots:[slot('old')]},inherit:{slots:[slot('old')]}};
 const before=JSON.stringify(decks),d=replacementDelta(decks,'main',0,'next',[{skillId:'b',scope:'main'}],data,core);
 assert.deepEqual(d.local,{added:['b'],lost:['a']});
 assert.deepEqual(d.combined,{added:['b'],lost:[]});
 assert.equal(d.coveredBefore,0);assert.equal(d.coveredAfter,1);
 assert.equal(JSON.stringify(decks),before);
});
test('D-084 transfer preserves complete slot, copy does not alias event selections',()=>{
 const {transferSlot}=require('../src/workspace_ui.js');
 const source={cardId:'a',stage:2,choices:{e:'choice'},outcomes:{e:'result'}};
 const empty={cardId:null,stage:4,choices:{},outcomes:{}};
 const decks={main:{slots:[source,empty]},inherit:{slots:[{cardId:'b',stage:0,choices:{},outcomes:{}}]}};
 assert.equal(transferSlot(decks,{deck:'main',index:0},{deck:'inherit',index:0}),true);
 assert.equal(decks.main.slots[0].cardId,'b');assert.equal(decks.inherit.slots[0],source);
 assert.equal(transferSlot(decks,{deck:'inherit',index:0},{deck:'main',index:1},true),true);
 assert.deepEqual(decks.main.slots[1],source);
 decks.main.slots[1].choices.e='changed';assert.equal(source.choices.e,'choice');
});

test('D-089 edit history is bounded, independent, ignores no-ops and view changes, and forks',()=>{
 const {createEditHistory}=require('../src/workspace_ui.js');
 let s={decks:{main:[{slots:[{cardId:'a',stage:4,choices:{e:'go'},outcomes:{e:'yes'}}]}]},ownedCards:{},activeDecks:{main:'m'},currentGoalSet:'g',view:'integrated',density:'compact'};
 const h=createEditHistory(s,2),original=JSON.stringify(s.decks);
 s.decks.main[0].slots[0].cardId='b';assert.equal(h.record(s),true);
 s.decks.main[0].slots[0].choices={};s.decks.main[0].slots[0].outcomes={};h.record(s);
 s.view='matrix';assert.equal(h.record(s),false);assert.deepEqual(h.counts(),{undo:2,redo:0});
 s=h.step('undo',s);assert.equal(s.decks.main[0].slots[0].choices.e,'go');assert.equal(s.view,'matrix');
 s=h.step('undo',s);assert.equal(JSON.stringify(s.decks),original);assert.equal(s.view,'matrix');
 assert.equal(h.step('undo',s),null);s=h.step('redo',s);assert.equal(s.decks.main[0].slots[0].cardId,'b');
 s.density='comfortable';h.record(s);assert.equal(h.counts().redo,1);
 s.ownedCards.a={status:'owned',stage:2};h.record(s);assert.equal(h.counts().redo,0);
 s.ownedCards.a.stage=3;h.record(s);s.ownedCards.a.stage=4;h.record(s);assert.equal(h.counts().undo,2);
});
