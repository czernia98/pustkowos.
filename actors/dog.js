// Leashed dogs. people.js provides addWalker/residents, bike.js supplies segment.
// Public: dogs, spawnDogOwners, spawnDog, updateDogs, drawDogs, nearDog, petDog,
// startleDogs, dogBark, dog.tick. Pigeons and sound are called only at runtime.
const DOG_ANCHORS=[[4,83],[-20,445]],DOG_COUNT=2,LEASH=2.2,OFFSET=[.9,.45];
const BARK_PASSERBY=7,BARK_COOLDOWN=15,BARK_BIKE=6,BARK_CAR=5,BARK_GLASS=22,BARK_RUN=2.5;
const PET_RANGE=1.5,PET_TIME=3.5,PET_COOLDOWN=8,SIT_WAIT=4,SNIFF_TIME=[2,6],LOOSE_TIME=12,WHINE_RANGE=12;
const dogs=[],dogLines=['Proszę, jest łagodny.','Tylko nie wyciągaj łap, bo już nie będzie co robić.',
 'Zna panią. Właściwie to on mnie zna, ja tylko trzymam smycz.'];
const animalDistance=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)*scale;
function animalOffset(p,forward,right=0){
 const s=Math.sin(p.dir),c=Math.cos(p.dir);
 return {x:p.x+(forward*s+right*c)/scale,z:p.z+(right*s-forward*c)/scale}
}
function animalCar(p,r){
 let nearest;
 for(const car of traffic){
   if(car.mode==='away'||car.mode==='parked'||Math.abs(car.x-p.x)*scale>r)continue;
   const d=animalDistance(p,car);
   if(d<=r){nearest=car;r=d}
 }
 return nearest
}
function animalInteraction(){
 return health&&!fly&&!drone.view&&!bike.mounted&&!meal&&!holdingBottle()&&!shopFloor(x,z)
}
function dogHeel(o){
 return animalOffset(o,-OFFSET[0],o.id%2?OFFSET[1]:-OFFSET[1])
}
function spawnDog(owner,kind=0,coat=0xb98a45){
 if(dogs.length>=3)return false;
 const pos=owner?dogHeel(owner):animalOffset({x,z,dir:yaw},-3);
 if(!owner&&!catClear(pos.x,pos.z))return false;
 const p={...pos,owner,coat,size:kind?.55/.8:1,dir:owner?.dir??yaw,state:owner?'follow':'loose',
   lastX:owner?.x,lastZ:owner?.z,step:0,tailF:4,tailP:0,barkCd:0,cooldown:0,waiting:0,
   until:townTime+LOOSE_TIME,line:owner?.id??0};
 dogs.push(p);
 return p
}
function spawnDogOwners(){
 for(let i=0;i<DOG_COUNT;i++){
   const o=addWalker(...DOG_ANCHORS[i],i?0x48768a:0xb76538);
   if(o)spawnDog(o,i,i?0xd8cdb9:0x3a2a1e)
 }
}
function nearDog(){
 if(!animalInteraction())return;
 let nearest,d=PET_RANGE;
 for(const p of dogs){
   if(!['follow','sniff','sit'].includes(p.state)||p.cooldown>townTime||facing(p)<=.5)continue;
   const r=catDistance(p);
   if(r<=d){nearest=p;d=r}
 }
 return nearest
}
function petDog(){
 const p=nearDog();
 if(!p)return false;
 p.state='pet';p.until=townTime+PET_TIME;p.cooldown=p.until+PET_COOLDOWN;
 sound.yip(p.x,p.z);
 const o=p.owner;
 if(!o.down&&!o.partner&&!(o.greetUntil>townTime)&&catDistance(o)<=3){
   caption.textContent=dogLines[p.line++%dogLines.length];caption.hidden=false;captionUntil=townTime+3;
   o.wait=Math.max(o.wait,PET_TIME);o.socialAt=p.until+1
 }
 return true
}
function dogBark(X,Z,flee=false){
 sound.bark(X,Z,flee?2+Math.floor(Math.random()*2):1+Math.floor(Math.random()*3),flee);
 startlePigeons(X,Z,S_STARTLE.bark,'bark')
}
function scareDog(p,source){
 if(!['follow','sniff','sit'].includes(p.state))return;
 p.state='flee';p.until=townTime+catRange(2.5,4);
 p.dir=Math.atan2(p.x-source.x,source.z-p.z);
 p.target=animalOffset(p,6);p.barkCd=townTime+BARK_COOLDOWN;
 dogBark(p.x,p.z,true)
}
function startleDogs(X,Z,r){
 for(const p of dogs)if(catDistance(p,X,Z)<=r)scareDog(p,{x:X,z:Z})
}
function dogMove(p,target,step){
 const d=animalDistance(p,target);
 if(d<.015||step<=0)return;
 p.dir=Math.atan2(target.x-p.x,p.z-target.z);
 const travel=Math.min(step,d),q=animalOffset(p,travel);
 if(solid.hit(q.x,q.z,.35,1)||!inside(q.x,q.z))return;
 Object.assign(p,q);p.step+=travel*10;p.moving=true
}
function walkDog(p,o,dt,delta){
 if(p.state==='flee'||p.state==='pet'){
   if(townTime<p.until){
     if(p.state==='flee')dogMove(p,p.target,dt*3);
     return
   }
   p.state='follow';p.waiting=0
 }
 const threat=bike.mounted&&animalDistance(p,bike)<=BARK_BIKE?bike:
   playerRunning&&catDistance(p)<=BARK_RUN?{x,z}:animalCar(p,BARK_CAR);
 if(threat&&!p.threat)scareDog(p,threat);
 p.threat=!!threat;
 if(p.state==='flee')return;
 if(o.wait>0){
   p.waiting+=dt;
   if(p.state==='follow'||townTime>=p.until){
     if(p.state==='sniff'&&p.waiting>=SIT_WAIT){
       p.state='sit';p.until=townTime+8;p.target=animalOffset(o,.8,.25)
     }else{
       p.state='sniff';p.until=townTime+Math.max(SIT_WAIT-p.waiting,catRange(...SNIFF_TIME));
       p.target=animalOffset({...p,dir:catRange(0,6.28)},.4)
     }
   }
   dogMove(p,p.target,dt*(p.state==='sit'?1.5:.16))
 }else{
   p.waiting=0;p.state='follow';
   const goal=dogHeel(o),gap=animalDistance(p,goal);
   dogMove(p,goal,delta+Math.min(3,gap*4)*dt)
 }
 if(p.state!=='sit'&&townTime>=p.barkCd){
   const q=residents.find(q=>q!==o&&!q.inCar&&!q.down&&animalDistance(p,q)<=BARK_PASSERBY);
   if(q){
     p.look=Math.atan2(q.x-p.x,p.z-q.z);p.lookUntil=townTime+.85;
     dogBark(p.x,p.z);p.barkCd=townTime+BARK_COOLDOWN
   }
 }
}
function updateDogs(dt){
 for(let i=dogs.length-1;i>=0;i--){
   const p=dogs[i],o=p.owner;
   p.moving=false;
   if(o&&(o.inCar||!residents.includes(o))){
     p.owner=null;p.state='loose';p.until=townTime+LOOSE_TIME
   }
   if(!p.owner){
     if(townTime>=p.until){dogs.splice(i,1);continue}
     dogMove(p,animalOffset(p,1),dt*1.1);
     if(!p.moving)p.dir+=1.2
   }else{
     const delta=catDistance(o,p.lastX,p.lastZ);
     p.lastX=o.x;p.lastZ=o.z;
     const body=o.bed||o;
     if(o.down){
       if(p.state!=='whine'){p.state='whine';p.whineAt=townTime}
       dogMove(p,animalOffset(body,0,.5),dt*2);
       if(townTime>=p.whineAt&&catDistance(p)<=WHINE_RANGE){
         sound.whimper(p.x,p.z);p.whineAt=townTime+2.5
       }
     }else{
       if(p.state==='whine')p.state='follow';
       walkDog(p,o,dt,delta)
     }
     const d=animalDistance(p,body);
     // Leave space for the owner's feet when the route reverses.
     if(p.state!=='pet'&&(d>LEASH||d<.32)){
       if(d<.001)Object.assign(p,animalOffset(body,0,.32));
       else{
         const ratio=clamp(d,.32,LEASH)/d;
         p.x=body.x+(p.x-body.x)*ratio;p.z=body.z+(p.z-body.z)*ratio
       }
     }
   }
   p.tailF=({sniff:2,sit:3,pet:12,flee:12,whine:.5})[p.state]||4;
   p.tailP+=dt*2*Math.PI*p.tailF
 }
}
const dog={tick:updateDogs};

