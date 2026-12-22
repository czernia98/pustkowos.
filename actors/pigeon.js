// Plaza flock and wandering pigeons. Uses district geometry, catClear, dog.js
// proximity helpers and (at runtime) daylight, sound and bike.js segment.
// Public: perches, pigeons, pigeon.setup/tick, updatePigeons, drawPigeons,
// startlePigeons, nearPigeon, feedPigeons, moveFlock.
const GROUND_COUNT=9,ROOF_COUNT=8,WANDER_COUNT=5,WANDER_R=40,WANDER_OUT=15,WANDER_RESPAWN=12;
const WANDER_ANCHOR=[6,18],PLAZA=[450,410],PLAZA_R=4.5;
const ROOF_H_MIN=5.5,ROOF_H_MAX=14.5,ROOF_MARGIN=.8,ROOF_PERCHS=2;
const S_STARTLE={run:3,walk:1.2,bike:8,car:5,glass:25,bark:20},FLIGHT=[8,10];
const FEED_RANGE=2,FEED_COUNT=[3,5],FEED_TIME=6,NIGHT_ON=.6,NIGHT_OFF=.4;
const pigeons=[],perches=[],pigeonCoats=[0x6b7280,0x8a8f98,0x5d646e,0x464d57,0xa9aba8,0x867872,0xd7d6ce];
let pigeonNight=false,nextWander=Infinity,feedAgain=0;
function pigeonGround(x,z){
 return {x,z,y:churchGround(x,z)+shopFloor(x,z),roof:false}
}
function buildPerches(){
 let seed=8211;
 const random=()=>((seed=seed*16807%2147483647)/2147483647);
 for(let i=0;i<500&&perches.length<12;i++){
   const a=random()*2*Math.PI,r=Math.sqrt(random())*PLAZA_R/scale;
   const X=PLAZA[0]+r*Math.sin(a),Z=PLAZA[1]+r*Math.cos(a);
   if(inside(X,Z)&&!solid.hit(X,Z,.3,1)&&perches.every(q=>catDistance(q,X,Z)>.55))
     perches.push(pigeonGround(X,Z))
 }
 const roofs=[];
 for(const {p,H,kind} of district.structures){
   if(p.length!==4||!['m','h'].includes(kind)||H<ROOF_H_MIN||H>ROOF_H_MAX)continue;
   const e=p.reduce((n,q)=>n+q[0],0)/4,s=p.reduce((n,q)=>n+q[1],0)/4;
   if(e>-106&&e<140&&s>-68&&s<138||Math.hypot(e+461.75,s-336.65)<.1||Math.hypot(e+471.3,s-374.25)<.1)continue;
   const [x,z]=localMap(e,s);
   roofs.push({p,H,e,s,y:elevation(x,z)+H+.06,d:catDistance({x,z},...PLAZA)})
 }
 let count=0;
 for(const {p,H,e,s,y} of roofs.sort((a,b)=>a.d-b.d)){
   const spots=[];
   for(let i=0;i<60&&spots.length<ROOF_PERCHS;i++){
     const [a,b]=p[i%4],t=.25+.55*random(),u=e+(a-e)*t,v=s+(b-s)*t;
     // Keep the same side of each edge as the centre, with room for a parapet.
     if(!p.every(([a,b],j)=>{
       const [c,d]=p[(j+1)%4],cross=(x,z)=>(c-a)*(z-b)-(d-b)*(x-a);
       return cross(u,v)*Math.sign(cross(e,s))>=ROOF_MARGIN*Math.hypot(c-a,d-b)
     }))continue;
     const [x,z]=localMap(u,v);
     if(spots.every(q=>catDistance(q,x,z)>1))spots.push({x,z,y,H,roof:true})
   }
   if(spots.length===ROOF_PERCHS){perches.push(...spots);count+=spots.length}
   if(count===ROOF_COUNT)break
 }
}
function wanderPoint(behind=false,range=[8,20]){
 for(let i=0;i<6;i++){
   const dir=behind?yaw+Math.PI+catRange(-1.3,1.3):catRange(0,Math.PI*2);
   const q=animalOffset({x,z,dir},catRange(...range));
   if(catClear(q.x,q.z)&&!shopFloor(q.x,q.z))return pigeonGround(q.x,q.z)
 }
}
function settlePigeon(p,q){
 // Three birds can share one perch. Reserve separate footprints on the roof.
 const seat=q.roof?[0,1,-1].find(i=>!pigeons.some(b=>b!==p&&b.perch===q&&b.state!=='fly'&&b.seat===i)):0;
 Object.assign(p,{seat,x:q.x+(seat||0)*.32/scale,z:q.z,y:q.y,perch:q,target:null,immune:townTime+1,
   state:q.roof?(pigeonNight?'roost':'perch'):'peck',peckAt:townTime+catRange(.3,1.2),
   turnAt:townTime+catRange(1,4),preenAt:townTime+catRange(6,15),cooAt:townTime+catRange(3,7),
   stepAt:townTime,stepTarget:null,dipping:false,head:0,preenUntil:0,returnAt:townTime+catRange(10,20)})
}
function addPigeon(q,group,slot){
 const p={group,slot,home:group==='A'?q:null,coat:pigeonCoats[slot%7],away:0,dir:catRange(0,Math.PI*2),
   stride:0,flap:catRange(0,Math.PI*2),anchorAt:townTime+catRange(20,40)};
 settlePigeon(p,q);p.immune=0;pigeons.push(p)
}
function setupPigeons(){
 buildPerches();
 perches.filter(q=>!q.roof).slice(0,GROUND_COUNT).concat(perches.filter(q=>q.roof))
   .forEach((q,i)=>addPigeon(q,'A',i));
 for(let i=0;i<WANDER_COUNT;i++){
   const q=wanderPoint()||wanderPoint(true);
   if(q)addPigeon(q,'B',i);
   else nextWander=townTime+WANDER_RESPAWN
 }
}
function pigeonRoof(p,other=false){
 const roofs=perches.filter(q=>q.roof);
 const usage=q=>pigeons.filter(b=>b!==p&&(b.target||b.perch)===q).length;
 return roofs.filter(q=>(!other||q!==p.perch)&&usage(q)<3).sort((a,b)=>animalDistance(p,a)-animalDistance(p,b))[0]||roofs[0]
}
function launchPigeon(p,q){
 p.state='fly';p.target=q;p.from={x:p.x,z:p.z,y:p.y};p.elapsed=0;p.feed=null;
 p.dir=Math.atan2(q.x-p.x,p.z-q.z);
 const d=animalDistance(p,q);
 p.duration=clamp(d/catRange(...FLIGHT),1.2,2.5);
 p.lift=Math.max(1.5*p.duration/4,Math.abs(q.y-p.y)*.4,Math.min(18,d*.22));
 if(catDistance(p)<=18)sound.flap(p.x,p.z)
}
function moveFlock(roof){
 for(const p of pigeons){
   if(p.state==='leave')continue;
   p.changeAt=0;p.away=0;
   launchPigeon(p,roof||pigeonNight?pigeonRoof(p):perches[p.slot%12])
 }
}
function scatterPigeon(p){
 if(p.immune>townTime||!['peck','perch','roost'].includes(p.state))return;
 p.state='scatter';p.until=townTime+catRange(0,.8);p.feed=null
}
function startlePigeons(X,Z,r,source='glass'){
 for(const p of pigeons){
   if(source==='bark'&&p.state==='roost')continue;
   if(catDistance(p,X,Z)<=r)scatterPigeon(p)
 }
}
function scatterTarget(p){
 if(pigeonNight)return pigeonRoof(p,true);
 if(!p.perch.roof){
   if(p.group==='B'||Math.random()<.75){
     for(let i=0;i<6;i++){
       const q=animalOffset({...p,dir:catRange(0,Math.PI*2)},catRange(3,6));
       if(catClear(q.x,q.z))return pigeonGround(q.x,q.z)
     }
   }
   return pigeonRoof(p)
 }
 const choices=perches.filter(q=>q!==p.perch&&(!q.roof||pigeons.filter(b=>(b.target||b.perch)===q).length<3));
 return choices[Math.floor(Math.random()*choices.length)]
}
function nearPigeon(){
 if(!animalInteraction()||pigeonNight||townTime<feedAgain)return;
 let nearest,d=FEED_RANGE;
 for(const p of pigeons)if(p.state==='peck'){
   const r=catDistance(p);
   if(r<=d){nearest=p;d=r}
 }
 return nearest
}
function feedPigeons(){
 if(!nearPigeon())return false;
 feedAgain=townTime+10;
 const count=Math.floor(catRange(FEED_COUNT[0],FEED_COUNT[1]+1));
 const flock=pigeons.filter(p=>p.state==='peck').sort((a,b)=>catDistance(a)-catDistance(b)).slice(0,count);
 flock.forEach((p,i)=>{
   const dir=yaw+(i-(flock.length-1)/2)*.62;
   const q=animalOffset({x,z,dir},1.18),arrival=townTime+catRange(2,4);
   p.feed={...q,arrival,until:arrival+FEED_TIME};p.cooAt=townTime+catRange(1,2)
 });
 return true
}
function peckPigeon(p,dt){
 if(p.feed&&townTime>=p.feed.until){p.feed=null;p.stepAt=townTime}
 if(townTime>=p.peckAt){
   p.dipping=!p.dipping;p.peckAt=townTime+(p.dipping?catRange(.25,.8):catRange(.3,1.2))
 }
 if(townTime>=p.cooAt){
   sound.coo(p.x,p.z);p.cooAt=townTime+(p.feed?catRange(1,2):catRange(3,7))
 }
 if(!p.feed&&townTime>=p.stepAt){
   p.stepTarget=animalDistance(p,p.perch)>.5?p.perch:catPoint(p.perch.x,p.perch.z,1);
   p.stepAt=townTime+3
 }
 const q=p.feed||p.stepTarget;
 if(!q)return;
 const d=animalDistance(p,q);
 if(d<.005)return;
 p.dir=Math.atan2(q.x-p.x,p.z-q.z);
 const step=p.feed?d*dt/Math.max(dt,q.arrival-townTime,.001):dt/3;
 const dest=animalOffset(p,Math.min(d,step));
 if(!solid.hit(dest.x,dest.z,.3,1)){
   Object.assign(p,pigeonGround(dest.x,dest.z));p.stride+=Math.min(d,step)*32
 }
}
function updatePigeons(dt){
 if(pigeonNight?daylight.night<NIGHT_OFF:daylight.night>NIGHT_ON){
   pigeonNight=!pigeonNight;
   let time=townTime;
   for(const p of pigeons)if(p.state!=='leave'){
     p.changeAt=time+=catRange(.1,.5);p.away=0;p.feed=null
   }
 }
 for(let i=pigeons.length-1;i>=0;i--){
   const p=pigeons[i],d=catDistance(p);
   if(p.state==='leave'){
     Object.assign(p,animalOffset(p,dt*9*Math.cos(Math.PI/6)));p.y+=dt*4.5;
     if(townTime>=p.until){
       pigeons.splice(i,1);
       nextWander=Math.min(nextWander,townTime+WANDER_RESPAWN)
     }
     continue
   }
   if(p.changeAt&&townTime>=p.changeAt){
     const q=pigeonNight?pigeonRoof(p):p.home||wanderPoint(true)||wanderPoint();
     if(!q)continue;
     p.changeAt=0;p.anchorAt=townTime+catRange(20,40);
     if(q===p.perch&&p.state!=='fly')settlePigeon(p,q);
     else launchPigeon(p,q)
   }
   if(p.group==='B'&&!pigeonNight&&!p.changeAt){
     p.away=d>WANDER_R?p.away+dt:0;
     if(p.away>=WANDER_OUT){
       p.state='leave';p.until=townTime+2.5;p.away=0;p.dir=Math.atan2(p.x-x,z-p.z);
       continue
     }
   }
   if(p.state==='fly'){
     p.elapsed+=dt;
     const t=Math.min(1,p.elapsed/p.duration),a=p.from,b=p.target;
     p.x=a.x+(b.x-a.x)*t;p.z=a.z+(b.z-a.z)*t;p.y=a.y+(b.y-a.y)*t+4*p.lift*t*(1-t);
     if(t>=1){
       settlePigeon(p,b);
       if(catDistance(p)<=18)sound.flap(p.x,p.z)
     }
     continue
   }
   if(p.state==='scatter'){
     if(townTime>=p.until)launchPigeon(p,scatterTarget(p));
     continue
   }
   if(p.changeAt)continue;
   const player=!fly&&!drone.view&&!bike.mounted&&health&&
     (playerRunning?d<=S_STARTLE.run:playerWalking&&p.state!=='roost'&&!p.feed&&d<=S_STARTLE.walk);
   // A parked rider can still be within 8 m after a short hop. React once per approach.
   const vehicle=bike.mounted&&animalDistance(p,bike)<=S_STARTLE.bike?bike:animalCar(p,S_STARTLE.car);
   if(!vehicle)p.vehicle=null;
   if(townTime>=p.immune&&(player||vehicle&&vehicle!==p.vehicle)){
     p.vehicle=vehicle;scatterPigeon(p);continue
   }
   if(p.state==='roost')continue;
   if(p.state==='perch'){
     if(townTime>=p.turnAt){p.head=catRange(-1,1);p.turnAt=townTime+catRange(1,4)}
     if(townTime>=p.preenAt){p.preenUntil=townTime+1;p.preenAt=townTime+catRange(6,15)}
   }else peckPigeon(p,dt);
   if(p.feed||pigeonNight)continue;
   // A walking player can cross the whole radius before the next timed flight.
   // Recall just inside the boundary. Once outside, let the departure timer run.
   const follow=playerWalking&&!playerRunning&&d>WANDER_R-5;
   if(p.group==='B'&&!p.away&&(follow||townTime>=p.anchorAt)){
     const q=wanderPoint(false,WANDER_ANCHOR);
     if(q){launchPigeon(p,q);p.anchorAt=townTime+catRange(20,40)}
   }else if(p.home&&p.perch!==p.home&&townTime>=p.returnAt)launchPigeon(p,p.home)
 }
 if(!pigeonNight&&townTime>=nextWander){
   nextWander=Infinity;
   for(let slot=0;slot<WANDER_COUNT;slot++){
     if(pigeons.some(p=>p.group==='B'&&p.slot===slot))continue;
     const q=wanderPoint(true);
     if(q)addPigeon(q,'B',slot);
     if(pigeons.length<GROUND_COUNT+ROOF_COUNT+WANDER_COUNT)nextWander=townTime+WANDER_RESPAWN;
     break
   }
 }
}
const pigeon={setup:setupPigeons,tick:updatePigeons};

