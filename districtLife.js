// The clock decides destinations. Walking and emergencies use simulation seconds.
const districtLife=(()=>{
 const pos=p=>[p.x,p.z],distance=(a,b)=>rescueDistance(pos(a),pos(b));
 const at=([x,z])=>({x,z}),hud=document.getElementById('eventHud');
 const engine={mode:'idle',lights:false,alarm:false};
 const crew=[],extras=[],commuters=[];
 let incident=null,nextEvent=35,deck=[],doors=[],windows=[],cursor=0;
 const names={flat:'Pożar mieszkania',car:'Pożar samochodu',fault:'Awaria auta',works:'Remont drogi',row:'Kłótnia sąsiadów',police:'Interwencja policji'};
 const clear=(u,v)=>inside(u,v)&&!solid.some(t=>t(u,v,.78,1.5))&&!parkedCars.some(c=>Math.abs(c.x-u)<6&&Math.abs(c.z-v)<6&&Math.hypot(u-c.x,v-c.z)*scale<2.35);
 function facades(){
   doors=[];windows=[];
   mapEditor.each(o=>{
     if(o.type!=='door'&&o.type!=='window')return;
     const x=470+o.x/scale,z=310+o.z/scale,h=o.y-elevation(x,z);
     if(o.type==='window'){
       if(h>3.7&&h<13)windows.push({x,z,h,dir:o.a});
       return
     }
     for(const d of [1.35,2.1,3.2,4.2])for(const side of [1,-1]){
       const q=carPoint({x,z,dir:o.a},d*side,0);
       if(clear(...q)){doors.push(q);return}
     }
   })
 }
 // A bounded number of grid expansions per frame keeps long commutes off the render path.
 function* path(start,end,detour=false){
   const step=2.15,root={q:start,i:0,j:0,g:0,f:0},open=[root],cost=new Map([[0,0]]),cells=new Map();
   function pass(i,j){
     const key=i*8192+j;
     if(!cells.has(key)){
       const x=start[0]+step*i,z=start[1]+step*j;
       cells.set(key,clear(x,z)&&(!detour||!trafficSolid(x,z)))
     }
     return cells.get(key)
   }
   for(let n=0;open.length&&n<9500;n++){
     if(n&&n%65===0)yield;
     let k=0;
     for(let i=1;i<open.length;i++)if(open[i].f<open[k].f)k=i;
     const p=open[k];open[k]=open.at(-1);open.pop();
     if(p.g>cost.get(p.i*8192+p.j))continue;
     if(rescueDistance(p.q,end)<1.12){
       const points=[end];
       for(let r=p;r;r=r.prev)points.push(r.q);
       return drivingLine(points.reverse())
     }
     for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
       const i=p.i+a,j=p.j+b,key=i*8192+j,g=p.g+Math.hypot(a,b)*step*scale;
       if(cost.get(key)<=g||!pass(i,j)||a&&b&&(!pass(i,p.j)||!pass(p.i,j)))continue;
       const q=[start[0]+i*step,start[1]+j*step];
       open.push({q,i,j,g,f:g+1.32*rescueDistance(q,end),prev:p});cost.set(key,g)
     }
   }
 }
 const storeDoor=shopWorld(0,-3.69);
 function setup(){
   facades();
   for(let i=0;i<4;i++){
     resident(0,0,0,'service',i<2?0x252830:0xff7819);
     const p=residents.at(-1);
     Object.assign(p,{noKO:true,inCar:true,firefighter:i<2,side:i%2?1:-1});
     (i<2?crew:extras).push(p)
   }
   if(doors.length>1)for(const p of residents.filter(p=>p.direction&&p.job==='walk').slice(0,8)){
     const i=commuters.length;
     const near=(q,list)=>list.slice().sort((a,b)=>rescueDistance(q,a)-rescueDistance(q,b));
     const home=near(pos(p),doors)[0],jobs=near(storeDoor,doors.filter(q=>rescueDistance(q,home)>25));
     if(!jobs.length)continue;
     const market=buildings.find(b=>b[8]==='market');
     const shop=i%2?storeDoor:[market[0],market[1]];
     const work=near(shop,jobs)[i%Math.min(3,jobs.length)];
     const start=6+i*.36,finish=start+8.1;
     const s=p.schedule={home,work,start,finish,back:19.2+i*.43,stop:null};
     commuters.push(p);
     if(daylight.hour<start||daylight.hour>=s.back){s.stop='home';[p.x,p.z]=home;p.inCar=true}
   }
   document.getElementById('startEvent').onclick=()=>{
     toggleOptions();
     if(incident){notifyPlayer('Trwa już inne zdarzenie',2);return}
     if(!begin(document.getElementById('eventKind').value))notifyPlayer('Brak wolnego pojazdu lub miejsca. Spróbuj za chwilę.',3)
   }
 }
 function advance(p,line,d){
   const [u,v]=line.at(d),[a,b]=line.at(Math.min(line.length,d+.24));
   if(a!==u||b!==v)p.dir=Math.atan2(a-u,v-b);
   p.x=u;p.z=v;p.drivingWalk=true
 }
 function commute(p,dt,plan){
   const s=p.schedule,h=daylight.hour;
   if(p.down||p.fighting||p.returning||townTime-p.hit<4.6||p.wait>0){p.drivingWalk=false;return}
   let goal=h<s.start||h>=s.back?'home':h<s.finish?'work':s.shopped?'stroll':'shop';
   if(goal==='home'||goal==='work')s.shopped=false;
   if(s.inside){
     if(townTime<s.until)return;
     s.d+=dt*1.1;advance(p,s.inside,s.d);p.step+=dt*5;
     if(s.d>=s.inside.length){
       s.d=0;p.drivingWalk=false;
       if(!p.bag){s.until=townTime+5;p.bag=true;s.inside=drivingLine(s.aisle.slice().reverse())}
       else{s.inside=null;s.shopped=true;s.stop='shop'}
     }
     return
   }
   if(goal!==s.goal){
     s.goal=goal;s.line=s.search=null;s.retry=0;s.d=0;p.drivingWalk=false;
     if(goal==='stroll')s.stroll=p.route[Math.floor(p.route.length*.5)]
   }
   if(s.stop===goal||townTime<s.retry)return;
   if(!s.line){
     if(!plan)return;
     const end=goal==='shop'?storeDoor:s[goal];
     s.search??=path(pos(p),end,s.detour);
     const result=s.search.next();
     if(!result.done)return;
     s.search=null;s.line=result.value;
     if(!s.line){
       if(s.detour){s.detour=false;s.retry=townTime+2;return}
       s.retry=townTime+6;
       if(goal==='stroll')s.stroll=trafficPick(p.route);
       else if(goal!=='shop')s[goal]=trafficPick(doors);
       return
     }
     s.d=0;s.stop=null;s.detour=false;p.inCar=false
   }
   if(s.line.length<.01)s.line={length:0,at:()=>pos(p)}
   const d=Math.min(s.line.length,s.d+dt*(p.runUntil>townTime?3.5:1.42+.12*(p.id%4)));
   if(trafficSolid(...s.line.at(d+.6))){
     p.drivingWalk=false;s.block=(s.block||0)+dt;
     if(s.block>3){s.line=null;s.block=0;s.detour=true}
     return
   }
   s.block=0;s.d=d;advance(p,s.line,d);p.step+=dt*7;
   if(d<s.line.length)return;
   s.stop=goal;s.line=null;p.drivingWalk=false;
   if(goal==='shop'){
     s.aisle=[storeDoor,shopWorld(0,1.56),shopWorld(-.25,4.76),shopWorld(1.24,4.76),shopWorld(1.24,3.36)];
     s.inside=drivingLine(s.aisle);s.d=0;s.until=0
   }else if(goal==='stroll'){
     s.stop=null;s.stroll=trafficPick(p.route);s.retry=townTime+3
   }else{p.inCar=true;p.bag=false}
 }


 function place(p,q,dir,job,coat){
   Object.assign(p,at(q),{dir,job,coat,inCar:false,drivingWalk:false,roadCrew:job==='repair',arguing:job==='row',bend:0,spraying:false})
 }
 function nearby(list){
   const player={x,z},score=p=>distance(p,player);
   const sorted=list.sort((a,b)=>score(a)-score(b));
   return trafficPick(sorted.filter(p=>score(p)<score(sorted[0])+12).slice(0,10))
 }
 function begin(kind){
   const e={kind,time:0,stage:'',power:0};
   if(kind==='flat'){
     facades();
     const front=[];
     for(const w of windows.sort((a,b)=>distance(a,{x,z})-distance(b,{x,z}))){
       if(front.length>=16)break;
       for(const side of [1,-1]){
         const foot=carPoint(w,side*1.65,0),aim=carPoint(w,side*6,0);
         if(!clear(...foot)||!clear(...aim))continue;
         const facing=(x-w.x)*(foot[0]-w.x)+(z-w.z)*(foot[1]-w.z);
         if(facing<=0&&distance(w,{x,z})<80)continue;
         front.push({...w,...at(carPoint(w,side*.4,0)),aim});break
       }
     }
     if(!front.length)return false;
     Object.assign(e,nearby(front))
   }else if(kind==='car'||kind==='fault'){
     const c=nearby(traffic.filter(c=>!c.police&&c.mode==='pass'&&c.driver.inCar&&inside(c.x,c.z)&&c.travel+12<c.line.length));
     if(!c)return false;
     c.incident=true;c.speed=0;c.door=1;
     Object.assign(e,at(carPoint(c,1.43,0)),{h:1,car:c,dir:c.dir,aim:carPoint(c,4.7,3.8)});
     c.driver.noKO=true;
     place(c.driver,carPoint(c,.38,-1.45),c.dir,'driver',c.driver.coat)
   }else if(kind==='police'){
     if(patrol.mode!=='patrol'||patrol.crew.some(p=>p.down||!p.inCar)||patrol.line.length-patrol.travel<22)return false;
     Object.assign(e,at(patrol.line.at(patrol.travel+19)),{stop:patrol.travel+13,stage:'Patrol w drodze'});
     patrol.incident=true;patrol.alarm=true;patrol.mode='neighbours'
   }else{
     rescueRoads??=emergencyNetwork();
     const options=rescueRoads.filter(q=>inside(...q.pos)&&q.cost>24).map(q=>({...at(q.pos),dir:Math.atan2(q.exit.pos[0]-q.pos[0],q.pos[1]-q.exit.pos[1])}));
     const road=nearby(options.filter(o=>distance(o,{x,z})>12&&clear(...carPoint(o,0,3.6))&&clear(...carPoint(o,0,5))));
     if(!road)return false;
     Object.assign(e,road);
     if(kind==='works'){
       Object.assign(e,at(carPoint(road,0,1.6)));
       extras.forEach(p=>place(p,carPoint(e,p.side*1.25,1.12),e.dir-Math.PI/2,'repair',0xff751c));
       e.stage='Roboty drogowe · zwolnij'
     }else{
       Object.assign(e,at(carPoint(road,0,4.3)));
       extras.forEach(p=>place(p,carPoint(e,0,p.side*.7),e.dir-p.side*Math.PI/2,'row',p.side===1?0x387585:0xb34837))
     }
   }
   if(kind==='car'||kind==='flat'){e.power=1;e.stage='112 · przyjęto zgłoszenie'}
   incident=e;hud.hidden=false;document.getElementById('startEvent').disabled=true;
   return true
 }
 function finish(){
   const e=incident;
   if(e.car){
     const c=e.car;c.incident=false;c.door=1;
     Object.assign(c.driver,{inCar:true,noKO:false,drivingWalk:false,job:'driver',roadCrew:false});
     if(e.kind==='car'){c.mode='away';c.timer=6}
   }
   if(e.kind==='police'){
     patrol.incident=false;patrol.mode='patrol';patrol.alarm=false;patrol.door=1;patrol.speed=0;
     for(const p of patrol.crew)Object.assign(p,{inCar:true,noKO:false,drivingWalk:false})
   }
   for(const p of [...crew,...extras]){p.inCar=true;p.spraying=false}
   incident=null;nextEvent=townTime+55+Math.random()*65;hud.hidden=true;
   document.getElementById('startEvent').disabled=false
 }
 function police(e,dt){
   const c=patrol;
   if(c.travel<e.stop){
     c.speed=Math.min(8,c.speed+dt*4,Math.max(1,Math.sqrt((e.stop-c.travel)*8)));
     c.travel=Math.min(e.stop,c.travel+c.speed*dt);setPose(c);return
   }
   if(!e.arrived){
     c.door=1;c.speed=0;e.arrived=e.time;
     Object.assign(e,at(carPoint(c,5,3.5)));
     for(const p of c.crew){
       p.noKO=true;p.doorPoint=carPoint(c,.45,p.side*1.5);
       place(p,p.doorPoint,c.dir,'police',p.coat);
       place(extras[p.side===1?1:0],carPoint(c,5+p.side*.8,3.5),c.dir+Math.PI,'row',p.side===1?0x86453a:0x53784a)
     }
   }
   const t=e.time-e.arrived;
   e.stage=t<6?'Rozdzielanie sąsiadów':t<17?'Policja spisuje uczestników':'Powrót do radiowozu';
   for(const p of c.crew){
     if(p.inCar)continue;
     const goal=t>=17?p.doorPoint:carPoint(c,4+p.side*.8,2.7);
     if(walkDriver(p,goal,dt)&&t>=17)p.inCar=true
   }
   for(const p of extras){p.arguing=t<6;if(t>16)walkDriver(p,carPoint(c,5+p.side*12,3.5),dt)}
   if(t>26||c.crew.every(p=>p.inCar))finish()
 }
 function respond(e,dt){
   const c=engine;
   if(c.mode==='idle'){
     if(e.time<5)return;
     dispatchEmergency(c,at(e.aim));e.stage='Straż pożarna w drodze';return
   }
   if(c.mode==='arrive'||c.mode==='depart'){
     const left=c.line.length-c.travel;
     c.speed=Math.min(15,c.speed+dt*4,c.mode==='arrive'?Math.max(.8,Math.sqrt(9*left)):15);
     c.travel=Math.min(c.line.length,c.travel+dt*c.speed);setPose(c);
     if(c.travel<c.line.length)return;
     if(c.mode==='depart'){
       Object.assign(c,{mode:'idle',alarm:false,lights:false,patient:null});finish();return
     }
     c.speed=0;c.alarm=false;c.mode='deploy';c.door=1;
     e.stage='Rozwijanie węży';
     for(const p of crew){
       const start=carPoint(c,2,p.side*1.7);
       let target=carPoint({...at(e.aim),dir:e.dir},0,p.side*1.16);
       if(!clear(...target))target=e.aim;
       place(p,start,c.dir,'fire',0x252830);
       p.line=rescueWalk(start,target);p.d=0
     }
     return
   }
   let ready=true;
   for(const p of crew){
     if(p.inCar)continue;
     const back=c.mode==='return';
     p.d=clamp(p.d+(back?-1:1)*dt*2.9,0,p.line.length);
     advance(p,p.line,p.d);p.step+=dt*10;
     if(back){
       p.dir+=Math.PI;
       if(p.d===0)p.inCar=true;else ready=false
     }else if(p.d===p.line.length){
       p.drivingWalk=false;p.dir=Math.atan2(e.x-p.x,p.z-e.z);p.spraying=true
     }else ready=false
   }
   if(c.mode==='return'){
     if(ready){startLine(c,c.outbound,'depart');e.stage='Pożar ugaszony · odjazd'}
   }else if(crew.some(p=>p.spraying)){
     e.power=Math.max(0,e.power-dt*(ready?1:.45)/18);
     e.stage='Gaszenie · '+Math.floor((1-e.power)*100)+'%';
     if(!e.power){
       c.mode='return';e.stage='Zwijanie węży';
       for(const p of crew)p.spraying=false
     }
   }
 }
 function updateEvent(e,dt){
   e.time+=dt;
   const t=e.time;
   if(e.car){
     const p=e.car.driver,fire=e.kind==='car';
     const goal=fire?carPoint(e.car,-3,-4):t<24?carPoint(e.car,2.75,0):carPoint(e.car,.38,-1.45);
     if(walkDriver(p,goal,dt)){
       p.dir=Math.atan2(e.x-p.x,p.z-e.z);
       if(!fire&&t<24)p.job='repair'
     }else p.job='driver';
     if(!fire){e.stage=t<24?'Kierowca naprawia silnik':'Naprawa zakończona';if(t>28)finish();return}
   }
   if(e.kind==='flat'||e.kind==='car')respond(e,dt);
   else if(e.kind==='police')police(e,dt);
   else if(e.kind==='works'){if(t>48)finish()}
   else{
     e.stage=['„Kto znowu zajął moje miejsce?”','„To parking dla wszystkich!”','„Pogadamy ze spółdzielnią!”','Sąsiedzi się rozchodzą'][Math.min(3,Math.floor(t/5))];
     if(t>15)for(const p of extras){p.arguing=false;walkDriver(p,carPoint(e,p.side*12,p.side*.7),dt)}
     if(t>22)finish()
   }
 }
 function tick(dt){
   cursor=(cursor+1)%Math.max(1,commuters.length);
   commuters.forEach((p,i)=>commute(p,dt,i===cursor));
   if(!incident&&townTime>=nextEvent){
     if(!deck.length)deck=Object.keys(names);
     const i=Math.floor(Math.random()*deck.length);
     if(begin(deck[i]))deck.splice(i,1);else nextEvent=townTime+8
   }
   if(!incident)return;
   updateEvent(incident,dt);
   if(!incident)return;
   const e=incident,angle=Math.atan2(e.x-x,z-e.z)-(bike.mounted?bike.dir+bike.look:yaw);
   const arrow='↑↗→↘↓↙←↖'[(Math.round(angle*4/Math.PI)%8+8)%8];
   hud.textContent=arrow+'  '+Math.round(distance(e,{x,z}))+' m  ·  '+names[e.kind]+'\n'+e.stage
 }


 function occupied(c,u,v,l,w){
   const [f,r]=localCar(c,u,v);return Math.abs(f)<l&&Math.abs(r)<w
 }
 function blocked(u,v){
   return engine.mode!=='idle'&&occupied(engine,u,v,3.98,1.43)||
     incident?.kind==='works'&&occupied(incident,u,v,3.4,1.2)
 }
 function limit(c){
   if(!incident)return Infinity;
   let speed=Infinity;
   for(const obj of [engine.mode!=='idle'?engine:null,incident.kind==='works'?incident:null]){
     if(!obj)continue;
     const [f,r]=localCar(c,obj.x,obj.z);
     if(f>0&&f<20&&Math.abs(r)<2.8)speed=Math.min(speed,Math.sqrt(8*Math.max(0,f-7)))
   }
   return speed
 }
 function part(c){
   return (f,y,r,w,h,d,color,tag=0,round=0,turn=0)=>{
     const [u,v]=carPoint(c,f,r);
     box(u,y,v,w,h,d,color,c.dir/rad+turn,tag,3+round)
   }
 }
 function truck(){
   const c=engine,B=part(c),red='c42a22',white='eeeeda',metal='a2aaae',dark='222930';
   B(0,.68,0,2.38,.55,7.46,dark);
   B(-1.22,1.87,0,2.4,2.13,5.04,red);
   B(2.51,1.41,0,2.4,1.25,2.4,red);
   B(2.51,2.37,0,2.35,.93,2.35,'263d48');
   B(2.51,2.91,0,2.46,.17,2.48,white);
   B(3.75,.78,0,2.53,.39,.2,white);
   B(3.73,1.36,0,1.43,.68,.12,dark);
   for(let j=0;j<4;j++)B(3.81,1.12+j*.14,0,1.29,.04,.05,metal);
   B(-3.76,1.8,0,1.64,1.82,.06,metal);
   for(const j of [-1,1]){
     B(0,1.05,j*1.21,.06,.22,7.46,white);
     for(const f of [-2.84,-1.23,.38]){
       B(f,2,j*1.21,.07,1.53,1.48,metal);
       for(let i=0;i<8;i++)B(f,1.33+i*.18,j*1.255,.02,.026,1.46,'697578');
       B(f,1.44,j*1.28,.04,.07,.45,dark)
     }
     for(const f of [-2.28,2.48]){
       B(f,.57,j*1.13,.53,1.16,1.16,'18191d',0,1);
       B(f,.57,j*1.385,.066,.64,.64,metal,0,1);
       B(f,.57,j*1.42,.04,.28,.28,dark,0,1)
     }
     B(3.63,2.41,j*1.14,.11,.99,.14,red);
     B(1.45,2.41,j*1.14,.14,.99,.14,red);
     B(3.5,2.23,j*1.34,.16,.41,.19,dark);
     B(3.75,1.14,j*.94,.39,.27,.12,'fff4bf',94);
     B(-3.79,1.04,j*.99,.28,.37,.09,'ed3223',95);
     B(-1.2,3.06,j*.38,.085,.16,4.95,metal);
     const flash=Math.sin(townTime*15)*j>0;
     B(2.79,3.11,j*.75,.59,.22,.38,flash?'60dfff':'184994',flash?45:0);
     B(-3.43,3.04,j*.99,.24,.21,.23,flash?'60dfff':'184994',flash?45:0)
   }
   for(let i=0;i<13;i++)B(-3.52+i*.38,3.08,0,.76,.06,.07,metal)
 }
 function draw(){
   const e=incident;if(!e||mapEditor.active)return;
   if(engine.mode!=='idle')truck();
   const B=part(e),t=e.time;
   if(e.kind==='works'){
     B(0,.038,0,1.95,.07,6,'444441');
     for(const j of [-1,1]){
       for(let i=-1;i<=1;i++){
         const f=3*j,r=i*.91;
         B(f,.09,r,.4,.16,.4,'242628');B(f,.35,r,.24,.56,.24,'f76719');B(f,.42,r,.25,.12,.25,'fff4d8')
       }
       B(j*3,.74,0,2.31,.24,.09,'fff4db');
       for(let i=-2;i<=2;i++)B(j*3.06,.74,i*.45,.22,.24,.04,'e5402c');
       B(j*3,.97,0,.16,.2,.16,'ffad15',Math.sin(t*7)>0?96:0)
     }
   }
   if(e.car&&Math.sin(t*6)>0)for(const j of [-1,1])for(const f of [-2.14,2.14])
     part(e.car)(f,.81,j*.84,.18,.18,.07,'ff8c16',96);
   const fire=e.power,steam=e.kind==='fault'&&t<24;
   if(!fire&&!steam)return;
   const size=steam?.45:.12+Math.sqrt(fire)*1.08;
   for(let i=0;i<15;i++){
     const a=i*2.4+t*.6,k=(t*.21+i/15)%1,r=(.52+k*1.65)*size;
     B(.22*Math.cos(a)+k*k*1.8,e.h+.66+k*size*7,.38*Math.sin(a)+k*size,r,r*1.24,r,steam?'a8a9a9':i%2?'49474a':'595455',98,1)
   }
   if(!fire)return;
   for(let i=0;i<18;i++){
     const a=i*2.4,k=(t*(.82+.07*(i%6))+i*.381+i*i*.137)%1;
     const r=(.62+.13*Math.cos(i*17))*(1-k*.68)*size;
     const height=(1.34+.42*Math.sin(t*9+i*4))*(1-k*.63)*size;
     B(.29*Math.cos(a)+k*.18,e.h+(.15+k*1.64)*size,.64*Math.sin(a)+.11*Math.sin(10*t+a),r,height,r,k<.28?'ffb31a':k<.63?'ff6107':'ff3209',97,1);
     B(k*.7,e.h+k*3.6*size,.84*Math.cos(a+t),.045,.13,.045,'ffbc44',96)
   }
 }
 function hoses(segment){
   if(!incident||mapEditor.active)return;
   const e=incident;
   const point=([u,v],h)=>[(u-470)*scale,h+elevation(u,v),(v-310)*scale];
   function rod(a,b,r,color){
     const y=worldH(a[0],a[2]);segment([a[0],a[1]-y,a[2]],[b[0],b[1]-y,b[2]],r,color)
   }
   for(const p of crew){
     if(p.inCar)continue;
     let prev=point(carPoint(engine,-1,p.side*1.29),.91);
     const n=Math.min(80,Math.ceil(p.d/.66));
     for(let i=0;i<=n;i++){
       const q=point(p.line.at(p.d*i/(n||1)),.085);
       rod(prev,q,.046,0xe8a543);prev=q
     }
     const hand=point(carPoint(p,.54,0),1.25),tip=point(carPoint(p,.86,0),1.34);
     rod(prev,hand,.045,0xe8a543);rod(hand,tip,.062,0x444b52);
     if(!p.spraying)continue;
     const end=point(pos(e),e.h+.26+.23*Math.sin(e.time*4+p.side));
     const arc=Math.min(3,distance(e,p)*.095);
     prev=tip;
     for(let i=1;i<=26;i++){
       const k=i/26,q=tip.map((v,j)=>v+(end[j]-v)*k);
       q[1]+=4*k*(1-k)*arc;q[0]+=.09*Math.sin(e.time*7)*k;
       rod(prev,q,.038+k*.044,(i+Math.floor(e.time*22))%4?0x9bdcff:0xe9ffff);prev=q
     }
   }
 }
 return {setup,tick,draw,hoses,limit,solid:blocked,engine,get event(){return incident}}
})();
