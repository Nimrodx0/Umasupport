'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'../..');
const index=fs.readFileSync(path.join(root,'index.html'),'utf8');
const live=fs.readFileSync(path.join(root,'poc/live.html'),'utf8');
const script=/<script id="normalize-launch-url">([\s\S]*?)<\/script>/.exec(live)?.[1];
test('public entry and fallback link remain version independent',()=>{
 assert.match(index,/content="0; url=\.\/poc\/live\.html"/);
 assert.match(index,/<a href="\.\/poc\/live\.html">/);
 assert.match(live,/<link rel="canonical" href="\.\/live\.html">/);
});
test('legacy launch removes only version parameter without navigation or state loss',()=>{
 assert.ok(script);
 const state={sentinel:1};
 const base='https://nimrodx0.github.io/Umasupport/poc/live.html';
 for(const [suffix,expected] of [['?v=old','/Umasupport/poc/live.html'],['?eventPreview=results&v=old#skills','/Umasupport/poc/live.html?eventPreview=results#skills'],['?v=old&v=older&eventPreview=local#events','/Umasupport/poc/live.html?eventPreview=local#events'],['?eventPreview=facts#skills',null],['#deck',null],['',null]]){
  const calls=[];
  vm.runInNewContext(script,{URL,window:{location:{href:base+suffix},history:{state,replaceState(...args){calls.push(args);}}}});
  assert.deepEqual(calls,expected===null?[]:[[state,'',expected]]);
 }
});
test('all local runtime scripts and styles keep the same release identifier',()=>{
 const release=/data-release="([^"]+)"/.exec(live)?.[1];
 assert.ok(release);
 const assets=[...live.matchAll(/\.\/src\/[\w.-]+\.(?:js|css)(?:\?v=([\w-]+))?/g)];
 assert.ok(assets.length>=29);
 assert.ok(assets.every(a=>a[1]===release));
});
