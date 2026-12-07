'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const {checkRobots,listingLinks,createObserver}=require('../src/d069_card_json_transport.cjs');
const base='https://gametora.com',list=base+'/ja/umamusume/supports',url=id=>list+'/'+id+'-example';
const known=Array.from({length:120},(_,i)=>String(10000+i));
const listing=known.concat(['39999','39998']).map(id=>'<a href="'+url(id)+'">x</a>').join('');
const boot=id=>'<script id="__NEXT_DATA__">'+JSON.stringify({page:'/ja/umamusume/supports/[id]',buildId:'example',props:{pageProps:{sourceData:{support_id:Number(id)}}}})+'</script>';
const json=id=>JSON.stringify({pageProps:{sourceData:{support_id:Number(id)},eventData:{ja:JSON.stringify({random:[{i:1,n:'架空',c:[{o:'',r:[{t:'pt',v:'+5'}]}]}]})}}});
const jsonUrl=id=>base+'/_next/data/example/ja/umamusume/supports/'+id+'-example.json';
function fixture(overrides={},reviewedUrlConfig={schemaVersion:1,cards:[]},options={}){
 const calls=[],delays=[];
 const rows={[base+'/robots.txt']:['text/plain','User-agent: *\nDisallow:'],[list]:['text/html',listing],[url('39999')]:['text/html',boot('39999')],[jsonUrl('39999')]:['application/json',json('39999')],[jsonUrl('39998')]:['application/json',json('39998')],...overrides};
 const observe=createObserver({manualAuthorized:true,knownIds:known,reviewedUrlConfig,...options,sleep:async ms=>delays.push(ms),fetchImpl:async(u,opt)=>{
  calls.push(u);a.equal(opt.redirect,'manual');a.equal(opt.credentials,'omit');a.equal(opt.method,'GET');
  const [type,body,status=200,actual=u]=rows[u]||['text/plain','bad',404];
  const r=new Response(body,{status,headers:{'content-type':type}});Object.defineProperty(r,'url',{value:actual});return r;
 }});
 return {observe,calls,delays};
}
test('bounded sequential reads use listing, one bootstrap, two JSONs and no guessed URL',async()=>{
 const f=fixture(),r=await f.observe(['39999','39998']);
 a.deepEqual(f.calls,[base+'/robots.txt',list,url('39999'),jsonUrl('39999'),jsonUrl('39998')]);
 a.deepEqual(f.delays,[6000,6000,6000,6000]);a.equal(r.length,2);a.ok(r.every(x=>x.status==='json'));
});
test('no targets means no site access; missing link remains not-listed',async()=>{
 const f=fixture();a.deepEqual(await f.observe([]),[]);a.deepEqual(f.calls,[]);
 const r=await f.observe(['39997']);a.deepEqual(r,[{cardId:'39997',status:'not-listed'}]);a.equal(f.calls.length,2);
});
test('fail closed on partial listing, robots wildcard, redirects, refusal and wrong card',async()=>{
 a.throws(()=>createObserver({knownIds:known}),/manual/);
 a.throws(()=>listingLinks('<script>'+listing+'</script>',known),/incomplete/);
 a.throws(()=>checkRobots('User-agent: *\nDisallow: /_next/*/supports/','/_next/data/x/supports/'),e=>require('../src/d069_card_json_transport.cjs').failureCode(e)==='source-refused');
 const tests=[
  {[list]:['text/html','<a href="'+url('39998')+'">x</a>']},
  {[base+'/robots.txt']:['text/plain','User-agent: *\nDisallow: /_next/']},
  {[jsonUrl('39999')]:['application/json','{}',429]},
  {[jsonUrl('39999')]:['application/json','{}',302]},
  {[jsonUrl('39999')]:['application/json',json('39998')]},
 ];
 for(const x of tests){const f=fixture(x);await a.rejects(f.observe(['39999','39998']));a.ok(!f.calls.includes(jsonUrl('39998')));}
});

test('transport records refusal separately from a network error without message leakage',async()=>{
 const {failureCode}=require('../src/d069_card_json_transport.cjs');
 const f=fixture({[jsonUrl('39999')]:['application/json','{}',429]});
 await a.rejects(f.observe(['39999']),e=>failureCode(e)==='rate-limited');
 const o=createObserver({manualAuthorized:true,knownIds:known,sleep:async()=>{},fetchImpl:async()=>{throw new TypeError('private network detail');}});
 await a.rejects(o(['39999']),e=>failureCode(e)==='network-transient'&&!e.message.includes('private'));
 a.equal(failureCode(Error('unclassified')),'unclassified');
});

