// Coordinates use map pixels. Route lengths, clearances and speeds use metres.
const rescueQueue=[],ambulance={
 mode:'idle',alarm:false,lights:false,door:0,rear:0,
 crew:[-1,1].map(side=>{
   resident(0,0,0,'medic',0xef421d);
   return Object.assign(residents.at(-1),{medic:true,inCar:true,side})
 })
};
function callAmbulance(p){
 endConversation(p);
 Object.assign(p,{down:true,returning:false,drivingWalk:false,wait:0,hp:0,greetUntil:0});
 if(p.officer){
   const a=p.fall??p.dir;
   let bx=p.x+Math.cos(a)*.5/scale,bz=p.z+Math.sin(a)*.5/scale;
   if(!inside(bx,bz)||solid.some(t=>t(bx,bz,1,.35)))[bx,bz]=[p.x,p.z];
   spawnBaton(bx,bz,0,p)
 }
 rescueQueue.push({patient:p,ready:townTime+5});
 notifyPlayer('112 · Wezwano pogotowie',2.4)
}
const rescueDistance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])*scale;
let rescueRoads;
function emergencyNetwork(){
 const cells=new Map(),nodes=[],queue=[];
 // Join nearby road samples at junctions. Route each node to its nearest exit.
 for(const [width,...pts] of roads){
   let last;
   function add(x,z){
     const pos=[x,z],i=Math.floor(x*scale/6),j=Math.floor(z*scale/6);
     const node={pos,links:[],cost:Infinity};
     for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++){
       for(const q of cells.get(u*8192+v)||[]){
         const d=rescueDistance(pos,q.pos);
         if(q===last||d<4.6){node.links.push([q,d]);q.links.push([node,d])}
       }
     }
     const key=i*8192+j;
     if(!cells.has(key))cells.set(key,[]);
     cells.get(key).push(node);nodes.push(node);last=node;
     if(!inside(x,z)){node.cost=0;queue.push(node)}
   }
   add(pts[0],pts[1]);
   for(let k=2;k<pts.length;k+=2){
     const x=pts[k-2],z=pts[k-1],dx=pts[k]-x,dz=pts[k+1]-z;
     const n=Math.ceil(Math.hypot(dx,dz)*scale/3.6);
     for(let i=1;i<=n;i++)add(x+dx*i/n,z+dz*i/n)
   }
 }
 for(let i=0;i<queue.length;i++){
   const p=queue[i];
   for(const [q,d] of p.links)if(q.cost>p.cost+d+.001){
     q.cost=p.cost+d;q.exit=p;queue.push(q)
   }
 }
 return nodes.filter(q=>q.exit)
}
function dispatchEmergency(c,p){
 rescueRoads??=emergencyNetwork();
 const goal=[p.x,p.z];
 const candidates=rescueRoads.map(q=>[q,rescueDistance(q.pos,goal)]).sort((a,b)=>a[1]-b[1]);
 let best=Infinity,route;
 for(const [q,d] of candidates){
   if(d>best+6)break;
   const path=[q.pos];
   for(let n=q.exit;n;n=n.exit)if(rescueDistance(n.pos,path.at(-1))>.1)path.push(n.pos);
   if(path.length<2)continue;
   const [u,v]=path[0],[a,b]=path[1];
   const car={x:u,z:v,dir:Math.atan2(a-u,v-b)};
   const rear=carPoint(car,-4.7,0);
   let score=rescueDistance(goal,rear);
   if(score>=best)continue;
   if(d<3.6||!inside(...rear)||solid.some(t=>t(...rear,1.7,1.5)||t(u,v,2,1.5)))score+=40;
   // Reserve clear space at the rear for the open doors and stretcher.
   if(parkedCars.some(t=>{
     const [f,r]=localCar(car,t.x,t.z);
     return f>-8.5&&f<5.4&&Math.abs(r)<2.55
   }))score+=32;
   if(traffic.some(t=>{
     if(t.mode==='away')return false;
     const [f,r]=localCar(car,t.x,t.z);
     return f>-9&&f<5.5&&Math.abs(r)<2.4
   }))score+=12;
   if(score>=best)continue;
   // Trace the most nearly straight approach behind the stopping point.
   let n=q,prev=path[1],length=0;
   const seen=new Set(),approach=[];
   while(length<115){
     seen.add(n);
     const dx=n.pos[0]-prev[0],dz=n.pos[1]-prev[1];
     let next,weight=-.15;
     for(const [m,r] of n.links){
       if(seen.has(m)||r<.3)continue;
       const dot=((m.pos[0]-n.pos[0])*dx+(m.pos[1]-n.pos[1])*dz)*scale/(r*Math.hypot(dx,dz));
       if(dot>weight){weight=dot;next=m}
     }
     if(!next)break;
     length+=rescueDistance(n.pos,next.pos);
     approach.unshift(next.pos);prev=n.pos;n=next
   }
   score+=Math.max(0,65-length)*.45;
   if(score<best){best=score;route={approach,path}}
 }
 const {approach,path}=route;
 const [a,b]=path.at(-2),[u,v]=path.at(-1),k=22/rescueDistance([a,b],[u,v]);
 path.push([u+(u-a)*k,v+(v-b)*k]);
 if(!approach.length)approach.push([2*path[0][0]-path[1][0],2*path[0][1]-path[1][1]]);
 Object.assign(c,{patient:p,outbound:drivingLine(path),alarm:true,lights:true});
 startLine(c,drivingLine([...approach,path[0]]),'arrive')
}
// Cache static collision tests in local cells for stretcher navigation.
function rescueWalk(start,end){
 const cache=new Map(),dist=rescueDistance(start,end);
 if(dist<.1)return drivingLine([start,[end[0]+.3,end[1]]]);
 function clear(u,v){
   const key=u*8192+v;
   if(cache.has(key))return cache.get(key);
   const X=start[0]+u*1.7,Z=start[1]+v*1.7;
   const ok=!solid.some(test=>test(X,Z,.85,1.5))&&!parkedCars.some(car=>{
     if(Math.abs(X-car.x)>7||Math.abs(Z-car.z)>7)return false;
     const dx=(X-car.x)*scale,dz=(Z-car.z)*scale,c=Math.cos(car.a),s=Math.sin(car.a);
     return Math.abs(dx*c+dz*s)<1.21&&Math.abs(dz*c-dx*s)<2.42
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
function rescueStage(c,mode){
 c.mode=mode;c.elapsed=0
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
function updateAmbulance(dt){
 const c=ambulance;
 if(c.mode==='idle'){
   if(rescueQueue.length&&townTime>=rescueQueue[0].ready)dispatchEmergency(c,rescueQueue.shift().patient);
   return
 }
 const p=c.patient;
 if(c.mode==='arrive'||c.mode==='depart'){
   const remaining=c.line.length-c.travel;
   c.speed=Math.min(16,c.speed+dt*5,c.mode==='arrive'?Math.max(.7,Math.sqrt(10*remaining)):16);
   c.travel=Math.min(c.line.length,c.travel+dt*c.speed);setPose(c);
   if(c.travel<c.line.length)return;
   if(c.mode==='depart'){finishRescue(c);return}
   c.speed=0;c.alarm=false;
   const start=carPoint(c,-4.7,0);
   c.walk=rescueWalk(start,carPoint({...p,dir:p.fall},.86,0));
   c.bed={x:start[0],z:start[1],dir:c.dir,height:.78};
   rescueStage(c,'exit');return
 }
 c.elapsed+=dt;
 const t=c.elapsed,bed=c.bed,L=c.walk.length;
 if(c.mode==='exit'){
   c.door=clamp(Math.sin(Math.min(1,t/1.5)*Math.PI),0,1);
   c.rear=clamp(t-1,0,1);
   if(t>.55)crewToRear(c,clamp((t-.55)/2.65,0,1));
   if(t>=3.2)rescueStage(c,'reach')
 }else if(c.mode==='reach'){
   stretcherPose(c,Math.min(L,t*2.7),dt);
   if(t*2.7>=L)rescueStage(c,'lift')
 }else if(c.mode==='lift'){
   const bend=clamp(t/.9,0,1)-clamp((t-1.8)/1.2,0,1);
   bed.height=.78-.68*bend;
   for(const m of c.crew){m.bend=bend;m.drivingWalk=false}
   if(t>=.9){
     p.bed=bed;
     bed.lift=clamp((t-.9)/.8,0,1)
   }
   if(t>=3)rescueStage(c,'carry')
 }else if(c.mode==='carry'){
   stretcherPose(c,Math.max(0,L-t*1.85),dt);
   if(t*1.85>=L)rescueStage(c,'load')
 }else if(c.mode==='load'){
   const k=clamp(t/1.9,0,1);
   bed.dir+=clamp(Math.atan2(Math.sin(c.dir-bed.dir),Math.cos(c.dir-bed.dir)),-dt*4,dt*4);
   [bed.x,bed.z]=carPoint(c,-4.7+3.45*k,0);
   for(const m of c.crew){
     m.grip=false;m.drivingWalk=true;m.step+=dt*6;
     const target=carPoint(c,-3.55,m.side*1.36);
     m.x+=(target[0]-m.x)*Math.min(1,dt*4);m.z+=(target[1]-m.z)*Math.min(1,dt*4);m.dir=c.dir
   }
   if(k===1){const b=batons.find(b=>b.owner===p);if(b)removeBaton(b);p.inCar=true;p.bed=null;[bed.x,bed.z]=carPoint(c,-4.7,0);rescueStage(c,'board')}
 }else if(c.mode==='board'){
   c.rear=clamp(1-t,0,1);c.door=Math.sin(Math.PI*clamp((t-1.25)/1.55,0,1));
   for(const m of c.crew){
     [m.x,m.z]=carPoint(c,-3.55+4.7*clamp(t/2.25,0,1),m.side*1.5);
     m.step+=dt*8;m.inCar=t>2.25
   }
   if(t>=2.8){c.bed=null;c.door=0;c.alarm=true;startLine(c,c.outbound,'depart')}
 }
}

// Decals share one atlas. Each row is mapped to the front of a thin panel.
function rescueAtlas(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
 const g=canvas.getContext('2d');
 for(let i=0;i<4;i++){
   g.save();g.translate(512,128+i*256);
   g.fillStyle=i===3?'#143977':'#fafbf9';g.fillRect(-512,-128,1024,256);
   g.fillStyle=i===0||i===2?'#ce1021':i===1?'#103c86':'white';
   g.textAlign='center';g.textBaseline='middle';
   if(i===1){
     
     for(let k=0;k<3;k++){g.fillRect(-32,-115,64,230);g.rotate(Math.PI/3)}
     g.fillStyle='white';g.fillRect(-5,-83,10,166);
     g.strokeStyle='white';g.lineWidth=7;g.beginPath();
     for(let y=-68;y<66;y++)g.lineTo(Math.sin(y*.086)*19,y);
     g.stroke()
   }else if(i===2){
     g.strokeStyle=g.fillStyle;g.lineWidth=13;g.beginPath();g.arc(0,0,108,0,2*Math.PI);g.stroke();
     g.font='bold 174px Arial';g.fillText('S',0,8)
   }else{
     const label=i===0?'AMBULANS':'RATOWNICTWO MEDYCZNE';
     g.font='900 215px Arial';g.scale(970/g.measureText(label).width,1);g.fillText(label,0,9)
   }
   g.restore()
 }
 return canvas
}
function drawAmbulance(){
 const c=ambulance;
 if(c.mode==='idle')return;
 const white='f6f7f5',navy='123a85',red='ea1b23',dark='222933',silver='bcc4c9',glass='324c60';
 function part(f,y,r,w,h,d,color,t=0,turn=0,round=0){
   const [u,v]=carPoint(c,f,r);
   box(u,y,v,w,h,d,color,c.dir/rad+turn,t,3+round)
 }
 fixedLevel=elevation(c.x,c.z);
 part(0,.69,0,2.03,.73,5.84,white);
 part(-.84,1.58,0,2.04,1.93,4.14,white);
 part(-.6,2.57,0,1.94,.12,4.46,white);
 part(1.59,1.21,0,1.99,.53,1.72,white);
 part(1.59,1.89,0,1.94,.89,1.32,glass,81);
 part(1.01,2.39,0,1.98,.31,1.41,white,81);
 part(2.51,1.16,0,1.96,.28,.84,white,82);
 part(2.47,1.312,0,1.43,.018,.37,white,84);
 part(2.94,.89,0,1.1,.49,.055,dark);
 part(2.94,.49,0,2.04,.23,.13,dark);
 part(2.8,.49,0,2.055,.24,.31,dark);
 part(2.992,.74,0,1.16,.038,.038,red);
 for(let h of [.73,.87,1.01])part(2.98,h,0,1.05,.029,.035,silver);
 part(3.01,.88,0,.2,.2,.05,silver,0,0,1);
 part(2.99,.56,0,.48,.125,.04,white);
 part(-2.95,.41,0,2.05,.18,.18,dark);
 part(-2.94,1.49,0,1.83,1.83,.04,'1e2935');
 part(.96,2.69,0,1.55,.09,.33,dark);
 part(.96,2.79,0,.86,.12,.28,navy);
 part(1.82,2.39,0,1.53,.21,.03,white,85);
 for(const j of [-1,1]){
   const flash=(Math.floor(townTime*10)+(j===1?3:0))%6;
   const lit=c.lights&&(flash===0||flash===2),blue=lit?'90efff':'133bb1',light=lit?45:0;
   part(.96,2.8,j*.6,.54,.19,.32,blue,light);
   part(-2.68,2.7,j*.78,.31,.16,.29,blue,light);
   part(3.01,.88,j*.36,.16,.073,.04,blue,light);
   part(2.45,.95,j*1.024,.018,.17,.85,red);
   part(2.45,1.12,j*1.024,.018,.14,.85,navy);
   part(2.94,1,j*.77,.42,.29,.07,'fff6d8',94);
   part(2.93,1.09,j*.944,.08,.096,.09,'ff9423');
   part(-2.96,1.03,j*.972,.122,.74,.1,red,95);
   part(-2.97,1.13,j*.972,.128,.14,.12,white);
   part(-.84,2.34,j*1.03,.024,.15,4.12,red);
   part(-.87,1.33,j*1.03,.025,.21,4.08,navy);
   part(-.87,1.03,j*1.03,.024,.35,4.08,red);
   part(-.87,.68,j*1.03,.026,.18,4.08,dark);
   part(-1.28,1.335,j*1.048,2.19,.155,.018,navy,88,j*90);
   part(-2.13,1.85,j*1.038,.64,.64,.018,white,86,j*90);
   part(-.32,1.85,j*1.038,.54,.54,.018,white,87,j*90);
   part(.34,1.52,j*1.04,.025,.047,.21,dark);
   part(.5,1.84,j*1.03,.018,1.23,.019,silver);
   part(2.257,1.887,j*.981,.08,.91,.066,white,81);
   part(1.035,1.82,j*1.034,.046,.83,.09,white);
   part(1.19,1.52,j*1.055,.052,.045,.18,dark);
   part(2.08,1.69,j*1.145,.21,.32,.16,dark);
   const angle=c.door*1.13,F=2.21-.61*Math.cos(angle),R=j*(1.008+.61*Math.sin(angle));
   for(const [h,H,col] of [[1.03,.94,white],[1.84,.72,glass],[1.33,.2,navy],[1.03,.34,red],[.68,.17,dark]]){
     part(F,h,R+(col===red||col===navy||col===dark?j*.022:0),.044,H,1.22,col,0,-j*angle/rad)
   }
   if(c.door<.05)part(1.55,1.22,j*1.062,.37,.37,.015,white,86,j*90);
   const a=c.rear*1.63,r=j*(.91-.447*Math.cos(a)),f=-2.99-.447*Math.sin(a);
   for(const [h,H,col] of [[1.52,1.91,white],[1.85,.57,glass],[1.33,.2,navy],[1.03,.34,red]]){
     part(f-(col===white?0:.036),h,r,.891,H,.054,col,0,180+j*a/rad)
   }
   for(const axle of [-1.89,1.94]){
     part(axle,.421,j*.942,.33,.84,.84,'191e24',0,0,1);
     part(axle,.421,j*1.105,.056,.55,.55,silver,0,0,1);
     part(axle,.421,j*1.137,.023,.255,.255,dark,0,0,1);
     for(let i=0;i<7;i++){
       const t=i*Math.PI*2/7+c.travel/.42;
       part(axle+.194*Math.cos(t),.421+.194*Math.sin(t),j*1.14,.017,.067,.067,dark,0,0,1)
     }
   }
 }
 fixedLevel=null;
 const b=c.bed;
 if(!b||c.mode==='board'||c.mode==='exit'&&c.elapsed<2.6)return;
 function bar(f,h,r,w,H,d,color){
   const [u,v]=carPoint(b,f,r);box(u,b.height+h,v,w,H,d,color,b.dir/rad,0,3)
 }
 bar(0,0,0,.61,.09,1.95,'ee771b');
 bar(0,.068,0,.56,.07,1.86,'e4f1ed');
 for(const j of [-1,1]){
   bar(0,-.02,j*.26,.044,.05,2.38,silver);
   bar(0,.14,j*.31,.038,.045,1.24,silver);
   for(const k of [-1,1])bar(.59*k,.073,j*.31,.034,.15,.035,silver)
 }
}
ambulance.tick=(dt)=>updateAmbulance(dt);
