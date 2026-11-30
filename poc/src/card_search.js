/* Pure card search: published normal hints and explicitly approved event rewards only.
 * Never promote historical/checker/reference skill candidates into live routes. */
(function(g){
'use strict';
const str=x=>String(x??'').normalize('NFKC').toLocaleLowerCase().trim();
const ids=x=>Array.isArray(x)?x.filter(s=>typeof s==='string'):[];
const APPROVED_EVENT_TYPES=new Set(['auto','choice']);
function approvedEventSkillIds(card,model){
 const out=new Set();
 // c.events comes from validated reviewed data or explicit opt-in preview.
 // When no event records have been validated, even a stray events property is untrusted.
 // In explicit preview mode, the candidate catalog was schema-validated and
 // the UI's event-route filter should reach those candidates without marking
 // them approved. Normal mode still only exposes reviewed release data.
 const mode=model?.meta?.runtimeSources?.events?.mode;
 const preview=mode==='preview';
 const reviewed=mode?
  (mode==='reviewed'||mode==='cached')&&model?.meta?.reviewedEventRecords>0:
  model?.meta?.reviewedEventRecords>0;
 if(!(reviewed||preview)||!Array.isArray(card?.events))return out;
 function rewards(xs){
  if(!Array.isArray(xs))return;
  for(const r of xs)if(r?.kind!=='negative'&&typeof r?.skillId==='string'&&Object.hasOwn(model.skillById||{},r.skillId))out.add(r.skillId);
 }
 function branch(x){
  if(!x||typeof x!=='object')return;
  rewards(x.rewards);
  for(const v of Array.isArray(x.outcomes)?x.outcomes:[])rewards(v?.rewards);
 }
 for(const ev of card.events){
  if(!APPROVED_EVENT_TYPES.has(ev?.type))continue;
  branch(ev);
  for(const choice of Array.isArray(ev.choices)?ev.choices:[])branch(choice);
 }
 return out;
}
function normalHintIds(card,model){
 const result=new Set();
 const stages=card?.hintsByStage;
 // Union of verified 0-4 limits. Stage 4 alone is NOT a proof that earlier
 // stages offer exactly the same hints.
 if(!card?.sourceStatus?.startsWith('verified_hints'))return result;
 const list=stages&&typeof stages==='object'?
  [0,1,2,3,4].flatMap(n=>ids(stages[String(n)])):ids(card?.hints);
 for(const id of list)if(Object.hasOwn(model?.skillById||{},id))result.add(id);
 return result;
}
function skillMatches(id,query,model){
 if(!query)return true;
 const name=model?.skillById?.[id]?.name;
 return str(id).includes(query)||str(name).includes(query);
}
function routeOf(card,model,skillQuery=''){
 const q=str(skillQuery),hintIds=normalHintIds(card,model),eventIds=approvedEventSkillIds(card,model);
 const hint=[...hintIds].filter(id=>skillMatches(id,q,model));
 const event=[...eventIds].filter(id=>skillMatches(id,q,model));
 const h=hint.length>0,e=event.length>0;
 return {hint, event, kind:h&&e?'both':h?'hint':e?'event':'none'};
}
function matches(card,model,filters={},owned={}){
 const {query='',skillQuery='',rarity='all',type='all',ownership='all',route='all'}=filters;
 if(!card||typeof card.id!=='string')return false;
 if(rarity!=='all'&&card.rarity!==rarity)return false;
 if(type!=='all'&&card.type!==type)return false;
 const status=owned[card.id]?.status||'unregistered';
 if(ownership!=='all'&&status!==ownership)return false;
 const q=str(query);
 if(q&&!str([card.id,card.name,card.character,card.type,card.rarity,...ids(card.searchAliases)].join(' ')).includes(q))return false;
 const sk=str(skillQuery);
 if(!['all','hint','event','both'].includes(route))return false;
 // Empty skillQuery + 'all': no route constraint; skillQuery uses only known
 // hints/approved rewards, NOT unreviewed older referenceSkills.
 if(route==='all'&&!sk)return true;
 const matched=routeOf(card,model,sk);
 if(route==='all')return matched.kind!=='none';
 if(route==='both')return matched.hint.length>0&&matched.event.length>0;
 return matched[route].length>0;
}
function filterCards(cards,model,filters={},owned={}){
 if(!Array.isArray(cards))throw new Error('Card list must be an array');
 return cards.filter(card=>matches(card,model,filters,owned));
}
const rankRarity={SSR:0,SR:1,R:2};
const rankType={'スピード':0,'スタミナ':1,'パワー':2,'根性':3,'賢さ':4,'友人':5,'グループ':6};
const nameCollator=new Intl.Collator('ja',{numeric:true,sensitivity:'base'});
const cardName=c=>String(c?.character||c?.name||'');
// Card IDs are sortable identifiers, not verified implementation dates.
function sortCards(cards,mode='id-desc',owned={}){
 if(!Array.isArray(cards))throw new Error('Card list must be an array');
 const copy=cards.slice();
 if(mode==='source')return copy;
 const id=(a,b)=>nameCollator.compare(String(a.id||''),String(b.id||''));
 const name=(a,b)=>nameCollator.compare(cardName(a),cardName(b))||
  nameCollator.compare(String(a.name||''),String(b.name||''));
 const rarity=(c)=>Object.hasOwn(rankRarity,c.rarity)?rankRarity[c.rarity]:3;
 const type=(c)=>Object.hasOwn(rankType,c.type)?rankType[c.type]:7;
 const ownedRank=c=>({owned:0,unregistered:1,unowned:2}[owned[c.id]?.status||'unregistered']??1);
 const hintCount=c=>Array.isArray(c.hints)?c.hints.length:0;
 const cmp={
  'id-desc':(a,b)=>id(b,a),
  'id-asc':id,
  'rarity-desc':(a,b)=>rarity(a)-rarity(b)||name(a,b),
  'rarity-asc':(a,b)=>rarity(b)-rarity(a)||name(a,b),
  'name-asc':name,
  'name-desc':(a,b)=>name(b,a),
  'type':(a,b)=>type(a)-type(b)||name(a,b),
  'owned-first':(a,b)=>ownedRank(a)-ownedRank(b)||name(a,b),
  'hints-desc':(a,b)=>hintCount(b)-hintCount(a)||name(a,b),
 }[mode];
 if(!cmp)throw new Error('Unknown support-card sort: '+mode);
 return copy.sort(cmp);
}
// A source-verified but EMPTY event list means "not yet recorded", never
// proof that the card has no events in the actual game.
function eventCatalogState(card,model){
 const meta=model?.meta||{},mode=meta.runtimeSources?.events?.mode;
 const verified=['reviewed','cached','preview'].includes(mode)||
  !mode&&['reviewed-empty','reviewed-partial'].includes(meta.eventStatus);
 if(!verified)return {status:'unverified',count:null};
 const count=Array.isArray(card?.events)?card.events.length:0;
 return {status:count?'recorded':'unrecorded',count,
  preview:mode==='preview'};
}
// Candidate ranking is NOT a guaranteed skill-coverage calculation. The
// hypothetical new card enters a deck at stage 4. Event outcomes may be
// conditional or exclusive; only explicitly reviewed/opt-in event IDs count.
function potentialSkillIds(card,model,stage=4){
 if(!card||![0,1,2,3,4].includes(stage))return new Set();
 const raw=card.hintsByStage&&Object.hasOwn(card.hintsByStage,String(stage))?card.hintsByStage[String(stage)]:card.hints;
 const hints=card.sourceStatus?.startsWith('verified_hints')?ids(raw):[];
 return new Set([...hints,...approvedEventSkillIds(card,model)].filter(id=>Object.hasOwn(model?.skillById||{},id)&&model.skillById[id].tier!=='negative'));
}
function deckPotentialIds(deck,excludedIndex,model){
 const result=new Set();
 for(const [i,slot] of (deck?.slots||[]).entries()){
  if(i===excludedIndex)continue;
  for(const id of potentialSkillIds(model?.cardById?.[slot?.cardId],model,slot?.stage??4))result.add(id);
 }
 return result;
}
// matchingIds is the existing product's D063 match set, not a separate aptitude policy.
function acquisitionCounts(card,model,existing=new Set(),matchingIds=null){
 const all=potentialSkillIds(card,model,4);
 return {total:all.size,newCount:[...all].filter(id=>!existing.has(id)&&(matchingIds===null||matchingIds.has(id))).length};
}
// Partition target-deck new candidates by presence in the opposite active deck.
function deckAcquisitionCounts(card,model,existing=new Set(),otherDeck=new Set(),matchingIds=null){
 const all=potentialSkillIds(card,model,4);
 const localNew=[...all].filter(id=>!existing.has(id)&&(matchingIds===null||matchingIds.has(id)));
 const otherDeckOverlapCount=localNew.filter(id=>otherDeck.has(id)).length;
 return {total:all.size,newCount:localNew.length,bothNewCount:localNew.length-otherDeckOverlapCount,otherDeckOverlapCount};
}
function goalCandidateIds(card,model,goals=[],deckKey='main'){
 if(!card||!['main','inherit'].includes(deckKey)||!Array.isArray(goals))return [];
 const eligible=[...new Set(goals.filter(g=>g&&
  (g.scope===deckKey||g.scope==='either'||g.scope==='both')&&
  typeof g.skillId==='string'&&Object.hasOwn(model?.skillById||{},g.skillId))
  .map(g=>g.skillId))];
 if(!eligible.length)return [];
 const stage=card.hintsByStage&&Object.hasOwn(card.hintsByStage,'4')?
  card.hintsByStage['4']:card.hints;
 const hints=new Set(card.sourceStatus?.startsWith('verified_hints')?
  ids(stage):[]);
 const events=approvedEventSkillIds(card,model);
 return eligible.filter(id=>hints.has(id)||events.has(id));
}
function sortByGoalCandidates(cards,model,goals=[],deckKey='main'){
 if(!Array.isArray(cards))throw Error('Card list must be an array');
 const score=new Map(cards.map(c=>[c.id,goalCandidateIds(c,model,goals,deckKey).length]));
 // Stable tie order follows the existing source roster, not a guessed
 // release date or automatically inferred event probability.
 return cards.slice().sort((a,b)=>(score.get(b.id)||0)-(score.get(a.id)||0));
}
const api={normalHintIds,approvedEventSkillIds,routeOf,matches,filterCards,sortCards,
 eventCatalogState,goalCandidateIds,sortByGoalCandidates,potentialSkillIds,deckPotentialIds,acquisitionCounts,deckAcquisitionCounts};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
g.UmaCardSearch=api;
})(typeof globalThis!=='undefined'?globalThis:this);