test('robots only applies matching product group, longest rule and Allow tie',()=>{
 a.doesNotThrow(()=>checkRobots('User-agent: otherbot\nDisallow: /\nUser-agent: *\nDisallow: /private','/public'));
 a.doesNotThrow(()=>checkRobots('User-agent: *\nDisallow: /\nAllow: /public','/public/file'));
 a.doesNotThrow(()=>checkRobots('User-agent: *\nDisallow: /\nUser-agent: Umasupport-readonly-card-json-probe\nAllow: /','/public'));
 a.throws(()=>checkRobots('User-agent: *\nAllow: /\nUser-agent: Umasupport-readonly-card-json-probe\nDisallow: /public','/public'));
 a.doesNotThrow(()=>checkRobots('User-agent: *\nDisallow: /public\nAllow: /public','/public'));
 a.throws(()=>checkRobots('User-agent: *\nDisallow: /%7Euser','/~user'));
});

test('diagnostics isolate only validated card JSON parse and never expose response text',async()=>{
 const {diagnostic,failureCode}=require('../src/d069_card_json_transport.cjs');
 const bad=fixture({[jsonUrl('39999')]:['application/json','private-source-text']});
 await a.rejects(bad.observe(['39999']),e=>{
  a.deepEqual(diagnostic(e),{stage:'card-json-parse',scope:'card',httpStatus:null});
  a.equal(failureCode(e),'unclassified');a.doesNotMatch(JSON.stringify(diagnostic(e)),/private-source/);return true;
 });
 const refused=fixture({[jsonUrl('39999')]:['application/json','private',403]});
 await a.rejects(refused.observe(['39999']),e=>{
  a.deepEqual(diagnostic(e),{stage:'card-json-fetch',scope:'source',httpStatus:403});
  a.equal(failureCode(e),'source-refused');return true;
 });
 const listingFailure=fixture({[list]:['text/html','<html>private</html>']});
 await a.rejects(listingFailure.observe(['39999']),e=>{
  a.deepEqual(diagnostic(e),{stage:'listing-parse',scope:'source',httpStatus:null});return true;
 });
});

test('unexpected card parser exception cannot authorize card-local continuation',()=>{
 const {annotate,validDiagnostic,diagnostic}=require('../src/d069_card_json_transport.cjs');
 a.equal(validDiagnostic(diagnostic(annotate(Error('unexpected'),'packet-conversion','card'))),false);
});

test('positive link in partial static list is usable but missing link is not absence',async()=>{
 const f=fixture({[list]:['text/html','<a href="'+url('39999')+'">x</a>']});
 a.equal((await f.observe(['39999']))[0].status,'json');
 await a.rejects(f.observe(['39997']),e=>require('../src/d069_card_json_transport.cjs').diagnostic(e).stage==='listing-parse');
});
test('reviewed exact URL bypasses listing only, not robots or card identity',async()=>{
 const config={schemaVersion:1,cards:[{cardId:'39999',url:url('39999'),evidence:'https://github.com/Nimrodx0/Umasupport/issues/625'}]};
 const f=fixture({},config);a.equal((await f.observe(['39999']))[0].status,'json');
 a.deepEqual(f.calls,[base+'/robots.txt',url('39999'),jsonUrl('39999')]);
 const refused=fixture({[base+'/robots.txt']:['text/plain','User-agent: *\nDisallow: /ja/umamusume/supports/39999']},config);
 await a.rejects(refused.observe(['39999']),e=>require('../src/d069_card_json_transport.cjs').failureCode(e)==='source-refused');
 const wrong=fixture({[jsonUrl('39999')]:['application/json',json('39998')]},config);await a.rejects(wrong.observe(['39999']));
 a.throws(()=>fixture({}, {...config,cards:[{...config.cards[0],cardId:'39998'}]}),/reviewed URL entry/);
});

test('identity-verified absence is pending, not a zero-event publication or malformed data',async()=>{
 const body=(id,eventData)=>JSON.stringify({pageProps:{sourceData:{support_id:Number(id)},eventData}});
 for(const value of [undefined,null,{}, {ja:null},{ja:''},{ja:'null'},{ja:'{}'},{ja:'{"random":[]}'}]){
  const f=fixture({[jsonUrl('39999')]:['application/json',body('39999',value)]});
  a.deepEqual(await f.observe(['39999','39998']),[{cardId:'39999',status:'not-listed',absenceReason:'events-not-listed'},{cardId:'39998',status:'json',sourceUrl:url('39998'),buildId:'example',body:json('39998')}]);
 }
 for(const value of [{ja:'broken'},{ja:'{"unknown":[]}'},{ja:'{"random":[{}]}'},{ja:[]}]){
  const f=fixture({[jsonUrl('39999')]:['application/json',body('39999',value)]});await a.rejects(f.observe(['39999']));
 }
 await a.rejects(fixture({[jsonUrl('39999')]:['application/json',body('39998',null)]}).observe(['39999']));
});

