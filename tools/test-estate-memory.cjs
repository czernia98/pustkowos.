// Isolated domain tests. No browser, renderer, game loop or installed packages.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const source=read('data/memoryVoices.js');
const {lines,audio}=JSON.parse(source.slice(source.indexOf('=')+1).trim().slice(0,-1));
assert.deepEqual(lines,JSON.parse(read('tools/memoryLines.json')));
for(const k of Object.keys(lines)){
 assert.equal(audio[k].length,2);
 for(const clip of audio[k])assert.equal(Buffer.from(clip,'base64').toString('ascii',0,4),'RIFF')
}
function section(source,start,end){
 const from=source.indexOf(start),to=source.indexOf(end,from+1);
 assert.ok(from>=0&&to>from,'Brak fragmentu kodu od '+start+' do '+end);
 return source.slice(from,to)
}
const storage=new Map();
function game(job='walk'){
 const residents=[],clear={},spoken=[];
 function resident(x,z,dir,job){
   const id=residents.length;
   const p={id,profileId:'pool/'+id,x,z,dir,job,appearance:{},step:0,wait:0,hit:-99,route:[[x,z]],direction:1};
   residents.push(p);return p
 }
 const cashier=resident(0,0,0,'cashier');
 for(let i=0;i<8;i++)resident(i*30,0,0,i?'walk':job);
 if(job==='driver')Object.assign(residents[1],{driver:true,inCar:true,address:[1,0],route:null,direction:undefined});
 const env=vm.createContext({
   Math:Object.assign(Object.create(Math),{random:()=>0}),resident,residents,cashier,scale:1,
   x:0,z:0,yaw:0,voice:null,townTime:1,captionUntil:0,caption:{},health:100,fly:false,
   benchStories:{},drone:{},bike:{dir:0,x:0},checkout:{until:0},garages:[],
   churchGround:()=>0,elevation:()=>0,mapEditor:{},
   throwing:{release:-10},meal:null,fight:{},focused:()=>false,holdingBottle:()=>false,
   localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},
   window:{addEventListener(){},confirm:()=>true},document:{getElementById:()=>clear},
   clearPoint:()=>true,trafficSolid:()=>false,shopWorld:()=>[0,0],localMap:()=>[500,500],
   daylight:{day:0,hour:9,restore(day,hour){Object.assign(this,{day,hour})}},
   districtLife:{entrances:[[35,0],[46,0]],*path(a,b){return {length:1,at:()=>b}}},
   sound:{converse(){},memory(p,ids){for(const id of ids)assert.ok(lines[id],id);spoken.push(ids.join(' '))}},
   memoryVoices:{lines},solid:{hit:()=>false},shopFloor:()=>0,
   rescueDistance:(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),
 });
 const run=s=>vm.runInContext(s,env);
 run(section(read('render/renderer.js'),'function sceneCamera(','function init('));
 run('function draw(eye,y,p){draw.view=sceneCamera(eye,y,p)}');
 const police=read('actors/police.js'),gameplay=read('systems/gameplay.js'),people=read('actors/people.js');
 run(section(police,'function visibleFrom(','function reportCrime('));
 run(section(gameplay,'function facing(','function targetNPC('));
 run(section(people,'function nearWalker(','function updatePeople('));
 run(read('actors/talk.js').split('// Seated residents')[0]);
 for(const f of ['actors/neighbours.js','systems/estateMemory.js'])run(read(f));
 run('estateMemory.restore();neighbours.setup();estateMemory.setup()');
 return {env,run,m:run('estateMemory'),n:run('neighbours'),residents,clear,spoken}
}
function road(job,withWitness=false){
 const {env,run,m,residents,spoken}=game(job),p=residents[1];
 env.cashier.inCar=true;
 Object.assign(env,{reportCrime(){},clamp:(v,a,b)=>Math.max(a,Math.min(v,b)),shoutIndex:0});
 env.sound.protest=()=>{};
 if(withWitness)Object.assign(residents[2],{x:0,z:1});
 const people=read('actors/people.js'),bike=read('actors/bike.js');
 run(section(bike,'function bikeCameraYaw(','function ride('));
 run(section(people,'function updatePeople(','function drawPeople('));
 Object.assign(env.bike,{mounted:true,speed:5,z:0,angle:0,air:0,look:0});
 function step(z,seconds=.05){
   env.bike.z=env.z=z;env.townTime+=seconds;m.tick(.05)
 }
 return {env,run,m,residents,spoken,p,step}
}
function collision(job,withWitness=false){
 const scene=road(job,withWitness);
 scene.env.checkImpacts();
 assert.equal(scene.p.hit,scene.env.townTime);
 return scene
}
function parking(){
 const scene=road('driver'),{env,run,residents,p}=scene;
 const traffic=read('actors/traffic.js');
 run(section(traffic,'function carPoint(','function localCar('));
 run(section(traffic,'function outOfCar(','function moveCar('));
 const car={x:1.43,z:.38,dir:0,driver:p,local:residents[2],routes:{walk:[[0,0],[1,0],[2,0]]}};
 function takeRoute(){
   for(let i=0;i<100&&car.driver===p;i++)env.driverTick(car,.1);
   assert.equal(p.job,'walk');
   assert.equal(car.driver,residents[2])
 }
 return {...scene,car,takeRoute}
}
function pressT(env){
 const main=read('main.js');
 Object.assign(env,{keys:new Set(),opening:{},developerPanel:{},minimap:{},optionsPanelEl:{},pack:{}});
 env.sound.begin=env.sound.controls=()=>{};
 vm.runInContext(section(main,'onkeydown=e=>','onkeyup=e=>'),env);
 env.onkeydown({code:'KeyT'})
}
{
 const {env,m,p,car,takeRoute,residents}=parking(),source=residents[3];
 m.record('fight',source);
 assert.equal(m.share(source,p),false);
 env.outOfCar(car,false);
 takeRoute();
 assert.ok(m.share(source,p));
 assert.match(m.trace(),/NPC 3 → NPC 1/);
 const restored=parking();
 assert.doesNotMatch(restored.m.trace(),/NPC 3 → NPC 1/);
 restored.env.outOfCar(restored.car,false);
 assert.match(restored.m.trace(),/NPC 3 → NPC 1/);
 storage.clear()
}
{
 // Garaż ma osobny sterownik ruchu. Nie może nadpisać kroku uniku.
 const {env,run,car,p,step}=parking();
 env.outOfCar(car,false);
 env.checkImpacts();
 step(-13,2);step(6,5);
 const afterDodge=p.x;
 assert.notEqual(afterDodge,0);
 env.garageCar=Object.assign(car,{garage:{},stage:'enter'});
 run(section(read('actors/traffic.js'),'function updateGarages(','function garageSwing('));
 env.updateGarages(.1);
 assert.equal(p.x,afterDodge);
 storage.clear()
}
{
 const scene=parking();
 scene.env.outOfCar(scene.car,false);
 scene.env.checkImpacts();
 scene.step(-13,6);
 scene.takeRoute();
 const {env,car,p,step,spoken}=parking();
 step(6,1);
 assert.deepEqual(spoken,[]);
 env.outOfCar(car,false);
 step(6,1);
 assert.deepEqual(spoken,['bike1']);
 assert.notEqual(p.x,0);
 storage.clear()
}
for(const swap of [false,true]){
 const {env,m,p,step,car,takeRoute,spoken}=parking();
 env.checkImpacts();
 assert.equal(p.memory.events.length,0);
 env.outOfCar(car,false);
 env.checkImpacts();
 assert.equal(p.hit,env.townTime);
 step(-13,2);
 step(-13,4);
 if(swap)takeRoute();
 const before=p.x;
 step(6,1);
 assert.deepEqual(spoken,['bike1']);
 assert.notEqual(p.x,before);
 env.bike.mounted=false;env.x=before;
 step(2,2);
 assert.equal(m.hint(),'T · Przeproś za potrącenie');
 pressT(env);
 if(!swap){step(2,8);takeRoute()}
 const loaded=game('driver');
 const [event]=loaded.residents[1].memory.events;
 assert.ok(event.direct&&event.apology);
 assert.equal(loaded.residents[2].memory.events.length,0);
 storage.clear()
}
for(const swap of [false,true]){
 const {env,run,m,p,step,car,takeRoute,residents}=parking();
 const victim=residents[4],friend=residents[3];
 victim.x=6;
 m.record('bike',victim);
 assert.equal(p.memory.events.length,0);
 env.outOfCar(car,false);
 if(swap)takeRoute();
 env.solid.hit=x=>x>=2.9;
 m.record('bike',victim);
 assert.equal(p.memory.events.length,0);
 env.solid.hit=()=>false;
 env.x=env.bike.x=victim.x;
 env.checkImpacts();
 assert.equal(victim.hit,env.townTime);
 assert.equal(p.memory.events.length,1);
 assert.equal(p.memory.events[0].direct,false);
 env.bike.mounted=false;env.x=p.x;
 step(2,5);
 assert.equal(m.hint(),'T · Odpowiedz');
 pressT(env);
 assert.equal(env.caption.textContent,lines.answer);
 step(2,8);step(2,8);
 if(!swap)takeRoute();
 friend.x=p.x+1;
 run('meetWalker(residents[1])');
 assert.match(m.trace(),/NPC 1 → NPC 3/);
 const restored=parking();
 assert.match(restored.m.trace(),/NPC 1 → NPC 3/);
 restored.env.outOfCar(restored.car,false);
 restored.env.bike.mounted=false;
 restored.step(2,1);
 assert.match(restored.m.inspect(),/^NPC 1\n[\s\S]*Potrącenie/);
 assert.equal(restored.m.hint(),'T · Odpowiedz');
 storage.clear()
}
for(const job of ['walk','customer'])for(const reverse of [false,true]){
 for(const scenario of ['widoczny','ściana','obrót']){
   const {env,m,residents,p,step}=collision(job,true),witness=residents[2];
   step(-13,2);
   env.bike.mounted=false;
   p.x=6;
   step(2,5);
   assert.equal(m.hint(),'T · Odpowiedz');
   p.x=1;
   if(reverse)residents.reverse();
   if(scenario==='ściana')env.solid.hit=x=>x>.1;
   if(scenario==='obrót')env.yaw=-.6;
   const apology=scenario==='widoczny';
   assert.equal(m.hint(),apology?'T · Przeproś za potrącenie':'T · Odpowiedz',job);
   pressT(env);
   assert.equal(env.caption.textContent,lines[apology?'sorry':'answer']);
   assert.equal(!!p.memory.events[0].apology,apology);
   assert.equal(witness.memory.events[0].apology,undefined);
   storage.clear()
 }
}
for(const job of ['walk','customer'])for(const reverse of [false,true]){
 for(const scenario of ['prosto','obrót','ściana','odległość','symetria','remis']){
   const {env,m,residents,p,step}=collision(job,true),q=residents[2];
   Object.assign(q,{x:2,z:0});
   env.bike.x=2;
   env.checkImpacts();
   assert.equal(q.hit,env.townTime);
   if(reverse)residents.reverse();
   env.bike.mounted=false;
   step(2,5);
   if(scenario==='obrót')env.yaw=Math.PI/4;
   if(scenario==='ściana')env.solid.hit=(x,z)=>x===0&&z===1;
   if(scenario==='odległość')Object.assign(q,{x:0,z:1});
   if(scenario==='symetria'){env.yaw=Math.PI/4;Object.assign(q,{x:1,z:2})}
   if(scenario==='remis')p.x=-2;
   const expected=scenario==='prosto'||scenario==='remis'?p:q;
   assert.equal(m.hint(),'T · Przeproś za potrącenie');
   pressT(env);
   for(const person of [p,q]){
     const injury=person.memory.events.find(e=>e.direct);
     assert.equal(!!injury.apology,person===expected,job+' '+scenario)
   }
   storage.clear()
 }
}
for(const job of ['walk','customer']){
 const {env,m,p}=collision(job);
 function unavailable(){
   assert.equal(m.hint(),'');
   assert.equal(m.talk(),false)
 }
 env.z=2;env.bike.mounted=false;
 unavailable(); // upadek
 env.townTime+=5;env.bike.mounted=true;
 unavailable();
 env.bike.mounted=false;env.z=3.21;
 unavailable();
 env.z=-2;
 unavailable();
 env.z=3.2;
 if(job==='customer'){
   Object.assign(p,{next:6,wait:4,service:env.townTime});
   unavailable();
   p.next=0
 }
 assert.equal(m.hint(),'T · Przeproś za potrącenie');
 storage.clear()
}
{
 const {env,run,m,residents}=road('walk'),[,local,far,near]=residents;
 env.bike.mounted=false;
 env.scale=.5;
 for(const p of residents.slice(4))p.inCar=true;
 Object.assign(env,{keys:new Set(),valid:()=>true,worldH:()=>0,statusText:{}});
 run(section(read('actors/drone.js'),'function moveDrone(','function createDroneMesh('));
 Object.assign(env.drone,{x:200,z:0,dir:0,alt:6,tilt:0,pitch:0,roll:0,v:0,vUp:0,strafe:0});
 local.z=-4;
 Object.assign(far,{x:200,z:-40});
 Object.assign(near,{x:208,z:0});
 m.record('bike',far);
 assert.match(m.inspect(),/^NPC 1\n/);
 env.drone.view=true;
 env.droneRide(0,0,0);
 assert.match(m.inspect(),/^NPC 2\n[\s\S]*Potrącenie/);
 env.drone.dir=Math.PI/2;
 env.droneRide(0,0,0);
 assert.match(m.inspect(),/^NPC 3\n/);
 env.drone.dir=Math.PI;
 env.droneRide(0,0,0);
 assert.match(m.inspect(),/^NPC 3\n/); // obaj poza kierunkiem patrzenia
 env.drone.dir=0;
 env.droneRide(0,0,0);
 far.z=-42;
 assert.match(m.inspect(),/^NPC 3\n/);
 near.inCar=true;
 assert.match(m.inspect(),/^Brak widocznych/);
 far.z=-40;
 const cameraZ=env.draw.view.z;
 env.solid.hit=(x,z)=>Math.abs((cameraZ-z)*env.scale-.5)<.1;
 assert.match(m.inspect(),/^Brak widocznych/);
 // Przeszkoda między kamerą pościgową a dronem.
 env.solid.hit=(x,z,r,h)=>z>3&&z<7&&h<10;
 assert.match(m.inspect(),/^Brak widocznych/);
 env.solid.hit=(x,z,r,h)=>z>3&&z<7&&h<3;
 assert.match(m.inspect(),/^NPC 2\n/);
 env.churchGround=(x,z)=>z>3&&z<7?5:0;
 assert.match(m.inspect(),/^Brak widocznych/);
 // Na skali mapy po przeliczeniu 20 m może dać 20.000000000000018.
 env.scale=.44;
 env.solid.hit=()=>false;
 Object.assign(env.drone,{x:470,z:310,dir:Math.PI/2});
 Object.assign(far,{x:470+20/env.scale,z:310});
 env.droneRide(0,0,0);
 assert.match(m.inspect(),/^NPC 2\n/);
 storage.clear()
}
for(const job of ['walk','customer'])for(const first of [true,false]){
 const {env,run,m,residents,spoken,p,step}=collision(job);
 const bike=read('actors/bike.js');
 run('const R=.263,L=1.04;'+section(bike,'function bikePoint(','function createActorMesh('));
 run(bike.slice(bike.indexOf('function ride(')));
 Object.assign(env,{keys:new Set(),valid:()=>true,statusText:{},checkCatImpacts(){}});
 Object.assign(env.bike,{first,tilt:first?.39:.16,speed:0,turn:0,rev:0,v:0,spin:0});
 function inspect(){env.ride(0,0,0);return m.inspect()}
 env.yaw=Math.PI;
 env.bike.z=env.z=2;
 const other=residents[2];
 other.x=0;other.z=3;
 const info=inspect();
 env.bike.look=Math.PI;
 assert.match(inspect(),/^NPC 2\n/);
 other.inCar=true;
 assert.equal(inspect(),info);
 env.bike.look=0;
 env.bike.z=env.z=21;
 assert.match(inspect(),/20 m/);
 step(-13,2);
 step(6,5);
 assert.deepEqual({info:info.split('\n')[0],moved:p.x!==0,spoken},{info:'NPC 1',moved:true,spoken:['bike1']});
 assert.match(info,/Potrącenie/);
 assert.ok(p.memory.events[0].direct);
 storage.clear()
}
for(const {obstacle,wall,car,boundary,parked,arrival,detour,bikeX=-.2,direction} of [
 {obstacle:'wolny chodnik',direction:1},
 {obstacle:'ściana po prawej',wall:true,direction:-1},
 {obstacle:'auto po lewej',car:true,bikeX:.2,direction:1},
 {obstacle:'obie strony zajęte',wall:true,car:true,direction:0},
 {obstacle:'granica mapy',boundary:true,direction:-1},
 {obstacle:'zaparkowane auto',parked:true,direction:-1},
 {obstacle:'auto między końcem uniku a celem',detour:true,direction:1},
 {obstacle:'nadjeżdżające auto',arrival:true,direction:1}
]){
 const {env,m,residents,spoken,p,step}=collision();
 step(-13,2);
 const people=read('actors/people.js'),traffic=read('actors/traffic.js');
 Object.assign(env,{
   inside:x=>!boundary||x<=0,
   solid:{hit:x=>!!wall&&x>0},
   parkedCars:parked?[{x:2.6,z:0}]:[],
   traffic:car?[{x:-1.15,z:0,dir:0}]:[],
   ambulance:{mode:'idle'}
 });
 env.districtLife.solid=()=>false;
 vm.runInContext(section(people,'function clearPoint(','function routeAt('),env);
 vm.runInContext(section(traffic,'function localCar(','function outOfCar('),env);
 for(const other of residents)if(other!==p)other.inCar=true;
 if(detour)env.traffic.push({x:1.5,z:-3,dir:0});
 Object.assign(p,{route:[[0,0],[0,-6]],next:1,pace:1});
 env.bike.x=bikeX;
 step(6,5);
 function frame(){env.updatePeople(.05);m.tick(.05)}
 if(arrival)env.traffic.push({x:p.x+1.15,z:0,dir:0});
 for(let i=0;i<13;i++){
   if(arrival&&i>0)assert.ok(p.x<=0,'Auto nadjechało podczas uniku');
   else assert.equal(Math.sign(p.x),direction,obstacle);
   assert.equal(p.z,0,obstacle);
   frame()
 }
 assert.deepEqual(spoken,['bike1'],obstacle);
 assert.equal(env.caption.textContent,lines.bike1);
 if(!detour)env.traffic.length=env.parkedCars.length=0;
 env.inside=()=>true;env.solid.hit=()=>false;
 for(let i=0;i<24;i++){
   frame();
   assert.ok(!env.trafficSolid(p.x,p.z),obstacle+' — powrót bez kolizji')
 }
 assert.ok(p.z<0,obstacle+' — wznowienie trasy');
 storage.clear()
}
for(const channel of ['voice','caption']){
 const {env,spoken,p,step}=collision();
 step(-13,2);
 if(channel==='voice')env.voice={};
 else env.captionUntil=env.townTime+6;
 step(6,5);
 assert.notEqual(p.x,0,channel);
 step(6,.9);
 assert.deepEqual(spoken,[]);
 env.voice=null;
 step(6,.15);
 assert.deepEqual(spoken,['bike1'],channel);
 assert.equal(env.caption.textContent,lines.bike1);
 step(6,10);
 assert.deepEqual(spoken,['bike1']);
 storage.clear()
}
for(const blocked of [false,true]){
 const {env,spoken,p,step}=collision();
 step(-13,2);
 p.schedule={inside:{}};
 if(blocked)env.voice={};
 step(6,5);
 env.voice=null;
 step(6,1);
 assert.deepEqual(spoken,[]);
 assert.equal(p.x,0);
 storage.clear()
}
for(const reason of ['leave','busy','apology','expiry']){
 const {env,m,spoken,p,step}=collision();
 step(-13,2);
 env.voice={};
 step(6,5);
 if(reason==='busy')p.busy=true;
 if(reason==='expiry')env.daylight.day+=6;
 if(reason==='apology'){
   env.bike.mounted=false;
   env.z=2;env.townTime+=1.4;
   assert.ok(m.talk())
 }
 const distance=reason==='leave'?13:6;
 step(distance);
 env.voice=null;p.busy=false;env.bike.mounted=true;
 step(distance,10);
 step(distance,10);
 assert.deepEqual(spoken,reason==='apology'?['sorry','ok']:[],reason);
 storage.clear()
}
for(const outcome of ['open','nearby','apology','expiry']){
 const {env,m,spoken,step}=collision();
 step(-13,2);
 env.bike.mounted=false;
 step(2,5);
 assert.deepEqual(spoken,['foot']);
 step(2,6);
 if(outcome==='apology')assert.ok(m.talk());
 if(outcome==='expiry')env.daylight.day+=6;
 step(2,6);step(2,6);
 if(outcome!=='nearby')step(-13,1);
 env.bike.mounted=true;
 step(6,1);
 if(outcome==='apology'||outcome==='expiry'){
   step(-13,100);
   step(6,1);
   assert.deepEqual(spoken,outcome==='apology'?['foot','sorry','ok']:['foot'],outcome)
 }else assert.deepEqual(spoken,['foot','bike1'],outcome);
 storage.clear()
}
const {env,m,n,residents,spoken}=game(),[,a,b,c,d,e]=residents;
b.x=2;env.solid.hit=x=>x===1;
m.record('fight',a);
assert.equal(b.memory.events.length,0);
env.solid.hit=()=>false;
for(const [p,q] of [[a,b],[b,c],[c,d],[d,e]])m.share(p,q);
assert.equal(d.memory.events[0].path.length,4);
assert.equal(e.memory.events.length,0);
assert.equal(m.visit(),null);
for(let i=0;i<3;i++){
 m.purchase('Digit2');m.purchase('Digit2');
 assert.equal(m.visit(),i===2?'Digit2':null)
}
m.record('bike',a);
env.x=15;env.townTime+=20;m.tick(.1);
env.bike.mounted=true;env.x=1;env.townTime++;m.tick(.1);
assert.ok(a.dodge);assert.ok(spoken.includes('bike1'));
env.bike.mounted=false;env.yaw=-Math.PI/2;env.townTime+=2;assert.ok(m.talk());
assert.equal(a.memory.events[0].calm,3);
n.tick(1.1);assert.ok(n.talk());assert.ok(n.carrying);
n.drop();assert.ok(!n.carrying);assert.ok(n.use());
n.tick(3);n.tick(2);env.x=35;assert.ok(n.talk());
const k=residents.at(-2),j=residents.at(-1);
assert.ok(k.memory.helped);
env.daylight.hour=16;
for(let i=0;i<35;i++){env.townTime++;n.tick(1);m.tick(1)}
assert.ok(j.memory.introduced);
assert.deepEqual(spoken.filter(k=>k.startsWith('intro')),['intro','intro2','intro3']);
const loaded=game();
assert.ok(loaded.residents.at(-1).memory.introduced);
assert.equal(loaded.m.visit(),'Digit2');
loaded.env.daylight.day=4;loaded.env.townTime=40;loaded.m.tick(1);
assert.equal(loaded.residents[4].memory.events.length,0);
assert.ok(loaded.residents[1].memory.events.length);
loaded.clear.onclick();assert.equal(loaded.m.visit(),null);
assert.equal(loaded.residents[1].memory.events.length,0);
const gossip=game(),[cashier,witness,friend]=gossip.residents;
gossip.env.x=8;gossip.m.record('fight');
friend.x=1;gossip.env.daylight.day++;
gossip.run('meetWalker(residents[1])');
assert.equal(witness.partner,friend);
assert.equal(gossip.spoken[0],'that yesterday shop fight');
gossip.env.x=2;gossip.m.tick(.05);
gossip.env.townTime+=8;gossip.m.tick(.05);
assert.equal(gossip.spoken.at(-1),'hush');
gossip.env.townTime+=4;gossip.m.tick(.05);
assert.ok(['weather','later'].includes(gossip.spoken.at(-1)));
gossip.env.daylight.hour=9;gossip.n.tick(2);assert.ok(gossip.n.talk());gossip.n.drop();
for(let i=0;i<50;i++){gossip.env.townTime++;gossip.n.tick(1)}
assert.ok(gossip.residents.at(-2).memory.abandoned);
console.log('OK: głosy, widoczność, trzy przekazania, podsłuch, porzucenie, kasa, rower, przeprosiny, zakupy, przedstawienie, zapis i reset.');

