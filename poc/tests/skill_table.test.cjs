'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const core=require('../src/core.js');
const {build,matches,hasRoute,goalUncovered}=require('../src/skill_table.js');

const provider=(count,source,conditional=false)=>({
 count,providers:{p:{cardId:'card-x',slotIndex:0,routes:[{source,conditional}]}}
});
function fixtures(){
 const skills=[
  {id:'gold',name:'金の星',tier:'gold',lowerId:'white'},
  {id:'white',name:'星の欠片',tier:'white',lowerId:null},
  {id:'solo',name:'夜明け',tier:'unknown',lowerId:null},
  {id:'goal',name:'未獲得の夢',tier:'white',lowerId:null},
  {id:'conditional',name:'青い技',tier:'white',lowerId:null}
 ];
 const m=Object.fromEntries(skills.map(s=>[s.id,s]));
 const C=(kind)=>({kind,conditional:false,count:kind==='direct'?1:0});
 const row=(id,main,inherit,goal,mainKind,inheritKind)=>({
  skill:m[id],main,inherit,goal,
  mainCover:C(mainKind),inheritCover:C(inheritKind)
 });
 const rows=[
  row('gold',{count:5,providers:{a:{routes:[{source:'hint'}]},b:{routes:[{source:'event',conditional:true}]}}},null,null,'direct','missing'),
  row('white',provider(1,'hint'),null,null,'direct','indirect'),
  row('solo',provider(6,'event'),provider(2,'hint'),null,'direct','direct'),
  row('goal',null,null,{skillId:'goal',scope:'main'},'missing','indirect'),
  row('conditional',provider(1,'event',true),null,{skillId:'conditional',scope:'both'},'direct','missing')
 ];
 return {rows,data:{skills,skillById:m}};
}
test('all comparison filters only inspect direct source routes, not indirect coverage',()=>{
 const {rows,data}=fixtures();
 assert.deepEqual(build(rows,core,data,{route:'hint'}).map(r=>r.skill.id).sort(),['gold','solo','white']);
 assert.deepEqual(build(rows,core,data,{route:'event'}).map(r=>r.skill.id).sort(),['conditional','gold','solo']);
 assert.deepEqual(build(rows,core,data,{route:'both'}).map(r=>r.skill.id).sort(),['gold','solo']);
 assert.deepEqual(build(rows,core,data,{coverage:'indirect'}).map(r=>r.skill.id),['goal']);
 assert.deepEqual(build(rows,core,data,{coverage:'uncovered'}).map(r=>r.skill.id).sort(),['conditional','goal']);
 assert.deepEqual(build(rows,core,data,{coverage:'conditional'}).map(r=>r.skill.id).sort(),['conditional','gold']);
 assert.deepEqual(build(rows,core,data,{tier:'gold'}).map(r=>r.skill.id),['gold']);
 assert.deepEqual(build(rows,core,data,{onlyGoals:true}).map(r=>r.skill.id).sort(),['conditional','goal']);
 assert.equal(hasRoute(rows[3],'hint'),false);
 assert.equal(goalUncovered(rows[4],core,data),true);
 assert.equal(matches(rows[1],{query:'星の'},core,data),true);
 assert.equal(matches(rows[1],{query:'存在しない'},core,data),false);
});
test('group-aware sorting keeps a gold parent adjacent to its white child',()=>{
 const {rows,data}=fixtures();
 const original=JSON.stringify(rows);
 const view=build(rows,core,data,{sort:'total-desc'});
 assert.deepEqual(view.map(r=>r.skill.id),['solo','gold','white','conditional','goal']);
 assert.equal(view[1].groupRole,'parent');
 assert.equal(view[2].groupRole,'child');
 assert.equal(view[2].parentSkillId,'gold');
 assert.equal(view[2].hierarchyDepth,1);
 const main=build(rows,core,data,{sort:'main-desc'});
 assert.deepEqual(main.map(r=>r.skill.id),['solo','gold','white','conditional','goal']);
 const inherit=build(rows,core,data,{sort:'inherit-desc'});
 assert.equal(inherit[0].skill.id,'solo');
 const goalFirst=build(rows,core,data,{sort:'goals-first'});
 assert.deepEqual(goalFirst.slice(0,2).map(r=>r.skill.id).sort(),['conditional','goal']);
 assert.equal(JSON.stringify(rows),original,'sort must never mutate source aggregate');
});
test('filtered-out gold leaves white as independent direct-count row',()=>{
 const {rows,data}=fixtures();
 const view=build(rows,core,data,{tier:'white',sort:'total-desc'});
 const white=view.find(r=>r.skill.id==='white');
 assert.equal(white.groupRole,'solo');
 assert.equal(white.main.count,1);
 assert.equal(white.hierarchyDepth,0);
 assert.equal(view.some(r=>r.skill.id==='gold'),false);
});
test('uncovered target is scope-sensitive, not simply both decks absent',()=>{
 const {rows,data}=fixtures();
 const desired={...rows[4],goal:{skillId:'conditional',scope:'either'}};
 assert.equal(goalUncovered(desired,core,data),false);
 assert.equal(goalUncovered({...desired,goal:{skillId:'conditional',scope:'inherit'}},core,data),true);
 assert.equal(goalUncovered({...desired,goal:{skillId:'conditional',scope:'main'}},core,data),false);
 assert.equal(goalUncovered({...desired,goal:{skillId:'conditional',scope:'both'}},core,data),true);
});
test('unknown sort and invalid view inputs fail closed',()=>{
 const {rows,data}=fixtures();
 assert.throws(()=>build(rows,core,data,{sort:'random'}),/Unsupported skill sort/);
 assert.throws(()=>build({},core,data,{}),/Invalid skill view/);
 assert.equal(matches(rows[0],{route:'invalid'},core,data),false);
 assert.equal(matches(rows[0],{coverage:'invalid'},core,data),false);
});

