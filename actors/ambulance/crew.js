// Ambulance crew: the stretcher navigation, the crew poses and the rescue handover (the dispatch and the vehicle live in actors/ambulance.js).
// Cache static collision tests in local cells for stretcher navigation.
function rescueWalk(start,end){
 const cache=new Map(),dist=rescueDistance(start,end);
 if(dist<.1)return drivingLine([start,[end[0]+.3,end[1]]]);
 function clear(u,v){
   const key=u*8192+v;
   if(cache.has(key))return cache.get(key);
   const X=start[0]+u*1.7,Z=start[1]+v*1.7;
   const ok=!solid.hit(X,Z,.85,1.5)&&!parkedCars.some(car=>{
     if(Math.abs(X-car.x)>7||Math.abs(Z-car.z)>7)return false;
     const dx=(X-car.x)*scale,dz=(Z-car.z)*scale,c=Math.cos(car.a),s=Math.sin(car.a);
     return Math.abs(dx*c+dz*s)<car.model.width/2+.31&&Math.abs(dz*c-dx*s)<car.model.length/2+.35
   });
   cache.set(key,ok);return ok
 }
 const root={u:0,v:0,pos:start,g:0,h:dist},open=[root],cost=new Map([[0,0]]);
 let best=root;
 for(let i=0;open.length&&i<2400;i++){
   let idx=0;
   for(let j=1;j<open.length;j++)if(open[j].f<open[idx].f)idx=j;
   const q=open[idx];open[idx]=open.at(-1);open.pop();
   if(q.h<best.h)best=q;
   if(q.h<.85)break;
   for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
     const u=q.u+a,v=q.v+b,key=u*8192+v,g=q.g+Math.hypot(a,b)*1.7*scale;
     if(cost.get(key)<=g||!clear(u,v)||a&&b&&(!clear(u,q.v)||!clear(q.u,v)))continue;
     const pos=[start[0]+u*1.7,start[1]+v*1.7],h=rescueDistance(pos,end);
     open.push({u,v,pos,g,h,f:g+h*1.15,parent:q});cost.set(key,g)
   }
 }
 const points=[end];
 for(let q=best;q;q=q.parent)if(rescueDistance(q.pos,points[0])>.08)points.unshift(q.pos);
 return drivingLine(points)
}
function stretcherPose(c,d,dt){
 const line=c.walk,[u,v]=line.at(d),[a,b]=line.at(d-.85),[e,f]=line.at(d+.85);
 const bed=c.bed;
 bed.x=u;bed.z=v;
 const goal=Math.atan2(e-a,b-f);
 bed.dir+=clamp(Math.atan2(Math.sin(goal-bed.dir),Math.cos(goal-bed.dir)),-5*dt,5*dt);
 for(const m of c.crew){
   const [X,Z]=carPoint(bed,m.side*1.19,0);
   m.step+=Math.hypot(m.x-X,m.z-Z)*scale*4.5;
   m.x=X;m.z=Z;m.dir=bed.dir+(m.side===1?Math.PI:0);
   m.drivingWalk=c.mode==='reach'||c.mode==='carry';m.grip=true
 }
}
function crewToRear(c,t){
 for(const m of c.crew){
   const a=carPoint(c,1.15,m.side*1.5),b=carPoint(c,-3.3,m.side*1.5),d=carPoint(c.bed,m.side*1.19,0);
   const [from,to,k]=t<.67?[a,b,t/.67]:[b,d,(t-.67)/.33];
   const X=from[0]+(to[0]-from[0])*k,Z=from[1]+(to[1]-from[1])*k;
   if(!m.inCar){m.step+=Math.hypot(m.x-X,m.z-Z)*scale*4.5;m.dir=Math.atan2(X-m.x,m.z-Z)}
   Object.assign(m,{x:X,z:Z,inCar:false,drivingWalk:true,grip:false})
 }
}
function finishRescue(c){
 const p=c.patient;
 // Refill essential posts only once the transport has left the district.
 if(p.driver||p.officer||p.job==='cashier'||p.job==='customer'||p.job==='walk'&&!p.direction){
   if(p.home)Object.assign(p,p.home);
   Object.assign(p,{home:null,down:false,hit:-99,hp:100,wait:0,stunned:0,inCar:!!p.officer});
   if(p.driver){
     const car=traffic.find(q=>q.driver===p);
     if(car){car.mode='away';car.timer=3;p.inCar=true}
   }
 }else p.inCar=true;
 Object.assign(c,{patient:null,mode:'idle',alarm:false,lights:false,speed:0})
}
