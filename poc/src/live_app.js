(function(){
'use strict';
const data=window.UmaDemoData, core=window.UmaCore;
// Preview event selections must not modify the normal-production saved decks.
const SAVE_KEY='uma-support-lab-runtime-umasim-v1'+
 (window.UmaPreviewRequested==='local'?'-event-preview-local-'+String(window.UmaPrivateLocalEventDigest||'missing').slice(0,16):
  window.UmaPreviewRequested==='expanded'?'-event-preview-expanded':
   window.UmaPreviewRequested==='facts'?'-event-preview-facts':
   window.UmaPreviewRequested==='results'?'-event-preview-results':
   window.UmaPreviewRequested?'-event-preview':'');
const blank=()=>({cardId:null,stage:4,choices:{},outcomes:{}});
const deck=(id,name,ids)=>({id,name,slots:Array.from({length:6},(_,i)=>ids[i]?{cardId:ids[i],stage:4,choices:{},outcomes:{}}:blank())});
const DEFAULT=()=>({version:3,ownedCards:{},decks:{main:[deck('main-default','本育成デッキ',[])],inherit:[deck('inherit-default','継承育成デッキ',[])]},activeDecks:{main:'main-default',inherit:'inherit-default'},nextDeckId:1,goalSets:[{id:'goals-default',name:'目標スキル',goals:[]}],currentGoalSet:'goals-default',view:'integrated',density:'compact'});
let state=DEFAULT(),ui={modal:null,goalSkillQuery:'',search:'',onlyGoals:false,onlyDuplicate:false,hideCommon:false,skillTier:'all',skillRoute:'all',skillCoverage:'all',skillSort:'name',reverseOnlyOwned:false,reverseRoute:'all',pickerSearch:'',pickerOnlyOwned:false,pickerSkillQuery:'',pickerRarity:'all',pickerType:'all',pickerRoute:'all',pickerPage:0,pickerSort:'id-desc',ownedQuery:'',ownedSkillQuery:'',ownedRoute:'all',ownedRarity:'all',ownedType:'all',ownedFilter:'all',ownedPage:0,ownedSort:'id-desc',eventFilter:'all',eventCardFold:{},eventItemFold:{},importCandidate:null,importPreview:null};
const workspace=window.UmaWorkspaceUI;
ui.page=workspace.pageFromHash(window.location?.hash);
ui.disclosures={};ui.pageScroll={};
const surface=()=>ui.renderingPage?ui.page:(ui.modal||ui.page);
const THEME_KEY=SAVE_KEY+'-theme';
let theme='dark';
try{if(localStorage.getItem(THEME_KEY)==='light')theme='light';}catch(e){}
function applyTheme(){document.documentElement?.setAttribute?.('data-theme',theme);}
applyTheme();
const catalog=window.UmaSkillCatalog;
let catalogLabels=new Map(),catalogRows=null,catalogMessage='適性データ読込中…',labelRequest=0;
const catalogDefaults=()=>({query:'',tier:'all',scope:'possible',suitability:'all',context:{},page:0,showLabels:true});
ui.comparisonDeck='main';ui.skillScope='all';ui.skillAptitude='all';
ui.catalog=catalogDefaults();ui.pickerFitContext={};ui.pickerFitOnly=false;ui.pickerView='cards';
 const pickerKeys=['pickerSearch','pickerSkillQuery','pickerOnlyOwned','pickerRarity','pickerType','pickerRoute','pickerPage','pickerSort','pickerFitContext','pickerFitOnly','pickerView'];
 const pickerDefaults=Object.fromEntries(pickerKeys.map(k=>[k,ui[k]])),pickerStates={};let pickerContext='library';
 function activatePickerContext(key){
  if(key===pickerContext)return;
  pickerStates[pickerContext]={...Object.fromEntries(pickerKeys.map(k=>[k,ui[k]])),disclosure:ui.disclosures.picker};
  const saved=pickerStates[key];Object.assign(ui,saved||{...pickerDefaults,pickerFitContext:{}});
  ui.disclosures.picker=saved?.disclosure||false;pickerContext=key;
 }
const esc=s=>String(s??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const goalSet=()=>state.goalSets.find(x=>x.id===state.currentGoalSet)||state.goalSets[0];
const activeDeck=k=>window.UmaSettings.activeDeck(state,k);
const results=()=>{const main=core.aggregate(activeDeck('main'),data),inherit=core.aggregate(activeDeck('inherit'),data),goals=goalSet().goals;return {main,inherit,goals,rows:core.combinedRows(main,inherit,goals,data)};};
let settingsLoadError=null;
let saveFailureNotified=false;
function store(){
 editHistory.record(state);updateHistoryButtons();persistSettings();
}
function persistSettings(){
 try{
  localStorage.setItem(SAVE_KEY,JSON.stringify(state));
  saveFailureNotified=false;
 }catch(e){
  console.warn('保存できません',e);
  // A silent console warning looks like a successful save. Notify once per
  // failure streak; a subsequent successful write re-arms the warning.
  if(!saveFailureNotified){
   saveFailureNotified=true;
   alert('設定をブラウザに保存できませんでした。保存領域やブラウザ設定を確認してください。再読み込みすると今回の変更が失われる可能性があります。');
  }
 }
}
try {
 const raw=localStorage.getItem(SAVE_KEY);
 if(raw)state=window.UmaSettings.parse(raw,data);
} catch(e) {
 settingsLoadError=String(e.message||e);
 console.warn('保存設定を読み込めませんでした',e);
}
const editHistory=workspace.createEditHistory(state);
function historyAvailable(){return !settingsLoadError&&(!ui.modal||['edit','goals','deck-manager'].includes(ui.modal.kind));}
function historyTools(){
 const n=editHistory.counts();
 return '<div class="edit-history" role="group" aria-label="編集履歴"><button type="button" class="btn tiny" data-action="undo" aria-label="元に戻す（Undo）" title="元に戻す Ctrl+Z" '+(n.undo?'':'disabled')+'><svg class="history-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12"/></svg><span class="history-label">戻す</span><span data-history-count="undo">'+n.undo+'</span></button><button type="button" class="btn tiny" data-action="redo" aria-label="やり直す（Redo）" title="やり直す Ctrl+Y / Ctrl+Shift+Z" '+(n.redo?'':'disabled')+'><svg class="history-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 14 5-5-5-5m5 5H10a6 6 0 0 0 0 12"/></svg><span class="history-label">やり直す</span><span data-history-count="redo">'+n.redo+'</span></button></div>';
}
function updateHistoryButtons(){
 const counts=editHistory.counts();
 for(const el of document.querySelectorAll?.('[data-history-count]')||[]){
  const key=el.dataset.historyCount;el.textContent=counts[key];el.parentElement.disabled=!counts[key];
 }
}
function applyHistory(direction){
 if(!historyAvailable())return;
 const next=editHistory.step(direction,state);if(!next)return;
 const old=state,modal=ui.modal,scroll=window.scrollY||0,modalScroll=document.querySelector?.('.modal-body')?.scrollTop||0;
 state=next;persistSettings();
 // A restored deck/card can invalidate an existing editing dialog.
 if(modal?.kind==='edit'&&(old.activeDecks[modal.deckKey]!==state.activeDecks[modal.deckKey]||
   !activeDeck(modal.deckKey).slots[modal.index]?.cardId||
   old.decks[modal.deckKey].find(d=>d.id===old.activeDecks[modal.deckKey])?.slots[modal.index]?.cardId!==activeDeck(modal.deckKey).slots[modal.index].cardId)){
  ui.modal=null;ui.modalOpener=null;if(ui.page.kind==='card-library')activatePickerContext('library');
 }
 render();window.scrollTo?.(0,scroll);
 const body=document.querySelector?.('.modal-body');if(body)body.scrollTop=modalScroll;
 const root=ui.modal?document.querySelector?.('.modal'):document.getElementById('app-shell');
 const target=root?.querySelector?.('[data-action="'+direction+'"]:not([disabled])')||root?.querySelector?.('.edit-history button:not([disabled])')||root?.querySelector?.('.modal-head [data-action="close"]');
 target?.focus?.({preventScroll:true});
}
function saveRender(){store();render();}
function cardIdentity(c){
 const name=String(c.name||'');
 const prefix=name.startsWith('[')||name.startsWith('［');
 const end=name.indexOf(']')>=0?name.indexOf(']'):name.indexOf('］');
 const character=prefix&&end>0?name.slice(end+1).trim():String(c.character||name).trim();
 return {character:character||name,title:prefix&&end>0?name.slice(1,end).trim():''};
}
function cardIdentityHTML(c){
 const {character,title}=cardIdentity(c);
 return `<span class="card-identity"><strong class="card-character">${esc(character)}</strong>${title?`<span class="card-variant">${esc(title)}</span>`:''}</span>`;
}
const SORT_LABELS=[
 ['id-desc','カードID：大きい順'],['id-asc','カードID：小さい順'],
 ['rarity-desc','レアリティ：SSRから'],['rarity-asc','レアリティ：Rから'],
 ['name-asc','ウマ娘名：あいうえお順'],['name-desc','ウマ娘名：逆順'],
 ['hints-desc','通常ヒント数：多い順']
];
function sortOptions(current,picker=false){
 const choices=picker?[...(surface()?.kind==='card-library'?[]:[['new-skills-desc','デッキ内新規最大数が多い順'],['both-new-skills-desc','両デッキ通算新規最大数が多い順'],['total-skills-desc','獲得候補総数最大が多い順'],['goals-desc','目標候補が多い順']]),...(ui.pickerFitContext.running_style?[['fit-count-desc','一致候補数が多い順']]:[]),...SORT_LABELS]:SORT_LABELS;
 return choices.map(([value,label])=>`<option value="${value}" ${current===value?'selected':''}>${label}</option>`).join('');
}
function cardIcon(c,sm=false){return `<span class="card-icon${sm?' small':''}" style="background:${esc(c.accent)}" aria-hidden="true">${esc((c.character||'?').slice(0,2))}</span>`;}
function hintDetailText(c,sl){const hints=c.hintsByStage?.[String(sl.stage)]??c.hints;return hints.map(id=>esc(data.skillById[id]?.name||id)).join(' / ')||(c.sourceStatus?.startsWith('verified_hints')?'通常ヒントなし（データ収録済み）':'通常ヒントは未収録');}
function countCell(v,mode,deckKey){
 if(!v)return `<span class="count zero">－</span>`;
 const slotCount=Object.keys(v.providers).length;
 const duplicateNote=slotCount>v.count?' <span class="tiny-note" title="同じカードIDの別スロットは別枚数に加算しません">同カード複数枠</span>':'';
 const n=`<span class="count${v.count>1?' dup':''}">${v.count}</span>${v.conditionalOnly?' <span class="tag condition">条件付のみ</span>':''}${duplicateNote}`;
 if(mode==='detailed'){return `<span class="providers">${n}　${Object.values(v.providers).map(p=>{let c=data.cardById[p.cardId];return `<button class="mini" type="button" data-action="edit-card" data-deck="${deckKey}" data-index="${p.slotIndex}" style="background:${esc(c.accent)}" title="${esc(c.name)}のイベント設定">${esc((c.character||'?').slice(0,1))}</button>`}).join('')}</span>`;}
 return n;
}
function goalLabel(st){if(!st.satisfied)return '<span class="bad">未カバー</span>';let s=st.indirect?'間接カバー':'直接カバー';if(st.conditional)s+='（条件付き）';return `<span class="${st.conditional?'warn':'good'}">${s}</span>`;}
const scopeLabel={main:'本育成',inherit:'継承育成',either:'どちらか',both:'両方'};
function slotButtonHTML(sl,deckKey,i){const c=sl.cardId&&data.cardById[sl.cardId];if(!c)return `<button class="slot empty" data-action="pick" data-deck="${deckKey}" data-index="${i}" aria-label="${scopeLabel[deckKey]}の${i+1}番スロットにカードを追加"><strong>＋</strong><span class="slotnum">スロット ${i+1}</span></button>`;return `<button class="slot" draggable="true" data-action="edit-card" data-deck="${deckKey}" data-index="${i}" aria-label="${esc(c.name)}のイベントを設定">${cardIcon(c)}<span class="slot-identity">${cardIdentityHTML(c)}<span class="card-sub">${esc(c.type)} · ${esc(c.rarity)} · ${sl.stage}凸</span></span></button>`;}
function slotHTML(sl,k,i){
 const attrs=' data-deck="'+k+'" data-index="'+i+'"';
 return '<div class="slot-wrap" data-drop-deck="'+k+'" data-drop-index="'+i+'">'+slotButtonHTML(sl,k,i)+(sl.cardId?'<div class="slot-actions"><select class="field slot-stage" data-quick-stage'+attrs+' aria-label="'+scopeLabel[k]+(i+1)+'枠の想定凸">'+[0,1,2,3,4].map(v=>'<option value="'+v+'" '+(sl.stage===v?'selected':'')+'>'+v+'凸</option>').join('')+'</select><button class="btn tiny" data-action="quick-replace"'+attrs+' aria-label="カードを入れ替える">入替</button><button class="btn tiny" data-action="slot-transfer"'+attrs+' aria-label="移動・複製・削除">…</button></div>':'')+'</div>';
 }
 function trainingSummary(d){const ctx=window.UmaSettings.deckTrainingContext(d);return ['running_style','distance_type','ground_type'].map(axis=>catalog?.AXES?.[axis]?.[(ctx[axis]||0)-1]||AXIS_NAMES[axis]+'指定なし').join(' · ');}
function deckHTML(k){
 const d=activeDeck(k),count=d.slots.filter(s=>s.cardId).length;
 return `<section class="surface" aria-label="${scopeLabel[k]}デッキ"><div class="deck-top"><div class="deck-heading"><h2>${scopeLabel[k]}</h2><small>${count} / 6 枚 · 保存済み ${state.decks[k].length} 件</small></div><button class="btn tiny" data-action="deck-events" data-deck="${k}">イベント一括設定</button></div><div class="deck-switch"><label for="deck-select-${k}">${scopeLabel[k]}デッキ</label><select id="deck-select-${k}" class="field grow" aria-label="${scopeLabel[k]}の保存済みデッキを選択">${state.decks[k].map(item=>`<option value="${esc(item.id)}" ${d.id===item.id?'selected':''}>${esc(item.name)}</option>`).join('')}</select><button class="btn tiny" data-action="deck-manage" data-deck="${k}">管理</button></div><details class="training-disclosure" data-disclosure="training-${k}" ${ui.disclosures['training-'+k]?'open':''}><summary><span data-training-summary="${k}">${esc(trainingSummary(d))}</span><span class="summary-edit">変更</span></summary><div class="fit-filter-fields deck-training" aria-label="${scopeLabel[k]}の育成条件">${deckTrainingFields(d,k)}</div></details><div class="slot-grid">${d.slots.map((sl,i)=>slotHTML(sl,k,i)).join('')}</div></section>`;
}
function goalHTML(r){return `<section class="surface goals"><div class="section-top"><div><h2>目標スキル</h2></div><div class="controls"><select class="field" id="goal-set" aria-label="目標スキルセット">${state.goalSets.map(g=>`<option value="${esc(g.id)}" ${g.id===state.currentGoalSet?'selected':''}>${esc(g.name)}</option>`).join('')}</select><button class="btn tiny" data-action="goals">セットを編集</button></div></div><div class="goal-strip">${r.goals.length?r.goals.map(g=>{const st=core.goalStatus(g,r.main,r.inherit,data);return `<button class="goal-pill" data-action="skill" data-id="${esc(g.skillId)}" style="color:var(--text);text-align:left;cursor:pointer"><span>☆ ${esc(data.skillById[g.skillId].name)}</span><small>対象：${scopeLabel[g.scope]} / ${goalLabel(st)}</small></button>`}).join(''):'<span class="muted">目標スキルが未登録です。</span>'}</div></section>`;}
function statsHTML(r){const skills=new Set([...Object.keys(r.main),...Object.keys(r.inherit)]);const same=[...skills].filter(x=>r.main[x]&&r.inherit[x]).length;const overlaps=Object.values(r.main).filter(v=>v.count>1).length+Object.values(r.inherit).filter(v=>v.count>1).length;const achieved=r.goals.filter(g=>core.goalStatus(g,r.main,r.inherit,data).satisfied).length;return `<div class="stats"><section class="surface stat"><div class="stat-label">獲得候補スキル</div><div class="stat-num">${skills.size}</div><div class="stat-label">両デッキのユニーク数</div></section><section class="surface stat"><div class="stat-label">デッキ間共通</div><div class="stat-num">${same}</div><div class="stat-label">両デッキに直接経路あり</div></section><section class="surface stat"><div class="stat-label">デッキ内重複</div><div class="stat-num">${overlaps}</div><div class="stat-label">各デッキ内の重複件数の合計</div></section><section class="surface stat"><div class="stat-label">目標カバー</div><div class="stat-num">${achieved}<span style="font-size:14px;color:var(--muted)"> / ${r.goals.length}</span></div><div class="stat-label">間接・条件付きも含む</div></section></div>`;}
function skillLabel(row){
 const child=row.groupRole==='child';
 const extraIndent=Math.max(0,Math.min(3,Number(row.hierarchyDepth)||0)-1)*16;
 const lower=row.skill.lowerId&&data.skillById[row.skill.lowerId];
 let relation='';
 if(row.groupRole==='solo'&&lower){
   relation=`<span class="skill-relation-note">↳ 下位：${esc(lower.name)} <span class="relation-unlisted">（${row.lowerElsewhere?'別の提供枠':'一覧外'}）</span></span>`;
 }
 const provider=row.sortProvider;
 const providerNote=window.UmaSkillTable.isProviderSort(ui.skillSort)?'<span class="skill-provider-sort-note">'+(provider?esc((provider.deck==='main'?'本':'継')+(provider.index+1)+' · '+(data.cardById[provider.cardId]?.character||data.cardById[provider.cardId]?.name||'サポカ')):'直接提供なし')+'</span>':'';
 return `<span class="skill-label-block ${child?'lower-child':''}"${extraIndent?' style="margin-left:'+extraIndent+'px"':''}><span class="skill-cell">${child?'<span class="skill-branch" aria-hidden="true">└</span>':''}<span class="skill-name">${esc(row.skill.name)}</span>${row.skill.tier==='gold'?'<span class="tag gold">金</span>':''}${child?'<span class="tag lower-tag">下位</span>':''}${row.goal?'<span class="tag goal">☆ 目標</span>':''}${row.goal&&!row.main&&!row.inherit?'<span class="tag missing">直接提供なし</span>':''}</span>${relation}${providerNote}</span>`;
}
function skillRowClass(row){return row.groupRole==='parent'?'class="skill-group-parent"':row.groupRole==='child'?'class="skill-group-child"':'';}
function comparisonContext(){return window.UmaSettings.deckTrainingContext(activeDeck(ui.comparisonDeck));}
function filteredRows(r){
 const ctx=comparisonContext();
 const fitActive=ui.skillScope!=='all'||ui.skillAptitude!=='all';
 const rows=fitActive?r.rows.filter(row=>catalog.comparisonMatches({skill:row.skill,explicitNecessaryMasks:catalog.masks(row.skill.activationProfile),label:catalogLabels.get(row.skill.id)?.label??null},ctx,ui.skillScope,ui.skillAptitude)):r.rows;
 return window.UmaSkillTable.build(rows,core,data,{query:ui.search,onlyGoals:ui.onlyGoals,onlyDuplicate:ui.onlyDuplicate,hideCommon:ui.hideCommon,tier:ui.skillTier,route:ui.skillRoute,coverage:ui.skillCoverage,sort:ui.skillSort});}
function integratedTable(rows){const ordered=rows;return `<div class="table-scroll"><table><thead><tr><th>スキル</th><th>本育成の提供枚数</th><th>継承育成の提供枚数</th><th class="center">両デッキ</th></tr></thead><tbody>${ordered.map(r=>`<tr ${skillRowClass(r)} data-skill="${r.skill.id}" data-action="skill" data-id="${r.skill.id}"><td><button class="skill-link" data-action="skill" data-id="${esc(r.skill.id)}">${skillLabel(r)}</button></td><td>${countCell(r.main,state.density,'main')}</td><td>${countCell(r.inherit,state.density,'inherit')}</td><td class="center">${r.main&&r.inherit?'<span class="common">✓ 共通</span>':'<span class="muted">－</span>'}</td></tr>`).join('')}</tbody></table>${!rows.length?'<p class="help">一致するスキルはありません。</p>':''}</div>`;}
function splitTable(rows){return `<div class="split-grid">${['main','inherit'].map(k=>`<section class="surface"><h3>${scopeLabel[k]}</h3><div class="table-scroll"><table><thead><tr><th>スキル</th><th>提供</th></tr></thead><tbody>${window.UmaSkillTable.build(rows.filter(r=>r[k]||r.goal),core,data,{sort:ui.skillSort,providerScope:k}).map(r=>`<tr ${skillRowClass(r)} data-action="skill" data-id="${r.skill.id}" data-skill="${r.skill.id}"><td><button class="skill-link" data-action="skill" data-id="${esc(r.skill.id)}">${skillLabel(r)}</button>${r.main&&r.inherit?' <span class="common">⇄</span>':''}</td><td>${countCell(r[k],state.density,k)}</td></tr>`).join('')}</tbody></table></div></section>`).join('')}</div>`;}
function tableHTML(r){const rows=filteredRows(r);return state.view==='matrix'?matrixTable(rows):state.view==='integrated'?integratedTable(rows):splitTable(rows);}
function catalogOptions(values,current){return values.map(([v,t])=>`<option value="${esc(v)}" ${String(current??'')===String(v)?'selected':''}>${esc(t)}</option>`).join('');}
const AXIS_NAMES={running_style:'脚質',distance_type:'距離',ground_type:'馬場',ground_condition:'馬場状態'};
function styleName(ctx){return catalog.AXES.running_style[(ctx.running_style||0)-1]||'選択脚質';}
function axisFields(ctx,attr){return Object.entries(catalog.AXES).map(([k,vs])=>'<label><span>'+AXIS_NAMES[k]+'</span><select class="field" '+attr+'="'+k+'" aria-label="'+(attr==='data-picker-fit-axis'?'サポカ候補の':'')+AXIS_NAMES[k]+'">'+catalogOptions([['','指定なし'],...vs.map((v,i)=>[i+1,v])],ctx[k])+'</select></label>').join('');}
function deckTrainingFields(d,k){
 if(!catalog?.AXES)return '';
 const ctx=window.UmaSettings.deckTrainingContext(d);
 return ['running_style','distance_type','ground_type'].map(axis=>'<label><span>'+AXIS_NAMES[axis]+'</span><select class="field" data-deck-training-axis="'+axis+'" data-deck="'+k+'" aria-label="'+scopeLabel[k]+'の育成'+AXIS_NAMES[axis]+'">'+catalogOptions([['','指定なし'],...catalog.AXES[axis].map((v,i)=>[i+1,v])],ctx[axis])+'</select></label>').join('');
}
function initDeckPicker(k){
 activatePickerContext(k);const next=window.UmaSettings.deckTrainingContext(activeDeck(k)),signature=JSON.stringify([activeDeck(k).id,next]);
 const changed=ui['trainingSignature-'+k]!==signature;if(changed){ui.pickerFitContext=next;ui['trainingSignature-'+k]=signature;}
 if(!next.running_style){ui.pickerFitOnly=false;if(ui.pickerSort==='fit-count-desc')ui.pickerSort='id-desc';}
 if(changed)ui.pickerPage=0;
}
function comparisonFitNote(){
 const ctx=comparisonContext();
 return scopeLabel[ui.comparisonDeck]+'：'+trainingSummary(activeDeck(ui.comparisonDeck))+'。'+(ctx.running_style?'':'脚質を設定すると適性を絞り込めます。')+'未指定条件は限定せず、両デッキの行をこの育成条件で判定します。';
}
function comparisonFitFields(){
 const ctx=comparisonContext();
 return '<div class="fit-filter-group"><h3>育成条件との適合性</h3><div class="fit-filter-fields"><label><span>判定対象</span><select class="field" id="comparison-deck">'+catalogOptions([['main','本育成'],['inherit','継承育成']],ui.comparisonDeck)+'</select></label><label><span>適用範囲</span><select class="field" id="skill-scope">'+catalogOptions([['all','すべて'],['possible','適用範囲内'],['outside','適用範囲外'],['unknown','適用範囲未確認']],ui.skillScope)+'</select></label><label><span>脚質適性</span><select class="field" id="skill-aptitude" '+(ctx.running_style?'':'disabled')+'>'+catalogOptions([['all','すべて'],['positive','適性あり'],['negative','適性なし（他脚質向け）'],['general','汎用'],['undetermined','適性未判定']],ui.skillAptitude)+'</select></label></div><p class="tiny-note" id="comparison-fit-context">'+esc(comparisonFitNote())+'</p></div>';
}
function syncComparisonFit(){
 const ctx=comparisonContext();
 if(!ctx.running_style)ui.skillAptitude='all';
 const aptitude=document.getElementById('skill-aptitude');
 if(aptitude){aptitude.disabled=!ctx.running_style;aptitude.value=ui.skillAptitude;}
 const note=document.getElementById('comparison-fit-context');if(note)note.textContent=comparisonFitNote();
}
function catalogSuitDisabled(o){return ['outside','unknown'].includes(o.scope);}
function catalogSuitOptions(o){const s=styleName(o.context),selected=o.context.running_style!=null;return catalogOptions([['all','すべて'],['supported','一致候補（適性あり＋汎用）'],['apt-positive',selected?s+'適性あり':'特定脚質への適性あり'],['explicitOnly',selected?s+'限定（明示条件）':'単一脚質限定（明示条件）'],['targeted',selected?s+'向け（比較判定）':'特定脚質向け（比較判定）'],['general','汎用'],...(selected?[['otherTargeted','他の脚質向け'],['scopePending','適用条件未指定']]:[]),['undetermined','適性未判定']],o.suitability);}
function catalogScopeMarkup(r,ctx){const x=catalog.assessment(r,ctx),has=Object.keys(ctx).length>0;
 const status=x.applicability==='unknown'?'適用範囲未確認':x.applicability==='outside'?'適用範囲外':x.scopePending?'適用条件未指定':has?'適用範囲内':'';
 return (status?'<strong class="fit-scope-status" data-scope="'+(x.scopePending?'pending':x.applicability)+'">'+status+'</strong>':'')+(r.scopeSummary===status?'':'<span class="fit-scope-description">'+esc(r.scopeSummary)+'</span>');
}
function catalogAptitudeMarkup(r,ctx){const x=catalog.assessment(r,ctx),e=x.evidence;
 if(x.category==='outside'||x.category==='scopeUnknown')return '<span class="fit-muted" data-aptitude="not-applicable">—（'+(x.category==='outside'?'範囲外':'範囲未確認')+'）</span>';
 if(x.category==='explicitOnly')return '<span class="fit-positive" data-aptitude="explicitOnly">'+esc(catalog.AXES.running_style[x.permittedStyles[0]-1])+'適性あり</span><small class="catalog-evidence-note">明示条件で当該脚質限定</small>';
 if(x.category==='otherTargeted')return '<span data-aptitude="otherTargeted">'+esc(e.text)+'</span><small class="catalog-evidence-note">選択脚質向けではない'+(e.note?' / '+esc(e.note):'')+'</small>';
 return '<span data-aptitude="'+e.state+'">'+esc(e.text)+'</span>'+(e.note?'<small class="catalog-evidence-note">'+esc(e.note)+'</small>':'');
}
function catalogPanel(){const o=ui.catalog;return '<section class="catalog-panel" id="all-skill-catalog" aria-label="全スキル一覧"><p class="tiny-note">スキルを選ぶと提供サポカの検索・編成へ進めます。</p><div class="catalog-filters"><div class="fit-filter-group"><h3>スキル検索</h3><div class="fit-filter-fields"><input class="field" id="catalog-query" aria-label="全スキルの名称・ID検索" placeholder="スキル名・ID…" value="'+esc(o.query)+'"><label><span>種類</span><select class="field" id="catalog-tier" aria-label="全スキルの分類">'+catalogOptions([['all','すべて'],['gold','金スキル'],['white','白スキル'],['negative','マイナス'],['unknown','分類未確認']],o.tier)+'</select></label></div></div>'+disclosureHTML('catalog', '<div class="fit-filter-group"><h3>1. 明示的な適用条件</h3><div class="fit-filter-fields">'+axisFields(o.context,'data-catalog-axis')+'<label><span>適用範囲</span><select id="catalog-scope" class="field" aria-label="明示的な適用範囲">'+catalogOptions([['possible','範囲内＋未確認'],['all','すべて'],['confirmed','範囲内のみ'],['unknown','範囲未確認のみ'],['outside','範囲外のみ']],o.scope)+'</select></label></div><p class="tiny-note">範囲内＝指定した明示条件と両立する候補。条件未指定の軸や発動の成否は保証しません。</p></div><div class="fit-filter-group"><h3>2. 脚質適性</h3><div class="fit-filter-fields"><label><span>適性</span><select id="catalog-suitability" class="field" aria-label="脚質適性" '+(catalogSuitDisabled(o)?'disabled':'')+'>'+catalogSuitOptions(o)+'</select></label><label class="filterlabel"><input type="checkbox" id="catalog-show-labels" '+(o.showLabels?'checked':'')+'>適性ラベル表示</label><button class="btn tiny" data-action="catalog-reset">条件クリア</button></div><p class="tiny-note">適性あり＝単一脚質の明示限定または比較判定による向け。汎用＝脚質による偏りが小さい。適性未判定と適用範囲未確認は別です。脚質指定時、必要な距離・馬場・馬場状態が未指定なら一致候補に含めません。</p></div>')+'</div><details class="catalog-data"><summary>適性データ（通常は自動読み込み）</summary><p class="tiny-note">取得できない場合も明示条件の検索は可能です。限定ラベルは研究範囲内の参考情報です。検証済みJSONの手動読み込みは予備機能です。</p><input type="file" id="catalog-label-file" accept=".json,application/json" aria-label="検証済み適性ラベルJSON"></details><span id="catalog-label-status" class="tiny-note" role="status">'+esc(catalogMessage)+'</span><div id="catalog-results">'+catalogResults()+'</div></section>';}

function catalogResults(){const o=ui.catalog;if(!catalogRows)catalogRows=catalog.index(data,catalogLabels);const rows=catalog.filter(catalogRows,o),size=60,pages=Math.max(1,Math.ceil(rows.length/size));o.page=Math.min(o.page,pages-1);const slice=rows.slice(o.page*size,(o.page+1)*size);return `<div class="catalog-count" role="status">${rows.length} / ${catalogRows.length} 件</div><div class="table-scroll"><table class="catalog-table"><thead><tr><th>スキル</th><th>明示的な適用範囲</th>${o.showLabels?'<th>脚質適性</th>':''}</tr></thead><tbody>${slice.map(r=>{const e=catalog.evidence(r,o.context);return `<tr data-catalog-skill="${esc(r.skill.id)}"><td><button class="catalog-skill-link" data-action="skill" data-id="${esc(r.skill.id)}">${esc(r.skill.name)}</button>${r.skill.tier==='gold'?' <span class="tag gold">金</span>':''}</td><td>${catalogScopeMarkup(r,o.context)}</td>${o.showLabels?`<td>${catalogAptitudeMarkup(r,o.context)}</td>`:''}</tr>`;}).join('')}</tbody></table>${rows.length?'':'<p class="help">一致するスキルはありません。</p>'}</div><div class="catalog-pagination"><button class="btn tiny" data-action="catalog-prev" ${o.page===0?'disabled':''}>前へ</button><span>${o.page+1} / ${pages}</span><button class="btn tiny" data-action="catalog-next" ${o.page+1>=pages?'disabled':''}>次へ</button></div>`;}
function refreshCatalog(){const e=document.getElementById('catalog-results');if(e)e.innerHTML=catalogResults();updateFilterCounts();}
function catalogDetail(skill){if(!catalogRows)catalogRows=catalog.index(data,catalogLabels);const r=catalogRows.find(x=>x.skill.id===skill.id);if(!r)return '';const ctx=['card-detail','edit'].includes(ui.modal?.returnTo?.kind)?ui.pickerFitContext:(ui.modal?.returnTo?.kind==='catalog'||ui.page.kind==='catalog')?ui.catalog.context:{};const scope=window.UmaSkillSuitability.explicitScope(r);const combinations=scope.correlated?`<details class="skill-effect-detail"><summary>適用可能な組合せ（明示必要条件）</summary><p class="tiny-note">各行の脚質・距離と馬場条件の組合せが対象候補です。発動を保証するものではありません。</p><ul>${scope.groups.map(g=>`<li>${esc(g.pairs.join(' / '))}：${esc(g.surfaces.join(' / '))}</li>`).join('')}</ul></details>`:'';return `<div class="info-item"><strong>1. 明示的な適用範囲</strong><div>${catalogScopeMarkup(r,ctx)}</div>${combinations}${ui.catalog.showLabels?`<div class="fit-detail-aptitude"><strong>2. 脚質適性</strong><div>${catalogAptitudeMarkup(r,ctx)}</div></div>`:''}</div>`;}
function refreshLabelViews(){
 if(!catalog||settingsLoadError)return;
 const status=document.getElementById('catalog-label-status');if(status)status.textContent=catalogMessage;
 if(ui.page.kind==='catalog')refreshCatalog();
 if(document.getElementById('table-region'))refreshTable();
 if(['catalog','pick','edit','skill','source-health','card-library','card-detail'].includes(surface()?.kind))renderModal(true);
}
function acceptLabels(result){catalogLabels=result.labels;catalogRows=null;catalogMessage='検証済み '+result.labels.size+'件 / 変更・未照合 '+result.skipped+'件';}
async function autoCatalogLabels(){
 if(typeof catalog?.loadPublicLabels!=='function'){catalogMessage='適性データ未読込';return;}
 const request=++labelRequest;
 try{const result=await catalog.loadPublicLabels(data);if(request!==labelRequest)return;acceptLabels(result);}
 catch(e){if(request!==labelRequest)return;catalogMessage='適性データ未読込（自動取得失敗）';console.warn('公開適性データを読み込めません',e);}
 refreshLabelViews();
}
async function importCatalogLabels(file){
 if(!file)return;const request=++labelRequest;
 const feedback=document.getElementById('catalog-label-status');if(feedback)feedback.textContent='検証中…';
 try{const result=await catalog.loadLabels(await file.arrayBuffer(),data);if(request!==labelRequest)return;acceptLabels(result);}
 catch(e){if(request!==labelRequest)return;catalogMessage='読込できません：'+String(e.message||e)+(catalogLabels.size?'（前回の検証済みラベルを維持）':'');}
 refreshLabelViews();
}

function quickFilters(p){
 const groups=[['Rarity','レアリティ',['SSR','SR','R']],['Type','タイプ',['スピード','スタミナ','パワー','根性','賢さ','友人','グループ']]];
 return '<div class="quick-filters">'+groups.map(([k,label,values])=>'<div class="quick-choice" role="group" aria-label="'+label+'"><span class="tiny-note">'+label+'</span>'+values.map(v=>'<button type="button" class="btn tiny" data-action="filter-toggle" data-key="'+p+k+'" data-value="'+v+'" aria-pressed="'+workspace.choices(ui[p+k]).includes(v)+'">'+v+'</button>').join('')+'</div>').join('')+'</div>';
 }
 function filterChips(id){
  const chips=[],add=(key,label,reset,value)=>chips.push({key,label,reset,value});
  const selected=(key,label,reset='all')=>{if(ui[key]!==reset&&ui[key]!==''&&ui[key]!==false)add(key,label,reset);};
  const option=(field,value)=>document.getElementById(field)?.selectedOptions?.[0]?.textContent||value;
  if(id==='picker'||id==='owned'){
   const p=id;
   for(const k of ['Rarity','Type'])for(const v of workspace.choices(ui[p+k]))add(p+k,v,'all',v);
   if(ui[p+'Search'])add(p+'Search','カード名：'+ui[p+'Search'],'');
   if(ui[p+'SkillQuery'])add(p+'SkillQuery','スキル：'+ui[p+'SkillQuery'],'');
   selected(p+'Route',option(p+'-route',ui[p+'Route']));
   if(p==='picker'){
    if(ui.pickerOnlyOwned)add('pickerOnlyOwned','所持のみ',false);
    if(ui.pickerFitOnly)add('pickerFitOnly','一致候補あり',false);
    for(const [axis,val] of Object.entries(ui.pickerFitContext))add('pickerFitContext.'+axis,AXIS_NAMES[axis]+'：'+(catalog.AXES[axis]?.[val-1]||val),'');
   }else selected('ownedFilter',option('owned-filter',ui.ownedFilter));
  }else if(id==='comparison'){
   if(ui.search)add('search','検索：'+ui.search,'');if(ui.onlyGoals)add('onlyGoals','目標のみ',false);if(ui.onlyDuplicate)add('onlyDuplicate','重複・共通のみ',false);if(ui.hideCommon)add('hideCommon','デッキ間共通を非表示',false);
   for(const [k,f] of [['skillTier','skill-tier'],['skillRoute','skill-route'],['skillCoverage','skill-coverage'],['skillScope','skill-scope'],['skillAptitude','skill-aptitude']])selected(k,option(f,ui[k]));
   selected('skillSort',option('skill-sort',ui.skillSort),'name');
  }else if(id==='catalog'){
   if(ui.catalog.query)add('catalog.query','検索：'+ui.catalog.query,'');
   if(ui.catalog.tier!=='all')add('catalog.tier',option('catalog-tier',ui.catalog.tier),'all');
   if(ui.catalog.scope!=='possible')add('catalog.scope',option('catalog-scope',ui.catalog.scope),'possible');
   if(ui.catalog.suitability!=='all')add('catalog.suitability',option('catalog-suitability',ui.catalog.suitability),'all');
   for(const [axis,val] of Object.entries(ui.catalog.context))add('catalog.context.'+axis,AXIS_NAMES[axis]+'：'+(catalog.AXES[axis]?.[val-1]||val),'');
  }
  return chips.map(c=>'<button type="button" class="filter-chip" data-action="filter-chip" data-group="'+id+'" data-key="'+esc(c.key)+'" data-reset="'+esc(JSON.stringify(c.reset))+'" '+(c.value?'data-value="'+esc(c.value)+'" ':'')+'aria-label="'+esc(c.label)+'を解除">'+esc(c.label)+' ×</button>').join('');
 }
 function refreshFilterSurface(group,trigger){
   // Touch browsers need not focus clicked buttons. Keep focus away from search.
   trigger?.focus?.({preventScroll:true});
   const {key,value}=trigger?.dataset||{};
  if(group==='picker')ui.pickerPage=0;if(group==='owned')ui.ownedPage=0;if(group==='catalog')ui.catalog.page=0;
  if(!ui.pickerFitContext.running_style){ui.pickerFitOnly=false;if(ui.pickerSort==='fit-count-desc')ui.pickerSort='id-desc';}
  if(!ui.catalog.context.running_style&&['otherTargeted','scopePending'].includes(ui.catalog.suitability))ui.catalog.suitability='all';
  if(catalogSuitDisabled(ui.catalog))ui.catalog.suitability='all';
  if(group==='comparison')render();else renderModal(true);
   const root=document.querySelector('.modal')||(group==='comparison'?document.querySelector('.analysis-workspace'):document.getElementById('page-region'));
   const next=Array.from(root?.querySelectorAll('[data-action="filter-toggle"]')||[]).find(b=>b.dataset.key===key&&b.dataset.value===value)
    ||root?.querySelector('[data-disclosure="'+group+'"] > summary')
    ||root?.querySelector('.modal-head [data-action="close"]');
   next?.focus?.({preventScroll:true});
 }
 function clearChip(el){
  const key=el.dataset.key,reset=JSON.parse(el.dataset.reset);
  if(el.dataset.value){ui[key]=workspace.toggleChoice(ui[key],el.dataset.value);}
  else{const path=key.split('.'),last=path.pop();let obj=ui;for(const p of path)obj=obj[p];if(path[0]==='pickerFitContext'||path[1]==='context')delete obj[last];else obj[last]=reset;}
  refreshFilterSurface(el.dataset.group,el);
 }
 function disclosureHTML(id,body,count=0,label='詳細条件'){
 return `<details class="advanced-filters" data-disclosure="${id}" ${ui.disclosures[id]?'open':''}><summary>${label}<span class="filter-count" data-filter-count="${id}">${count?'適用中 '+count:''}</span></summary><div class="advanced-content">${body}</div></details><div class="filter-chips" data-filter-chips="${id}" aria-label="適用中の条件"></div>`;
}
function comparisonFilterCount(){return Number(ui.onlyDuplicate)+Number(ui.hideCommon)+[ui.skillTier,ui.skillRoute,ui.skillCoverage,ui.skillScope,ui.skillAptitude].filter(x=>x!=='all').length+Number(ui.skillSort!=='name');}
function updateFilterCounts(){
 const counts={comparison:comparisonFilterCount(),picker:Number(ui.pickerOnlyOwned)+Number(!!ui.pickerSkillQuery)+Number(ui.pickerFitOnly)+Object.keys(ui.pickerFitContext).length+workspace.choices(ui.pickerRarity).length+workspace.choices(ui.pickerType).length+Number(ui.pickerRoute!=='all'),owned:Number(!!ui.ownedSkillQuery)+Number(ui.ownedRoute!=='all')+workspace.choices(ui.ownedRarity).length+workspace.choices(ui.ownedType).length,catalog:Object.keys(ui.catalog.context).length+Number(ui.catalog.scope!=='possible')+Number(ui.catalog.suitability!=='all')};
 for(const el of document.querySelectorAll?.('[data-filter-count]')||[])el.textContent=counts[el.dataset.filterCount]?'適用中 '+counts[el.dataset.filterCount]:'';
 for(const el of document.querySelectorAll?.('[data-filter-chips]')||[])el.innerHTML=filterChips(el.dataset.filterChips);
 for(const el of document.querySelectorAll?.('[data-action="filter-toggle"]')||[])el.setAttribute('aria-pressed',String(workspace.choices(ui[el.dataset.key]).includes(el.dataset.value)));
}
function matrixTable(rows){
 const headers=['main','inherit'].flatMap(k=>activeDeck(k).slots.map((sl,i)=>{const c=data.cardById[sl.cardId];return `<th scope="col" class="matrix-header ${k}" title="${esc(c?.name||'空スロット')}"><span>${k==='main'?'本':'継'}${i+1}</span>${c?`<button data-action="edit-card" data-deck="${k}" data-index="${i}" aria-label="${esc(c.name)}の詳細">${esc(cardIdentity(c).character)}</button>`:'<small>空き</small>'}</th>`;})).join('');
 return `<p class="matrix-legend"><span>● 通常ヒント</span><span>◆ イベント</span><span>？ 条件付き経路あり</span><span>— 直接提供なし</span></p><p class="tiny-note">本1〜6＝本育成、継1〜6＝継承育成。各セルは枠ごとの経路です。同じカードが複数枠にあっても提供枚数は1枚です。</p><div class="table-scroll matrix-scroll" tabindex="0" role="region" aria-label="12枠スキル提供マトリクス（横にスクロールできます）"><table class="matrix-table"><thead><tr><th scope="col">スキル / 提供枚数</th>${headers}</tr></thead><tbody>${rows.map(row=>`<tr ${skillRowClass(row)} data-skill="${esc(row.skill.id)}"><th scope="row"><button class="skill-link" data-action="skill" data-id="${esc(row.skill.id)}">${skillLabel(row)}</button><small>本 ${row.main?.count||0}枚 · 継 ${row.inherit?.count||0}枚</small></th>${workspace.matrixCells(row).map(cell=>{const label=[cell.hint?'通常ヒント':'',cell.event?'イベント':'',cell.conditional?'条件付き経路あり':''].filter(Boolean).join('・')||'直接提供なし';return `<td class="matrix-cell ${cell.deck}${cell.conditionalOnly?' conditional-only':''}" data-deck="${cell.deck}" data-slot="${cell.index}">${cell.cardId?`<button data-action="skill" data-id="${esc(row.skill.id)}" aria-label="${esc(row.skill.name)}・${scopeLabel[cell.deck]}${cell.index+1}枠・${label}" title="${label}">${cell.hint?'●':''}${cell.event?'◆':''}${cell.conditional?'<sup>?</sup>':''}</button>`:'<span aria-label="直接提供なし">—</span>'}</td>`}).join('')}</tr>`).join('')}</tbody></table>${rows.length?'':'<p class="help">一致するスキルはありません。</p>'}</div>`;
}
function comparisonHTML(r){return `<section class="surface comparison"><div class="comparison-head"><div><h2 id="comparison-title" tabindex="-1">獲得候補スキルの比較</h2><details class="comparison-explanation"><summary>提供枚数の見方</summary><div class="tiny-note">数値＝そのスキルを直接提供する異なるサポカIDの枚数。同じカードの複数経路・複数枠は1枚で集計（枠ごとの経路は詳細で確認可能）。</div></details></div><div class="switches"><div class="tabs" aria-label="一覧形式"><button data-action="view" data-value="integrated" aria-pressed="${state.view==='integrated'}">統合表</button><button data-action="view" data-value="split" aria-pressed="${state.view==='split'}">左右比較</button><button data-action="view" data-value="matrix" aria-pressed="${state.view==='matrix'}">マトリクス</button></div><div class="tabs" aria-label="表示密度" ${state.view==='matrix'?'hidden':''}><button data-action="density" data-value="compact" aria-pressed="${state.density==='compact'}">コンパクト</button><button data-action="density" data-value="detailed" aria-pressed="${state.density==='detailed'}">カード付き</button></div></div></div><div class="filterbar"><input id="skill-search" class="field search" placeholder="スキル名で検索…" aria-label="スキル名で検索" value="${esc(ui.search)}"><label class="filterlabel"><input type="checkbox" id="only-goals" ${ui.onlyGoals?'checked':''}>目標のみ</label>${disclosureHTML('comparison',`<label class="filterlabel"><input type="checkbox" id="only-duplicate" ${ui.onlyDuplicate?'checked':''}>重複・共通のみ</label><label class="filterlabel"><input type="checkbox" id="hide-common" ${ui.hideCommon?'checked':''}>デッキ間共通を非表示</label><select id="skill-tier" class="field skill-filter" aria-label="スキル分類"><option value="all">全分類</option><option value="gold" ${ui.skillTier==='gold'?'selected':''}>金スキル</option><option value="white" ${ui.skillTier==='white'?'selected':''}>白スキル</option><option value="unknown" ${ui.skillTier==='unknown'?'selected':''}>分類未確認</option></select><select id="skill-route" class="field skill-filter" aria-label="スキルの直接提供経路"><option value="all">全経路</option><option value="hint" ${ui.skillRoute==='hint'?'selected':''}>通常ヒント</option><option value="event" ${ui.skillRoute==='event'?'selected':''}>選択済みイベント</option><option value="both" ${ui.skillRoute==='both'?'selected':''}>通常ヒント＋イベント</option></select><select id="skill-coverage" class="field skill-filter" aria-label="スキルのカバー状態"><option value="all">全カバー</option><option value="direct" ${ui.skillCoverage==='direct'?'selected':''}>直接提供あり</option><option value="indirect" ${ui.skillCoverage==='indirect'?'selected':''}>間接のみ</option><option value="uncovered" ${ui.skillCoverage==='uncovered'?'selected':''}>未カバーの目標</option><option value="conditional" ${ui.skillCoverage==='conditional'?'selected':''}>条件付き経路あり</option></select><select id="skill-sort" class="field skill-filter" aria-label="スキル一覧の並べ替え"><option value="name">スキル名順</option><option value="total-desc" ${ui.skillSort==='total-desc'?'selected':''}>提供合計が多い順</option><option value="main-desc" ${ui.skillSort==='main-desc'?'selected':''}>本育成が多い順</option><option value="inherit-desc" ${ui.skillSort==='inherit-desc'?'selected':''}>継承育成が多い順</option><option value="goals-first" ${ui.skillSort==='goals-first'?'selected':''}>目標を先頭</option><option value="provider-main" ${ui.skillSort==='provider-main'?'selected':''}>提供サポカ順（本育成優先）</option><option value="provider-inherit" ${ui.skillSort==='provider-inherit'?'selected':''}>提供サポカ順（継承育成優先）</option></select>${comparisonFitFields()}`,comparisonFilterCount())}<span id="skill-result-count" class="tiny-note" role="status">${filteredRows(r).length} 件表示</span><button class="btn tiny" data-action="skill-filters-reset">条件をクリア</button></div><div id="table-region">${tableHTML(r)}</div><div class="summary-legend"><span><b>2以上</b> デッキ内重複</span><span><span class="common">✓</span> デッキ間共通</span><span>金スキル → インデントした下位スキル（それぞれ独立集計）</span><span>☆ 目標</span><span>「条件付のみ」は成功・失敗等に依存</span></div></section>`;}
function navigationHTML(){
 const page=ui.page.route;
 const items=[['workspace','編成','navigate'],['compare','比較','navigate'],['cards','サポカ一覧','card-library'],['skills','全スキル一覧','catalog-toggle'],['owned','所持管理','owned-manage']];
 return '<nav class="primary-nav" aria-label="メインナビゲーション">'+items.map(([route,label,action])=>`<button class="nav-link ${route==='compare'?'mobile-compare':''}" data-action="${action}" data-page="${route}" ${page===route?'aria-current="page"':''}>${label}</button>`).join('')+'</nav>';
}
function navigate(route,writeHash=true){
 captureEventFolds();
 ui.pageScroll[ui.page.route]=window.scrollY||0;
 ui.modal=null;ui.modalOpener=null;ui.page=workspace.pageFromHash(route);
 if(ui.page.kind==='card-library')activatePickerContext('library');
  if(writeHash&&window.location?.hash!=='#'+ui.page.route)window.history?.pushState?.(null,'','#'+ui.page.route);
 render();window.scrollTo?.(0,ui.pageScroll[ui.page.route]||0);
 document.getElementById(ui.page.kind==='workspace'?(ui.page.route==='compare'?'comparison-title':'workspace-title'):'page-title')?.focus?.({preventScroll:true});
}
function settingsPage(){
 titleModal('設定','表示と保存データを管理',`<section class="settings-section"><h2>表示テーマ</h2><div class="tabs" aria-label="表示テーマ"><button data-action="theme" data-value="dark" aria-pressed="${theme==='dark'}">ダーク</button><button data-action="theme" data-value="light" aria-pressed="${theme==='light'}">ライト</button></div></section><section class="settings-section"><h2>バックアップ</h2><p class="help">編成・所持カード・目標セットはこのブラウザに自動保存されます。JSONで他の端末へ持ち出せます。</p><div class="controls"><button class="btn" data-action="export">JSON保存</button><button class="btn" data-action="import">JSON読込</button></div></section><section class="settings-section"><h2>データの収録状況</h2><p class="help">取得状態や未収録の情報を確認できます。</p><button class="btn" data-action="source-health">データの収録状況</button></section><section class="settings-section"><h2>初期化</h2><p class="help">保存した編成・所持カード・目標セットを削除します。必要な場合は先にJSON保存してください。</p><button class="btn danger" data-action="reset">設定を初期化</button></section>`);
}
function renderPage(){
 if(ui.page.kind==='workspace')return;
 ui.renderingPage=true;
 try{switch(ui.page.kind){
  case 'card-library':cardLibraryModal();break;
  case 'catalog':titleModal('全スキル一覧',data.skills.length+'件 / 編成にないスキルも検索',catalogPanel());break;
  case 'owned-manager':ownedManagerModal();break;
  case 'deck-events':deckEventsModal();break;
  case 'settings':settingsPage();break;
 }}finally{ui.renderingPage=false;}
 updateFilterCounts();
}
function render(){
 if(settingsLoadError) {
  document.getElementById('app').innerHTML='<main class="app"><section class="surface" role="alert"><h1>保存設定を読み込めませんでした</h1><p class="help">保存形式またはカード・スキルIDが現在の開発版と一致しません。初期化すると現在の保存内容は上書きされます。</p><p class="help">'+esc(settingsLoadError)+'</p><button class="btn primary" data-action="reset">設定を初期化して続ける</button></section></main>';
  return;
 }
 if(!comparisonContext().running_style)ui.skillAptitude='all';
 const r=results();
 // Keep publication diagnostics in the explicit data-status screen.
 // The main dashboard only displays alerts requiring user attention.
 const h=data.meta.skillHierarchy;
 const alerts=[];
 if(!h)alerts.push('スキルの上下関係を読み込めませんでした。通常ヒントは利用できます。');
 if(data.meta.runtimeSources?.events?.mode==='failed')
  alerts.push('イベント情報を読み込めませんでした。イベント報酬は表示されません。');
 if(data.meta.previewError)
  alerts.push('試用イベントを読み込めませんでした。通常のイベント情報を表示します。');
 const alertHtml=alerts.map(x=>'<div class="notice" role="alert">'+esc(x)+'</div>').join('');
 const previewChainNotice=['facts','results'].includes(window.UmaPreviewRequested)
  ? ' この試用DBでは連続イベントの選択による後続分岐・打ち切りをまだ復元していません。表示される全候補が同じ育成で選択可能とは限りません。'
  : '';
 const previewBanner=window.UmaPreviewRequested
  ? '<div class="notice" role="alert" id="candidate-preview-warning"><strong>開発用・未承認イベントの試用モードです。</strong> イベントID・後続条件・スキル報酬には未検証部分があり、実ゲームでの獲得を保証しません。'+previewChainNotice+' 通常版とは保存設定を分離します。 <a href="./live.html">通常版に戻る</a></div>'
  : '';
 document.getElementById('app').innerHTML=`<main class="app" id="app-shell"><a class="skip-link" href="#content">本文へ</a><header class="top"><div class="brand-block"><h1>ウマサルタント</h1><span class="brand-caption">育成計画を、見渡せる。</span></div><div class="navigation-dock" data-docked="${ui.page.route==='workspace'}"><div class="history-bar">${historyTools()}</div>${navigationHTML()}</div><button class="btn settings-link" data-action="navigate" data-page="settings" ${ui.page.route==='settings'?'aria-current="page"':''}>設定</button></header>${previewBanner}${alertHtml}<div id="content" tabindex="-1"><div class="workspace" data-mobile-view="${ui.page.route==='compare'?'compare':'decks'}" ${ui.page.kind==='workspace'?'':'hidden'}><aside class="deck-workspace" aria-label="編成ワークスペース"><div class="workspace-heading"><h2 id="workspace-title" tabindex="-1">編成</h2><span class="tiny-note">変更は自動保存</span></div><div class="deck-grid">${deckHTML('main')}${deckHTML('inherit')}</div>${goalHTML(r)}</aside><section class="analysis-workspace" aria-label="スキル分析">${statsHTML(r)}${comparisonHTML(r)}</section></div><div id="page-region" class="standalone-page" ${ui.page.kind==='workspace'?'hidden':''}></div></div></main><input id="import-file" type="file" accept="application/json,.json" hidden><div id="modal-layer"></div>`;
 renderPage();renderModal(false,true);updateFilterCounts();document.getElementById('bootstrap-status')?.setAttribute?.('hidden','');
}
function refreshTable(){syncComparisonFit();const r=results();document.getElementById('table-region').innerHTML=tableHTML(r);document.getElementById('skill-result-count').textContent=`${filteredRows(r).length} 件表示`;updateFilterCounts();}
function titleModal(title,subtitle,body,foot=''){
 if(ui.renderingPage){
  document.getElementById('page-region').innerHTML=`<header class="page-heading"><div><h2 id="page-title" tabindex="-1">${esc(title)}</h2><p class="muted">${esc(subtitle)}</p></div>${ui.page.kind==='deck-events'?'<button class="btn" data-action="navigate" data-page="workspace">編成へ戻る</button>':''}</header><div class="page-body">${body}</div>${foot?'<div class="page-foot">'+foot+'</div>':''}`;
  return;
 }
 const lastField=document.activeElement?.closest?.('.modal')?document.activeElement.id:'';
 const side=['pick','edit','card-detail','skill','assign','goals','source-health','replace-preview','slot-transfer'].includes(ui.modal?.kind);
 document.getElementById('app-shell')?.setAttribute?.('inert','');
 document.body?.classList?.add('dialog-open');
 document.getElementById('modal-layer').innerHTML=`<div class="overlay ${side?'side-overlay':''}" data-action="close-overlay"><section class="modal ${side?'side-panel':''}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="modal-head"><div><h2>${esc(title)}</h2><div class="modal-sub">${esc(subtitle)}</div></div><button class="btn tiny" data-action="close">閉じる ×</button></div>${['edit','goals','deck-manager'].includes(ui.modal?.kind)?'<div class="modal-history-bar">'+historyTools()+'</div>':''}<div class="modal-body">${body}</div>${foot?`<div class="modal-foot">${foot}</div>`:''}<div class="modal-mobile-dismiss"><button type="button" class="btn" data-action="close-bottom" aria-label="閉じる（画面下部）">閉じる ×</button></div></section></div>`;
 const prior=lastField?document.getElementById(lastField):null;
 const target=prior?.closest?.('.modal')?prior:
  surface()?.kind==='catalog'?document.getElementById('catalog-query'):
  document.querySelector('.modal-head [data-action="close"]');
 if(typeof target?.focus==='function')target.focus({preventScroll:true});
 // D-087: the card picker starts on a non-text control; manual search still works.
}
function ownedLabel(c){
 const rec=state.ownedCards[c.id];
 return rec?.status==='owned'?'所持 '+rec.stage+'凸':rec?.status==='unowned'?'未所持':'未登録';
}
function matchOwned(c){return window.UmaCardSearch.matches(c,data,{query:ui.ownedQuery,skillQuery:ui.ownedSkillQuery,route:ui.ownedRoute,rarity:ui.ownedRarity,type:ui.ownedType,ownership:ui.ownedFilter},state.ownedCards);}
function ownedCardHtml(c){
 const rec=state.ownedCards[c.id],status=rec?.status||'unregistered';
 return `<article class="owned-card" data-owned-id="${esc(c.id)}">${cardIcon(c,true)}<div class="owned-card-detail">${cardIdentityHTML(c)}<span class="muted">${esc(c.type)} · ${esc(c.rarity)}</span><div class="owned-states" role="group" aria-label="${esc(c.name)}の所持状態">${[['owned','所持'],['unowned','未所持'],['unregistered','未登録']].map(([k,name])=>`<button type="button" class="btn tiny" data-action="owned-status" data-id="${esc(c.id)}" data-status="${k}" aria-pressed="${status===k}">${name}</button>`).join('')}</div>${status==='owned'?`<label class="owned-stage">所持凸 <select class="field" data-owned-stage="${esc(c.id)}" aria-label="${esc(c.name)}の所持凸">${[0,1,2,3,4].map(i=>`<option value="${i}" ${rec.stage===i?'selected':''}>${i}凸</option>`).join('')}</select></label>`:''}</div></article>`;
}
function filteredOwned(){return window.UmaCardSearch.sortCards(data.cards.filter(matchOwned),ui.ownedSort,state.ownedCards);}
function ownedGridHtml(){
 const candidates=filteredOwned(),pageSize=36;
 const pages=Math.max(1,Math.ceil(candidates.length/pageSize));
 ui.ownedPage=Math.max(0,Math.min(ui.ownedPage,pages-1));
 const visible=candidates.slice(ui.ownedPage*pageSize,(ui.ownedPage+1)*pageSize);
 const total=Object.values(state.ownedCards).filter(x=>x.status==='owned').length;
 return `<div class="tiny-note">登録済み所持 ${total} / ${data.cards.length}枚 · 条件一致 ${candidates.length}枚 · ${ui.ownedPage+1} / ${pages}ページ（1ページ最大36枚）</div><div class="owned-grid">${visible.map(ownedCardHtml).join('')||'<p class="help">該当するカードがありません。フィルターを変えてください。</p>'}</div><div class="owned-pages"><button class="btn tiny" data-action="owned-prev" ${ui.ownedPage===0?'disabled':''}>前へ</button><span class="tiny-note">${ui.ownedPage+1} / ${pages}</span><button class="btn tiny" data-action="owned-next" ${ui.ownedPage===pages-1?'disabled':''}>次へ</button></div>`;
}
function refreshOwnedGrid(){
 const el=document.getElementById('owned-results');if(el)el.innerHTML=ownedGridHtml();updateFilterCounts();
}
function ownedManagerModal(){
 const rarities=[...new Set(data.cards.map(c=>c.rarity))].sort();
 const types=[...new Set(data.cards.map(c=>c.type))].sort();
 const opts=(list,chosen)=>list.map(v=>`<option value="${esc(v)}" ${(v===chosen||Array.isArray(chosen)&&chosen.length===1&&chosen[0]===v)?'selected':''}>${esc(v==='all'?'すべて':v)}</option>`).join('');
 const routes=[['all','すべての獲得経路'],['hint','通常ヒント'],['event','イベント'],['both','通常ヒント＋イベント']];
 const routeOptions=routes.map(([v,label])=>`<option value="${v}" ${ui.ownedRoute===v?'selected':''}>${label}</option>`).join('');
 const body=`<div class="owned-filters"><input id="owned-search" class="field search" placeholder="カード名・キャラクター名…" aria-label="所持サポカ検索" value="${esc(ui.ownedQuery)}">${quickFilters('owned')}${disclosureHTML('owned',`<div class="filter-fields"><input id="owned-skill-search" class="field search" placeholder="提供スキル名・ID…" aria-label="提供スキル名で検索" value="${esc(ui.ownedSkillQuery)}"><select class="field" id="owned-route" aria-label="獲得経路">${routeOptions}</select><select class="field" id="owned-rarity" aria-label="レアリティ">${opts(['all',...rarities],ui.ownedRarity)}</select><select class="field" id="owned-type" aria-label="タイプ">${opts(['all',...types],ui.ownedType)}</select></div>`)}<select class="field" id="owned-filter" aria-label="所持状況">${[['all','すべて'],['owned','所持'],['unowned','未所持'],['unregistered','未登録']].map(([v,t])=>`<option value="${v}" ${ui.ownedFilter===v?'selected':''}>${t}</option>`).join('')}</select><label class="card-sort-label">並び順 <select id="owned-sort" class="field" aria-label="所持サポカの並べ替え">${sortOptions(ui.ownedSort)}</select></label><button class="btn tiny" data-action="owned-filters-reset">条件をクリア</button></div><div class="owned-bulk"><span class="tiny-note">一括操作は表示中のページではなく、<b>検索条件に一致する全カード</b>が対象です。確認後に適用します。</span><button class="btn tiny" data-action="owned-bulk" data-status="owned">一致する全件を所持に</button><button class="btn tiny" data-action="owned-bulk" data-status="unowned">全件を未所持に</button><button class="btn tiny" data-action="owned-bulk" data-status="unregistered">全件を未登録に</button></div><div id="owned-results">${ownedGridHtml()}</div>`;
 titleModal('所持サポカを一括登録',data.cards.length+'枚を検索・整理',body);
}
function pickerGoals(){
 if(surface()?.kind==='card-library')return [];
 const scope=surface()?.deckKey;
 return goalSet().goals.filter(g=>g.scope===scope||g.scope==='either'||g.scope==='both');
}
function pickerMatches(){
 let filtered=window.UmaCardSearch.filterCards(data.cards,data,{query:ui.pickerSearch,skillQuery:ui.pickerSkillQuery,rarity:ui.pickerRarity,type:ui.pickerType,route:ui.pickerRoute,ownership:ui.pickerOnlyOwned?'owned':'all'},state.ownedCards);
 if(ui.pickerFitContext.running_style&&ui.pickerFitOnly)filtered=filtered.filter(c=>pickerFit(c).matching>0);
 if(surface().kind==='pick'&&['new-skills-desc','both-new-skills-desc','total-skills-desc'].includes(ui.pickerSort)){
  const metric=ui.pickerSort==='new-skills-desc'?'newCount':ui.pickerSort==='both-new-skills-desc'?'bothNewCount':'total';
  return window.UmaCardSearch.sortCards(filtered,'id-desc').sort((a,b)=>pickerSkillCount(b)[metric]-pickerSkillCount(a)[metric]);
 }
 if(ui.pickerSort==='fit-count-desc'){
  if(!ui.pickerFitContext.running_style)return window.UmaCardSearch.sortCards(filtered,'id-desc');
  const counts=new Map(filtered.map(c=>[c.id,pickerFit(c).matching]));
  return filtered.slice().sort((a,b)=>counts.get(b.id)-counts.get(a.id));
 }
 if(ui.pickerSort==='goals-desc'&&surface().kind!=='card-library')
  return window.UmaCardSearch.sortByGoalCandidates(filtered,data,pickerGoals(),ui.modal.deckKey);
 return window.UmaCardSearch.sortCards(filtered,['goals-desc','new-skills-desc','both-new-skills-desc','total-skills-desc'].includes(ui.pickerSort)?'id-desc':ui.pickerSort,state.ownedCards);
}
let pickerFitCache=new Map(),pickerSkillCountCache=new Map(),pickerExistingSkills=new Set(),pickerOtherDeckSkills=new Set();
function pickerSkillCount(card){
 if(!pickerSkillCountCache.has(card.id)){
  const matchingIds=ui.pickerFitContext.running_style?new Set(pickerFit(card).rows.filter(r=>r.matching).map(r=>r.appSkillId)):null;
  pickerSkillCountCache.set(card.id,window.UmaCardSearch.deckAcquisitionCounts(card,data,pickerExistingSkills,pickerOtherDeckSkills,matchingIds));
 }
 return pickerSkillCountCache.get(card.id);
}
function pickerFit(card){
 if(!pickerFitCache.has(card.id))pickerFitCache.set(card.id,window.UmaCardSuitabilityView.browseCard(card,{stage:4,choices:{},outcomes:{}},data,catalogLabels,ui.pickerFitContext).potential);
 return pickerFitCache.get(card.id);
}
function pickerFitControls(detail=false){
 const ctx=ui.pickerFitContext;
 const deckNote=['pick','edit'].includes(surface()?.kind)?'<p class="tiny-note">デッキの育成条件を初期値に使用します。ここでの変更は今回の閲覧・検索だけに適用されます。</p>':'';
 return '<section class="picker-fit-controls fit-filter-group"><h3>スキルの適用条件・脚質適性</h3><div class="fit-filter-fields">'+axisFields(ctx,'data-picker-fit-axis')+'</div>'+deckNote+'<p class="tiny-note">'+(ctx.running_style?esc(styleName(ctx))+'の候補を比較します。':'脚質を指定すると、適用範囲と適性の内訳を表示します。')+' '+(catalogLabels.size?'適性データ照合済み。':'適性データ未読込。明示条件は引き続き確認できます。')+'</p>'+(detail?'':'<label class="filterlabel"><input id="picker-fit-only" type="checkbox" '+(ui.pickerFitOnly?'checked':'')+' '+(ctx.running_style?'':'disabled')+'>一致候補ありのみ</label>')+'<p class="tiny-note">'+(detail?(surface()?.kind==='card-detail'?'選択した凸数・全分岐の候補数。':'現在の凸数・選択済み経路と全分岐候補を比較。'):'4凸・全分岐での候補数。')+' 一致候補＝明示適用条件を満たす脚質適性あり・汎用。距離・馬場・馬場状態の明示制限が未指定なら条件未指定（集計外）。発動・同時獲得の保証ではありません。</p></section>';
}
function pickerFiltersHtml(){
 const rarities=[...new Set(data.cards.map(c=>c.rarity))].sort(),types=[...new Set(data.cards.map(c=>c.type))].sort();
 const opts=(list,current)=>list.map(v=>`<option value="${esc(v)}" ${(v===current||Array.isArray(current)&&current.length===1&&current[0]===v)?'selected':''}>${esc(v==='all'?'すべて':v)}</option>`).join('');
 const routeOptions=[['all','全経路'],['hint','通常ヒント'],['event',window.UmaPreviewActive?'試用イベント':'イベント'],['both',window.UmaPreviewActive?'通常ヒント＋試用イベント':'通常ヒント＋イベント']].map(([v,t])=>`<option value="${v}" ${ui.pickerRoute===v?'selected':''}>${t}</option>`).join('');
 return `<div class="picker-filters"><input class="field search" id="picker-search" placeholder="カード名・キャラクター…" aria-label="カードを検索" value="${esc(ui.pickerSearch)}">${quickFilters('picker')}<label class="filterlabel"><input type="checkbox" id="picker-only-owned" ${ui.pickerOnlyOwned?'checked':''}>所持サポカのみ表示</label>${disclosureHTML('picker',`<div class="filter-fields"><input class="field search" id="picker-skill-search" placeholder="提供スキル名・ID…" aria-label="編成候補の提供スキル検索" value="${esc(ui.pickerSkillQuery)}"><select id="picker-route" class="field" aria-label="編成候補の獲得経路">${routeOptions}</select><select id="picker-rarity" class="field" aria-label="編成候補のレアリティ（単一指定）">${opts(['all',...rarities],ui.pickerRarity)}</select><select id="picker-type" class="field" aria-label="編成候補のタイプ（単一指定）">${opts(['all',...types],ui.pickerType)}</select></div>${pickerFitControls()}`)}<label class="card-sort-label">並び順 <select id="picker-sort" class="field" aria-label="編成候補の並べ替え">${sortOptions(ui.pickerSort,true)}</select></label><button class="btn tiny" data-action="picker-filters-reset">条件をクリア</button></div>`;
}
function pickerViewControls(){
 return '<div class="tabs picker-view" aria-label="サポカ表示形式">'+[['cards','カード'],['table','テーブル']].map(([v,t])=>'<button type="button" data-action="picker-view" data-value="'+v+'" aria-pressed="'+(ui.pickerView===v)+'">'+t+'</button>').join('')+'</div>';
 }
 function pickerTable(cards,picking){
  const header=(name,sort)=>'<th scope="col">'+(sort?'<button type="button" class="table-sort" data-action="picker-column-sort" data-value="'+sort+'">'+name+(ui.pickerSort===sort?' ↓':'')+'</button>':name)+'</th>';
  const cells=cards.map(c=>{
   const count=picking?pickerSkillCount(c):null,goal=picking?window.UmaCardSearch.goalCandidateIds(c,data,pickerGoals(),ui.modal.deckKey).length:0;
   const normal=window.UmaCardSearch.normalHintIds(c,data),ev=window.UmaCardSearch.eventCatalogState(c,data),fit=ui.pickerFitContext.running_style?pickerFit(c).matching:null;
   return '<tr class="picker-card-row" data-id="'+esc(c.id)+'"><td><button type="button" class="skill-link" data-action="'+(picking?'set-card':'card-detail')+'" data-id="'+esc(c.id)+'">'+cardIdentityHTML(c)+'</button></td><td>'+esc(c.type)+' · '+esc(c.rarity)+'</td><td>'+esc(ownedLabel(c))+'</td>'+
    (picking?'<td>'+count.newCount+'</td><td>'+count.bothNewCount+'</td><td>'+count.total+'</td><td>'+goal+'</td>':'<td>'+normal.size+'</td><td>'+(ev.status==='recorded'?ev.count:'未収録・未検証')+'</td>')+
    (fit===null?'':'<td>'+fit+'</td>')+'</tr>';
  }).join('');
  return '<div class="table-scroll picker-table-scroll" tabindex="0" role="region" aria-label="サポカ比較表"><table class="picker-table"><thead><tr>'+header('サポカ','name-asc')+header('タイプ・レアリティ','rarity-desc')+header('所持状態')+(picking?header('デッキ内新規最大','new-skills-desc')+header('通算新規最大','both-new-skills-desc')+header('総数最大','total-skills-desc')+header('目標候補','goals-desc'):header('通常ヒント','hints-desc')+header('イベント'))+(ui.pickerFitContext.running_style?header('一致候補','fit-count-desc'):'')+'</tr></thead><tbody>'+cells+'</tbody></table></div>';
 }
 function pickerCardsHtml(){
 pickerFitCache=new Map();pickerSkillCountCache=new Map();
 const picking=surface().kind==='pick';
  pickerExistingSkills=picking?window.UmaCardSearch.deckMaximumIds(activeDeck(ui.modal.deckKey),ui.modal.index,data):new Set();
  pickerOtherDeckSkills=picking?window.UmaCardSearch.deckMaximumIds(activeDeck(ui.modal.deckKey==='main'?'inherit':'main'),-1,data):new Set();
 const matched=pickerMatches(),perPage=120,pages=Math.max(1,Math.ceil(matched.length/perPage));
 ui.pickerPage=Math.max(0,Math.min(ui.pickerPage,pages-1));
 const shown=matched.slice(ui.pickerPage*perPage,(ui.pickerPage+1)*perPage);
 const countNote=picking?'<p class="tiny-note">デッキ内新規／両デッキ通算新規は、それぞれ重複を除いて同時に獲得可能な最多候補数。比較元は各編成済みデッキの最多候補経路（選択枠を除外、同数時は固定順）。総数も両立する最多候補数。脚質指定時は新規数のみ一致候補内。既存カードは現在の凸、新カードは4凸。排他的選択・結果・打ち切りを考慮し、外部発生確率は扱いません。各最大値の経路は異なる場合があります。</p>':'';
  const footnote=ui.pickerSort==='goals-desc'?
  '<p class="tiny-note">目標候補順は現在の目標セットと対象デッキのスキルIDに一致するカードを優先。通常ヒントは4凸時、イベントは結果未確定の候補も含みます。獲得保証やイベントの収録完全性を意味しません。</p>':'';
 return `<p class="tiny-note">候補 ${matched.length} 件 / ${ui.pickerPage+1} / ${pages} ページ（1ページ最大120枚）</p>${countNote}${footnote}${shown.length?(ui.pickerView==='table'?pickerTable(shown,picking):'<div class="picker-list">'+shown.map(pickerCard).join('')+'</div>'):'<p class="help">該当なし</p>'}<div class="owned-pages"><button class="btn tiny" data-action="picker-prev" ${ui.pickerPage===0?'disabled':''}>前へ</button><span class="tiny-note">${ui.pickerPage+1} / ${pages}</span><button class="btn tiny" data-action="picker-next" ${ui.pickerPage===pages-1?'disabled':''}>次へ</button></div>`;
}
function pickerModal(){
 const {deckKey,index}=ui.modal,d=activeDeck(deckKey),selected=d.slots[index];
 const body=`${pickerFiltersHtml()}${pickerViewControls()}<div id="picker-cards">${pickerCardsHtml()}</div>`;
 titleModal('サポカを選択',`${scopeLabel[deckKey]} / スロット${index+1}`,body,selected.cardId?`<button class="btn danger" data-action="remove-card" data-deck="${deckKey}" data-index="${index}">この枠を空にする</button>`:'');
}
function fitInside(c){return c.total-c.outside-c.scopeUnknown-c.scopePending;}
function pickerCard(c){
 const library=surface().kind==='card-library';
 const used=library?['main','inherit'].some(k=>activeDeck(k).slots.some(slot=>slot.cardId===c.id)):activeDeck(ui.modal.deckKey).slots.some(slot=>slot.cardId===c.id);
 const event=window.UmaCardSearch.eventCatalogState(c,data);
 const eventLabel=event.status==='unverified'?'イベント情報未検証':
  event.status==='unrecorded'?'イベント未収録':
   (event.preview?'試用イベント':'公開イベント')+event.count+'件';
 const goals=pickerGoals();
 const candidateFit=ui.pickerFitContext.running_style?pickerFit(c):null;
 const fitText=candidateFit?'<span class="picker-fit-compact" data-picker-fit-summary><span data-fit-count="matching">一致候補 '+candidateFit.matching+'件</span> <span data-picker-fit-tier>金 '+candidateFit.matchingByTier.gold+' · 白 '+candidateFit.matchingByTier.white+' · その他 '+candidateFit.matchingByTier.other+'</span></span>':'';
 const counts=!library?pickerSkillCount(c):null;
  const countText=counts?'<span class="picker-acquisition-count" data-new-skills="'+counts.newCount+'" data-both-new-skills="'+counts.bothNewCount+'" data-cross-reduction="'+counts.crossReduction+'" data-total-skills="'+counts.total+'">'+(ui.pickerFitContext.running_style?'<span class="picker-count-context">一致候補内</span>':'')+'<span class="picker-count-row"><span>デッキ内新規最大 <strong>'+counts.newCount+'</strong>件</span><span>両デッキ通算新規最大 <strong>'+counts.bothNewCount+'</strong>件</span></span><span class="picker-count-row picker-count-secondary"><span>通算との差 '+counts.crossReduction+'件</span><span>総数最大 '+counts.total+'件</span></span></span>':'';
 const goalLabel=goals.length?' · 目標候補'+window.UmaCardSearch.goalCandidateIds(
  c,data,goals,ui.modal.deckKey).length+'件':'';
 const preview=library?window.UmaCardSearch.normalHintIds(c,data):new Set();
 const previewNames=[...preview].slice(0,3).map(id=>data.skillById[id]?.name).filter(Boolean).join(' · ');
 return `<button class="picker-card" data-action="${library?'card-detail':'set-card'}" data-id="${esc(c.id)}">${cardIcon(c)}<span class="picker-card-detail">${cardIdentityHTML(c)}<small class="muted">${esc(c.type)} · ${esc(c.rarity)} · ${ownedLabel(c)}${used?' · 編成中':''}</small>${library?'<span class="picker-skill-preview">'+esc(previewNames||(c.sourceStatus?.startsWith('verified_hints')?'通常ヒントなし':'通常ヒント未収録'))+'</span><small class="muted">通常ヒント '+preview.size+'件 · '+eventLabel+'</small>':countText+(goalLabel?'<span class="picker-goal-count">'+goalLabel.replace(/^ · /,'')+'</span>':'')}${fitText}${!library&&['unverified','unrecorded'].includes(event.status)?'<small class="muted">'+eventLabel+'</small>':''}</span></button>`;

}
function cardLibraryModal(){
 const body='<p class="help">編成を変更せず、カード名・提供スキル・脚質適性などで検索できます。カードを選ぶと詳細を表示します。</p>'+pickerFiltersHtml()+pickerViewControls()+'<div id="picker-cards">'+pickerCardsHtml()+'</div>';
 titleModal('サポカ一覧',data.cards.length+'枚 / カード詳細を閲覧',body);
}
function pickerRefresh(){
 const el=document.getElementById('picker-cards');if(el)el.innerHTML=pickerCardsHtml();updateFilterCounts();
}
function eventRewardHTML(rewards){if(!rewards||!rewards.length)return window.UmaPreviewActive
 ? '<span class="muted">資料にヒント記載なし（実ゲームの獲得可否は不明）</span>'
 : '<span class="muted">スキル獲得なし</span>';return rewards.map(r=>`${esc(data.skillById[r.skillId]?.name||r.skillId)}${r.kind==='negative'?'（マイナススキル付与）':r.kind==='obtained'?'（スキル直接習得）':r.level?`（ヒントLv.${r.level}）`:''}${r.condition?` <span class="tag condition">${esc(r.condition)}</span>`:''}`).join(' / ');}
function eventCandidateHTML(part){
 const guaranteed=(part.rewards||[]).length?eventRewardHTML(part.rewards):'';
 const alternatives=(part.outcomes||[]).map(o=>`<span class="tag condition">${esc(o.label)}時</span> ${eventRewardHTML(o.rewards)}`).join(' / ');
 return [guaranteed,alternatives].filter(Boolean).join(' / ')||
  (window.UmaPreviewActive?'<span class="muted">資料にヒント記載なし（実ゲームの獲得可否は不明）</span>':
   '<span class="muted">スキル獲得なし</span>');
}
function resultSelector(part,slot,k,i,event,active,card){
 if(!part||!Array.isArray(part.outcomes))return '';
 const current=slot.outcomes?.[event.id]||'';
 return '<label class="tiny-note">結果を指定： <select class="field" data-event-outcome data-deck="'+k+
  '" data-index="'+i+'" data-event="'+esc(event.id)+'" '+(!active?'disabled':'')+'>'+
  '<option value="" '+(!current?'selected':'')+'>結果未確定（候補）</option>'+
  part.outcomes.map(o=>{
   const state=core.outcomeReachability(o,event,slot.choices,card.events,slot.outcomes||{});
   const disabled=state.status==='blocked';
   return '<option value="'+esc(o.id)+'" '+(current===o.id&&!disabled?'selected':'')+
    (disabled?' disabled':'')+'>'+esc(o.label)+
    (disabled?'（前段結果と両立しません）':state.status==='conditional'?'（前段結果未確定）':'')+
    (o.terminal?'（連続終了）':'')+'</option>';
  }).join('')+'</select></label>';
}

function eventRequirementLabel(condition,card){
 // Preserve AND/OR semantics; use only names from the validated card graph.
 if(Array.isArray(condition?.all))
  return condition.all.map(c=>eventRequirementLabel(c,card)).join(' ＋ ');
 if(Array.isArray(condition?.any))
  return '（'+condition.any.map(c=>eventRequirementLabel(c,card)).join(' または ')+'）';
 const parent=card.events.find(e=>e.id===condition?.eventId);
 if(!parent)return '前のイベント条件';
 const choice=parent.choices?.find(c=>c.id===condition.choiceId);
 const outcome=(choice?.outcomes||parent.outcomes||[]).find(o=>o.id===condition.outcomeId);
 return parent.name+(choice?' → '+choice.label:'')+(outcome?' / '+outcome.label+'時':'');
}
function eventHTML(card,slot,k,i,onlyEventId=null,compactHeader=false){
 const sequence=window.UmaEventSequence.classifiedEvents(card.events);
 return card.events.filter(e=>onlyEventId===null||e.id===onlyEventId).map(e=>{
  const progress=core.reachability(e,slot.choices,card.events,slot.outcomes||{});
  const blocked=progress.status==='blocked',conditional=progress.status==='conditional';
  const selected=e.type==='choice'?slot.choices[e.id]:null;
  const selectedPart=e.type==='auto'?e:e.choices.find(c=>c.id===selected);
  const status=blocked?'到達不可':conditional?'条件付き到達':e.type==='auto'?'自動集計':selected?'設定済み':'未設定';
  const requirements=e.requires?esc(eventRequirementLabel(e.requires,card)):'';
  const intro='<div class="event '+(blocked?'dim':'')+'">'+
    (compactHeader?'':'<div class="event-head"><h3>'+esc(e.name)+'</h3>'+
      (sequence.has(e.id)?'<span class="event-sequence-badge">連続イベント</span>':'')+
      '<span class="'+(e.type==='auto'?'auto':'slot-badge')+'">'+status+'</span></div>')+
    (requirements?'<div class="tiny-note">必要条件：'+requirements+'</div>':'')+
    (conditional?'<div class="tiny-note">仮定：'+esc(progress.conditions.join(' / '))+'。確定した報酬には含めません。</div>':'');
  if(e.type==='auto')return intro+'<div class="help" style="margin-top:7px">獲得候補：'+eventCandidateHTML(e)+'</div>'+
    resultSelector(e,slot,k,i,e,!blocked,card)+'</div>';
  const unknown='<label class="option"><input type="radio" data-event-choice data-deck="'+k+'" data-index="'+i+'" data-event="'+esc(e.id)+'" value="" '+(!selected?'checked':'')+(blocked?' disabled':'')+'><span>未設定<small>このイベント由来のスキルは集計しません</small></span></label>';
  const options=e.choices.filter(opt=>core.choiceReachability(opt,e,slot.choices,card.events,slot.outcomes||{}).status!=='blocked')
   .map(opt=>{
    const availability=core.choiceReachability(opt,e,slot.choices,card.events,slot.outcomes||{});
    const note=availability.status==='conditional'?'（前段結果によって選択可能）':'';
    return '<label class="option"><input type="radio" data-event-choice data-deck="'+k+'" data-index="'+i+'" data-event="'+esc(e.id)+'" value="'+esc(opt.id)+'" '+(selected===opt.id?'checked':'')+(blocked?' disabled':'')+'><span>'+
     esc(opt.label)+note+'<small>獲得候補：'+eventCandidateHTML(opt)+(opt.terminal?'（ここで連続イベント終了）':'')+'</small></span></label>';
   }).join('');
  return intro+'<div class="event-options">'+unknown+options+'</div>'+
   resultSelector(selectedPart,slot,k,i,e,!blocked,card)+'</div>';
 }).join('');
}
function cardEventSectionHTML(card,slot,deckKey,index){
 const info=window.UmaCardSearch.eventCatalogState(card,data);
 if(info.status==='unverified')
  return '<p class="help">イベント情報を検証できませんでした。イベント候補は未反映です。</p>';
 if(info.status==='unrecorded')
  return '<p class="help">このカードのイベント情報は未収録です。実ゲームでイベントが発生しないことを意味しません。通常ヒントは別途利用できます。</p>';
 return eventHTML(card,slot,deckKey,index);
}
function hintPerformanceHTML(card,slot){
 const p=card.hintPerformanceByStage?.[String(slot.stage)];
 if(!p)return '<div class="info-item"><strong>ヒント関連性能</strong><div class="sub">未収録・不明</div></div>';
 const hintLevel=1+p.levelBase+p.levelUnique;
 return `<div class="info-item"><strong>ヒント関連性能（${slot.stage}凸）</strong><div class="sub">通常ヒント取得Lv：基礎 Lv.${hintLevel}（ヒントLvアップ：基本 +${p.levelBase} / 固有 +${p.levelUnique}）</div><div class="sub">ヒント発生率アップ：基本 ${p.frequencyBase}% / 固有 ${p.frequencyUnique}%</div></div>`;
}
function fitDetailRows(v,ctx,library=false){
 const cell=(key,label,level,cur,pot,group=false)=>'<tr '+(group?'data-fit-group':'data-fit-category')+'="'+key+'" class="fit-depth-'+level+(group?' fit-group-row':'')+'"><td>'+esc(label)+'</td>'+(library?'':'<td>'+cur+'</td>')+'<td>'+pot+'</td></tr>';
 const row=(k,label,level)=>cell(k,label,level,v.current.counts[k],v.potential.counts[k]);
 const positive=cell('positive','脚質適性あり',2,v.current.counts.explicitOnly+v.current.counts.targeted,v.potential.counts.explicitOnly+v.potential.counts.targeted,true);
 return cell('total','獲得候補 全体',0,v.current.counts.total,v.potential.counts.total,true)+cell('inside','適用範囲内',0,fitInside(v.current.counts),fitInside(v.potential.counts),true)+cell('matching','一致候補',1,v.current.matching,v.potential.matching,true)+positive+row('explicitOnly',styleName(ctx)+'限定（明示条件）',3)+row('targeted',styleName(ctx)+'向け（比較判定）',3)+row('general','汎用',2)+row('otherTargeted','他脚質向け',1)+row('undetermined','適性未判定',1)+row('scopePending','適用条件未指定',0)+row('outside','適用範囲外',0)+row('scopeUnknown','適用範囲未確認',0);
}
function fitDetailHtml(c,slot,library=false){
 const ctx=ui.pickerFitContext;
 const controls=pickerFitControls(true);
 const v=ctx.running_style?window.UmaCardSuitabilityView.browseCard(c,slot,data,catalogLabels,ctx):null;
 const summary=v?'<div class="table-scroll"><table class="card-fit-table"><thead><tr><th>適用範囲・脚質適性</th>'+(library?'':'<th>現在の候補</th>')+'<th>全分岐候補</th></tr></thead><tbody>'+fitDetailRows(v,ctx,library)+'</tbody></table></div><div class="tiny-note" data-fit-tiers>一致候補の内訳：'+(library?'':'現在 金 '+v.current.matchingByTier.gold+'・白 '+v.current.matchingByTier.white+'・その他 '+v.current.matchingByTier.other+' ／ ')+'全分岐 金 '+v.potential.matchingByTier.gold+'・白 '+v.potential.matchingByTier.white+'・その他 '+v.potential.matchingByTier.other+'</div>':'';
 const label='育成条件・集計内訳'+(v?'（'+esc(styleName(ctx))+'：一致 '+v.potential.matching+'件）':'');
 return '<div id="card-fit-detail" class="card-fit-disclosure">'+disclosureHTML('card-fit',controls+summary,0,label)+'</div>';
}
function compactCardScope(r,ctx){
 const full=r.scopeSummary,description=full.replace('脚質・距離・馬場の明示制限なし','制限なし').replace('（組合せ条件あり）','（組合せ）').replace('適用範囲未確認','未確認');
 const status=r.applicability==='outside'?'範囲外':r.scopePending?'条件未指定':'';
 return '<span class="card-compact-scope" title="'+esc(full+(status?' / '+status:''))+'">'+esc(description)+(status?' <span class="card-compact-status">'+esc(status)+'</span>':'')+'</span>';
}
function compactCardAptitude(r){
 const e=r.evidence;
 if(r.category==='outside'||r.category==='scopeUnknown')return '<span class="fit-muted" data-aptitude="not-applicable" title="'+(r.category==='outside'?'適用範囲外':'適用範囲未確認')+'">—</span>';
 if(r.category==='explicitOnly'){
  const label=catalog.AXES.running_style[r.permittedStyles[0]-1]+'適性あり';
  return '<span class="fit-positive" data-aptitude="explicitOnly" title="明示条件で当該脚質限定">'+esc(label)+'</span>';
 }
 return '<span class="'+(r.matching?'fit-positive':'')+'" data-aptitude="'+(r.category==='otherTargeted'?'otherTargeted':e.state)+'" title="'+esc([r.category==='otherTargeted'?'選択脚質向けではない':'',e.note].filter(Boolean).join(' / '))+'">'+esc(e.text)+'</span>';
}
function candidateListHtml(c,slot,library=false){
 const ctx=ui.pickerFitContext,view=window.UmaCardSuitabilityView,rows=view.candidateList(c,slot,data,catalogLabels,ctx);
 const tierRank={gold:0,white:1,negative:2,unknown:3};
 const sort=(a,b)=>(tierRank[a.skill.tier]??3)-(tierRank[b.skill.tier]??3)||a.skill.name.localeCompare(b.skill.name,'ja')||a.skill.id.localeCompare(b.skill.id);
 const row=(r,source)=>{
  const gold=r.skill.tier==='gold',state=library||source==='hint'?'':r.sourceCurrent.length?(r.sourceCurrent.every(q=>q.conditional)?'条件付き':'現在'):'別分岐';
  const marker=state?'<small class="card-compact-route '+(state==='現在'?'fit-positive':'')+'">'+state+'</small>':'';
  return '<tr data-card-skill-id="'+esc(r.skill.id)+'" data-card-skill-source="'+source+'" data-card-skill-category="'+(r.scopePending?'scopePending':r.category)+'"><td><button class="catalog-skill-link '+(gold?'card-compact-gold':'')+'" data-action="skill" data-id="'+esc(r.skill.id)+'">'+esc(r.skill.name)+'</button>'+(gold?' <span class="card-compact-gold" aria-label="金スキル">金</span>':'')+marker+'</td><td>'+compactCardScope(r,ctx)+'</td><td>'+compactCardAptitude(r)+'</td></tr>';
 };
 const event=window.UmaCardSearch.eventCatalogState(c,data),verified=c.sourceStatus?.startsWith('verified_hints');
 const groups=view.candidateSections(rows).map(({source,rows:xs})=>{
  const label=source==='hint'?'通常スキル（通常ヒント）':'イベント獲得スキル';
  const empty=source==='hint'?(verified?'収録済み候補なし':'通常ヒント未収録'):event.status==='recorded'?'収録済み候補なし':event.status==='unverified'?'イベント情報未検証':'イベント情報未収録';
  return '<tbody data-card-skill-section="'+source+'"><tr class="card-compact-heading"><th colspan="3" scope="rowgroup">'+label+' <span>'+xs.length+'件</span></th></tr>'+(xs.length?xs.sort(sort).map(r=>row(r,source)).join(''):'<tr class="card-compact-empty"><td colspan="3">'+empty+'</td></tr>')+'</tbody>';
 }).join('');
 return '<section class="info-item card-skill-section" id="card-skill-list"><h3>獲得候補スキル <span class="muted">'+rows.length+'種類</span></h3><div class="card-compact-scroll" tabindex="0" role="region" aria-label="通常ヒントとイベントの獲得候補スキル"><table class="card-compact-table"><thead><tr><th scope="col">スキル名</th><th scope="col">適用条件</th><th scope="col">脚質適性</th></tr></thead>'+groups+'</table></div><p class="tiny-note">'+slot.stage+'凸・収録済み全分岐。両経路にあるスキルは各区分に表示（総数は重複除外）。'+(library?'':'イベントの現在／条件付き／別分岐を表示。')+' 詳細はスキル名から。獲得保証ではありません。</p></section>';
}
function readOnlyCardEvents(c){
 const info=window.UmaCardSearch.eventCatalogState(c,data);
 if(info.status!=='recorded')return '<p class="help">イベント情報'+(info.status==='unverified'?'未検証':'未収録')+'。実ゲームにイベントがないことを意味しません。</p>';
 const sequence=window.UmaEventSequence.classifiedEvents(c.events);
 const rewards=xs=>xs?.length?'<ul>'+xs.map(r=>'<li>'+eventRewardHTML([r])+'</li>').join('')+'</ul>':eventRewardHTML([]);
 const part=p=> (p.rewards?.length?rewards(p.rewards):'')+(p.outcomes?.length?p.outcomes.map(o=>'<div class="info-item"><strong>'+esc(o.label)+'</strong>'+(o.requires?'<p class="tiny-note">必要条件：'+esc(eventRequirementLabel(o.requires,c))+'</p>':'')+rewards(o.rewards)+(o.terminal?'<p class="tiny-note">連続イベント終了</p>':'')+'</div>').join(''):!p.rewards?.length?rewards([]):'')+(p.terminal?'<p class="tiny-note">連続イベント終了</p>':'');
 return '<section class="info-item"><h3>収録済みイベント・分岐（閲覧専用）</h3><p class="tiny-note">選択肢・結果の報酬を確認できます。編成や選択状態を変更しません。</p>'+c.events.map(e=>'<details class="event"><summary>'+esc(e.name)+(sequence.has(e.id)?'（連続イベント）':'')+'</summary>'+(e.requires?'<p class="tiny-note">必要条件：'+esc(eventRequirementLabel(e.requires,c))+'</p>':'')+(e.type==='auto'?part(e):(e.choices||[]).map(p=>'<div class="info-item"><strong>'+esc(p.label)+'</strong>'+(p.requires?'<p class="tiny-note">必要条件：'+esc(eventRequirementLabel(p.requires,c))+'</p>':'')+part(p)+'</div>').join(''))+'</details>').join('')+'</section>';
}
function cardDetailModal(){
 const {cardId,stage,returnTo}=ui.modal,c=data.cardById[cardId];if(!c){ui.modal=returnTo||null;renderModal();return;}
 const slot={cardId,stage,choices:{},outcomes:{}};
 const body='<div class="flex">'+cardIcon(c)+ '<div>'+cardIdentityHTML(c)+'<div class="muted">'+esc(c.type)+' / '+esc(c.rarity)+' / '+esc(ownedLabel(c))+'</div></div></div><div class="select-row"><label for="library-stage">閲覧する凸数：</label><select id="library-stage" class="field stage">'+catalogOptions([0,1,2,3,4].map(i=>[i,i+'凸']),stage)+'</select></div>'+fitDetailHtml(c,slot,true)+candidateListHtml(c,slot,true)+hintPerformanceHTML(c,slot)+readOnlyCardEvents(c);
 titleModal(c.name,'カード詳細（編成を変更しない閲覧）',body,'<button class="btn" data-action="modal-back">戻る</button>'+'<button class="btn primary" data-action="assign" data-id="'+esc(cardId)+'">編成へ</button>');
}
function editCardModal(){const {deckKey,index}=ui.modal,sl=activeDeck(deckKey).slots[index],c=data.cardById[sl.cardId];if(!c){ui.modal={kind:'pick',deckKey,index};return pickerModal();}const body=`<div class="flex">${cardIcon(c)}<div><strong>${esc(c.character)}</strong><div class="muted">${esc(c.type)} / ${esc(c.rarity)}</div></div></div><div class="select-row"><label for="stage-select">想定性能解放：</label><select class="field stage" id="stage-select" data-stage data-deck="${deckKey}" data-index="${index}">${[0,1,2,3,4].map(x=>`<option value="${x}" ${sl.stage===x?'selected':''}>${x}凸</option>`).join('')}</select></div>${fitDetailHtml(c,sl)}${candidateListHtml(c,sl)}${hintPerformanceHTML(c,sl)}${c.referenceSkills?.length?`<div class="info-item"><strong>参考スキル</strong><div class="sub">${c.referenceSkills.map(esc).join(' / ')}</div></div>`:''}<h3 style="margin:15px 0 6px">イベント選択と分岐</h3>${cardEventSectionHTML(c,sl,deckKey,index)} `;
 titleModal(c.name,`${scopeLabel[deckKey]} / スロット ${index+1}`,body,`<button class="btn danger" data-action="remove-card" data-deck="${deckKey}" data-index="${index}">この枠を空にする</button><button class="btn primary" data-action="pick" data-deck="${deckKey}" data-index="${index}">カードを入れ替える</button>`);}
function accordionKey(deckKey,deckId,slotIndex,eventId=''){
 return deckKey+'|'+deckId+'|'+slotIndex+'|'+eventId;
}
function captureEventFolds(){
 for(const element of document.querySelectorAll?.('[data-event-card-fold]')||[]){
  ui.eventCardFold[element.dataset.eventCardFold]=element.open;
 }
 for(const element of document.querySelectorAll?.('[data-event-item-fold]')||[]){
  ui.eventItemFold[element.dataset.eventItemFold]=element.open;
 }
}
const EVENT_STATUS_LABELS={pending:'未設定',configured:'設定済み',
 conditional:'条件付き到達',blocked:'到達不可',automatic:'自動候補'};
function deckEventsModal(){
 const k=surface().deckKey,deck=activeDeck(k);
 const {cards,totals}=window.UmaDeckEvents.summarize(deck,data,core);
 const filter=ui.eventFilter||'all';
 const countChoices=deck.slots.reduce((a,s)=>a+Object.keys(s.choices||{}).length+Object.keys(s.outcomes||{}).length,0);
 const chooser=[['all','すべて'],['pending','未設定'],['configured','設定済み'],['conditional','条件付き到達'],['blocked','到達不可'],['automatic','自動候補'],['unknown','イベント未収録']];
 const bar=`<div class="event-overview-stats"><span>選択肢の未設定 <b>${totals.pending}</b></span><span>設定済み <b>${totals.configured}</b></span><span>条件付き到達 <b>${totals.conditional}</b></span><span>到達不可 <b>${totals.blocked}</b></span><span>自動候補 <b>${totals.automatic}</b></span><span>イベント未収録のカード <b>${totals.unknown}</b></span><span>条件付きの報酬経路 <b>${totals.conditionalRoutes}</b></span></div>`;
 const controls=`<div class="event-overview-controls"><label>表示 <select id="event-status-filter" class="field" aria-label="イベント状態の絞り込み">${chooser.map(([v,n])=>`<option value="${v}" ${filter===v?'selected':''}>${n}</option>`).join('')}</select></label><button class="btn tiny" data-action="events-expand-all">すべて開く</button><button class="btn tiny" data-action="events-collapse-all">すべて閉じる</button><button class="btn tiny danger" data-action="deck-events-reset" data-deck="${k}" ${countChoices===0?'disabled':''}>このデッキの選択を全解除（${countChoices}件）</button></div>`;
 const content=cards.flatMap(info=>{
  const i=info.index,sl=deck.slots[i],c=sl.cardId&&data.cardById[sl.cardId];
  if(!c)return filter==='all'?['<div class="info-item"><strong>スロット'+(i+1)+'：空</strong></div>']:[];
  if((filter==='unknown'&&!info.unknown)||
     (filter!=='unknown'&&filter!=='all'&&!info[filter]))return [];
  const chosen=Object.keys(sl.choices||{}).length+Object.keys(sl.outcomes||{}).length;
  const infoLine=info.unknown?'イベント未収録':
   '未設定 '+info.pending+' / 設定済み '+info.configured+' / 条件付き '+info.conditional;
  const visibleEvents=info.unknown?[]:c.events.filter(e=>
   filter==='all'||filter==='unknown'||info.events.some(x=>x.id===e.id&&x.status===filter));
  const sequence=window.UmaEventSequence.classifiedEvents(c.events);
  const pendingIndex=visibleEvents.findIndex(e=>info.events.some(x=>x.id===e.id&&x.status==='pending'));
  const events=info.unknown?'<p class="help">このカードのイベント情報は未収録です。</p>':
   visibleEvents.map((event,pos)=>{
    const status=info.events.find(x=>x.id===event.id)?.status||'pending';
    const key=accordionKey(k,deck.id,i,event.id);
    const initiallyOpen=pos===pendingIndex&&status==='pending';
    const open=Object.hasOwn(ui.eventItemFold,key)?ui.eventItemFold[key]:initiallyOpen;
    return `<details class="event-accordion" data-event-item-fold="${esc(key)}" ${open?'open':''}><summary class="event-accordion-summary"><span class="event-accordion-title">${esc(event.name)}</span>${sequence.has(event.id)?'<span class="event-sequence-badge">連続</span>':''}<span class="event-state event-state-${status}">${EVENT_STATUS_LABELS[status]||status}</span></summary><div class="event-accordion-content">${eventHTML(c,sl,k,i,event.id,true)}</div></details>`;
   }).join('');
  const key=accordionKey(k,deck.id,i);
  const open=Object.hasOwn(ui.eventCardFold,key)?ui.eventCardFold[key]:
   (info.pending>0||filter!=='all');
  // Full unfiltered event graph is passed into every reachability evaluation.
  return [`<details class="info-item event-slot event-card-accordion" data-event-slot="${i}" data-event-card-fold="${esc(key)}" ${open?'open':''}><summary class="event-card-summary">${cardIcon(c,true)}<span class="event-card-label">${cardIdentityHTML(c)}<span class="tiny-note">${esc(infoLine)}</span></span><span class="slot-badge">スロット${i+1}</span></summary><div class="event-card-content">${events}<div class="event-slot-actions"><button class="btn tiny" data-action="edit-card" data-deck="${k}" data-index="${i}">カード詳細</button><button class="btn tiny danger" data-action="deck-event-slot-reset" data-deck="${k}" data-index="${i}" ${chosen===0?'disabled':''}>このカードの選択を解除（${chosen}件）</button></div></div></details>`];
 }).join('')||'<p class="help">この条件に該当するイベント記録はありません。</p>';
 const body=`<p class="help">条件付きの報酬は獲得確定ではありません。</p>${bar}${controls}<div id="deck-event-results">${content}</div>`;
 titleModal('デッキ全体のイベント設定',scopeLabel[k]+' / '+deck.name,body);
}
function reverseCards(id){
 return window.UmaCardSearch.sortCards(data.cards,'id-desc').flatMap(c=>{
  const hint=window.UmaCardSearch.normalHintIds(c,data).has(id);
  const event=window.UmaCardSearch.approvedEventSkillIds(c,data).has(id);
  if(!hint&&!event||ui.reverseOnlyOwned&&window.UmaSettings.ownedStatus(state,c.id)!=='owned')return [];
  if(ui.reverseRoute==='hint'&&!hint||ui.reverseRoute==='event'&&!event)return [];
  return [{card:c,hint,event}];
 });
}
function skillDetailModal(){
 const id=ui.modal.id,skill=data.skillById[id],r=results(),reverse=reverseCards(id);
 if(!skill){titleModal('詳細不明','スキルIDを確認できません','<p class="help">現在のスキル辞書には存在しません。</p>');return;}
 const scopes=['main','inherit'].map(k=>{
  const item=r[k][id],cov=core.coverage(id,r[k],data);
  return `<div class="info-item" style="margin-bottom:10px"><strong>${scopeLabel[k]}</strong><div class="sub">${item?`直接提供：${item.count}枚${item.conditionalOnly?'（すべて条件付き）':''}`:cov.kind==='indirect'?'上位スキル経由の間接カバー':'直接提供なし'}</div>${item&&Object.keys(item.providers).length>item.count?'<p class="tiny-note">同じサポカが複数枠にあります。提供枚数はカードIDで重複排除し、以下の経路は枠ごとに表示します。</p>':''}${item?Object.values(item.providers).map(p=>`<div style="margin:10px 0"><b>${esc(data.cardById[p.cardId].name)}（スロット${p.slotIndex+1}）</b><div class="sub">${p.routes.map(x=>`${x.source==='hint'?'通常ヒント':esc(x.eventName)+(x.choiceLabel?' / '+esc(x.choiceLabel):'')}${x.kind==='obtained'?' · スキル直接習得':x.level?` · ヒントLv.${x.level}`:''}${x.conditional?' · '+esc(x.condition):''}`).join(' / ')}</div></div>`).join(''):''}</div>`;
 }).join('');
 const reverseHtml=reverse.map(({card:c,hint,event})=>`<div class="info-item flex">${cardIcon(c,true)}<div class="grow"><b>${esc(c.name)}</b><div class="sub">${[hint?'通常ヒント（0～4凸のいずれか）':'',event?'イベント':''].filter(Boolean).join(' / ')} · ${esc(ownedLabel(c))}</div></div><button class="btn tiny" data-action="card-detail" data-id="${esc(c.id)}">詳細</button><button class="btn tiny" data-action="assign" data-id="${esc(c.id)}">編成へ</button></div>`).join('')||'<p class="help">選択した条件に該当するサポカがありません。情報未収録とゲーム内に存在しないことは別です。</p>';
 const filterHtml=`<div class="reverse-filter"><label class="filterlabel"><input type="checkbox" id="reverse-only-owned" ${ui.reverseOnlyOwned?'checked':''}>所持サポカのみ</label><select class="field" id="reverse-route" aria-label="逆引きの獲得経路"><option value="all">全経路</option><option value="hint" ${ui.reverseRoute==='hint'?'selected':''}>通常ヒント</option><option value="event" ${ui.reverseRoute==='event'?'selected':''}>イベント</option></select><span class="tiny-note">${reverse.length}枚</span></div>`;
 const upper=data.skills.filter(s=>s.lowerId===id);
 const effectDetailLines=Array.isArray(skill.effectTechnicalDetailLines)
   ?skill.effectTechnicalDetailLines
   :skill.effectTechnicalDetails?[skill.effectTechnicalDetails]:[];
 const effectDetailsHtml=effectDetailLines.length>1
   ?`<ol class="skill-effect-steps">${effectDetailLines.map(line=>`<li>${esc(line)}</li>`).join('')}</ol>`
   :`<div>${esc(effectDetailLines[0]||'')}</div>`;
 const effectSourceUrl=skill.effectSource==='pinned'?window.UmaSkillBridge.PINNED_URL:
   window.UmaSkillBridge.SOURCE_URL;
 const effectSourceLabel=skill.effectSource==='pinned'?'UmaSim固定版スキル辞書':'UmaSimスキル辞書';
 const effectBlock=skill.effectDescription
  ?`<section class="info-item skill-effect-panel"><strong>スキル効果</strong><div class="skill-effect-description">${esc(skill.effectDescription)}</div>${effectDetailLines.length?`<details class="skill-effect-detail"><summary>発動条件・効果量の詳細${effectDetailLines.length>1?'（'+effectDetailLines.length+'件）':''}</summary>${effectDetailsHtml}</details>`:''}<div class="tiny-note">出典：<a href="${esc(effectSourceUrl)}" target="_blank" rel="noopener noreferrer">${effectSourceLabel}</a></div></section>`
  :'<section class="info-item skill-effect-panel"><strong>スキル効果</strong><div class="sub">効果説明は未収録です。</div></section>';
 const body=`${effectBlock}${catalogDetail(skill)}<p class="help">現在の編成で選択済みの直接提供枚数と、全サポカの提供経路を区別します。逆引きの通常ヒントは0～4凸いずれかのデータであり、現在の編成の解放段階やイベント到達・実獲得を保証しません。</p>${scopes}<h3 style="margin:15px 0 9px">全カードから逆引き</h3>${filterHtml}<div class="info-list">${reverseHtml}</div>${upper.length?`<div class="info-item" style="margin-top:11px"><strong>上位スキル経由</strong><div class="sub">${upper.map(s=>esc(s.name)).join(' / ')} からの間接カバーは、直接提供枚数には加算しません。</div></div>`:''}${skill.lowerId?`<div class="info-item" style="margin-top:11px">下位スキル：${esc(data.skillById[skill.lowerId]?.name||skill.lowerId)}</div>`:''}`;
 titleModal(skill.name,skill.tier==='gold'?'金スキル':'スキル詳細',body,ui.modal.returnTo?'<button class="btn" data-action="modal-back">'+(['card-detail','edit'].includes(ui.modal.returnTo.kind)?'カード詳細へ戻る':'戻る')+'</button>':ui.page.kind==='catalog'?'<button class="btn" data-action="modal-back">スキル一覧へ戻る</button>':'');
}
function previewReplacement(k,i,id,trigger){
 const sl=activeDeck(k).slots[i];
 if(sl.cardId===id){ui.modal=null;renderModal();return;}
 if(!sl.cardId){activeDeck(k).slots[i]={cardId:id,stage:4,choices:{},outcomes:{}};ui.modal=null;saveRender();return;}
 openModal({kind:'replace-preview',deckKey:k,index:i,cardId:id},trigger);
 }
 function replacementModal(){
 const {deckKey:k,index:i,cardId:id}=ui.modal,sl=activeDeck(k).slots[i],old=data.cardById[sl.cardId],next=data.cardById[id];
 if(!old||!next){ui.modal=null;renderModal();return;}
 const d=workspace.replacementDelta({main:activeDeck('main'),inherit:activeDeck('inherit')},k,i,id,goalSet().goals,data,core);
 const list=ids=>ids.length?'<ul>'+ids.map(x=>'<li>'+esc(data.skillById[x]?.name||'名称未確認')+'</li>').join('')+'</ul>':'<p class="muted">なし</p>';
 const diff=(label,x)=>'<section class="replacement-diff"><h3>'+label+'</h3><div class="replacement-columns"><div><strong class="good">追加 '+x.added.length+'件</strong>'+list(x.added)+'</div><div><strong class="bad">消失 '+x.lost.length+'件</strong>'+list(x.lost)+'</div></div></section>';
 const goals=d.changedGoals.map(x=>'<li>'+esc(data.skillById[x.goal.skillId]?.name||'名称未確認')+'（'+scopeLabel[x.goal.scope]+'）：'+goalLabel(x.before)+' → '+goalLabel(x.after)+'</li>').join('');
 const body='<div class="replacement-cards"><div><small>変更前・'+sl.stage+'凸</small>'+cardIdentityHTML(old)+'</div><span>→</span><div><small>変更後・4凸</small>'+cardIdentityHTML(next)+'</div></div><p class="help">現在の凸・選択済みイベント経路での直接提供スキルの差分です。新カードは4凸・イベント未設定。全分岐の最多候補数とは異なり、実獲得を保証しません。</p>'+(slotHasEventChoices(sl)?'<p class="notice">確定するとこの枠のイベント選択・結果指定を解除します。</p>':'')+diff(scopeLabel[k]+'の差分',d.local)+diff('両デッキ通算の差分',d.combined)+'<h3>目標カバー '+d.coveredBefore+' → '+d.coveredAfter+' / '+goalSet().goals.length+'</h3>'+(goals?'<ul>'+goals+'</ul>':'<p class="muted">カバー状態の変化なし</p>');
 titleModal('カード入れ替えの確認',scopeLabel[k]+' / スロット'+(i+1),body,'<button class="btn" data-action="modal-back">候補に戻る</button><button class="btn primary" data-action="confirm-replacement">入れ替えを確定</button>');
 }
 function slotTransferModal(){
 const {deckKey:k,index:i}=ui.modal,sl=activeDeck(k).slots[i],card=data.cardById[sl.cardId];
 if(!card){ui.modal=null;renderModal();return;}
 const body='<p class="help">移動は空き枠への移動、または登録済み枠との交換です。複製は凸数・イベント設定もコピーします。</p>'+['main','inherit'].map(deck=>'<h3>'+scopeLabel[deck]+'</h3>'+activeDeck(deck).slots.map((target,j)=>deck===k&&j===i?'':'<div class="slot-target"><span>'+(j+1)+'枠：'+esc(data.cardById[target.cardId]?.name||'空き')+'</span><button class="btn tiny" data-action="transfer-slot" data-deck="'+deck+'" data-index="'+j+'">'+(target.cardId?'交換':'移動')+'</button><button class="btn tiny" data-action="copy-slot" data-deck="'+deck+'" data-index="'+j+'">複製</button></div>').join('')).join('');
 titleModal('編成枠の操作',card.name,body,'<button class="btn danger" data-action="remove-card" data-deck="'+k+'" data-index="'+i+'">この枠を空にする</button>');
 }
 function assignModal(){const c=data.cardById[ui.modal.cardId];const body=`<p class="help">${esc(c.name)}をどの枠へ配置しますか？選んだ枠に登録済みのカードは置き換わります。</p><div class="picker-list">${['main','inherit'].flatMap(k=>activeDeck(k).slots.map((sl,i)=>`<button class="picker-card" data-action="assign-slot" data-deck="${k}" data-index="${i}"><span class="grow"><b>${scopeLabel[k]} · ${i+1}番枠</b><br><small class="muted">${sl.cardId?esc(data.cardById[sl.cardId].name):'空スロット'}</small></span><span>配置</span></button>`)).join('')}</div>`;titleModal('配置先を選択',c.name,body);}
function deckManagerModal(){
 const k=ui.modal.deckKey,d=activeDeck(k);
 const body=`<p class="help">${scopeLabel[k]}の保存済みデッキを管理します。編成6枠、育成条件、凸段階、イベント選択はデッキごとに独立し、目標セットも変更されません。</p><div class="select-row"><label for="deck-name">デッキ名：</label><input class="field grow" id="deck-name" maxlength="60" value="${esc(d.name)}"><button class="btn tiny" data-action="deck-rename" data-deck="${k}">名前を保存</button></div><div class="select-row"><button class="btn tiny" data-action="deck-new" data-deck="${k}" ${state.decks[k].length>=window.UmaSettings.MAX_DECKS?'disabled':''}>空のデッキを作成</button><button class="btn tiny" data-action="deck-copy" data-deck="${k}" ${state.decks[k].length>=window.UmaSettings.MAX_DECKS?'disabled':''}>現在のデッキを複製</button><button class="btn tiny danger" data-action="deck-delete" data-deck="${k}" ${state.decks[k].length===1?'disabled':''}>現在のデッキを削除</button></div><p class="tiny-note">保存件数：${state.decks[k].length} / ${window.UmaSettings.MAX_DECKS}。最後の1件は削除できません。削除するとそのデッキの選択状態も失われます。</p>`;
 titleModal(`${scopeLabel[k]}デッキを管理`,d.name,body);
}
function sourceHealthModal(){
 const h=window.UmaSourceHealth.summarize(data);
 const section=(id,title,status,rows)=>'<section class="info-item" id="'+id+'"><h3>'+esc(title)+'</h3><strong class="source-health-state">'+esc(status)+'</strong><dl class="source-health-detail">'+rows.map(([a,b])=>'<div><dt>'+esc(a)+'</dt><dd>'+esc(b)+'</dd></div>').join('')+'</dl></section>';
 const c=h.cards,sk=h.skills,ev=h.events;
 const body='<p class="help">'+esc(h.disclaimer)+'</p>'+
 section('source-status-cards','サポカ・通常ヒント',c.label,[['採用公開元カード',c.count+'枚'],['0～4凸ヒント5段階',c.stageComplete+' / '+c.count+'枚'],['段階別ヒント性能',c.hintPerformanceComplete+' / '+c.count+'枚'],['4凸の通常ヒント記録',c.hints4===null?'不明':c.hints4+'件'],['受信日時',c.fetchedAt||'記録なし'],['確認日時',c.checkedAt||'記録なし'],['公開元',c.sourceUrl||'不明']])+
 section('source-status-skills','数値スキル辞書',sk.label,[['アプリ内スキル候補',sk.count+'件（通常ヒント由来も含む）'],['金白関係の構造候補',sk.hierarchyPairs===null?'未適用':sk.hierarchyPairs+' / '+sk.hierarchyTotal+'組'],['受信日時',sk.fetchedAt||'記録なし'],['公開元',sk.sourceUrl||'不明']])+
 section('source-status-events','公開承認済みイベントJSON',ev.label,[['検証済みイベント',ev.records===null?'検証不能・件数未確定':ev.records+'件'],['収録済みカード',ev.cards===null?'検証不能・件数未確定':ev.cards+'枚'],['モデルに反映したイベント',ev.attachedRecords+'件'],['公開元',ev.sourceUrl||'不明']])+
 section('source-status-suitability','脚質適性データ',catalogMessage,[['利用中の判定',catalogLabels.size+'件'],['取得方式','起動時に照合・取得。手動読み込みは全スキル一覧から']])+ 
 '<p class="help">この画面は現在のブラウザが利用するデータの状態です。更新ボタンではありません。通常ヒントとスキル辞書は通信障害時に検証済みキャッシュを再利用します。脚質適性データの取得に失敗した場合は未判定として扱います。</p>';
 titleModal('データの収録・取得状況','現在のブラウザの利用データ',body);
}
function matchingGoalSkills(){
 const q=String(ui.goalSkillQuery||'').normalize('NFKC').toLocaleLowerCase().trim();
 return data.skills.filter(skill=>!q||
  (skill.name+' '+skill.id).normalize('NFKC').toLocaleLowerCase().includes(q));
}
function goalSkillOptions(skills){
 return skills.map(skill=>'<option value="'+esc(skill.id)+'">'+esc(skill.name)+'</option>').join('');
}
function refreshGoalSkillSearch(){
 const select=document.getElementById('new-goal-skill');
 if(!select)return;
 const previous=select.value,filtered=matchingGoalSkills();
 select.innerHTML=goalSkillOptions(filtered);
 if(filtered.some(skill=>skill.id===previous))select.value=previous;
 select.disabled=filtered.length===0;
 const add=document.querySelector('[data-action="add-goal"]');
 if(add)add.disabled=filtered.length===0;
 const count=document.getElementById('goal-skill-count');
 if(count)count.textContent=filtered.length+'件';
}
function goalsModal(){const g=goalSet(),matches=matchingGoalSkills(),all=goalSkillOptions(matches);const body=`<p class="help">目標セットはデッキとは独立して保存されます。サポカを入れ替えるとカバー判定が更新されます。</p><div class="select-row"><label for="goals-modal-select">編集中のセット：</label><select id="goals-modal-select" class="field grow" aria-label="編集する目標セット">${state.goalSets.map(x=>`<option value="${esc(x.id)}" ${x.id===state.currentGoalSet?'selected':''}>${esc(x.name)}</option>`).join('')}</select></div><div class="select-row"><label>セット名：</label><input class="field" id="goal-set-name" value="${esc(g.name)}"><button class="btn tiny" data-action="rename-goal-set">名称を保存</button></div><div class="select-row"><button class="btn tiny" data-action="duplicate-goal-set" ${state.goalSets.length>=window.UmaSettings.MAX_GOAL_SETS?'disabled':''}>現在のセットを複製</button><button class="btn tiny" data-action="new-goal-set" ${state.goalSets.length>=window.UmaSettings.MAX_GOAL_SETS?'disabled':''}>空のセットを作成</button>${state.goalSets.length>1?'<button class="btn tiny danger" data-action="delete-goal-set">現在のセットを削除</button>':''}</div><hr class="sep">${g.goals.map((x,i)=>`<div class="goal-edit"><span class="goal-name">${esc(data.skillById[x.skillId].name)}</span><select class="field" data-goal-scope="${i}">${Object.entries(scopeLabel).filter(([k])=>['main','inherit','either','both'].includes(k)).map(([k,n])=>`<option value="${k}" ${k===x.scope?'selected':''}>${n}</option>`).join('')}</select><button class="btn tiny" data-action="delete-goal" data-index="${i}">削除</button></div>`).join('')||'<p class="help">登録済みの目標はありません。</p>'}<div class="goal-skill-search"><label for="new-goal-skill-search">追加するスキルを検索</label><input class="field" id="new-goal-skill-search" type="search" placeholder="スキル名・ID…" value="${esc(ui.goalSkillQuery)}"><span id="goal-skill-count" class="tiny-note" aria-live="polite">${matches.length}件</span></div><div class="select-row"><select id="new-goal-skill" class="field grow" aria-label="追加するスキル" ${matches.length?'':'disabled'}>${all}</select><select id="new-goal-scope" class="field" aria-label="目標の対象デッキ">${Object.entries(scopeLabel).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select><button class="btn primary" data-action="add-goal" ${matches.length?'':'disabled'}>目標を追加</button></div>`;
 titleModal('目標スキルセットを編集',g.name,body);}
function importPreviewModal(){
 const v=ui.importCandidate,proposal=ui.importPreview;
 if(!v){titleModal('JSON読込','ファイルなし','<p class="help">ファイルを選び直してください。</p>');return;}
 const incoming=v.decks.main.length+v.decks.inherit.length,existing=state.decks.main.length+state.decks.inherit.length;
 const help='<p class="help">「統合」は今の編成選択・目標セット選択・画面表示を保ち、読込デッキと目標セットを別IDで追加します。所持状態の衝突は現在の記録を優先し、まだ未登録のカードだけ補完します。「置き換え」は今の設定をすべて取り替えます。</p>';
 const summary=`<div class="info-item"><strong>読み込むファイル（検証済み）</strong><div class="sub">デッキ ${incoming}件（本育成 ${v.decks.main.length} / 継承育成 ${v.decks.inherit.length}）、目標セット ${v.goalSets.length}件、所持記録 ${Object.keys(v.ownedCards).length}件</div></div><div class="info-item"><strong>現在の設定</strong><div class="sub">デッキ ${existing}件、目標セット ${state.goalSets.length}件、所持記録 ${Object.keys(state.ownedCards).length}件</div></div>`;
 const explanation=proposal?.error?`<p class="help bad" role="alert">統合不可：${esc(proposal.error)}</p>`:`<p class="help">統合するとデッキ ${proposal.report.decksAdded}件、目標セット ${proposal.report.goalSetsAdded}件、所持記録 ${proposal.report.ownershipAdded}件を追加。現在の記録を優先する衝突：${proposal.report.ownershipConflictsKept}件。</p>`;
 const foot=`<button class="btn" data-action="import-cancel">キャンセル</button><button class="btn" data-action="import-merge" ${proposal?.error?'disabled':''}>現在の設定に統合</button><button class="btn danger" data-action="import-replace">全設定を置き換え</button>`;
 titleModal('JSON読込：方法を選択','決定するまで保存内容は変わりません',summary+help+explanation,foot);
}
function renderModal(preserveScroll,skipPage=false){const fitDisclosure=document.querySelector?.('.modal details[data-disclosure="card-fit"]');if(fitDisclosure)ui.disclosures['card-fit']=fitDisclosure.open;let scroll=preserveScroll?document.querySelector('.modal-body')?.scrollTop||0:0;captureEventFolds();if(!ui.modal){document.getElementById('modal-layer').innerHTML='';document.getElementById('app-shell')?.removeAttribute?.('inert');document.body?.classList?.remove('dialog-open');if(!skipPage)renderPage();return}switch(surface().kind){case 'catalog':titleModal('全スキル一覧',data.skills.length+'件 / スキル詳細を閲覧',catalogPanel());break;case 'pick':pickerModal();break;case 'card-library':cardLibraryModal();break;case 'card-detail':cardDetailModal();break;case 'edit':editCardModal();break;case 'deck-events':deckEventsModal();break;case 'skill':skillDetailModal();break;case 'assign':assignModal();break;case 'replace-preview':replacementModal();break;case 'slot-transfer':slotTransferModal();break;case 'goals':goalsModal();break;case 'source-health':sourceHealthModal();break;case 'deck-manager':deckManagerModal();break;case 'owned-manager':ownedManagerModal();break;case 'import-preview':importPreviewModal();break;}const body=document.querySelector('.modal-body');if(body)body.scrollTop=scroll;updateFilterCounts();}
function refreshEventSelectionUI(changed){
 // The deck and goals remain mounted; avoid throwing away the entire page
 // for a radio-button edit. Rebuild the dependent summary and current modal.
 const r=results(),stats=document.querySelector('.stats'),goals=document.querySelector('.goals');
 if(stats)stats.outerHTML=statsHTML(r);
 if(goals)goals.outerHTML=goalHTML(r);
 refreshTable();
 if(!ui.modal&&ui.page.kind!=='deck-events')return;
 const {deck,index,event}=changed.dataset,value=changed.value,kind=changed.hasAttribute('data-event-choice')?
  'data-event-choice':'data-event-outcome';
 renderModal(true);
 const next=Array.from(document.querySelectorAll('input['+kind+']')).find(input=>
  input.dataset.deck===deck&&input.dataset.index===index&&
  input.dataset.event===event&&input.value===value);
 const focusTarget=next||document.querySelector('.modal-head [data-action="close"]')||document.getElementById('event-status-filter');
 if(typeof focusTarget?.focus==='function')focusTarget.focus({preventScroll:true});
}
function changeSelection(el){
 const k=el.dataset.deck,i=Number(el.dataset.index),eid=el.dataset.event,sl=activeDeck(k).slots[i];
 if(!sl?.cardId)return;
 const next=core.clearDependentState(data.cardById[sl.cardId],sl.choices,sl.outcomes||{},eid);
 if(el.value)next.choices[eid]=el.value;else delete next.choices[eid];
 sl.choices=next.choices;sl.outcomes=next.outcomes;
 store();refreshEventSelectionUI(el);
}
function changeOutcome(el){
 const k=el.dataset.deck,i=Number(el.dataset.index),eid=el.dataset.event,sl=activeDeck(k).slots[i];
 if(!sl?.cardId)return;
 const next=core.clearDependentState(data.cardById[sl.cardId],sl.choices,sl.outcomes||{},eid);
 if(el.value)next.outcomes[eid]=el.value;
 sl.choices=next.choices;sl.outcomes=next.outcomes;
 store();refreshEventSelectionUI(el);
}
function slotHasEventChoices(slot){
 return !!slot&&(Object.keys(slot.choices||{}).length>0||
  Object.keys(slot.outcomes||{}).length>0);
}
function confirmCardReplacement(slot,newCardId){
 if(!slot?.cardId||slot.cardId===newCardId||!slotHasEventChoices(slot))return true;
 return confirm('この枠のカードを変更すると、設定済みのイベント選択が消えます。変更しますか？');
}
function handleAction(el){const a=el.dataset.action,k=el.dataset.deck,i=Number(el.dataset.index);switch(a){
 case 'undo':case 'redo':applyHistory(a);break;
 case 'navigate':navigate(el.dataset.page);break;
 case 'theme':theme=el.dataset.value==='light'?'light':'dark';applyTheme();try{localStorage.setItem(THEME_KEY,theme);}catch(e){alert('表示テーマを保存できませんでした。');}renderPage();break;
 case 'catalog-toggle':navigate('skills');break;
 case 'catalog-reset':{const showLabels=ui.catalog.showLabels;ui.catalog=catalogDefaults();ui.catalog.showLabels=showLabels;renderModal();break;}
 case 'catalog-prev':ui.catalog.page=Math.max(0,ui.catalog.page-1);refreshCatalog();break;
 case 'catalog-next':ui.catalog.page++;refreshCatalog();break;
case 'owned-manage':navigate('owned');break;
 case 'owned-status':window.UmaSettings.setOwnedCard(state,data,el.dataset.id,el.dataset.status,state.ownedCards[el.dataset.id]?.stage??0);store();refreshOwnedGrid();break;
 case 'owned-bulk':{const ids=filteredOwned().map(c=>c.id);const label={owned:'所持',unowned:'未所持',unregistered:'未登録'}[el.dataset.status];if(ids.length&&confirm('検索条件に一致する'+ids.length+'枚すべてを「'+label+'」に変更しますか？')){window.UmaSettings.setOwnedBulk(state,data,ids,el.dataset.status);store();refreshOwnedGrid();}break;}
 case 'picker-filters-reset':ui.pickerSearch='';ui.pickerSkillQuery='';ui.pickerRarity='all';ui.pickerType='all';ui.pickerRoute='all';ui.pickerOnlyOwned=false;ui.pickerFitContext={};ui.pickerFitOnly=false;if(ui.pickerSort==='fit-count-desc')ui.pickerSort='id-desc';ui.pickerPage=0;renderModal();break;
 case 'owned-filters-reset':ui.ownedQuery='';ui.ownedSkillQuery='';ui.ownedRoute='all';ui.ownedRarity='all';ui.ownedType='all';ui.ownedFilter='all';ui.ownedPage=0;renderModal();break;
 case 'skill-filters-reset':ui.search='';ui.onlyGoals=false;ui.onlyDuplicate=false;ui.hideCommon=false;ui.skillTier='all';ui.skillRoute='all';ui.skillCoverage='all';ui.skillScope='all';ui.skillAptitude='all';ui.comparisonDeck='main';ui.skillSort='name';render();break;
 case 'picker-prev':ui.pickerPage=Math.max(0,ui.pickerPage-1);pickerRefresh();break;
 case 'picker-next':ui.pickerPage++;pickerRefresh();break;
 case 'owned-prev':ui.ownedPage=Math.max(0,ui.ownedPage-1);refreshOwnedGrid();break;
 case 'owned-next':ui.ownedPage++;refreshOwnedGrid();break;
 case 'close-overlay':
case 'close-bottom':
case 'close':dismissModal();break;
case 'card-library':navigate('cards');break;
case 'card-detail':{const id=el.dataset.id;if(!data.cardById[id])break;openModal({kind:'card-detail',cardId:id,stage:4},el);break;}
case 'modal-back':dismissModal();break;
case 'pick':initDeckPicker(k);openModal({kind:'pick',deckKey:k,index:i},el);break;
case 'edit-card':initDeckPicker(k);openModal({kind:'edit',deckKey:k,index:i},el);break;
case 'deck-events':navigate('events/'+k);break;
 case 'events-expand-all':for(const element of document.querySelectorAll('[data-event-card-fold],[data-event-item-fold]'))element.open=true;captureEventFolds();break;
 case 'events-collapse-all':for(const element of document.querySelectorAll('[data-event-card-fold],[data-event-item-fold]'))element.open=false;captureEventFolds();break;
 case 'deck-event-slot-reset':{const d=activeDeck(k),slot=d.slots[i],count=Object.keys(slot?.choices||{}).length+Object.keys(slot?.outcomes||{}).length;if(count&&confirm(scopeLabel[k]+'のスロット'+(i+1)+'のイベント選択'+count+'件を解除しますか？')){window.UmaDeckEvents.clearSlot(d,i);store();render();}break;}
 case 'deck-events-reset':{const d=activeDeck(k),count=d.slots.reduce((n,sl)=>n+Object.keys(sl.choices||{}).length+Object.keys(sl.outcomes||{}).length,0);if(count&&confirm(scopeLabel[k]+'の「'+d.name+'」にあるイベント選択'+count+'件をすべて解除しますか？他の保存デッキには影響しません。')){window.UmaDeckEvents.clearDeck(d);store();render();}break;}
 case 'deck-manage':openModal({kind:'deck-manager',deckKey:k},el);break;
 case 'deck-new':
 case 'deck-copy':try{window.UmaSettings.addDeck(state,k,a==='deck-copy');saveRender();}catch(e){alert(e.message)}break;
 case 'deck-rename':try{window.UmaSettings.renameDeck(state,k,document.getElementById('deck-name').value);saveRender();}catch(e){alert(e.message)}break;
 case 'deck-delete':if(state.decks[k].length>1&&confirm('「'+activeDeck(k).name+'」を削除しますか？このデッキのスロットとイベント設定も消えます。')){window.UmaSettings.deleteDeck(state,k);saveRender();}break;
case 'set-card':previewReplacement(ui.modal.deckKey,ui.modal.index,el.dataset.id,el);break;
 case 'remove-card':{const sl=activeDeck(k).slots[i];
 if(slotHasEventChoices(sl)&&!confirm('このカードを外すと、設定済みのイベント選択が消えます。外しますか？'))break;
 activeDeck(k).slots[i]=blank();ui.modal=null;saveRender();break;}
case 'view':state.view=el.dataset.value;saveRender();break;
case 'density':state.density=el.dataset.value;saveRender();break;
case 'skill':openModal({kind:'skill',id:el.dataset.id},el);break;
case 'assign':openModal({kind:'assign',cardId:el.dataset.id},el);break;
case 'assign-slot':previewReplacement(k,i,ui.modal.cardId,el);break;
 case 'confirm-replacement':{const {deckKey,index,cardId}=ui.modal;activeDeck(deckKey).slots[index]={cardId,stage:4,choices:{},outcomes:{}};ui.modal=null;saveRender();break;}
 case 'slot-transfer':openModal({kind:'slot-transfer',deckKey:k,index:i},el);break;
 case 'transfer-slot':
 case 'copy-slot':{const source={deck:ui.modal.deckKey,index:ui.modal.index},target={deck:k,index:i};if(a==='copy-slot'&&activeDeck(k).slots[i].cardId&&!confirm('配置先のカードとイベント設定を置き換えますか？'))break;
 if(workspace.transferSlot({main:activeDeck('main'),inherit:activeDeck('inherit')},source,target,a==='copy-slot')){ui.modal=null;saveRender();}break;}
 case 'quick-replace':initDeckPicker(k);openModal({kind:'pick',deckKey:k,index:i},el);break;
 case 'filter-toggle':{const key=el.dataset.key;if(!['pickerRarity','pickerType','ownedRarity','ownedType'].includes(key))break;ui[key]=workspace.toggleChoice(ui[key],el.dataset.value);refreshFilterSurface(key.startsWith('picker')?'picker':'owned',el);break;}
 case 'filter-chip':clearChip(el);break;
 case 'picker-view':ui.pickerView=el.dataset.value==='table'?'table':'cards';renderModal(true);break;
 case 'picker-column-sort':ui.pickerSort=ui.pickerSort===el.dataset.value&&el.dataset.value==='name-asc'?'name-desc':el.dataset.value;ui.pickerPage=0;renderModal(true);break;
 case 'goals':openModal({kind:'goals'},el);break;case 'source-health':openModal({kind:'source-health'},el);break;
case 'rename-goal-set':try{window.UmaSettings.renameGoalSet(state,document.getElementById('goal-set-name').value);store();render();}catch(e){alert(e.message)}break;
case 'duplicate-goal-set':try{window.UmaSettings.addGoalSet(state,true);store();render();}catch(e){alert(e.message)}break;
case 'new-goal-set':try{window.UmaSettings.addGoalSet(state);store();render();}catch(e){alert(e.message)}break;
case 'delete-goal-set':if(state.goalSets.length>1&&confirm('目標セット「'+goalSet().name+'」を削除しますか？')){window.UmaSettings.deleteGoalSet(state);store();render();}break;
case 'delete-goal':goalSet().goals.splice(i,1);store();render();break;
case 'add-goal':{const skillId=document.getElementById('new-goal-skill').value,scope=document.getElementById('new-goal-scope').value;if(!data.skillById[skillId])break;const exists=goalSet().goals.find(x=>x.skillId===skillId);if(exists)exists.scope=scope;else goalSet().goals.push({skillId,scope});store();render();break;}
case 'export':{const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'});const href=URL.createObjectURL(blob);const link=document.createElement('a');link.href=href;link.download='uma-support-lab-poc-settings.json';link.click();setTimeout(()=>URL.revokeObjectURL(href),1000);break;}
case 'import':document.getElementById('import-file').click();break;
case 'import-cancel':ui.importCandidate=null;ui.importPreview=null;ui.modal=null;renderModal();break;
case 'import-replace':if(ui.importCandidate&&confirm('現在の編成・所持・目標などの全設定を置き換えますか？')){state=ui.importCandidate;settingsLoadError=null;ui.importCandidate=null;ui.importPreview=null;ui.modal=null;saveRender();}break;
case 'import-merge':if(ui.importCandidate){try{const result=window.UmaSettings.merge(state,ui.importCandidate,data);state=result.settings;settingsLoadError=null;ui.importCandidate=null;ui.importPreview=null;ui.modal=null;saveRender();}catch(e){ui.importPreview={error:e.message};renderModal();}}break;
case 'reset':if(confirm('すべての設定を初期状態に戻しますか？')){state=DEFAULT();settingsLoadError=null;ui.modal=null;saveRender();}break;
}}
// D-088: a single visible dialog, with a linked history of parent dialog states.
function openModal(next,trigger){
 const root=document.querySelector('.modal');
 if(ui.modal){
  const actions=Array.from(root?.querySelectorAll('[data-action]')||[]);
  const returnFocus=actions.indexOf(trigger);
  const returnDetails=Array.from(root?.querySelectorAll('details')||[]).map(d=>d.open);
  next.returnTo={...ui.modal,scrollTop:root?.querySelector('.modal-body')?.scrollTop||0,returnFocus,returnDetails};
  if(ui.modal.kind==='skill')next.returnTo.reverseFilters={onlyOwned:ui.reverseOnlyOwned,route:ui.reverseRoute};
 }
 ui.modal=next;renderModal();
}
function dismissModal(){
 if(!ui.modal)return;
 if(ui.modal.kind==='import-preview'){ui.importCandidate=null;ui.importPreview=null;}
 const parent=ui.modal.returnTo||null;
 ui.modal=parent;
 if(!parent){
  if(ui.page.kind==='card-library')activatePickerContext('library');
  renderModal();restoreModalFocus();return;
 }
 if(parent.reverseFilters){ui.reverseOnlyOwned=parent.reverseFilters.onlyOwned;ui.reverseRoute=parent.reverseFilters.route;}
 renderModal();
 const root=document.querySelector('.modal');
 Array.from(root?.querySelectorAll('details')||[]).forEach((d,i)=>{if(parent.returnDetails?.[i]!==undefined)d.open=parent.returnDetails[i];});
 const target=Array.from(root?.querySelectorAll('[data-action]')||[])[parent.returnFocus];
 target?.focus?.({preventScroll:true});
 const body=root?.querySelector('.modal-body');if(body)body.scrollTop=parent.scrollTop||0;
}
function restoreModalFocus(){
 const opener=ui.modalOpener;
 const target=opener?.isConnected?opener:Array.from(document.querySelectorAll?.('[data-action]')||[]).find(el=>el.dataset.action===opener?.dataset?.action&&el.dataset.deck===opener?.dataset?.deck&&el.dataset.index===opener?.dataset?.index&&el.dataset.id===opener?.dataset?.id);
 ui.modalOpener=null;
 if(target?.isConnected&&typeof target.focus==='function')target.focus({preventScroll:true});
}
document.addEventListener('click',e=>{
 if(e.target.closest('.skip-link')){e.preventDefault();document.getElementById('content')?.focus();return;}
 const el=e.target.closest('[data-action]');if(!el)return;
 if(el.dataset.action==='close-overlay'&&!e.target.classList.contains('overlay'))return;
 const before=!!ui.modal;
  if(['filter-toggle','filter-chip','picker-filters-reset','owned-filters-reset','picker-view','picker-column-sort','picker-next','picker-prev'].includes(el.dataset.action))el.focus?.({preventScroll:true});
 if(!before&&!['undo','redo'].includes(el.dataset.action))ui.modalOpener=el;
 handleAction(el);
 if(before&&!ui.modal)restoreModalFocus();
});
let draggedSlot=null;
 document.addEventListener('dragstart',e=>{const el=e.target.closest?.('.slot[draggable="true"]');if(!el||ui.modal)return;draggedSlot={deck:el.dataset.deck,index:Number(el.dataset.index)};e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain','uma-slot');});
 document.addEventListener('dragover',e=>{if(draggedSlot&&e.target.closest?.('[data-drop-deck]')){e.preventDefault();e.dataTransfer.dropEffect='move';}});
 document.addEventListener('drop',e=>{const el=e.target.closest?.('[data-drop-deck]');if(!el||!draggedSlot)return;e.preventDefault();const from=draggedSlot;draggedSlot=null;if(workspace.transferSlot({main:activeDeck('main'),inherit:activeDeck('inherit')},from,{deck:el.dataset.dropDeck,index:Number(el.dataset.dropIndex)}))saveRender();});
 document.addEventListener('dragend',()=>{draggedSlot=null;});
 document.addEventListener('toggle',e=>{const id=e.target.dataset?.disclosure;if(id)ui.disclosures[id]=e.target.open;},true);
window.addEventListener?.('popstate',()=>navigate(window.location.hash,false));
window.addEventListener?.('hashchange',()=>{if(workspace.pageFromHash(window.location.hash).route!==ui.page.route)navigate(window.location.hash,false);});
document.addEventListener('change',()=>updateFilterCounts());
document.addEventListener('input',e=>{if(e.target.id==='catalog-query'){ui.catalog.query=e.target.value;ui.catalog.page=0;refreshCatalog();return}if(e.target.id==='new-goal-skill-search'){ui.goalSkillQuery=e.target.value;refreshGoalSkillSearch();return}if(e.target.id==='skill-search'){ui.search=e.target.value;refreshTable()}if(e.target.id==='picker-search'){ui.pickerSearch=e.target.value;ui.pickerPage=0;pickerRefresh();}if(e.target.id==='picker-skill-search'){ui.pickerSkillQuery=e.target.value;ui.pickerPage=0;pickerRefresh();}if(e.target.id==='owned-search'){ui.ownedQuery=e.target.value;ui.ownedPage=0;refreshOwnedGrid();}if(e.target.id==='owned-skill-search'){ui.ownedSkillQuery=e.target.value;ui.ownedPage=0;refreshOwnedGrid();}});
document.addEventListener('change',e=>{const el=e.target;if(el.id==='catalog-label-file'){const f=el.files?.[0];el.value='';importCatalogLabels(f);return}if(el.id==='catalog-show-labels'){ui.catalog.showLabels=el.checked;refreshCatalog();return}if(el.dataset.catalogAxis){if(el.value)ui.catalog.context[el.dataset.catalogAxis]=Number(el.value);else delete ui.catalog.context[el.dataset.catalogAxis];if(!ui.catalog.context.running_style&&['otherTargeted','scopePending'].includes(ui.catalog.suitability))ui.catalog.suitability='all';const select=document.getElementById('catalog-suitability');if(select)select.innerHTML=catalogSuitOptions(ui.catalog);ui.catalog.page=0;refreshCatalog();return}if(['catalog-tier','catalog-scope','catalog-suitability'].includes(el.id)){ui.catalog[el.id.slice(8)]=el.value;if(el.id==='catalog-scope'){const select=document.getElementById('catalog-suitability'),disabled=catalogSuitDisabled(ui.catalog);if(disabled)ui.catalog.suitability='all';if(select){select.disabled=disabled;select.value=ui.catalog.suitability;}}ui.catalog.page=0;refreshCatalog();return}if(el.hasAttribute('data-event-choice')){changeSelection(el);return}if(el.hasAttribute('data-event-outcome')){changeOutcome(el);return}if(el.hasAttribute('data-owned-stage')){window.UmaSettings.setOwnedCard(state,data,el.dataset.ownedStage,'owned',Number(el.value));store();return}if(el.dataset.deckTrainingAxis){const k=el.dataset.deck,ctx=window.UmaSettings.deckTrainingContext(activeDeck(k));if(el.value)ctx[el.dataset.deckTrainingAxis]=Number(el.value);else delete ctx[el.dataset.deckTrainingAxis];window.UmaSettings.setDeckTrainingContext(state,k,ctx);store();const summary=document.querySelector('[data-training-summary="'+k+'"]');if(summary)summary.textContent=trainingSummary(activeDeck(k));refreshTable();return}if(el.dataset.pickerFitAxis){if(el.value)ui.pickerFitContext[el.dataset.pickerFitAxis]=Number(el.value);else delete ui.pickerFitContext[el.dataset.pickerFitAxis];const only=document.getElementById('picker-fit-only');if(only){only.disabled=!ui.pickerFitContext.running_style;if(only.disabled){only.checked=false;ui.pickerFitOnly=false;}}if(!ui.pickerFitContext.running_style&&ui.pickerSort==='fit-count-desc')ui.pickerSort='id-desc';ui.pickerPage=0;if(['edit','card-detail'].includes(surface()?.kind)||el.dataset.pickerFitAxis==='running_style')renderModal(true);else pickerRefresh();return}if(el.id==='picker-fit-only'){ui.pickerFitOnly=el.checked;ui.pickerPage=0;pickerRefresh();return}if(el.id==='picker-sort'){ui.pickerSort=el.value;ui.pickerPage=0;pickerRefresh();return}if(el.id==='owned-sort'){ui.ownedSort=el.value;ui.ownedPage=0;refreshOwnedGrid();return}if(el.id==='picker-only-owned'){ui.pickerOnlyOwned=el.checked;ui.pickerPage=0;pickerRefresh();return}if(['picker-rarity','picker-type','picker-route'].includes(el.id)){ui[{'picker-rarity':'pickerRarity','picker-type':'pickerType','picker-route':'pickerRoute'}[el.id]]=el.value;ui.pickerPage=0;pickerRefresh();return}if(['owned-rarity','owned-type','owned-filter','owned-route'].includes(el.id)){ui[{ 'owned-rarity':'ownedRarity','owned-type':'ownedType','owned-filter':'ownedFilter','owned-route':'ownedRoute'}[el.id]]=el.value;ui.ownedPage=0;refreshOwnedGrid();return}if(el.id==='only-goals'){ui.onlyGoals=el.checked;refreshTable();return}if(el.id==='only-duplicate'){ui.onlyDuplicate=el.checked;refreshTable();return}if(el.id==='hide-common'){ui.hideCommon=el.checked;refreshTable();return}if(['comparison-deck','skill-scope','skill-aptitude'].includes(el.id)){ui[{'comparison-deck':'comparisonDeck','skill-scope':'skillScope','skill-aptitude':'skillAptitude'}[el.id]]=el.value;refreshTable();return}if(['skill-tier','skill-route','skill-coverage','skill-sort'].includes(el.id)){ui[{'skill-tier':'skillTier','skill-route':'skillRoute','skill-coverage':'skillCoverage','skill-sort':'skillSort'}[el.id]]=el.value;refreshTable();return}if(el.id==='event-status-filter'){ui.eventFilter=el.value;renderModal(true);return}if(el.id==='reverse-only-owned'){ui.reverseOnlyOwned=el.checked;renderModal(true);return}if(el.id==='reverse-route'){ui.reverseRoute=el.value;renderModal(true);return}if(el.id==='goals-modal-select'){if(state.goalSets.some(g=>g.id===el.value)){state.currentGoalSet=el.value;store();render();}return}if(el.id==='goal-set'){state.currentGoalSet=el.value;saveRender();return}if(el.id==='deck-select-main'||el.id==='deck-select-inherit'){const key=el.id==='deck-select-main'?'main':'inherit';window.UmaSettings.selectDeck(state,key,el.value);ui.modal=null;saveRender();return}if(el.id==='library-stage'){if(surface()?.kind==='card-detail'){ui.modal.stage=Number(el.value);renderModal(true);}return}if(el.hasAttribute('data-stage')||el.hasAttribute('data-quick-stage')){activeDeck(el.dataset.deck).slots[Number(el.dataset.index)].stage=Number(el.value);store();render();return}if(el.hasAttribute('data-goal-scope')){goalSet().goals[Number(el.dataset.goalScope)].scope=el.value;store();render();return}if(el.id==='import-file'){
 const f=el.files?.[0];if(!f)return;el.value='';f.text().then(t=>{let obj;try{obj=JSON.parse(t)}catch(e){alert('JSONを読み取れませんでした。');return}let parsed;try{parsed=window.UmaSettings.parse(obj,data)}catch(e){alert('設定JSONの構造を読み取れませんでした。'+String(e.message||e));return}ui.importCandidate=parsed;try{ui.importPreview={report:window.UmaSettings.merge(state,parsed,data).report}}catch(e){ui.importPreview={error:e.message}}ui.modal={kind:'import-preview'};renderModal();}).catch(()=>alert('ファイルの読み込みに失敗しました。'));
 }});
document.addEventListener('keydown',e=>{
 const key=String(e.key||'').toLowerCase();
 if((e.ctrlKey||e.metaKey)&&!e.altKey&&!e.isComposing&&e.keyCode!==229&&
    (key==='z'||key==='y')&&!e.target?.closest?.('input,textarea,[contenteditable]:not([contenteditable="false"])')&&historyAvailable()){
  e.preventDefault();applyHistory(key==='y'||e.shiftKey?'redo':'undo');return;
 }
 if(!ui.modal)return;
 if(e.key==='Escape'){
  if(e.isComposing||e.keyCode===229)return;
  e.preventDefault();e.stopPropagation();dismissModal();return;
 }
 
 if(e.key!=='Tab')return;
 const modal=document.querySelector('.modal');if(!modal)return;
 const focusable=Array.from(modal.querySelectorAll(
  'a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex]:not([tabindex="-1"])'
 )).filter(el=>typeof el.focus==='function'&&el.getClientRects().length>0);
 if(!focusable.length){e.preventDefault();return;}
 const first=focusable[0],last=focusable[focusable.length-1],active=document.activeElement;
 if(e.shiftKey&&(active===first||!modal.contains(active))){
  e.preventDefault();last.focus({preventScroll:true});
 }else if(!e.shiftKey&&(active===last||!modal.contains(active))){
  e.preventDefault();first.focus({preventScroll:true});
 }
},true);
render();
void autoCatalogLabels();
})();