test('provider sort uses first actual slot with configurable deck priority, no duplicate skill rows',()=>{
 const {rows,data}=fixtures();
 const p=(...indices)=>({count:indices.length,providers:Object.fromEntries(indices.map(i=>[i,{slotIndex:i,cardId:'card-'+i,routes:[{source:'hint'}]}]))});
 const by=Object.fromEntries(rows.map(r=>[r.skill.id,r]));
 by.gold.main=p(4);by.white.main=p(0,4);by.solo.main=p(2);by.solo.inherit=p(0);
 by.conditional.main=null;by.conditional.inherit=p(3);by.goal.main=null;by.goal.inherit=null;
 const before=JSON.stringify(rows);
 const main=build(rows,core,data,{sort:'provider-main'});
 assert.deepEqual(main.map(r=>r.skill.id),['white','solo','gold','conditional','goal']);
 assert.equal(main.find(r=>r.skill.id==='gold').lowerElsewhere,true);
 assert.equal(main[0].sortProvider.index,0);
 assert.deepEqual(build(rows,core,data,{sort:'provider-inherit'}).map(r=>r.skill.id),['solo','conditional','white','gold','goal']);
 assert.deepEqual(build(rows,core,data,{sort:'provider-main',providerScope:'inherit'}).map(r=>r.sortProvider?.rank??12),[0,3,12,12,12]);
 assert.deepEqual(build(rows,core,data,{sort:'provider-inherit',providerScope:'main'}).map(r=>r.sortProvider?.rank??12),[0,2,4,12,12]);
 assert.equal(JSON.stringify(rows),before);
 by.gold.main=p(0);const same=build(rows,core,data,{sort:'provider-main'});
 assert.deepEqual(same.slice(0,2).map(r=>r.skill.id),['gold','white']);
 assert.equal(same[1].groupRole,'child');
 assert.equal(same[0].lowerElsewhere,false);
 const filtered=build(rows,core,data,{sort:'provider-main',tier:'white'});
 assert.equal(filtered.find(r=>r.skill.id==='white').groupRole,'solo');
});
