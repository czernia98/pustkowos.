// Inventory slots keep their identity when moved. Only the empty glass bottle is throwable.
const throwing={slot:-1,aim:false,zoom:1,release:-10,shots:[],shards:[]};
function holdingBottle(){
 return throwing.slot>=0&&bag[throwing.slot]==='bottle'&&health>0&&!bike.mounted&&!fly&&!meal&&!drone.view
}
function lowerAim(){
 throwing.aim=false;
 document.getElementById('reticle').hidden=true
}
function equipBottle(i){
 lowerAim();
 throwing.slot=throwing.slot===i?-1:i;
 fight.guard=0;selected=-1;refreshBag();
 notifyPlayer(throwing.slot<0?'Schowano butelkę':'Butelka po piwie · Przytrzymaj PPM i kliknij LPM',2.4)
}
function aimBottle(){
 if(!holdingBottle()||pack.open||optionsPanelEl.open)return;
 throwing.aim=true;hero.heading=yaw;fight.block=false;
 document.getElementById('reticle').hidden=false
}
function throwBottle(){
 if(!throwing.aim||!holdingBottle())return;
 const speed=19,flat=speed*Math.cos(pitch);
 // Start on the sight line. Compensate gravity for a target nine metres away.
 throwing.shots.push({x,z,h:churchGround(x,z)+y+hero.air,
   vx:flat*Math.sin(yaw),vz:-flat*Math.cos(yaw),vy:speed*Math.sin(pitch)+2.32*Math.cos(pitch),
   age:0,dir:yaw});
 bag[throwing.slot]=null;throwing.slot=-1;throwing.release=townTime;
 fight.ready=townTime+.38;hero.heading=yaw;
 refreshBag();sound.combat('swing');ui('notice').hidden=true
}
function breakGlass(b,p){
 sound.combat('glass');
 startleWalkers(b,p);
 for(let i=0;i<15;i++){
   const a=Math.random()*Math.PI*2,v=.55+Math.random()*2.2;
   throwing.shards.push({x:b.x,z:b.z,h:b.h,vx:v*Math.sin(a),vz:v*Math.cos(a),vy:Math.random()*2.8,age:0})
 }
 startleDogs(b.x,b.z,BARK_GLASS);
 startlePigeons(b.x,b.z,S_STARTLE.glass);
 if(p)damageNPC(p,35,b.dir,true)
}
function updateThrows(dt){
 if(throwing.aim&&!holdingBottle()&&townTime-throwing.release>.25)lowerAim();
 if(throwing.aim&&(!health||fly||bike.mounted))lowerAim();
 throwing.zoom+=((throwing.aim?1.55:1)-throwing.zoom)*(1-Math.exp(-16*dt));
 for(const list of [throwing.shots,throwing.shards]){
   const glass=list===throwing.shots;
   for(let i=list.length-1;i>=0;i--){
     const b=list[i],steps=glass?Math.ceil(dt*240):1;
     for(let k=0;k<steps;k++){
       const t=dt/steps;
       b.age+=t;b.x+=b.vx*t/scale;b.z+=b.vz*t/scale;
       b.h+=b.vy*t-4.905*t*t;b.vy-=9.81*t;
       const h=b.h-churchGround(b.x,b.z),floor=shopFloor(b.x,b.z);
       if(!glass){
         if(b.age>.63||h<floor)list.splice(i,1);
         continue
       }
       const blocked=h<floor+.065||!inside(b.x,b.z)||solid.hit(b.x,b.z,.13,h)||
         (h<1.6&&(trafficSolid(b.x,b.z)||parkedCars.some(car=>{
           const dx=(b.x-car.x)*scale,dz=(b.z-car.z)*scale,c=Math.cos(car.a),s=Math.sin(car.a);
           return Math.abs(dx*c+dz*s)<car.model.width/2+.08&&Math.abs(dz*c-dx*s)<car.model.length/2+.06
         })));
       const victim=!blocked&&residents.find(p=>{
         if(p.medic||p.down||p.inCar||townTime-p.hit<4.6||Math.hypot(p.x-b.x,p.z-b.z)*scale>.37)return false;
         const height=b.h-elevation(p.x,p.z)-shopFloor(p.x,p.z);
         return height>=0&&height<(!p.fighting&&['sit','beer','textSeat'].includes(p.job)?1.39:1.9)
       });
       if(blocked||victim||b.age>6){
         list.splice(i,1);breakGlass(b,victim);break
       }
     }
   }
 }
}
throwing.tick=(dt)=>updateThrows(dt);
