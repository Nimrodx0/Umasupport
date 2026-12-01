(function(g){
'use strict';
// Presentation only. Counts and eligible routes always come from UmaCore.
const routes={workspace:'workspace',compare:'workspace',cards:'card-library',skills:'catalog',owned:'owned-manager',settings:'settings'};
function pageFromHash(hash){
 const name=String(hash||'').replace(/^#\/?/,'');
 if(/^events\/(main|inherit)$/.test(name))return {kind:'deck-events',deckKey:name.split('/')[1],route:name};
 return {kind:routes[name]||'workspace',route:routes[name]?name:'workspace'};
}
function matrixCells(row){
 return ['main','inherit'].flatMap(deck=>Array.from({length:6},(_,index)=>{
  const provider=Object.values(row[deck]?.providers||{}).find(p=>p.slotIndex===index);
  const routes=provider?.routes||[];
  return {deck,index,cardId:provider?.cardId||null,
   hint:routes.some(r=>r.source==='hint'),event:routes.some(r=>r.source==='event'),
   conditional:routes.some(r=>r.conditional),conditionalOnly:routes.length>0&&routes.every(r=>r.conditional),
   routes};
 }));
}
function choices(v){return v==='all'||v==null?[]:Array.isArray(v)?v:[v];}
function toggleChoice(v,item){const a=choices(v),b=a.includes(item)?a.filter(x=>x!==item):[...a,item];return b.length?b:'all';}
function replacementDelta(decks,k,i,id,goals,data,core){
 const before={main:core.aggregate(decks.main,data),inherit:core.aggregate(decks.inherit,data)};
 const deck={...decks[k],slots:decks[k].slots.map((sl,j)=>j===i?{cardId:id,stage:4,choices:{},outcomes:{}}:sl)};
 const after={...before,[k]:core.aggregate(deck,data)};
 const diff=(a,b)=>({added:Object.keys(b).filter(id=>!Object.hasOwn(a,id)),lost:Object.keys(a).filter(id=>!Object.hasOwn(b,id))});
 const both=x=>({...x.main,...x.inherit});
 const b=goals.map(g=>core.goalStatus(g,before.main,before.inherit,data)),a=goals.map(g=>core.goalStatus(g,after.main,after.inherit,data));
 return {local:diff(before[k],after[k]),combined:diff(both(before),both(after)),coveredBefore:b.filter(x=>x.satisfied).length,coveredAfter:a.filter(x=>x.satisfied).length,changedGoals:goals.flatMap((goal,i)=>['satisfied','conditional','indirect'].some(k=>b[i][k]!==a[i][k])?[{goal,before:b[i],after:a[i]}]:[])};
}
function transferSlot(decks,from,to,copy=false){
 if(from.deck===to.deck&&from.index===to.index)return false;
 const a=decks[from.deck]?.slots,b=decks[to.deck]?.slots;
 if(!a?.[from.index]?.cardId||!b?.[to.index])return false;
 const src=a[from.index],dst=b[to.index];
 if(copy)b[to.index]=JSON.parse(JSON.stringify(src));else{a[from.index]=dst;b[to.index]=src;}
 return true;
}
// D-089: session-only bounded snapshots. Navigation/view choices do not create entries.
function createEditHistory(initial,limit=50){
 const past=[],future=[];
 const encode=s=>JSON.stringify(s);
 const content=s=>{const {view,density,activeDecks,currentGoalSet,...rest}=s;return encode(rest);};
 let current=encode(initial),currentContent=content(initial);
 function push(stack,item){stack.push(item);if(stack.length>limit)stack.shift();}
 function record(next){
  const key=content(next),changed=key!==currentContent;
  if(changed){push(past,current);future.length=0;}
  current=encode(next);currentContent=key;return changed;
 }
 function step(direction,live){
  const from=direction==='undo'?past:future,to=direction==='undo'?future:past;
  if(!from.length)return null;
  push(to,current);const next=JSON.parse(from.pop());
  // Keep current presentation preferences, not the historical view.
  next.view=live.view;next.density=live.density;
  current=encode(next);currentContent=content(next);return next;
 }
 return {record,step,counts:()=>({undo:past.length,redo:future.length})};
}
const api={pageFromHash,matrixCells,choices,toggleChoice,replacementDelta,transferSlot,createEditHistory};
if(typeof module==='object'&&module.exports)module.exports=api;
else g.UmaWorkspaceUI=api;
})(typeof window!=='undefined'?window:globalThis);
