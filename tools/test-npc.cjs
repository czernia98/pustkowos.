// Test danych, siatek i przekształceń bez przeglądarki i bez kontekstu GL.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const env=vm.createContext({worldH:()=>0});
const scripts=[...read('index.html').matchAll(/<script src="([^"?]+)/g)].map(m=>m[1]);
const sources=['systems/daylight.js','render/faceGenerator.js','data/npcProfiles.js','actors/npcPopulation.js','render/npcRenderer.js'];
assert.deepEqual(scripts.filter(f=>sources.includes(f)),sources);
assert.ok(scripts.indexOf('actors/npcPopulation.js')<scripts.indexOf('actors/people.js'));
for(const f of sources)vm.runInContext(read(f),env,{filename:f});
const {npcPopulation:P,npcRenderer:R,faceGenerator:F}=vm.runInContext('({npcPopulation,npcRenderer,faceGenerator})',env);
const pool=P.pool('pustkow-01');
assert.equal(pool.length,256);
assert.deepEqual(pool,P.pool('pustkow-01'));
assert.notDeepEqual(pool,P.pool('pustkow-02'));
for(const f of pool){
 assert.ok(f.skin>=0&&f.skin<=2&&f.age>=18&&f.age<=85);
 for(const [k,v] of Object.entries(F.options))assert.ok(Number.isInteger(f[k])&&f[k]>=0&&f[k]<v.length-1,k);
}
for(const version of [1,2,3]){
 const old={...F.generate('test'),age:53,role:'ekspedientka'};
 if(version===1)for(const k of [...F.clothing,'cap','sex'])if(k!=='accent')delete old[k];
 if(version<3){delete old.role;delete old.age}
 const fixed=P.restore({version,poolSeed:'x',fixed:{ekspedientka:old}});
 assert.equal(fixed.size,4);
 assert.equal(fixed.get('ekspedientka').role,'ekspedientka');
 assert.equal(fixed.get('ekspedientka').age,version===3?53:42);
 assert.equal(fixed.get('ekspedientka').hair,F.generate('test').hair);
 for(const f of fixed.values())assert.ok(F.model(f,true).every(p=>/^#[a-f0-9]{6}$/i.test(p.c)))
}
const duplicate={...pool[0],role:'kazach_01'};
assert.throws(()=>P.restore({version:3,poolSeed:'x',fixed:{a:duplicate,b:duplicate}}));
const pop=['walk','neighbour','dronePilot','cashier','fishingSeller','medic','police','driver']
 .map((job,id)=>{
  const p={job,id,officer:job==='police',medic:job==='medic'};
  P.assign(p);return p
 });
assert.equal(pop[1].appearance.role,'kazach_01');
assert.equal(pop[2].appearance.role,'droniarz');
assert.equal(pop[3].appearance.role,'ekspedientka');
assert.equal(pop[4].appearance.role,'wedkarz');
assert.equal(pop.filter(p=>p.appearance.role==='kazach_01').length,1);
for(let style=0;style<8;style++)pop.push({id:pop.length,appearance:{...pool[style],style,bottom:style%4,beard:style%4}});
const {vertices,indices,models}=R.prepare(pop);
assert.ok(vertices.every(Number.isFinite));
assert.ok(indices.every(i=>i<vertices.length/14));
let cursor=0;
for(const m of models){
 assert.ok(m.levels[0].count>m.levels[1].count&&m.levels[1].count>m.levels[2].count);
 for(const {count,offset} of m.levels){
  assert.equal(offset,cursor*4);assert.equal(count%3,0);cursor+=count
 }
}
assert.equal(cursor,indices.length);
for(const p of pop)for(const [distance,level] of [[3,0],[12,1],[35,2],[90,2]]){
 const m=models[p.id],sit=level===1,hip=sit?.61:.93;
 const limb=R.pose(p,[distance,1.5,0],([f,h,r])=>[r,h,-f],hip,.04,.086,hip+.72);
 if(limb)for(const j of [-1,1])limb(j,[.04,hip+.4,j*.16],[0,hip+.11,j*.22],[.15,hip-.07,j*.22],
  [sit?.44:.06,.51,j*.13],[sit?.39:0,.105,j*.115]);
 assert.equal(m.range,m.levels[level]);
 assert.ok(m.bones.every(Number.isFinite));
 for(let k=m.range.offset/4;k<m.range.offset/4+m.range.count;k++){
  const bone=vertices[indices[k]*14+12];
  assert.equal(m.bones[bone*16+15],1)
 }
}
console.log('OK: 256 profili, migracje v1–3, stałe role, 8 fryzur, 3 poziomy siatek i animowane stawy.');