const sitemap=base+'/sitemap.xml',child=base+'/sitemap-0.xml';
const advertised='User-agent: *\nDisallow:\nSitemap: '+sitemap;
const xml=(kind,urls)=>'<?xml version="1.0" encoding="UTF-8"?><'+kind+' xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(u=>'<'+(kind==='urlset'?'url':'sitemap')+'><loc>'+u+'</loc></'+(kind==='urlset'?'url':'sitemap')+'>').join('')+'</'+kind+'>';
const sitemapFixture=(overrides={},options={})=>fixture({
 [base+'/robots.txt']:['text/plain',advertised],
 [list]:['text/html','<a href="'+url('39998')+'">latest</a>'],
 [sitemap]:['application/xml',xml('sitemapindex',[child])],
 [child]:['application/xml',xml('urlset',known.concat(['39999','39998']).map(url))],
 ...overrides
},{schemaVersion:1,cards:[]},options);
test('unregistered ID in a client-rendered listing is found by advertised sitemap, never slug guess',async()=>{
 const f=sitemapFixture(),res=await f.observe(['39999','39998']);
 a.equal(res.length,2);a.ok(res.every(x=>x.status==='json'));
 a.deepEqual(f.calls,[base+'/robots.txt',list,sitemap,child,url('39999'),jsonUrl('39999'),jsonUrl('39998')]);
 a.deepEqual(f.delays,Array(6).fill(6000));
});
test('advertised sitemap is fetched only when needed and cached for sequential automatic targets',async()=>{
 const f=sitemapFixture({}, {automaticAuthorized:true});
 a.deepEqual(await f.observe([]),[]);a.deepEqual(f.calls,[]);
 a.equal((await f.observe(['39999']))[0].status,'json');
 a.equal((await f.observe(['39998']))[0].status,'json');
 a.equal(f.calls.filter(x=>x===sitemap).length,1);a.equal(f.calls.filter(x=>x===child).length,1);
 const positive=fixture({[base+'/robots.txt']:['text/plain',advertised]});
 a.equal((await positive.observe(['39999']))[0].status,'json');
 a.ok(!positive.calls.includes(sitemap));
});
test('only sufficiently covered source index can classify missing URL, not an incomplete sitemap',async()=>{
 const f=sitemapFixture();a.deepEqual(await f.observe(['39997']),[{cardId:'39997',status:'not-listed'}]);
 a.deepEqual(f.calls,[base+'/robots.txt',list,sitemap,child]);
 const partial=sitemapFixture({[child]:['application/xml',xml('urlset',[url('39998')])]});
 await a.rejects(partial.observe(['39997']),/incomplete/);
 a.equal(partial.calls.length,4);
});
test('sitemap refusal, malformed XML, external child, unadvertised path and conflicting links fail closed',async()=>{
 const {failureCode}=require('../src/d069_card_json_transport.cjs');
 const blocked=sitemapFixture({[base+'/robots.txt']:['text/plain',advertised+'\nDisallow: /sitemap-0.xml']});
 await a.rejects(blocked.observe(['39999']),e=>failureCode(e)==='source-refused');a.ok(!blocked.calls.includes(child));
 const limited=sitemapFixture({[sitemap]:['application/xml','',429]});
 await a.rejects(limited.observe(['39999']),e=>failureCode(e)==='rate-limited');a.ok(!limited.calls.includes(child));
 for(const overrides of [
  {[sitemap]:['application/xml',xml('sitemapindex',['https://evil.invalid/sitemap-0.xml'])]},
  {[sitemap]:['application/xml',xml('sitemapindex',[child,base+'/sitemap-1.xml',base+'/sitemap-2.xml'])]},
  {[sitemap]:['application/xml','<!DOCTYPE urlset><urlset></urlset>']},
  {[child]:['application/xml',xml('sitemapindex',[child])]},
  {[child]:['application/xml',xml('urlset',[url('39999'),list+'/39999-conflicting'])]},
  {[child]:['text/html',xml('urlset',[url('39999')])]},
  {[child]:['application/xml',xml('urlset',[url('39999')]),302]},
  {[base+'/robots.txt']:['text/plain','User-agent: *\nDisallow:']}
 ]){const f=sitemapFixture(overrides);await a.rejects(f.observe(['39999']));a.ok(f.calls.every(u=>u.startsWith(base+'/')&&!u.includes('39999-')));}
});
test('direct urlset and sitemap positive URL work without complete index',async()=>{
 const f=sitemapFixture({[sitemap]:['application/xml',xml('urlset',[url('39999')])]});
 a.equal((await f.observe(['39999']))[0].status,'json');a.ok(!f.calls.includes(child));
});
