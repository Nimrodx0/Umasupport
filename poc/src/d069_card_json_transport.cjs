'use strict';
// D072: bounded observation of new unattempted cards only.
// No redirect following, credentials, retries or raw disk output.
// URL discovery may use the explicitly advertised same-origin sitemap; never guess a slug.
const {LISTING,canonicalSupportUrl,resolveListedPages}=require('./official_gametora_new_card_locator.cjs');
const {extractBuildId,cardJsonUrl,inspectCardJson,EventsNotListed}=require('./official_gametora_card_json.cjs');
const fail=s=>{throw Error('D069 JSON transport: '+s);};
class TransportFailure extends Error{
 constructor(code,notBefore=null){super('D069 JSON transport: '+code);this.code=code;this.notBefore=notBefore;}
}
function failureCode(e){
 return e instanceof TransportFailure&&['network-transient','source-refused','rate-limited'].includes(e.code)?e.code:'unclassified';
}
// Only fixed stage names and numeric HTTP status are retained. Never expose
// exception text, URL, response content, build ID or identifying titles.
const stages=new Set(['robots','listing-fetch','listing-parse','card-locator','bootstrap-fetch','bootstrap-parse','card-json-fetch','card-json-parse','packet-conversion','response-contract','unknown']);
const details=new WeakMap();
function annotate(e,stage,scope='source',httpStatus=null){
 if(!(e instanceof Error))e=new Error('Observation failed');
 if(!details.has(e))details.set(e,{stage,scope,httpStatus});
 return e;
}
function diagnostic(e){
 const d=details.get(e);
 return d?{...d}:{stage:'unknown',scope:'source',httpStatus:null};
}
function validDiagnostic(d){
 return !!d&&Object.keys(d).sort().join(',')==='httpStatus,scope,stage'&&stages.has(d.stage)&&
 ['source','card'].includes(d.scope)&&(d.httpStatus===null||Number.isInteger(d.httpStatus)&&d.httpStatus>=100&&d.httpStatus<=599)&&
 (d.scope!=='card'||d.stage==='card-json-parse');
}
function phase(stage,fn,scope='source'){
 try{return fn();}catch(e){
  // Unexpected program exceptions are not evidence of a card-local schema issue.
  const local=scope==='card'&&e instanceof Error&&e.message.startsWith('GameTora card JSON: ');
  throw annotate(e,stage,local?'card':'source');
 }
}
function retryAfter(e){return e instanceof TransportFailure?e.notBefore:null;}
function parseRetryAfter(value,now=Date.now()){
 if(typeof value!=='string'||!value.trim())return null;
 const n=/^\d+$/.test(value.trim())?now+Number(value.trim())*1000:Date.parse(value);
 return Number.isFinite(n)&&n>=now&&n<=8640000000000000?n:null;
}
const ORIGIN='https://gametora.com',ROBOTS=ORIGIN+'/robots.txt';
const ID=/^[1-9]\d{4}$/;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
// RFC 9309 matching: product-specific groups, otherwise wildcard; longest
// matching rule wins, equal specificity prefers Allow. Unknown lines ignored.
const PRODUCT='Umasupport-readonly-card-json-probe';
function normalizePath(s){
 return s.replace(/%[0-9a-f]{2}|[^\x00-\x7f]/giu,m=>{
  if(m[0]==='%'){const c=String.fromCharCode(parseInt(m.slice(1),16));return /[A-Za-z0-9._~-]/.test(c)?c:m.toUpperCase();}
  return encodeURIComponent(m);
 });
}
function checkRobots(text,path){
 if(typeof text!=='string'||text.length>100000||!/^\/[^?#]*$/.test(path))fail('robots shape');
 const groups=[];let group=null;
 for(const raw of text.replace(/^\uFEFF/,'').split(/\r?\n/)){
  const m=/^([a-zA-Z-]+):\s*(.*)$/.exec(raw.replace(/#.*/,'').trim());if(!m)continue;
  const key=m[1].toLowerCase(),value=m[2].trim();
  if(key==='user-agent'){
   if(!/^(?:\*|[A-Za-z_-]+)$/.test(value))continue;
   if(!group||group.rules.length){group={agents:[],rules:[]};groups.push(group);}
   group.agents.push(value.toLowerCase());
  }else if(group&&['allow','disallow'].includes(key)){
   // Empty rules delimit groups but never match.
   group.rules.push({allow:key==='allow',value});
  }
 }
 const exact=groups.filter(g=>g.agents.includes(PRODUCT.toLowerCase()));
 const rules=(exact.length?exact:groups.filter(g=>g.agents.includes('*'))).flatMap(g=>g.rules);
 let best=null;
 for(const rule of rules){
  if(!rule.value.startsWith('/'))continue;
  const normalized=normalizePath(rule.value),end=normalized.endsWith('$'),pattern=end?normalized.slice(0,-1):normalized;
  const re=new RegExp('^'+pattern.split('*').map(x=>x.replace(/[.*+?^$\{\}()|[\]\\]/g,'\\$&')).join('.*')+(end?'$':''));
  const score=Buffer.byteLength(normalized.replace(/%[0-9A-F]{2}/g,'x'));
  if(re.test(normalizePath(path))&&(!best||score>best.score||score===best.score&&rule.allow))best={score,allow:rule.allow};
 }
 if(best&&!best.allow)throw new TransportFailure('source-refused');
}
function listingCoverage(html,knownIds){
 if(typeof html!=='string'||!Array.isArray(knownIds)||knownIds.length<100)fail('listing baseline');
 // Only actual anchor start tags, not URLs found in script JSON. Require
 // substantial overlap with known catalog cards; no arbitrary slug guess.
 const clean=html.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi,'').replace(/<!--[\s\S]*?-->/g,'');
 const links=[...clean.matchAll(/<a\b[^>]*\bhref\s*=\s*(["'])([^"']+)\1[^>]*>/gi)].map(x=>x[2]);
 if(links.length>10000)fail('listing cap');
 return coverageFromLinks(links,knownIds);
}
function coverageFromLinks(links,knownIds){
 if(!Array.isArray(links)||links.length>10000||!Array.isArray(knownIds)||knownIds.length<100)fail('listing baseline');
 const known=new Set(knownIds),seen=new Set();
 for(const x of links){const p=canonicalSupportUrl(x);if(p&&known.has(p.cardId))seen.add(p.cardId);}
 return {links,complete:seen.size>=100&&seen.size>=Math.floor(known.size*0.8)};
}
// Public sitemap metadata only. Fixed observed root URL, at most two
// explicitly listed same-origin numbered child maps; no recursive crawling,
// arbitrary external links, guessed child names, card visits or raw storage.
const SITEMAP=ORIGIN+'/sitemap.xml';
const CHILD_SITEMAP=/^https:\/\/gametora\.com\/sitemap-[0-9]{1,3}\.xml$/;
function sitemapAdvertised(robots){
 return typeof robots==='string'&&robots.split(/\r?\n/).some(line=>
  /^\s*Sitemap\s*:\s*https:\/\/gametora\.com\/sitemap\.xml\s*$/i.test(line.replace(/#.*/,'')));
}
function sitemapLocations(xml){
 if(typeof xml!=='string'||Buffer.byteLength(xml)>5000000||/<!DOCTYPE|<!ENTITY/i.test(xml))fail('sitemap size or declaration');
 const clean=xml.replace(/<!--[\s\S]*?-->/g,'').replace(/^\uFEFF/,'');
 const root=/^\s*(?:<\?xml\s+[^?]*\?>\s*)?<(urlset|sitemapindex)(?:\s[^>]*)?>([\s\S]*?)<\/\1>\s*$/.exec(clean);
 if(!root)fail('sitemap root');
 const tag=root[1]==='urlset'?'url':'sitemap';
 const entry=new RegExp('<'+tag+'(?:\\s[^>]*)?>([\\s\\S]*?)<\\/'+tag+'>','g');
 const locations=[];let end=0;
 for(const hit of root[2].matchAll(entry)){
  if(root[2].slice(end,hit.index).trim())fail('sitemap entry structure');
  end=hit.index+hit[0].length;
  const locs=[...hit[1].matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)];
  if(locs.length!==1||locations.length>=50000)fail('sitemap location shape or cap');
  const loc=locs[0][1].trim();
  if(!loc||loc.length>2048)fail('sitemap location size');
  locations.push(loc);
 }
 if(root[2].slice(end).trim()||!locations.length)fail('sitemap entries');
 return {kind:root[1],locations};
}
async function discoverSitemapCoverage({robots,read,knownIds}){
 if(!sitemapAdvertised(robots)||typeof read!=='function')fail('sitemap not advertised');
 const get=async url=>{
  const xml=await read(url,'xml',5000000,'listing-fetch');
  return phase('listing-parse',()=>sitemapLocations(xml));
 };
 const root=await get(SITEMAP);
 let locations=root.locations;
 if(root.kind==='sitemapindex'){
  if(locations.length>2||new Set(locations).size!==locations.length||
     locations.some(x=>!CHILD_SITEMAP.test(x)))phase('listing-parse',()=>fail('sitemap index scope'));
  const children=[];
  for(const url of locations){
   const child=await get(url);
   if(child.kind!=='urlset')phase('listing-parse',()=>fail('nested sitemap index'));
   children.push(...child.locations);
  }
  locations=children;
 }
 const links=[];
 for(const href of locations){
  if(!href.startsWith(ORIGIN+'/ja/umamusume/supports/'))continue;
  const page=canonicalSupportUrl(href);
  if(page&&(href===page.url||href===page.url+'/'))links.push(page.url);
 }
 return phase('listing-parse',()=>coverageFromLinks([...new Set(links)],knownIds));
}

function listingLinks(html,knownIds){
 const {links,complete}=listingCoverage(html,knownIds);
 if(!complete)fail('listing incomplete or client-rendered');
 return links;
}
// Positive canonical links are sufficient for discovery; a partial list is
// never evidence of absence. Individually reviewed direct URLs are a bounded
// repair path, not guessed slugs or a replacement for the card identity gate.
function reviewedUrls(config){
 if(config?.schemaVersion!==1||!Array.isArray(config.cards)||config.cards.length>1000)fail('reviewed URL config');
 const m=new Map();
 for(const x of config.cards){
  const p=canonicalSupportUrl(x?.url);
  if(!x||Object.keys(x).sort().join(',')!=='cardId,evidence,url'||!p||p.url!==x.url||p.cardId!==x.cardId||m.has(x.cardId)||
    typeof x.evidence!=='string'||!/^https:\/\/github\.com\/Nimrodx0\/Umasupport\/issues\/[1-9]\d*$/.test(x.evidence))fail('reviewed URL entry');
  m.set(x.cardId,x.url);
 }
 return m;
}
function createObserver({fetchImpl=fetch,sleep=wait,knownIds,manualAuthorized=false,automaticAuthorized=false,reviewedUrlConfig=require('../config/d069-reviewed-card-urls.v1.json')}={}){
 if((manualAuthorized!==true&&automaticAuthorized!==true)||typeof fetchImpl!=='function'||typeof sleep!=='function')fail('manual or automatic scope required');
 const reviewed=reviewedUrls(reviewedUrlConfig);
 let session=null,lastRequest=false;
 return async ids=>{
  if(!Array.isArray(ids)||ids.length>2||new Set(ids).size!==ids.length||ids.some(id=>typeof id!=='string'||!ID.test(id)))fail('target scope');
  if(!ids.length)return [];
  let robots=automaticAuthorized?session?.robots??null:null,requests=0,sitemapRequests=0;
  async function read(url,type,cap,stage){
   let status=null;
   try{
   const u=new URL(url);
   const sitemapRequest=stage==='listing-fetch'&&(url===SITEMAP||CHILD_SITEMAP.test(url));
   if(u.origin!==ORIGIN||u.search||u.hash||u.username||u.password||++requests>8||
      (sitemapRequest?++sitemapRequests>3:requests-sitemapRequests>5))fail('request scope');
   if(url!==ROBOTS)checkRobots(robots,u.pathname);
   if(url!==ROBOTS||automaticAuthorized&&lastRequest)await sleep(6000);
   lastRequest=true;
   let r;
   try{r=await fetchImpl(url,{method:'GET',redirect:'manual',credentials:'omit',signal:AbortSignal.timeout(20000),headers:{'User-Agent':PRODUCT+'/0.1'}});}
   catch(e){if(e instanceof TypeError||e?.name==='TimeoutError')throw new TransportFailure('network-transient');throw e;}
   status=r.status;
   if(r.status===429)throw new TransportFailure('rate-limited',parseRetryAfter(r.headers.get('retry-after')));
   if([401,403,451].includes(r.status))throw new TransportFailure('source-refused');
   if(r.status>=500&&r.status<=599)throw new TransportFailure('network-transient',parseRetryAfter(r.headers.get('retry-after')));
   const contentType=String(r.headers.get('content-type')).toLowerCase();
   const typeMatches=type==='xml'?/^(?:application|text)\/xml(?:;|$)/.test(contentType):contentType.includes(type);
   if(r.status!==200||r.url!==url||!typeMatches)fail('HTTP or content failure');
   if(!r.body?.getReader)fail('response body');
   const rd=r.body.getReader(),chunks=[];let n=0;
   try{while(true){const {done,value}=await rd.read();if(done)break;n+=value.length;if(n>cap)fail('response cap');chunks.push(Buffer.from(value));}}
   catch(e){if(e instanceof TypeError||['TimeoutError','AbortError'].includes(e?.name))throw new TransportFailure('network-transient');throw e;}
   finally{await rd.cancel().catch(()=>{});}
   return Buffer.concat(chunks).toString('utf8');
   }catch(e){throw annotate(e,stage,'source',Number.isInteger(status)&&status>=100&&status<=599?status:null);}
  }
  if(robots===null)robots=await read(ROBOTS,'text/plain',100000,'robots');
  if(automaticAuthorized&&!session)session={robots,coverage:null,sitemapCoverage:null,buildId:null};
  const unresolved=ids.filter(id=>!reviewed.has(id));
  let coverage=automaticAuthorized?session.coverage:null;
  if(unresolved.length&&!coverage){
   const html=await read(LISTING,'text/html',3000000,'listing-fetch');
   coverage=phase('listing-parse',()=>listingCoverage(html,knownIds));
   if(automaticAuthorized)session.coverage=coverage;
  }
  let discovered=phase('card-locator',()=>resolveListedPages({targetCardIds:unresolved,hrefs:coverage?.links??[]}));
  // Only on missing targets, not on a failed/refused HTTP request. Incomplete
  // static HTML is common; the site's advertised sitemap can provide exact
  // positive URL evidence and is shared across batches in this execution.
  let sitemapCoverage=automaticAuthorized?session.sitemapCoverage:null;
  if(discovered.some(p=>p.status!=='listed')&&sitemapAdvertised(robots)){
   if(!sitemapCoverage){
    sitemapCoverage=await discoverSitemapCoverage({robots,read,knownIds});
    if(automaticAuthorized)session.sitemapCoverage=sitemapCoverage;
   }
   const links=[...new Set([...(coverage?.links??[]),...sitemapCoverage.links])];
   discovered=phase('card-locator',()=>resolveListedPages({targetCardIds:unresolved,hrefs:links}));
  }
  // A partial listing or sitemap cannot establish URL absence. Even a
  // complete index's missing URL is not evidence of zero in-game events.
  if(discovered.some(p=>p.status!=='listed')&&!coverage?.complete&&!sitemapCoverage?.complete)phase('listing-parse',()=>fail('listing incomplete or client-rendered'));
  const pages=ids.map(id=>reviewed.has(id)?{cardId:id,status:'listed',url:reviewed.get(id)}:discovered.find(p=>p.cardId===id));
  let buildId=automaticAuthorized?session.buildId:null;
  const result=[];
  for(const p of pages){
   if(p.status!=='listed'){result.push({cardId:p.cardId,status:'not-listed'});continue;}
   if(buildId===null){
    const html=await read(p.url,'text/html',512000,'bootstrap-fetch');
    buildId=phase('bootstrap-parse',()=>extractBuildId({html,cardId:p.cardId,sourceUrl:p.url}));
   }
   if(automaticAuthorized)session.buildId=buildId;
   const jsonUrl=phase('card-locator',()=>cardJsonUrl({cardId:p.cardId,sourceUrl:p.url,buildId}));
   const body=await read(jsonUrl,'application/json',512000,'card-json-fetch');
   // Validate immediately before even considering the next card.
   // A successful, scoped HTTP read with a card-specific invalid JSON is
   // isolated. Shared listing/bootstrap, HTTP and access failures stop.
   try{phase('card-json-parse',()=>inspectCardJson({body,cardId:p.cardId,sourceUrl:p.url,buildId}),'card');}
   catch(e){if(!(e instanceof EventsNotListed))throw e;
    result.push({cardId:p.cardId,status:'not-listed',absenceReason:'events-not-listed'});continue;}
   result.push({cardId:p.cardId,status:'json',sourceUrl:p.url,buildId,body});
  }
  return result;
 };
}
module.exports={checkRobots,listingLinks,listingCoverage,sitemapAdvertised,sitemapLocations,discoverSitemapCoverage,reviewedUrls,createObserver,failureCode,retryAfter,parseRetryAfter,annotate,diagnostic,validDiagnostic};
