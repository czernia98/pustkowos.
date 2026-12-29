// Krysia and Jadzia. Uses districtLife paths, people, shop coordinates and
// the estateMemory dialogue hooks at runtime.
// API: setup, tick, preview, reset, drop, use, talk, hint, bagMesh, draw, carrying.
const neighbours=(()=>{
 const store=shopWorld(0,-3.69),pos=p=>[p.x,p.z],near=(p,r)=>visibleFrom(p,{x,z},r);
 const dist=(p,q)=>rescueDistance(pos(p),q);
 let k,j,home,bench,walk,previewUntil=0,stage='idle',ground=null,deadline=0,day=-1;
 function lady(elder,address,color,style,hair,glasses){
   const p=resident(...address,0,'elder',color);
   Object.assign(p.appearance,{age:elder==='Krysia'?72:68,style,hair,sex:0,cap:0,glasses,
     beard:0,marks:3,bottom:2,top:2,fabric:elder==='Krysia'?2:6});
   return Object.assign(p,{elder,address,job:'walk',direction:1,noKO:true,wait:0,socialAt:0,inCar:true})
 }
 function nearby(q,offset){
   for(let i=0;i<16;i++){
     const a=i*Math.PI/8,t=[q[0]+Math.cos(a)*offset/scale,q[1]+Math.sin(a)*offset/scale];
     if(clearPoint(...t)&&visibleFrom({x:q[0],z:q[1]},{x:t[0],z:t[1]},offset+.1))return t
   }
   return q
 }
 function setup(){
   const doors=districtLife.entrances.slice().sort((a,b)=>rescueDistance(a,store)-rescueDistance(b,store));
   home=doors.find(q=>rescueDistance(q,store)>32)||doors[0]||nearby(store,8);
   bench=nearby(home,1.55);walk=nearby(store,2.4);
   k=lady('Krysia',home,0x854753,4,5,1);
   j=lady('Jadzia',doors.find(q=>rescueDistance(q,home)>8&&rescueDistance(q,store)>24)||bench,0x395d59,2,6,2)
 }
 function reset(){
   stage='idle';ground=null;previewUntil=0;day=-1;k.bag=false;
   for(const p of [k,j]){endConversation(p);p.wait=0;p.goal=null;p.busy=false}
 }
 function go(p,target,dt,speed=1.05){
   if(p.goal!==target){
     p.goal=target;p.search=p.line=null;p.retry=0;p.block=0
   }
   if(dist(p,target)<.23)return true;
   if(p.retry>townTime)return false;
   if(!p.line){
     p.search??=districtLife.path(pos(p),target,p.block>0);
     const r=p.search.next();if(!r.done)return false;
     p.search=null;p.line=r.value;p.progress=0;
     if(!p.line){p.retry=townTime+2;p.block=0;return false}
   }
   const next=Math.min(p.line.length,p.progress+dt*speed),[u,v]=p.line.at(next);
   if(trafficSolid(u,v)){
     p.block+=dt;
     if(p.block>2){p.line=null;p.retry=townTime+.5}
     return false
   }
   p.progress=next;p.dir=Math.atan2(u-p.x,p.z-v);p.x=u;p.z=v;p.step+=dt*5;
   p.drivingWalk=true;p.block=0;
   return next>=p.line.length
 }
 function drop(){
   if(stage!=='carry')return;
   stage='dropped';ground=[x,z];deadline=townTime+45
 }
 function handsFree(){
   return health&&!bike.mounted&&!drone.view&&!fly&&!meal&&!holdingBottle()&&!focused()&&!fight.pending&&townTime-throwing.release>.4
 }
 function use(){
   if(stage==='carry'){drop();return true}
   if(stage==='dropped'&&rescueDistance([x,z],ground)<2.1&&handsFree()){
     stage='carry';ground=null;deadline=townTime+100;return true
   }
   return false
 }
 function hint(){
   if(fly||bike.mounted||drone.view)return '';
   if(stage==='dropped'&&rescueDistance([x,z],ground)<2.1)return 'E · Podnieś zakupy';
   if(stage==='carry')return near(k,3)&&dist(k,home)<1?'T · Oddaj zakupy Krysi':'Idź za Krysią · E · Odłóż zakupy';
   if(stage==='offer'&&near(k,3.2))return 'T · Pomóż Krysi z zakupami';
   return ''
 }
 function talk(){
   if(fly||bike.mounted||drone.view||!near(k,3.2))return false;
   if(stage==='offer'){
     if(!handsFree()){notifyPlayer('Zwolnij ręce, żeby pomóc Krysi');return true}
     stage='carry';deadline=townTime+100;k.bag=false;k.wait=2;k.busy=true;
     estateMemory.met(k);estateMemory.say([[k,'lead']]);return true
   }
   if(stage==='carry'&&dist(k,home)<1){
     stage='idle';k.memory.helped=true;k.memory.abandoned=false;k.wait=6;
     estateMemory.record('help',k);
     estateMemory.say([[k,k.memory.thanked?'thanks2':'thanks']]);k.memory.thanked=!k.memory.thanked;
     return true
   }
   return false
 }
 function delivery(dt){
   k.busy=true;k.inCar=false;
   if(stage==='out'){
     if(go(k,store,dt)){stage='offer';k.bag=true;k.ask=false;deadline=townTime+180}
   }else if(stage==='offer'){
     if(near(k,6)&&!k.ask&&estateMemory.available()){
       k.ask=true;k.dir=Math.atan2(x-k.x,k.z-z);estateMemory.say([[k,'ask']])
     }
     if(townTime>deadline||daylight.day!==day||daylight.hour>=11||daylight.hour<8)stage='return'
   }else if(stage==='dropped'){
     if(townTime>=deadline)stage='collect'
   }else if(stage==='collect'){
     if(go(k,ground,dt)||townTime>deadline+55){
       k.bag=true;ground=null;k.memory.abandoned=true;estateMemory.met(k);stage='return'
     }
   }else{
     if(stage==='carry'){
       if(near(k,16))deadline=townTime+100;
       if(townTime>deadline){drop();return}
     }
     if(go(k,home,dt,.94)&&stage==='return'){stage='idle';k.bag=false}
   }
 }
 function routine(p,dt){
   const h=daylight.hour;
   p.busy=false;
   if(h>=15&&h<18){
     p.inCar=false;go(p,p===k?home:bench,dt)
   }else if(h>=18&&h<20){
     p.inCar=false;
     if(go(p,p.outside?p.address:(p===k?store:walk),dt))p.outside=!p.outside
   }else if(!p.inCar&&go(p,p.address,dt))p.inCar=true
 }
 function introduce(){
   if(!k.memory.helped||k.memory.abandoned||j.memory.introduced||k.inCar||j.inCar||stage!=='idle'||
      !near(k,5)||!near(j,5)||!visibleFrom(k,j,2.4)||!estateMemory.available())return;
   for(const p of [k,j]){
     endConversation(p);p.wait=22;p.lookUntil=townTime+22;p.busy=true;p.socialAt=townTime+40
   }
   estateMemory.say([[k,'intro'],[j,'intro2'],[k,'intro3']],()=>{
     j.memory.introduced=true;estateMemory.met(j);
     k.wait=j.wait=0;k.lookUntil=j.lookUntil=0;k.reactionAt=j.reactionAt=townTime+90
   })
 }
 function tick(dt){
   const h=daylight.hour;
   if(day!==daylight.day&&stage==='idle'&&h>=8&&h<11&&townTime>=previewUntil){
     endConversation(k);stage='out';day=daylight.day
   }
   for(const p of [k,j]){
     p.drivingWalk=false;
     if(p.wait>0){p.wait-=dt;continue}
     if(townTime<previewUntil)continue;
     if(p===k&&stage!=='idle')delivery(dt);else routine(p,dt)
   }
   introduce();
   if(!k.busy&&!j.busy&&!k.inCar&&!j.inCar&&!k.partner&&!j.partner&&k.wait<=0&&j.wait<=0&&
      townTime>=k.socialAt&&townTime>=j.socialAt&&visibleFrom(k,j,2.4)){
     meetWalker(k,j)
   }
 }
 function preview(){
   if(fly||bike.mounted||drone.view||stage==='carry'||ground)return false;
   const q=[x+Math.sin(yaw)*3/scale,z-Math.cos(yaw)*3/scale],other=nearby(q,1.4);
   if(!clearPoint(...q)||q===other)return false;
   reset();previewUntil=townTime+30;
   for(const p of [k,j]){
     [p.x,p.z]=p===k?q:other;p.inCar=false;p.dir=yaw+Math.PI;p.socialAt=townTime+2
   }
   k.memory.helped=true;k.memory.abandoned=false;j.memory.introduced=false;estateMemory.met(k);
   return true
 }
 function bagMesh(segment,[a,h,b],side){
   const color=side<0?0xeedfb9:0xe9f0e2;
   for(const d of [-.09,.09])segment([a,h,b],[a+d,h-.18,b],.014,color);
   segment([a,h-.44,b],[a,h-.15,b],.14,color,.11);
   segment([a,h-.32,b],[a,h-.26,b],.134,0x378056,.13)
 }
 function draw(segment){
   if(!ground)return;
   const [u,v]=ground;
   for(const side of [-1,1])bagMesh(segment,[(u-470)*scale+side*.17,.46+shopFloor(u,v),(v-310)*scale],side)
 }
 return {setup,tick,preview,reset,drop,use,talk,hint,bagMesh,draw,get carrying(){return stage==='carry'}}
})();

