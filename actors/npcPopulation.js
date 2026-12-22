// Wspólne dla gry i kreatora. Wymaga faceGenerator i npcProfiles.
const npcPopulation=(()=>{
 const F=faceGenerator;
 const roles={ekspedientka:'Ekspedientka',droniarz:'Droniarz',wedkarz:'Sprzedawca wędkarski',kazach_01:'Sąsiad z Kazachstanu',walk:'Przechodzień'};
 const defaults={
  ekspedientka:{age:42,sex:0,top:0,bottom:2,shoes:2,skin:1,hair:3,style:4,beard:0,glasses:1,mouth:0,brows:1,accent:6},
  droniarz:{age:37,sex:1,top:0,bottom:1,shoes:0,skin:1,hair:1,style:6,beard:3,glasses:0,mouth:4,accent:7,fabric:6},
  wedkarz:{age:67,sex:1,top:2,bottom:0,skin:2,hair:6,style:0,beard:1,glasses:2,marks:3,accent:8},
  kazach_01:{age:34,sex:1,top:1,bottom:0,skin:1,hair:0,style:1,beard:0,glasses:0,mouth:0,marks:0,accent:1,fabric:2,shoes:0}
 };
 function fixed(data){
  const list=new Map(Object.entries(data.fixed));
  for(const [role,traits] of Object.entries(defaults)){
   if([...list.values()].some(f=>f.role===role))continue;
   let id=role;
   while(list.has(id))id+='_';
   list.set(id,{...F.generate(role),...traits,role})
  }
  return list
 }
 function local(seed){
  const f=F.generate(seed);
  let state=2166136261;
  for(const ch of 'osiedle/'+seed)state=Math.imul(state^ch.charCodeAt(0),16777619);
  const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const sex=rand()<.51?0:1,skin=rand(),ageGroup=rand();
  const [start,end]=ageGroup<.15?[18,25]:ageGroup<.45?[26,40]:ageGroup<.8?[41,60]:[61,85];
  const age=start+Math.floor(rand()*(end-start+1));
  f.sex=sex;f.skin=skin<.45?0:skin<.85?1:2;f.age=age;f.role='walk';
  if(!sex)f.beard=0;
  if(sex&&f.bottom===2)f.bottom=0;
  if(!sex&&f.style===6)f.style=2;
  if(sex&&rand()<Math.max(0,(age-32)/150))f.style=6;
  if(rand()<Math.max(0,(age-38)/43))f.hair=rand()<.7?5:6;
  else if(f.hair>4)f.hair=2;
  if(rand()<Math.max(0,(age-44)/39))f.marks=3;
  else if(f.marks===3)f.marks=0;
  if(rand()<(age>60?.54:.17))f.glasses=1+Math.floor(rand()*2);
  else f.glasses=0;
  if(!sex&&rand()<.3)f.bottom=2;
  return f
 }
 function pool(seed){return Array.from({length:256},(_,i)=>local(seed+'/'+i))}
 const validId=id=>id.length>0&&id.length<=64&&id===id.trim()&&id!=='__proto__';
 function restore(data){
  if(![1,2,3].includes(data.version)||typeof data.poolSeed!=='string'||data.poolSeed.length>64||
     !data.fixed||typeof data.fixed!=='object'||Array.isArray(data.fixed))throw Error('Nieprawidłowa kolekcja');
  const unique=new Set();
  for(const [id,f] of Object.entries(data.fixed)){
   if(!validId(id)||!f||typeof f!=='object'||Array.isArray(f))throw Error('Nieprawidłowy NPC');
   if(data.version===1){
    const outfit=F.generate(id);
    for(const k of F.clothing)if(k!=='accent')f[k]=outfit[k];
    f.cap=f.accent;
    f.sex=defaults[id]?.sex??(f.beard?1:outfit.sex)
   }
   if(data.version<3){
    f.role=Object.hasOwn(roles,id)?id:'walk';
    f.age=defaults[id]?.age??38
   }
   if(!Number.isInteger(f.age)||f.age<18||f.age>85||typeof f.role!=='string'||
     !Object.hasOwn(roles,f.role)||(f.role!=='walk'&&unique.has(f.role)))throw Error('Nieprawidłowy wiek lub rola');
   unique.add(f.role);
   if(Object.entries(F.options).some(([k,v])=>!Number.isInteger(f[k])||f[k]<0||f[k]>=v.length-1))
    throw Error('Nieprawidłowy wygląd')
  }
  return fixed(data)
 }
 const saved=fixed(npcProfiles),random=pool(npcProfiles.poolSeed);
 const assigned=new Set();
 function assign(p){
  const role=({cashier:'ekspedientka',dronePilot:'droniarz',fishingSeller:'wedkarz',neighbour:'kazach_01'})[p.job];
  const entry=[...saved].find(([id,f])=>!assigned.has(id)&&
   (role?f.role===role:p.job==='walk'&&f.role==='walk'));
  if(entry)assigned.add(entry[0]);
  const f={...(entry?entry[1]:random[p.id%256])};
  if(['medic','service','police'].includes(p.job)){
   f.style=0;f.bottom=0;f.top=2
  }
  p.profileId=entry?entry[0]:'pool/'+p.id;
  p.appearance=f;
  p.skin=rgb(f,'skin');p.hair=f.style===6?null:rgb(f,'hair');
  p.pace=f.age>=61?.82:f.age>=41?.96:1;
 }
 function rgb(f,key){return parseInt(F.options[key][1+f[key]].slice(1),16)}
 return {roles,fixed,local,pool,assign,restore,validId}
})();