function drawDogs(eye,segment){
 for(const p of dogs){
   const X=(p.x-470)*scale,Z=(p.z-310)*scale;
   if(eye[1]<40&&Math.hypot(X-eye[0],Z-eye[2])>115)continue;
   const k=p.size,s=Math.sin(p.dir),c=Math.cos(p.dir),base=shopFloor(p.x,p.z);
   const at=(f,h,r=0)=>[X+k*(f*s+r*c),base+k*h,Z+k*(r*s-f*c)];
   const tan=k<1?0x96623f:0x9a6034,dark=k<1?tan:0x201e1c;
   const pet=p.state==='pet',sad=p.state==='whine',sit=pet||sad||p.state==='sit',run=p.state==='flee';
   const stride=p.moving?Math.sin(p.step):0,h=sit?.14:.38+.02*Math.abs(stride);
   const hip=at(-.26,h),back=at(0,(h+.46)/2),chest=at(.23,.41);
   segment(hip,back,.09*k,p.coat,.115*k);segment(back,chest,.115*k,p.coat,.1*k);
   const low=p.state==='sniff'||pet,head=at(.34,low?.18:.56);
   const look=p.lookUntil>townTime&&!run?p.look:p.dir;
   const face=(f,u,r=0)=>[head[0]+k*(f*Math.sin(look)+r*Math.cos(look)),head[1]+u*k,
     head[2]+k*(r*Math.sin(look)-f*Math.cos(look))];
   segment(chest,head,.085*k,p.coat,.07*k);
   segment(head,face(.18,low?-.08:-.035),.085*k,tan,.048*k);
   segment(face(.16,low?-.07:-.03),face(.2,low?-.09:-.04),.044*k,0x211d1a,.03*k);
   for(const side of [-1,1]){
     segment(face(0,.045,.045*side),face(-.03,run?.17:k<1?-.04:.105,(run?.06:.12)*side),.042*k,dark,.009*k);
     for(const end of [-1,1]){
       const f=end*.22,bent=sit&&end<0;
       segment(at(f,end<0?h:.38,side*.065),at(f+(bent?.18:stride*side*end*.1),
         .025+(p.moving?.075*Math.max(0,side*end*Math.cos(p.step)):0),side*.085),.04*k,tan,.025*k)
     }
   }
   const wave=Math.sin(p.tailP)*(sad?.03:pet?.24:.12);
   segment(hip,at(-.56,sad?.045:h+(sit?.04:.13),wave),.035*k,dark,.014*k);
   const o=p.owner;
   if(!o)continue;
   const hand=animalOffset(o.bed||o,.3,o.id%2?.24:-.24);
   const a=[(hand.x-470)*scale,shopFloor(o.x,o.z)+(o.bed?o.bed.height+.2:o.down?.18:.94),(hand.z-310)*scale];
   const sag=pet?.32:.23*Math.max(0,1-animalDistance(p,o)/LEASH);
   const mid=[(a[0]+chest[0])/2,(a[1]+chest[1])/2-sag,(a[2]+chest[2])/2];
   segment(a,mid,.012,0x707075);segment(mid,chest,.012,0x707075)
 }
}
