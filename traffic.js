// Distances on the driving lines are metres. Lane offsets are plan pixels.
batches.push([],[]);
const traffic=[],trafficPick=a=>a[Math.floor(Math.random()*a.length)];
function roadPoints(n){
 const [, ...p]=roads[n],out=[];
 for(let i=0;i<p.length;i+=2)out.push([p[i],p[i+1]]);
 return out
}
function lane(points,offset=3.9){
 const dense=[];
 for(let i=0;i<points.length;i++){
   const [u,v]=points[i];
   if(i){
     const [a,b]=points[i-1],len=Math.hypot(u-a,v-b);
     if(len>25){
       const k=11/len;
       dense.push([a+(u-a)*k,b+(v-b)*k],[u+(a-u)*k,v+(b-v)*k])
     }
   }
   dense.push([u,v])
 }
 points=dense;
 return points.map(([x,z],i)=>{
   const a=points[i-1]||points[i],b=points[i+1]||points[i];
   const left=Math.hypot(x-a[0],z-a[1])||1,right=Math.hypot(b[0]-x,b[1]-z)||1;
   const dx=(x-a[0])/left+(b[0]-x)/right,dz=(z-a[1])/left+(b[1]-z)/right;
   const len=Math.hypot(dx,dz);
   const r=offset/planScale/len*(i&&i<points.length-1?Math.min(1.5,2/len):1);
   return [x-dz*r,z+dx*r]
 })
}
const planPoint=(x,z)=>[x/planScale,(z-27)/planScale];
function drivingLine(points){
 const nodes=[],lengths=[];
 function add(q){
   const p=nodes.at(-1),d=p?Math.hypot(q[0]-p[0],q[1]-p[1])*scale:0;
   if(p&&d<.001)return;
   nodes.push(q);lengths.push((lengths.at(-1)||0)+d)
 }
 add(points[0]);
 for(let i=1;i<points.length-1;i++){
   const p=points[i];
   function trim(q){
     const u=q[0]-p[0],v=q[1]-p[1],k=Math.min(.46,9/(Math.hypot(u,v)||1));
     return [p[0]+u*k,p[1]+v*k]
   }
   const a=trim(points[i-1]),b=trim(points[i+1]);
   for(let j=0;j<=8;j++){
     const t=j/8,s=1-t;
     add([s*s*a[0]+2*t*s*p[0]+t*t*b[0],s*s*a[1]+2*t*s*p[1]+t*t*b[1]])
   }
 }
 add(points.at(-1));
 const length=lengths.at(-1);
 function at(d){
   d=clamp(d,0,length);
   let i=1,h=nodes.length-1;
   while(i<h){const mid=(i+h)>>1;if(lengths[mid]<d)i=mid+1;else h=mid}
   const t=(d-lengths[i-1])/(lengths[i]-lengths[i-1]);
   return [nodes[i-1][0]*(1-t)+nodes[i][0]*t,nodes[i-1][1]*(1-t)+nodes[i][1]*t]
 }
 return {length,at}
}
const mainStreet=roadPoints(0),westStreet=roadPoints(3),crossStreet=roadPoints(4);
const throughLines=[
 mainStreet,[...mainStreet.slice(0,2),...westStreet.slice(1)],
 [westStreet.at(-1),westStreet[3],crossStreet[0],...crossStreet.slice(1)],
 [...mainStreet.slice(0,3),...roadPoints(5).slice(1),...crossStreet.slice(2)],
 [mainStreet[0],mainStreet[1],westStreet[1],...crossStreet],
 [...crossStreet.slice(0,16),...roadPoints(8).slice(1),...roadPoints(9).slice(1)].reverse().concat([westStreet[1],mainStreet[1],mainStreet[0]])
].flatMap((p,i)=>[p,p.slice().reverse()].map(q=>drivingLine(lane(q,i?3.9:5.1))));
function parkingLines(b){
 const west=b.row===0,side=west||b.row===16?-1:1;
 const dock=[b.x,b.z],aisle=[b.x-side*Math.sin(b.a)*14/planScale,b.z+side*Math.cos(b.a)*14/planScale];
 const approach=west?[mainStreet[0],mainStreet[1],westStreet[1],planPoint(243,360)]:
   [westStreet[4],...roadPoints(6).slice(0,6)];
 const leave=west?[planPoint(260,410),...westStreet.slice(2)]:
   [...roadPoints(6).slice(0,6).reverse(),westStreet[2],westStreet[1],mainStreet[1],mainStreet[0]];
 // Back out in an arc so the bonnet points down the outbound lane.
 const outbound=lane(leave),dx=outbound[0][0]-aisle[0],dz=outbound[0][1]-aisle[1];
 const k=5/Math.hypot(dx,dz),tail=[aisle[0]-dx*k,aisle[1]-dz*k];
 return {enter:drivingLine([...lane(approach),aisle,dock]),
   reverse:drivingLine([dock,aisle,tail]),exit:drivingLine([tail,...outbound]),
   walk:west?[planPoint(220,385),planPoint(211,365),planPoint(222,403)]:
     b.row===15?[planPoint(575,529),planPoint(544,530),planPoint(557,501)]:
     [planPoint(611,582),planPoint(645,580),planPoint(666,574)]}
}
function setPose(c){
 const l=c.line,d=c.travel,[a,b]=l.at(d-.75),[u,v]=l.at(d+.75);
 [c.x,c.z]=l.at(d);
 c.dir=Math.atan2(u-a,b-v)+(c.mode==='reverse'?Math.PI:0)
}
function startLine(c,line,mode,travel=0){
 Object.assign(c,{line,mode,travel,speed:0,blocked:0,hornAt:0});
 setPose(c)
}
function dispatch(c,initial=false){
 const route=c.bay?c.routes.enter:initial?throughLines[c.id]:trafficPick(throughLines);
 c.color=trafficPick(['a63238','364857','e0dcd2','326759','254d84','d79435','58565f','742b40']);
 c.cruise=(throughLines.indexOf(route)===0||throughLines.indexOf(route)===1?10:4.7)+Math.random()*1.7;
 const p=c.driver;
 p.inCar=true;p.coat=trafficPick([0xb34638,0x28607a,0x4d7041,0x383740,0xb57934]);
 startLine(c,route,c.bay?'arrive':'pass',initial?route.length*(.16+((c.id*37)%65)/100):0);
 if(!initial&&traffic.some(q=>q!==c&&q.mode!=='away'&&Math.hypot(q.x-c.x,q.z-c.z)*scale<9)){
   c.mode='away';c.timer=1.5
 }
}
function carPoint(c,f,r){
 return [c.x+(Math.sin(c.dir)*f+Math.cos(c.dir)*r)/scale,c.z+(-Math.cos(c.dir)*f+Math.sin(c.dir)*r)/scale]
}
function localCar(c,X,Z){
 const dx=(X-c.x)*scale,dz=(Z-c.z)*scale;
 return [dx*Math.sin(c.dir)-dz*Math.cos(c.dir),dx*Math.cos(c.dir)+dz*Math.sin(c.dir)]
}
function trafficSolid(X,Z){
 if(districtLife.solid(X,Z))return true;
 if(ambulance.mode!=='idle'){
   const [f,r]=localCar(ambulance,X,Z);
   if(Math.abs(f)<3.15&&Math.abs(r)<1.17)return true
 }
 return traffic.some(c=>{
   if(c.mode==='away'||Math.abs(c.x-X)>7||Math.abs(c.z-Z)>7)return false;
   const [f,r]=localCar(c,X,Z);return Math.abs(f)<2.32&&Math.abs(r)<1.12
 })
}
function outOfCar(c,angry){
 const p=c.driver;
 c.mode=angry?'confront':'parked';c.speed=0;c.door=1;
 p.inCar=false;p.drivingWalk=false;
 [p.x,p.z]=carPoint(c,.38,-1.43);p.dir=c.dir;
 c.stage=0;c.timer=.55;
 if(angry){
   c.corner=carPoint(c,2.65,-1.43);
   notifyPlayer('Kierowca wysiada!  ·  PPM blok',2)
 }
}
function walkDriver(p,[u,v],dt){
 const dx=u-p.x,dz=v-p.z,d=Math.hypot(dx,dz)*scale;
 p.drivingWalk=d>.07;
 if(!p.drivingWalk)return true;
 const t=Math.min(1,1.65*dt/d);
 p.x+=dx*t;p.z+=dz*t;p.dir=Math.atan2(dx,-dz);p.step+=d*t*5;
 return false
}
function driverTick(c,dt){
 const p=c.driver;
 if(p.down||p.fighting||p.returning||townTime-p.hit<4.6)return;
 p.drivingWalk=false;
 if(c.timer>0){c.timer-=dt;return}
 const door=carPoint(c,.38,-1.43);
 if(c.mode==='confront'){
   if(c.stage===0){
     if(!walkDriver(p,c.corner,dt))return;
     c.stage=1;
     if(!fly&&health&&Math.hypot(x-p.x,z-p.z)*scale<6){
       Object.assign(p,{home:{x:p.x,z:p.z,dir:p.dir},hp:100,fighting:true,nextPunch:townTime+.55,punchAt:0,lastHit:townTime,stunned:0});
       fight.opponent=p
     }
     return
   }
 }else{
   const path=c.routes.walk,n=path.length;
   if(c.stage<2*n-1){
     const i=c.stage<n?c.stage:2*n-2-c.stage;
     if(walkDriver(p,path[i],dt)){
       c.stage++;
       if(c.stage===n){
         c.timer=3+Math.random()*12;
         // A local pedestrian may collect this car. The previous driver
         // takes their walking circuit, so the population stays constant.
         const q=c.local;
         if(Math.random()<.65&&!q.down&&!q.fighting&&!q.returning&&townTime-q.hit>5){
           p.route=path.slice(1);p.next=0;p.wait=1;p.driver=false;p.job='walk';
           q.route=null;q.driver=true;q.job='driver';q.wait=0;
           c.local=p;c.driver=q
         }
       }
     }
     return
   }
 }
 if(!walkDriver(p,door,dt))return;
 p.inCar=true;c.door=.8;c.timer=1;
 if(c.mode==='parked')startLine(c,c.routes.reverse,'reverse');
 else {c.mode=c.before;c.blocked=0;c.cooldown=12}
}
// Reserve the junction before entering, including while yielding to the player.
const junctions=[[215,268],[273,449],[341,648],[489,179],[540,370],[1053,600],[1178,405],[572,562]].map(([u,v])=>({pos:planPoint(u,v)}));
function junctionLimit(c){
 for(const node of junctions){
   const [u,v]=node.pos,d=Math.hypot(c.x-u,c.z-v)*scale;
   if(d>11||node.owner===c)continue;
   const [a,b]=c.line.at(c.travel+4);
   if(Math.hypot(a-u,b-v)*scale>=d)continue;
   if(node.owner&&node.owner.speed===0&&d<9){
     // A car already in the junction clears it before the queue behind it.
     const [f,r]=localCar(node.owner,c.x,c.z);
     if(f>0&&Math.abs(r)<2.1&&Math.cos(node.owner.dir-c.dir)>.68)node.owner=c
   }
   if(node.owner&&node.owner!==c)return Math.sqrt(7*Math.max(0,d-8));
   node.owner=c
 }
 return Infinity
}
function moveCar(c,dt){
 const rev=c.mode==='reverse',remaining=c.line.length-c.travel;
 const [along,across]=localCar(c,x,z),front=rev?-along:along;
 const inWay=!fly&&health&&front>0&&Math.abs(across)<(bike.mounted?1.86:1.47)&&!(bike.mounted&&bike.air>.28);
 const near=inWay&&front<5.4;
 const parking=rev||c.mode==='arrive'&&remaining<14||c.mode==='exit'&&c.travel<10;
 let target=Math.min(parking?1.8:c.cruise,junctionLimit(c),districtLife.limit(c));
 if(ambulance.mode!=='idle'){
   const [ahead,side]=localCar(c,ambulance.x,ambulance.z);
   const [along]=localCar(ambulance,c.x,c.z);
   const clearance=along<0?11:6;
   if(ahead>0&&ahead<24&&Math.abs(side)<2.65){
     target=Math.min(target,Math.sqrt(Math.max(0,9*(ahead-clearance))))
   }
 }
 if(inWay)target=Math.min(target,Math.sqrt(Math.max(0,8*(front-3.65))));
 if(near&&front<3.75)target=0;
 // Following distance, plus a short look ahead at turning traffic.
 const [nx,nz]=c.line.at(c.travel+2.25);
 for(const q of traffic){
   if(q===c||q.mode==='away'||Math.abs(c.x-q.x)>30||Math.abs(c.z-q.z)>30)continue;
   const [f,r]=localCar(c,q.x,q.z),gap=rev?-f:f;
   const parallel=Math.cos(c.dir-q.dir);
   if(gap>0&&Math.abs(r)<2.06&&parallel>.68)
     target=Math.min(target,Math.sqrt(7*Math.max(0,gap-5.3)));
   if(parallel<-.68)continue;
   if(gap>0&&Math.abs(r)<3.15&&Math.hypot(nx-q.x,nz-q.z)*scale<2.8){
     const [cross]=localCar(q,c.x,c.z);
     if(!q.driver.inCar||cross<=0||parallel>.68&&cross<gap||cross>0&&c.id>q.id)target=0
   }
 }
 c.speed=target<c.speed?target:Math.min(target,c.speed+dt*2.35);
 if(near&&c.speed<.12){
   c.blocked+=dt;
   if(c.blocked>.65&&townTime>=c.hornAt){
     sound.vehicle(c,true);c.hornAt=townTime+1.85;
     notifyPlayer(c.blocked>5?'Kierowca traci cierpliwość!':'Kierowca: „Z drogi!”',1.25)
   }
   if(!c.police&&!rev&&c.blocked>=8&&c.cooldown<=0&&!traffic.some(q=>q.mode==='confront')){
     c.before=c.mode;outOfCar(c,true);return
   }
 }else c.blocked=0;
 if(c.speed>.1&&townTime>=c.engineAt){
   if(Math.hypot(c.x-x,c.z-z)*scale<23)sound.vehicle(c,false);
   c.engineAt=townTime+.24
 }
 c.travel=Math.min(c.line.length,c.travel+c.speed*dt);
 setPose(c);
 if(c.travel<c.line.length)return;
 if(c.police){
   if(c.mode==='respond')deployPatrol();else startLine(c,c.line,'patrol')
 }else if(c.mode==='arrive')outOfCar(c,false);
 else if(rev){startLine(c,c.routes.exit,'exit');c.timer=.35}
 else {c.mode='away';c.timer=1+Math.random()*5}
}
function updateTraffic(dt){
 for(const node of junctions){
   const c=node.owner;
   if(c&&(c.mode==='parked'||c.mode==='away'||Math.hypot(c.x-node.pos[0],c.z-node.pos[1])*scale>11))node.owner=null
 }
 for(const c of traffic){
   c.door=Math.max(0,c.door-dt);c.cooldown-=dt;
   if(c.incident)continue;
   if(c.police){if(c.timer>0)c.timer-=dt;else patrolTick(c,dt);continue}
   if(!c.driver.inCar){driverTick(c,dt);continue}
   if(c.timer>0){c.timer-=dt;continue}
   if(c.mode==='away')dispatch(c);
   else moveCar(c,dt)
 }
}
// Dynamic instances reuse the street renderer and its cel shading.
function buildTraffic(eye){
 batches[3].length=batches[4].length=0;
 drawAmbulance();districtLife.draw();
 for(const c of traffic){
   if(c.mode==='away'||eye[1]<40&&Math.hypot((c.x-470)*scale-eye[0],(c.z-310)*scale-eye[2])>155)continue;
   if(c.police){drawPatrol(c);continue}
   function part(f,y,r,w,h,d,col,round=0,turn=0,material=0){
     const [u,v]=carPoint(c,f,r);
     box(u,y,v,w,h,d,col,c.dir/rad+turn,material,3+round)
   }
   const paint=c.color,glass='344b59',black='232429',brake=c.speed<.3&&c.driver.inCar;
   part(0,.61,0,1.79,.72,4.14,paint);
   part(-.13,1.19,0,1.6,.52,2.44,glass);
   part(-.13,1.47,0,1.62,.09,2.49,paint);
   part(.18,1.2,0,1.64,.52,.11,black);
   part(2.08,.56,0,.92,.28,.05,black);
   for(const j of [-1,1]){
     part(j*2.08,.41,0,1.78,.15,.09,black);
     part(j*2.14,.47,0,.56,.14,.025,'f4f3df');
     part(.95,1.02,j*.95,.23,.14,.16,paint);
     part(2.08,.78,j*.63,.43,.18,.05,'fff6cb',0,0,94);
     part(-2.08,.78,j*.63,.43,.18,.05,brake?'ff3726':'962332',0,0,95);
     if(c.mode==='reverse')part(-2.09,.77,j*.33,.16,.13,.05,'fffde1');
     for(const k of [-1,1]){
       part(k*1.35,.34,j*.83,.29,.68,.67,black,1);
       part(k*1.35,.34,j*.98,.045,.39,.39,'b9bec2',1);
       part(k*1.19-.13,1.18,j*.79,.09,.55,.09,paint);
       part(k*.58-.31,.88,j*.9,.2,.04,.025,'d3d5d3')
     }
   }
   if(c.door>0){
     const a=Math.sin(Math.PI*c.door)*1.01,f=1-.53*Math.cos(a),r=-.9-.53*Math.sin(a);
     part(f,.63,r,.07,.69,1.06,paint,0,a/rad);
     part(f,1.19,r,.055,.47,1.02,glass,0,a/rad)
   }
 }
}
for(let id=0;id<12+liveBays.length;id++){
 resident(0,0,0,'driver',0x39746a);
 const driver=residents.at(-1),bay=liveBays[id-12];
 driver.driver=true;
 const c={id,driver,bay,door:0,timer:0,cooldown:0,engineAt:0};
 traffic.push(c);
 if(bay){
   c.routes=parkingLines(bay);
   walk(c.routes.walk.slice(1),trafficPick([0xb86832,0x437657,0x34537a]));
   c.local=residents.at(-1)
 }
 dispatch(c,true);
 if(bay){
   if(bay.row===15){
     c.travel=c.line.length;setPose(c);outOfCar(c,false);
     [driver.x,driver.z]=c.routes.walk[2];c.stage=2;c.timer=1+Math.random()*5;c.door=0
   }else{
     c.travel=c.line.length-(bay.row===16?29:56);setPose(c)
   }
 }
}