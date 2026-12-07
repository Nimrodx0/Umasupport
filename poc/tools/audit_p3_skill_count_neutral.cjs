'use strict';
// Research-only exact cohort gate: preserve original predicates; do not publish source data.
const a=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const PIN='4c036527bbe6b5aad34d7f12110a06094c9071514e37fdfc68ae195403333be5';
const rows=[
 ['201601','activate_count_start',3,null],['201602','activate_count_start',3,null],
 ['201611','activate_count_middle',3,null],['201612','activate_count_middle',3,null],
 ['201621','activate_count_end_after',3,null],['202601','activate_count_all',13,3],
 ['202602','activate_count_all',13,3],['210131','activate_count_later_half',2,null]
];
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const parse=b=>JSON.parse(b.toString('utf8').replace(/^\uFEFF/,''));
const sig=r=>JSON.stringify(r.invokes.map(i=>({conditions:i.conditions,preConditions:i.preConditions??[]})));
function exact(r,type,value,distance){
 a(r&&r.invokes.length===1);const i=r.invokes[0];a.equal((i.preConditions??[]).length,0);a.equal(i.conditions.length,1);
 const expected=[{type,operator:'>=',value}];if(distance!==null)expected.push({type:'distance_type',operator:'==',value:distance});
 const key=p=>JSON.stringify([p.type,p.operator,p.value]);a.deepEqual(i.conditions[0].map(key).sort(),expected.map(key).sort());
}
function audit(raw,live,oldText){
 a.equal(sha(raw),PIN);const fixed=parse(raw),current=parse(live);
 const map=rs=>{const m=new Map(rs.map(r=>[r.id,r]));a.equal(m.size,rs.length);return m;};
 const fm=map(fixed),cm=map(current);
 const old=oldText.trim().split('\n').flatMap(line=>line.split(' ').at(-1).split(','));
 a.equal(old.length,404);a.equal(new Set(old).size,404);
 return rows.map(([id,type,value,distance])=>{
  a(!old.includes(id));const f=fm.get(id),c=cm.get(id);exact(f,type,value,distance);exact(c,type,value,distance);
  a.equal(f.name,c.name);a.equal(sig(f),sig(c));
  const scope=[1,2,3,4].flatMap(()=>[1,2,3,4].flatMap(d=>[1,2].map(()=>distance===null||distance===d?'f':'0'))).join('');
  a.equal(scope.length,32);return {sourceNumericId:id,state:'general',scope,reason:'practical-style-neutral-skill-activation-count'};
 });
}
if(require.main===module){const [fixed,live,old]=process.argv.slice(2);a(fixed&&live&&old,'usage: node audit_p3_skill_count_neutral.cjs FIXED LIVE OLD_PUBLIC');const result=audit(fs.readFileSync(fixed),fs.readFileSync(live),fs.readFileSync(old,'utf8'));a.equal(result.length,8);console.log(JSON.stringify({researchOnly:true,rows:result,existingPublic:404,proposedPublic:412}));}
module.exports={audit,exact};
