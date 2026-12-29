// A single F109 shares the lanes, junctions and collision checks with civilian cars.
const patrol=(()=>{
 const crew=[-1,1].map(side=>{
   resident(0,0,0,'police',0x1e3553);
   return Object.assign(residents.at(-1),{officer:true,inCar:true,side})
 });
 const c={id:traffic.length,police:true,driver:crew[0],crew,door:0,timer:0,cooldown:0,engineAt:0,cruise:5.8,alarm:false};
 const route=drivingLine([
   ...lane([planPoint(408,628),...roadPoints(6).slice(2,6)]),
   planPoint(571,558),planPoint(564,555),
   ...lane([...roadPoints(6).slice(0,5).reverse(),westStreet[2],westStreet[1],mainStreet[1],mainStreet[2],...roadPoints(5).slice(1,-1),...crossStreet.slice(2,7)]),
   planPoint(852,281),planPoint(848,274),
   ...lane([...crossStreet.slice(0,6).reverse(),westStreet[3],roadPoints(6)[1],planPoint(408,628)])
 ]);
 startLine(c,route,'patrol');traffic.push(c);return c
})();
// Camera rays use world heights. Street checks keep their fixed height above ground.
function visibleFrom(a,b,range,ray){
 const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz)*scale;
 if(d>range)return false;
 // F2 runs on demand, so sample thin obstacles even next to the lens.
 const step=ray ? .1 : .75;
 for(let i=ray?step:1;i<d;i+=step){
   const X=a.x+dx*i/d,Z=a.z+dz*i/d;
   const h=ray?ray.from+(ray.to-ray.from)*i/d-churchGround(X,Z):1.5;
   if(h<=0||solid.hit(X,Z,0,h))return false
 }
 return true
}
function reportCrime(reason){
 const c=patrol;
 if(fly||!health||c.mode!=='patrol'||!visibleFrom(c,{x,z},42))return;
 estateMemory.record('police');c.mode='respond';c.alarm=true;c.cruise=9;c.dispatchAt=townTime;
 c.scene={x,z};c.stopAt=c.travel;
 let best=Infinity;
 for(let d=c.travel;d<=Math.min(c.travel+48,c.line.length);d+=.5){
   const [u,v]=c.line.at(d),distance=Math.hypot(u-x,v-z)*scale;
   if(distance<best){best=distance;c.stopAt=d}
 }
 c.stopAt=Math.min(c.line.length,Math.max(c.travel+1,c.stopAt-3));
 notifyPlayer('POLICJA  ·  '+reason,2.4)
}
function deployPatrol(){
 const c=patrol;
 c.speed=0;c.door=1;c.mode='pursue';c.until=townTime+32;c.lost=0;
 for(const p of c.crew){
   if(p.down)continue;
   const [u,v]=carPoint(c,.45,p.side*1.48);
   Object.assign(p,{inCar:false,x:u,z:v,doorPoint:[u,v],dir:c.dir,hp:100,navAt:0,way:null,returning:false});
 }
 notifyPlayer('POLICJA  ·  Stój!',1.5)
}
// Replan on a local one-metre grid only if a wall or car blocks the direct path.
function policeStep(p,goal,dt){
 const dx=goal[0]-p.x,dz=goal[1]-p.z,d=Math.hypot(dx,dz);
 if(d*scale<.14){p.drivingWalk=false;return true}
 const open=(X,Z)=>!trafficSolid(X,Z)&&!solid.hit(X,Z,.62,1.65);
 if(townTime>=p.navAt||!p.way){
   p.navAt=townTime+.45;p.way=goal;
   const n=Math.ceil(d*scale/.44);
   for(let j=1;j<=n;j++){
     if(open(p.x+dx*j/n,p.z+dz*j/n))continue;
     const queue=[{u:0,v:0}],seen=new Set([0]);
     let best=d;
     for(let k=0;k<queue.length&&k<650&&best>1.8;k++){
       const q=queue[k];
       for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
         const u=q.u+a,v=q.v+b,key=u*2048+v;
         if(seen.has(key))continue;
         seen.add(key);
         const X=p.x+u*2,Z=p.z+v*2;
         if(!open(X,Z)||!open(X-a,Z-b))continue;
         const first=q.first||[X,Z],score=Math.hypot(X-goal[0],Z-goal[1]);
         queue.push({u,v,first});
         if(score<best||k===0&&best===d){best=score;p.way=first}
       }
     }
     break
   }
 }
 const u=p.way[0]-p.x,v=p.way[1]-p.z,len=Math.hypot(u,v);
 if(len<.1){p.way=null;return false}
 const step=Math.min(len,dt*3.65/scale),X=p.x+u*step/len,Z=p.z+v*step/len;
 p.dir=Math.atan2(u,-v);p.drivingWalk=true;
 if(open(X,Z)){p.x=X;p.z=Z;p.step+=step*scale*4.4}
 else p.way=null;
 return false
}
function patrolTick(c,dt){
 if(c.mode==='patrol'||c.mode==='respond'){
   if(c.mode==='respond'){
     if(c.travel>=c.stopAt||townTime-c.dispatchAt>7||townTime-c.dispatchAt>.8&&c.speed<.15){
       deployPatrol();return
     }
     c.cruise=Math.min(9,Math.sqrt(9*(c.stopAt-c.travel)))
   }
   moveCar(c,dt);return
 }
 if(c.mode==='pursue'){
   c.lost=c.crew.some(p=>visibleFrom(p,{x,z},36))?0:c.lost+dt;
   if(!health||fly||c.lost>5||townTime>c.until||c.crew.every(p=>p.down||townTime-p.hit<4.6)){
     c.mode='regroup';c.alarm=false;c.regroupAt=townTime;
     for(const p of c.crew){if(p.down)continue;stopFight(p);p.way=null}
   }
 }
 for(const p of c.crew){
   if(p.down||p.inCar||townTime-p.hit<4.6||townTime<p.stunned)continue;
   if(c.mode==='regroup'){
     if(p.fighting)continue;
     if(policeStep(p,p.doorPoint,dt)||townTime-c.regroupAt>25){
       p.inCar=true;p.drivingWalk=false;c.door=1
     }
     continue
   }
   if(c.door>.48)continue;
   const distance=Math.hypot(x-p.x,z-p.z)*scale;
   if(distance>1.35||trafficSolid((p.x+x)/2,(p.z+z)/2)){
     policeStep(p,[x,z],dt)
   }else{
     p.drivingWalk=false;
     if(!p.fighting){
       Object.assign(p,{fighting:true,nextPunch:townTime+.28+(p.side+1)*.32,lastHit:townTime,punchAt:0});
       fight.opponent=p
     }
   }
 }
 if(c.crew.every(p=>p.inCar||p.down)){
   c.mode='patrol';c.cruise=5.8;c.timer=1;c.blocked=0
 }
}
function patrolDecals(){
 const sheet=document.createElement('canvas');sheet.width=1024;sheet.height=512;
 const g=sheet.getContext('2d');
 for(const [i,label] of ['POLICJA','F109','HPD F857','KIA'].entries()){
   const light=i===2;
   g.fillStyle=light?'#f8f6e8':i===3?'#131a21':'#174698';g.fillRect(0,i*128,1024,128);
   g.fillStyle=light?'#151d26':'white';g.textAlign='center';g.textBaseline='middle';
   g.font='bold 98px Arial';g.save();g.translate(512,i*128+66);
   g.scale(890/g.measureText(label).width,1);g.fillText(label,0,0);g.restore()
 }
 return sheet
}
function drawPatrol(c){
 const silver='ced3d7',blue='174698',dark='192330',white='f4f6ed',glass='405968';
 function part(f,y,r,w,h,d,col,t=0,a=0,round=0){
   const [u,v]=carPoint(c,f,r);
   box(u,y,v,w,h,d,col,c.dir/rad+a,t,3+round)
 }
 part(0,.62,0,1.81,.69,4.36,silver);
 part(-1.11,1.19,0,1.66,.57,1.77,glass,4);
 part(-.71,1.49,0,1.68,.09,2.73,silver);
 part(-.19,1.19,0,1.62,.55,.09,dark);
 part(.89,1.009,0,1.62,.093,.37,dark);
 part(.644,1.432,0,1.56,.053,.12,glass);
 part(-2.024,1.21,0,1.58,.51,.055,glass,47);
 part(-.14,1.18,0,1.71,.56,.11,dark);
 part(-1.27,1.18,0,1.71,.56,.1,dark);
 part(1.63,.98,0,1.44,.05,1.04,blue,44);
 part(2.19,.76,0,.92,.3,.04,dark);
 part(2.2,.43,0,1.41,.2,.04,dark);
 part(2.22,.78,0,.21,.095,.03,dark,43);
 part(-2.2,.8,0,1.78,.26,.05,blue);
 part(-2.24,.8,0,1.04,.23,.04,blue,40,180);
 part(-2.24,.8,.68,.39,.2,.04,blue,41,180);
 part(-2.08,1.45,0,1.69,.06,.22,dark);
 const flash=c.alarm&&Math.floor(townTime*9)%2===0;
 part(.17,1.59,0,1.47,.085,.31,dark);
 part(.17,1.72,0,.6,.19,.28,blue,40);
 part(.17,1.83,0,1.47,.04,.32,dark);
 for(const j of [-1,1]){
   const lit=c.alarm&&flash===(j===1);
   part(.17,1.72,j*.51,.43,.19,.3,lit?'75dfff':'1647ae',lit?45:0);
   part(-.71,1.575,j*.68,.05,.07,2.44,'6d7780');
   part(.871,1.21,j*.802,.077,.51,.079,silver,46);
   part(.856,1.21,j*.802,.079,.51,.018,glass,46);
   part(.32,1.016,j*.811,.076,.085,.93,dark);
   part(.06,1.219,j*.4,.47,.38,.16,dark);
   if(c.crew[j===1?1:0].inCar){
     part(.31,1.084,j*.395,.45,.32,.26,'1d3350',0,0,1);
     part(.356,1.273,j*.395,.211,.224,.205,j===1?'cb926e':'e6ac88',0,0,1);
     part(.35,1.378,j*.395,.255,.097,.238,'172a47',0,0,1);
     part(.464,1.348,j*.395,.219,.027,.123,dark);
     for(const k of [-1,1])part(.451,1.28,j*.395+k*.044,.021,.022,.021,dark)
   }
   part(-1.99,1.15,j*.824,.11,.63,.18,'ba202b');
   part(-2.18,.79,j*.76,.28,.36,.1,'dc232a',95);
   part(2.18,.82,j*.68,.42,.23,.08,white,94);
   part(j*2.235,.565,0,.55,.135,.04,white,42,j===1?0:180);
   part(1.02,1.02,j*.96,.23,.14,.17,silver);
   part(.02,.81,j*.911,.018,.305,4.21,blue);
   for(let i=0;i<26;i++)for(const h of [.67,.948])part(-2+i*.16,h,j*.925,.017,.041,.117,white);
   part(.48,.81,j*.934,1.03,.22,.02,blue,40,j*90);
   part(-1.73,.81,j*.934,.56,.195,.02,blue,41,j*90);
   part(-.6,.81,j*.933,.021,.143,.143,white,0,0,1);
   for(const k of [-1,1]){
     part(k*.56-.43,.965,j*.938,.04,.05,.17,dark);
     part(k*1.41,.35,j*.84,.32,.7,.7,'212328',0,0,1);
     part(k*1.41,.35,j*1.004,.035,.47,.47,silver,0,0,1);
     for(let i=0;i<5;i++){
       const a=i*Math.PI*.4;
       part(k*1.41+.135*Math.sin(a),.35+.135*Math.cos(a),j*1.025,.018,.086,.086,dark,0,0,1)
     }
   }
   if(c.door>0){
     const a=Math.sin(c.door*Math.PI)*1.08,r=j*(.9+.53*Math.sin(a)),f=1-.53*Math.cos(a);
     part(f,.63,r,.07,.69,1.06,silver,0,-j*a/rad);
     part(f,1.19,r,.055,.47,1.02,glass,4,-j*a/rad)
   }
 }
}
