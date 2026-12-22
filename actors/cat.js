// Each population slot keeps its coat when a distant cat is replaced.
const cats=[],catCoats=[0xcf8a3f,0xcf8a3f,0x24211e,0xd8d1c3];
let nextCatSpawn=0;
const catRange=(a,b)=>a+(b-a)*Math.random();
const catDistance=(p,X=x,Z=z)=>Math.hypot(p.x-X,p.z-Z)*scale;
function catClear(X,Z){
 return inside(X,Z)&&!solid.some(t=>t(X,Z,.4,.9))&&
   !parkedCars.some(c=>Math.abs(c.x-X)*scale<2.2&&catDistance(c,X,Z)<2.2)
}
function catPoint(X,Z,radius,near=false){
 for(let i=0;i<6;i++){
   const a=near?yaw+[0,1,-1,2,-2,3][i]*Math.PI/3:catRange(0,2*Math.PI);
   const r=radius*(near?1:Math.random())/scale;
   const u=X+r*Math.sin(a),v=Z-r*Math.cos(a);
   if(catClear(u,v))return {x:u,z:v}
 }
}
function sleepCat(p){
 p.state='sleep';p.until=townTime+(daylight.night>=.55?catRange(8,20):catRange(20,50))
}
function walkCat(p){
 p.state='walk';p.target=null;p.until=townTime+catRange(1,4);
 p.stops=Math.floor(catRange(2,5));p.meowAt=townTime+catRange(6,14)
}
function spawnCat(anchor,slot){
 const p={...anchor,anchor,slot,color:catCoats[slot],dir:catRange(0,2*Math.PI),
   engaged:false,immune:0,cooldown:0,phase:0,moving:false};
 p.engaged=catDistance(p)<12;
 if(Math.random()<.5)sleepCat(p);else walkCat(p);
 cats.push(p)
}
function spawnCatNearPlayer(){
 const point=catPoint(x,z,2,true);
 if(!point)return false;
 if(cats.length===catCoats.length){
   const far=cats.reduce((a,b)=>catDistance(a)>catDistance(b)?a:b);
   cats.splice(cats.indexOf(far),1)
 }
 spawnCat(point,catCoats.findIndex((_,i)=>!cats.some(p=>p.slot===i)));
 return true
}
function nearCat(){
 if(fly||bike.mounted||drone.view||!health||meal||holdingBottle())return;
 let nearest,d=1.5;
 for(const p of cats){
   if((p.state!=='sleep'&&p.state!=='walk')||townTime<p.immune||townTime<p.cooldown)continue;
   const dist=catDistance(p);
   if(dist<=d){nearest=p;d=dist}
 }
 return nearest
}
function petCat(){
 const p=nearCat();
 if(!p)return false;
 p.state='pet';p.until=townTime+3.5;p.moving=false;
 sound.purr(p.x,p.z,3.5);sound.meow(p.x,p.z);
 return true
}
function fleeCat(p,threat,duration){
 p.state='flee';p.until=townTime+duration;
 p.dir=Math.atan2(p.x-threat.x,threat.z-p.z);
 sound.meow(p.x,p.z)
}
function checkCatImpacts(){
 if(!bike.mounted||bike.speed<1.05||bike.air>.3)return;
 const s=Math.sin(bike.dir),c=Math.cos(bike.dir);
 for(const p of cats){
   if(p.state==='down'||townTime<p.immune)continue;
   const dx=(p.x-bike.x)*scale,dz=(p.z-bike.z)*scale,along=dx*s-dz*c;
   if(along<-.5||along>.8||Math.abs(dx*c+dz*s)>.45)continue;
   p.state='down';p.until=townTime+1.5;p.immune=townTime+30;p.moving=false;
   sound.meow(p.x,p.z,true)
 }
}
function moveCat(p,step){
 const X=p.x+Math.sin(p.dir)*step/scale,Z=p.z-Math.cos(p.dir)*step/scale;
 if(!catClear(X,Z))return false;
 p.x=X;p.z=Z;p.moving=true;p.phase+=step*10;
 return true
}
function strollCat(p,dt,night){
 if(!night)p.meowAt=0;
 else if(!p.meowAt||townTime>=p.meowAt){
   if(p.meowAt)sound.meow(p.x,p.z);
   p.meowAt=townTime+catRange(6,14)
 }
 if(townTime<p.until)return;
 if(!p.stops)return sleepCat(p);
 p.target??=catPoint(p.anchor.x,p.anchor.z,12);
 if(p.target){
   const d=catDistance(p,p.target.x,p.target.z),step=dt*(night?1.4:1.1);
   p.dir=Math.atan2(p.target.x-p.x,p.z-p.target.z);
   if(moveCat(p,Math.min(d,step))&&d>step)return
 }
 p.target=null;p.stops--;p.until=townTime+catRange(1,4)
}
function updateCats(dt){
 const night=daylight.night>=.55;
 const running=!fly&&!drone.view&&!bike.mounted&&health&&(keys.has('ShiftLeft')||keys.has('ShiftRight'))&&
   (keys.has('KeyW')!==keys.has('KeyS')||keys.has('KeyA')!==keys.has('KeyD'));
 for(let i=cats.length-1;i>=0;i--){
   const p=cats[i],d=catDistance(p);
   p.moving=false;
   if(d<12)p.engaged=true;
   if(d>(p.engaged?40:250)){cats.splice(i,1);continue}
   if(p.state==='down'){
     if(townTime<p.until)continue;
     fleeCat(p,bike,6)
   }
   if(p.state==='pet'){
     if(townTime<p.until)continue;
     p.cooldown=townTime+10;sleepCat(p)
   }
   if(p.state==='flee'){
     if(townTime<p.until){moveCat(p,3.8*dt);continue}
     walkCat(p)
   }
   if(p.engaged&&d>12&&p.state!=='leave'){
     p.state='leave';p.until=townTime+10
   }
   if(p.state==='leave'){
     if(townTime>=p.until){cats.splice(i,1);continue}
     p.dir=Math.atan2(p.x-x,z-p.z);moveCat(p,1.6*dt);continue
   }
   const threat=bike.mounted&&catDistance(p,bike.x,bike.z)<6?bike:running&&d<3?{x,z}:
     traffic.find(c=>c.mode!=='away'&&c.mode!=='parked'&&catDistance(p,c.x,c.z)<4);
   if(threat){fleeCat(p,threat,catRange(2.5,4));continue}
   if(p.state==='sleep'&&townTime>=p.until)walkCat(p);
   if(p.state==='walk')strollCat(p,dt,night)
 }
 if(townTime>=nextCatSpawn){
   nextCatSpawn=townTime+5;
   catCoats.forEach((_,slot)=>{
     if(cats.some(p=>p.slot===slot))return;
     const anchor=catPoint(x,z,200);
     if(anchor)spawnCat(anchor,slot)
   })
 }
}