function drawPigeons(eye,segment){
 for(const p of pigeons){
   const X=(p.x-470)*scale,Z=(p.z-310)*scale;
   if(eye[1]<40&&Math.hypot(X-eye[0],Z-eye[2])>115)continue;
   // segment adds terrain height; flight and rooftop positions are absolute.
   const base=p.y-worldH(X,Z),s=Math.sin(p.dir),c=Math.cos(p.dir);
   const at=(f,h,r=0)=>[X+s*f+c*r,base+h,Z-c*f+s*r];
   const air=['fly','scatter','leave'].includes(p.state);
   const tucked=p.state==='roost'||!air&&p.preenUntil>townTime;
   const low=p.state==='peck'&&p.dipping;
   const head=tucked?at(-.015,.19,.055):at(low?.155:.105,low?.06:.235,.04*p.head);
   const neck=at(.07,.15),chest=at(.085,.135);
   segment(at(-.105,.12),chest,.052,p.coat,.065);
   segment(neck,head,.039,0x2e6e63,.032);
   segment(head,[head[0],head[1]+.027,head[2]],.04,p.coat,.035);
   if(!tucked)segment(head,at(low?.205:.16,low?.008:.23,.086*p.head),.015,0x3a3a35,.004);
   segment(at(-.07,.13),at(-.2,air?.13:.085),.036,0x434956,.018);
   const angle=.9*Math.sin(p.flap+townTime*24*Math.PI);
   for(const side of [-1,1]){
     if(!air){
       const step=p.state==='peck'?.024*side*Math.sin(p.stride):0;
       segment(at(0,.1,.026*side),at(.012+step,.009,.026*side),.01,0xb76954)
     }
     const tip=air?at(-.055,.15+.265*Math.sin(angle),side*(.04+.265*Math.cos(angle))):at(-.14,.12,.05*side);
     segment(at(.05,.15,.05*side),tip,.045,p.coat,.014)
   }
 }
}
