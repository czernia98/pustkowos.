// Resident memories, checkout habits and street dialogue.
// API: restore, setup, tick, record, share, visit, purchase, met, talk, hint,
// inspect, trace, say, available, speaking.
// Uses daylight, people/talk, neighbours, store, police visibility and sound.
const estateMemory=(()=>{
 const key='ps.estate.v1',traits=['Plotkarz','Spokojny','Pamiętliwy','Życzliwy','Żartowniś','Strachliwy'];
 const products={Digit1:'beer',Digit2:'wafer',KeyX:'energy'};
 const fresh=()=>({profiles:{},sales:[],serial:0});
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)*scale;
 const player=()=>({x,z,id:0,appearance:{sex:1}});
 const now=()=>daylight.day+daylight.hour/24;
 const point=([x,z])=>({x,z});
 const door=point(shopWorld(0,-3.69)),stadium=point(localMap(0,320));
 let state=fresh(),nextScan=0,lastSave=0,scene=null,reply=null,basket=null;
 const name=p=>p.elder||(p.neighbour?'Arman':p===cashier?'Kasjerka':'NPC '+p.id);
 const id=p=>p.elder?'elder/'+p.elder:'resident/'+p.profileId;
 function save(){
   state.day=daylight.day;state.hour=daylight.hour;
   try{localStorage.setItem(key,JSON.stringify(state))}catch{}
   lastSave=townTime
 }
 function bind(p){
   if(streetResident(p)){
     p.socialAt??=0;
     p.trait=p.elder?(p.elder==='Krysia'?3:0):p.id%traits.length
   }
   const data=state.profiles[id(p)]??={events:[]};
   if(!Array.isArray(data.events))data.events=[];
   p.memory=data;p.met=!!data.met;p.visits=data.visits||0;
   p.reactionAt=0;p.encounter=null;p.pendingWarning=null;p.dodge=null;p.lookUntil=0;
   prune(p)
 }
 function restore(){
   try{
     const s=JSON.parse(localStorage.getItem(key));
     if(s?.profiles&&Array.isArray(s.sales)&&Number.isInteger(s.day)&&Number.isFinite(s.hour)){
       state=s;daylight.restore(s.day,s.hour)
     }
   }catch{}
 }
 function setup(){
   const crowd=residents.filter(p=>streetResident(p)&&(p.route||p.address||p.schedule?.home));
   // A ring of nearby homes keeps ties mutual, including isolated walkers.
   const home=p=>p.schedule?.home||p.address||p.route[0];
   const pending=new Set(crowd),ordered=[];
   while(pending.size){
     const prev=ordered.at(-1),d=p=>prev?rescueDistance(home(p),home(prev)):p.id;
     const p=[...pending].sort((a,b)=>d(a)-d(b))[0];
     ordered.push(p);pending.delete(p)
   }
   for(const [i,p] of ordered.entries()){
     p.friends=[-2,-1,1,2].map(n=>ordered[(i+n+ordered.length)%ordered.length]);
   }
   const ladies=crowd.filter(p=>p.elder);
   for(const p of ladies)for(const q of ladies)if(p!==q&&!p.friends.includes(q))p.friends.push(q);
   for(const p of residents)bind(p);
   window.addEventListener('pagehide',save);
   document.getElementById('clearMemory').onclick=()=>{
     if(!window.confirm('Usunąć wspomnienia, znajomości z graczem, plotki i historię zakupów?'))return;
     state=fresh();scene=reply=basket=null;checkout.usual=null;checkout.visits=0;
     for(const p of residents)bind(p);
     neighbours.reset();save()
   }
 }
 function met(p){
   if(!p.memory)return;
   p.met=p.memory.met=true;p.memory.visits=p.visits||0;save()
 }
 function prune(p){
   p.memory.events=p.memory.events.filter(e=>e.until>now()&&Array.isArray(e.path)).slice(0,8)
 }
 function remember(p,e){
   prune(p);
   p.memory.events.unshift(e);p.memory.events.length=Math.min(8,p.memory.events.length)
 }
 function where(p){
   if(dist(p,door)<24)return 'shop';
   if(garages.some(g=>dist(p,g)<20))return 'garage';
   if(dist(p,stadium)<70)return 'stadium';
   return districtLife.entrances.some(q=>dist(p,point(q))<22)?'block':'street'
 }
 function record(kind,victim){
   const src=victim||player(),time=now(),event={kind,time,place:where(src),id:++state.serial};
   for(const p of residents){
     const direct=p===victim;
     if(!direct&&(!streetResident(p)||p.down||p.inCar||!visibleFrom(p,src,16)||!visibleFrom(p,player(),18)))continue;
     if(!p.memory)bind(p);
     const e={...event,direct,path:[name(p)],until:time+(direct?(p.trait===2?7:5):3)};
     if(direct){
       p.met=p.memory.met=true;
       if(kind==='bike'){
         e.hits=1+(injury(p)?.hits||0);e.calm=0;
         p.encounter='bike';p.pendingWarning=null;p.dodge=null;p.reactionAt=0
       }
     }
     remember(p,e)
   }
   save()
 }
 function injury(p){
   return p.memory.events.find(e=>e.direct&&e.kind==='bike'&&e.until>now())
 }
 function visit(){
   basket=null;
   const code=state.sales.find(c=>products[c]&&state.sales.filter(a=>a===c).length>=3);
   if(!code)return null;
   const line=cashier.memory.last===products[code]?'usual':products[code];
   cashier.memory.last=line;checkout.until=townTime+3.1;
   checkout.prompt='Kasjerka: '+memoryVoices.lines[line];sound.memory(cashier,[line]);
   return code
 }
 function purchase(code){
   if(!basket){
     basket=code;state.sales.unshift(code);state.sales.length=Math.min(5,state.sales.length);
     met(cashier)
   }
 }
 function say(lines,done=null,pair=null){
   scene={lines,done,pair,next:0};advance()
 }
 function advance(){
   if(!scene)return;
   const s=scene;
   if(s.pair&&s.pair.some((p,i)=>!freeWalker(p)||p.partner!==s.pair[1-i])){scene=null;return}
   if(townTime<s.next||s.started&&sound.memoryPlaying)return;
   if(!s.lines.length){scene=null;s.done?.();return}
   const [p,...ids]=s.lines.shift();
   if(p.down||p.inCar||dist(p,player())>14){scene=null;return}
   const text=ids.map((k,i)=>{
     const line=memoryVoices.lines[k];
     return i?line[0].toLowerCase()+line.slice(1):line
   }).join(' ');
   const duration=Math.max(2.15,.85+text.length*.069+ids.length*.13);
   s.started=true;s.next=townTime+duration;
   caption.innerHTML=(p.elder?'<b>'+p.elder+':</b> ':'')+text;caption.hidden=false;captionUntil=s.next;
   sound.memory(p,ids)
 }
 function when(e){
   if(now()-e.time>=0&&now()-e.time<.025)return 'now';
   const days=daylight.day-Math.floor(e.time);
   return days>1?'days':days===1?'yesterday':e.time%1<.5?'morning':'today'
 }
 function choose(p,options){
   const choices=options.filter(k=>k!==p.memory.last);
   return p.memory.last=choices[Math.floor(Math.random()*choices.length)]||options[0]
 }
 function share(a,b){
   if(!a.memory||!b.memory||!freeWalker(a)||!freeWalker(b))return false;
   for(const [p,q] of [[a,b],[b,a]]){
     prune(p);prune(q);
     const e=p.memory.events.find(e=>e.path.length<=3&&now()-e.time<3&&!q.memory.events.some(f=>f.id===e.id));
     if(!e)continue;
     const chance=(p.friends?.includes(q) ? .48 : .19)*[1.45,.42,1,e.kind==='help'?1.5:1,1,.85][p.trait];
     if(Math.random()>chance)continue;
     const embellished=e.embellished||Math.random()<.12*e.path.length;
     remember(q,{...e,path:[...e.path,name(q)],direct:false,embellished,until:e.time+3});save();
     if(!available()||dist(p,player())>11||!visibleFrom(p,player(),12))return true;
     const lines=[[p,'that',when(e),e.place,e.kind]];
     if(e.kind!=='help'&&q.memory.helped)lines.push([q,'doubt'],[p,'defend']);
     else if(embellished&&e.kind==='fight')lines.push([p,'exaggerate'],[q,'correct'],[p,'halina']);
     else lines.push([q,e.kind==='help'?'nice':embellished?'rumour':choose(q,['son','reply','single'])]);
     p.wait=q.wait=lines.length*5;
     say(lines,()=>endConversation(p),[p,q]);return true
   }
   return false
 }
 function available(){
   return !scene&&!fly&&!drone.view&&health&&!benchStories.speaking&&!voice&&townTime>=captionUntil&&townTime>=checkout.until
 }
 function streetResident(p){
   return (p.job==='walk'||p.job==='driver')&&!p.officer&&!p.medic
 }
 function canWarn(p){
   return freePedestrian(p)&&!p.busy&&!p.schedule?.inside&&
     (streetResident(p)||p.job==='customer'&&p.route)
 }
 function react(p){
   const e=injury(p);
   if(bike.mounted&&e&&e.calm<3){
     if(!canWarn(p))return;
     const c=Math.cos(bike.dir),s=Math.sin(bike.dir);
     const side=(p.x-bike.x)*c+(p.z-bike.z)*s<0?-1:1;
     p.dodge={c:c*side,s:s*side,x:p.x,z:p.z,until:townTime+.65};
     endConversation(p);p.runUntil=townTime+1.35;
     if(p.schedule){p.schedule.line=p.schedule.search=null;p.schedule.stop=null}
   }
   speak(p,e)
 }
 function speak(p,e){
   const warning=bike.mounted&&e&&e.calm<3;
   if(p.partner||townTime<p.reactionAt&&!(warning&&e.calm===0))return;
   if(!available()){
     if(warning)p.pendingWarning=e;
     return
   }
   const r=p.memory.events.find(f=>f.direct&&f.until>now())||p.memory.events.find(f=>f.until>now());
   let line;
   if(e&&e.calm<3){
     line=bike.mounted?(e.calm?choose(p,['bike2','ride']):e.hits>1?'again':'bike1'):'foot';
     if(warning)e.calm++
   }else if(p.elder&&p.memory.abandoned)line='left';
   else if(p.memory.introduced||p.memory.helped)line=choose(p,[p.memory.introduced?'hiJ':'hiK','alt']);
   else if(r&&r.kind!=='bike'&&r.direct)line='victim';
   else if(r&&!r.direct)line=r.kind==='help'?'good':p.trait===4?'joke':p.trait===5?'fear':choose(p,['heard','quiet']);
   if(!line)return;
   if(p.memory.spoken===line&&!warning){
     const positive=r?.kind==='help'||p.memory.helped||p.memory.introduced;
     line=choose(p,positive?['alt','near']:['heard','quiet'])
   }
   p.memory.spoken=line;
   p.lookUntil=townTime+2.6;p.reactionAt=townTime+90;
   if(!bike.mounted)p.wait=2.6;
   reply={p,until:townTime+7};say([[p,line]]);save()
 }
 function retryWarning(p){
   const e=p.pendingWarning;
   if(bike.mounted&&!fly&&!drone.view&&health&&canWarn(p)&&!p.partner&&
      e===injury(p)&&e.calm<3&&visibleFrom(p,player(),8)){
     if(!available())return;
     speak(p,e)
   }
   p.pendingWarning=null
 }
 function dodgeStep(p,u,v,dt){
   if(!clearPoint(u,v)||trafficSolid(u,v))return false;
   p.x=u;p.z=v;p.step+=dt*9;
   return true
 }
 function tick(dt){
   advance();
   if(townTime-lastSave>15){for(const p of residents)if(p.memory)prune(p);save()}
   if(townTime>=nextScan)scan();
   for(const p of residents){
     if(p.pendingWarning)retryWarning(p);
     if(!p.dodge)continue;
     const d=p.dodge;
     if(!canWarn(p)){p.dodge=null;continue}
     if(townTime>d.until){
       // Scheduled walkers replan. Others retrace the sidestep instead of cutting a corner.
       const dx=d.x-p.x,dz=d.z-p.z,len=Math.hypot(dx,dz)*scale;
       if(p.schedule||!p.route||!len){p.dodge=null;continue}
       const fraction=Math.min(1,dt*3.6/len);
       const u=p.x+dx*fraction,v=p.z+dz*fraction;
       if(dodgeStep(p,u,v,dt)&&fraction===1)p.dodge=null;
       continue
     }
     const distance=dt*2.35/scale;
     for(const side of [1,-1]){
       const u=p.x+side*d.c*distance,v=p.z+side*d.s*distance;
       if(!dodgeStep(p,u,v,dt))continue;
       d.c*=side;d.s*=side;
       break
     }
   }
 }
 function scan(){
   nextScan=townTime+.22;
   if(scene?.pair&&!scene.hushed&&scene.lines.length&&scene.pair.every(p=>visibleFrom(p,player(),3.4))){
     const [a,b]=scene.pair;
     scene.hushed=true;a.lookUntil=b.lookUntil=townTime+8;
     scene.lines=[[b,'hush'],[a,choose(a,['weather','later'])]];
     a.wait=b.wait=10
   }
   // Walking roles can change after setup when a driver hands over a car.
   for(const p of residents){
     if(!streetResident(p)&&!(p.job==='customer'&&p.route&&p.memory&&injury(p)))continue;
     if(!p.memory)bind(p);
     // The rider can leave and return while the pedestrian is still getting up.
     const d=dist(p,player());
     if(p.inCar||d>11||p.encounter&&d>8&&injury(p))p.encounter=null;
     if(p.encounter==='foot'&&bike.mounted&&injury(p)?.calm===0)p.encounter=null;
     if(!freePedestrian(p)||p.busy||p.dodge)continue;
     if(p.schedule&&!p.partner&&p.wait<=0&&!p.schedule.inside)meetWalker(p);
     if(d>11)continue;
     if(fly||drone.view||!health||p.encounter||!visibleFrom(p,player(),bike.mounted?8:4.5))continue;
     if(available()||bike.mounted&&injury(p)){p.encounter=bike.mounted?'bike':'foot';react(p)}
   }
 }
 function target(){
   if(drone.view||!canTalkOnFoot())return;
   let best,answer;
   for(const p of residents){
     if(!p.memory||!canWarn(p))continue;
     if(customerAtTill(p))continue;
     const e=injury(p);
     if(!e||e.apology||e.calm>=3){
       if(streetResident(p)&&reply?.p===p&&reply.until>townTime&&inTalkingRange(p))answer={p};
       continue
     }
     const direction=facing(p);
     if(!inTalkingRange(p,direction))continue;
     // Keep symmetric positions tied despite floating-point noise in sin/cos.
     const aim=Math.round(direction*1e12),distance=Math.round(dist(p,player())*1e12);
     if(!best||aim>best.aim||aim===best.aim&&
       (distance<best.distance||distance===best.distance&&p.id<best.p.id)){
       best={p,e,aim,distance}
     }
   }
   return best||answer
 }
 function talk(){
   const t=target();if(!t)return false;
   const {p,e}=t;reply=null;endConversation(p);p.wait=7;p.greetUntil=townTime+7;
   if(e){
     const forgive=e.hits===1||Math.random()<.25/e.hits;
     e.apology=true;if(forgive)e.calm=3;
     say([[player(),'sorry'],[p,forgive?'ok':'no']])
   }else say([[player(),'answer'],[p,choose(p,['greet','alt'])]]);
   met(p);return true
 }
 function hint(){const t=target();return t?(t.e?'T · Przeproś za potrącenie':'T · Odpowiedz'):''}
 function describe(e){
   return [({fight:'Bójka',bike:'Potrącenie',throw:'Rzut butelką',help:'Pomoc Krysi',police:'Policja'})[e.kind],
     memoryVoices.lines[when(e)]+' '+memoryVoices.lines[e.place],e.path.join(' → '),Math.ceil((e.until-now())*24)+' godz.'].join(' · ')
 }
 function inspect(){
   const origin=drone.view?drone:player();
   const view=draw.view;
   const camera=view??origin;
   const height=view?.height??churchGround(origin.x,origin.z)+1.5,tilt=view?.p??0;
   const heading=view?.y??(bike.mounted?bikeCameraYaw():yaw);
   const forward=Math.cos(tilt),sx=Math.sin(heading)*forward,sz=-Math.cos(heading)*forward;
   let best,bestAim=-1,nearest=Infinity;
   for(const person of residents){
     if(!person.memory||person.inCar)continue;
     const distance=dist(person,origin);
     if(distance>20+1e-9)continue; // Allow for rounding when converting map coordinates to metres.
     const head=churchGround(person.x,person.z)+shopFloor(person.x,person.z)+1.5;
     if(!visibleFrom(camera,person,Infinity,{from:height,to:head}))continue;
     const dx=(person.x-camera.x)*scale,dz=(person.z-camera.z)*scale,dy=head-height;
     const dot=dx*sx+dz*sz+dy*Math.sin(tilt);
     // Outside the pointing cone only distance from the player or drone matters.
     const aim=Math.max(.8,dot/Math.max(.001,Math.hypot(dx,dy,dz)));
     if(aim>bestAim||aim===bestAim&&distance<nearest){
       best=person;bestAim=aim;nearest=distance
     }
   }
   const p=best;
   if(!p)return 'Brak widocznych mieszkańców w promieniu 20 m.';
   prune(p);
   return [name(p),traits[p.trait]||p.job,'Znajomi — '+(p.friends||[]).map(name).join(', '),
     'Zna gracza — '+(p.memory.met?'tak':'nie'),p.memory.introduced?'Przedstawiony przez Krysię':'',
     p.memory.helped?'Pomoc z zakupami':'',...p.memory.events.map(describe)].filter(Boolean).join('\n')
 }
 function trace(){
   return residents.filter(p=>streetResident(p)&&!p.inCar&&p.memory)
     .flatMap(p=>p.memory.events.filter(e=>e.path.length>1&&e.until>now()).map(describe)).join('\n')||'Nikt jeszcze nie przekazał plotki.'
 }
 return {restore,setup,tick,record,share,visit,purchase,met,talk,hint,inspect,trace,say,available,get speaking(){return !!scene}}
})();