function drawCats(eye,segment){
 for(const p of cats){
   const X=(p.x-470)*scale,Z=(p.z-310)*scale;
   if(eye[1]<40&&Math.hypot(X-eye[0],Z-eye[2])>115)continue;
   const s=Math.sin(p.dir),c=Math.cos(p.dir),base=shopFloor(p.x,p.z);
   const point=(f,h,r=0)=>[X+f*s+r*c,base+h,Z-f*c+r*s];
   const rod=(a,b,r,end=r)=>segment(a,b,r,p.color,end);
   const curled=p.state==='sleep',down=p.state==='down',pet=p.state==='pet',run=p.state==='flee';
   const stride=p.moving?Math.sin(p.phase):0;
   const h=down?.085:curled?.105:pet?.15:.28+.018*Math.abs(stride);
   const rump=curled?point(-.12,h,.07):point(-.275,h);
   const chest=curled?point(.13,h,.07):point(.275,h);
   if(curled){
     const back=point(0,h,-.115);
     rod(rump,back,.1,.115);rod(back,chest,.115,.095)
   }else rod(rump,chest,.09);
   const head=curled?point(.025,.15,.125):point(pet?.32:.405,down?.08:pet?.305:h+.09);
   rod(chest,head,.068,.093);
   for(const side of [-1,1]){
     const ear=[head[0]+side*.052*c,head[1]+.055,head[2]+side*.052*s];
     rod(ear,[ear[0]-.018*s,ear[1]+.05,ear[2]+.018*c],.032,.003);
     for(const end of [-1,1]){
       const f=end*(curled?.09:.21),swing=side*end*stride;
       const foot=down?point(f,.025,side*.26):curled||pet?point(f*.65,.026,side*.07):
         point(f+swing*(run?.125:.075),.022+(p.moving?.055*Math.max(0,side*end*Math.cos(p.phase)):0),side*.054);
       rod(point(f,h,side*.05),foot,.025)
     }
   }
   const hz=curled?.8:run?4:1.2;
   let tail=rump;
   for(let j=0;j<3;j++){
     const wave=down?0:Math.sin(townTime*2*Math.PI*hz+p.slot-j*.55);
     const angle=curled?1.5-j*.82+.13*wave:Math.PI+.35*wave;
     const lift=pet?1.32+.17*wave:curled||down?0:run?.1:.38+.23*wave;
     const len=.1*Math.cos(lift),f=len*Math.cos(angle),r=len*Math.sin(angle);
     const tip=[tail[0]+f*s+r*c,tail[1]+.1*Math.sin(lift),tail[2]-f*c+r*s];
     rod(tail,tip,.021-j*.003,.018-j*.003);tail=tip
   }
 }
}
const cat={tick(dt){updateCats(dt)}};
