// Map positions in pixels, limb dimensions and velocities in metres.
// Street conversation API: nearWalker, canTalkOnFoot, inTalkingRange, customerAtTill.
const residents=[],caption=document.getElementById('shout');
function resident(x,z,dir,job,coat,route=null){
 const id=residents.length;
 const p={x,z,dir,job,coat,route,id,step:0,next:1,wait:0,hit:-99};
 npcPopulation.assign(p);
 residents.push(p);
 return p
}
function walk(points,color){
 resident(...points[0],0,'walk',color,points)
}
// Sample the mapped footways and road shoulders in metres, including the outer district.
// routeAt and addWalker also serve the all-day dog walkers after districtLife.setup().
let lines;
function sampleWalks(){
 const lines=[];
 for(const group of [paths,roads])for(const [width,...points] of group){
   const line=[];
   for(let i=2;i<points.length;i+=2){
     const u=points[i-2],v=points[i-1],dx=points[i]-u,dz=points[i+1]-v;
     const len=Math.hypot(dx,dz);
     if(!len)continue;
     const n=Math.ceil(len*scale/1.5),offset=group===roads?(width/2+.65/scale)/len:0;
     for(let k=0;k<n;k++)line.push([u+dx*k/n-dz*offset,v+dz*k/n+dx*offset])
   }
   if(line.length>18)lines.push({line,penalty:group===roads?30:0})
 }
 return lines
}
function clearPoint(X,Z){
  return inside(X,Z)&&!solid.hit(X,Z,.85,1.5)&&!parkedCars.some(c=>Math.hypot(c.x-X,c.z-Z)*scale<2.58)
}
function routeAt(e,s){
  lines??=sampleWalks();
  const [cx,cz]=localMap(e,s);
  const options=lines.map(({line,penalty})=>{
    let score=Infinity,index=0;
    line.forEach(([u,v],i)=>{
      const d=Math.hypot(u-cx,v-cz)*scale+penalty;
      if(d<score){score=d;index=i}
    });
    return {line,index,score}
  }).sort((a,b)=>a.score-b.score);
  let best=[],value=Infinity;
  for(const {line,index,score} of options){
    if(score>=value)break;
    let run=[],distance=Infinity;
    for(let i=Math.max(0,index-70);i<=Math.min(line.length,index+70);i++){
      const q=i<index+70?line[i]:null,prev=run.at(-1);
      if(q&&clearPoint(...q)&&(!prev||clearPoint((prev[0]+q[0])/2,(prev[1]+q[1])/2))){
        run.push(q);distance=Math.min(distance,Math.abs(i-index))
      }else{
        const cost=score+distance*1.5+Math.max(0,65-run.length);
        if(run.length>18&&cost<value){best=run;value=cost}
        run=[];distance=Infinity
      }
    }
  }
  return best
}
function placeWalker(points,coat,pair=false){
 let start=Math.floor(points.length*(pair ? .32 : .2+.6*Math.random()));
 while(start<points.length-1&&trafficSolid(...points[start]))start++;
 if(start===points.length-1)start=points.findIndex(q=>!trafficSolid(...q));
 if(start<0||start>=points.length-1)return;
 resident(...points[start],0,'walk',coat,points);
 return Object.assign(residents.at(-1),{next:start+1,direction:1,socialAt:0})
}
function addWalker(e,s,coat){
 const points=routeAt(e,s);
 if(points.length)return placeWalker(points,coat)
}
function populateStreets(){
 const coats=[0xa13d39,0x2d687b,0xcd8934,0x557147,0x845378,0x418883,0xc95a33,0x4f5c99,0x567b92,0x796341];
 // Two meeting routes, plus six independent walks.
 for(const [e,s,pair] of [[-14,77,true],[-238,192,true],[-462,302],[-130,471],[5,390],[347,201],[202,-151],[-294,-60]]){
   const route=routeAt(e,s);
   if(!route.length)continue;
   for(let j=0;j<(pair?2:1);j++){
     const path=j?route.slice().reverse():route;
     // Leave room to pass on shared paths.
     const points=pair?path.map(([u,v],k)=>{
       const a=path[k-1]||path[k],b=path[k+1]||path[k];
       const dx=b[0]-a[0],dz=b[1]-a[1],r=.39/(scale*Math.hypot(dx,dz)||1);
       const side=[u-dz*r,v+dx*r];
       return clearPoint(...side)?side:[u,v]
     }):path;
     if(placeWalker(points,coats.at(-1),pair))coats.pop()
   }
 }
}
const cashier=setupShop();
// Po wybraniu dojeżdżających i właścicieli psów. Reset gracza nie tworzy NPC ponownie.
function spawnNeighbours(){
 if(residents.some(p=>p.neighbour))return;
 const [mx,mz]=buildings.find(b=>b[8]==='market')||[432,395];
 const route=routeAt((mx-440)*scale,(mz-222)*scale);
 const nearest=points=>points.reduce((best,q,i)=>Math.hypot(q[0]-mx,q[1]-mz)<
   Math.hypot(points[best][0]-mx,points[best][1]-mz)?i:best,0);
 const path=route.length?route:residents.find(p=>p.direction&&p.route)?.route;
 if(!path){
   console.warn('Brak trasy przy markecie. Arman czeka na chodniku.');
   const [u,v]=sampleWalks().flatMap(q=>q.line).filter(q=>clearPoint(...q))
    .sort((a,b)=>Math.hypot(a[0]-mx,a[1]-mz)-Math.hypot(b[0]-mx,b[1]-mz))[0]||[432,395];
   Object.assign(resident(u,v,0,'neighbour',0x335681),{job:'walk',neighbour:true,noKO:true})
 }else placeNeighbour(path,nearest(path));
 const counter=localMap(...fishingWorld(fishTill.u+.045,fishTill.d+.64));
 resident(...counter,FISH_ANGLE*rad-Math.PI,'fishingSeller',0x46553b).noKO=true
}
function placeNeighbour(path,mid){
 const lo=Math.max(0,mid-20),points=path.slice(lo,mid+21);
 let start=mid-lo;
 if(trafficSolid(...points[start])){
   const free=points.findIndex(q=>!trafficSolid(...q));
   if(free>=0)start=free
 }
 const direction=start===points.length-1?-1:1;
 const p=resident(...points[start],0,'neighbour',0x335681,points);
 Object.assign(p,{job:'walk',neighbour:true,noKO:true,direction,next:start+direction,socialAt:0});
}
function startleWalkers(source,victim){
 for(const p of residents){
   if(!p.direction||p.elder||p===victim||!freeWalker(p)||!visibleFrom(p,source,9))continue;
   endConversation(p);
   if(p.schedule){
     p.wait=0;p.greetUntil=0;p.runUntil=townTime+3;p.socialAt=townTime+12;
     continue
   }
   const [u,v]=p.route[p.next];
   if((u-p.x)*(source.x-p.x)+(v-p.z)*(source.z-p.z)>0){
     p.next-=p.direction;p.direction*=-1
   }
   p.wait=0;p.greetUntil=0;p.runUntil=townTime+3;p.socialAt=townTime+12
 }
}
function nearWalker(){
 if(!canTalkOnFoot())return;
 return residents.find(p=>freeWalker(p)&&inTalkingRange(p))
}
function canTalkOnFoot(){
 return !fly&&!bike.mounted&&health&&!meal&&!holdingBottle()&&!shopFloor(x,z)
}
function inTalkingRange(p,aim=facing(p)){
 return !(p.runUntil>townTime)&&aim>.65&&visibleFrom(p,{x,z},3.2)
}
function customerAtTill(p){
 return p.job==='customer'&&p.next===6&&p.wait>0
}
function updatePeople(dt){
 townTime+=dt;
 if(townTime>captionUntil)caption.hidden=true;
 for(let p of residents){
   if(p.partner&&(!freeWalker(p)||!freeWalker(p.partner)||p.wait<=0)){
     endConversation(p)
   }
   if(p.down||p.medic||p.inCar||p.elder||p.dodge)continue;
   if(p.returning&&townTime-p.hit>=4.6){returnToActivity(p,dt);continue}
   if(p.schedule){
     if(p.greetUntil>townTime)p.dir=Math.atan2(x-p.x,p.z-z);
     if(p.wait>0)p.wait-=dt;
     continue
   }
   if(!p.route||p.fighting||townTime-p.hit<4.6)continue;
   if(p.wait>0){
     if(p.job==='customer')serveCustomer(p);
     if(p.greetUntil>townTime)p.dir=Math.atan2(x-p.x,p.z-z);
     p.wait-=dt;continue}
   if(p.job==='walk'&&townTime>=(p.scanAt||0)){
     p.scanAt=townTime+.3;meetWalker(p);
     if(p.wait>0)continue
   }
   let [X,Z]=p.route[p.next],dx=X-p.x,dz=Z-p.z,len=Math.hypot(dx,dz);
   let dist=dt*(p.runUntil>townTime?3.6:p.pace*(1.02+.14*(p.id%4)));
   if(p.direction&&trafficSolid(X,Z)){
     if((p.blocked=(p.blocked||0)+dt)>2){
       p.next-=p.direction;p.direction*=-1;p.blocked=0
     }
     continue
   }
   p.blocked=0;
   if(len*scale<=dist){
     p.x=X;p.z=Z;
     if(p.job==='customer')customerStop(p);
     if(p.direction){
       if(p.next===0||p.next===p.route.length-1){p.direction*=-1;p.wait=.5+Math.random()*1.5}
       p.next+=p.direction
     }else p.next=(p.next+1)%p.route.length;
     if(p.route.length===2)p.wait=1.6;
   }else{
     p.dir=Math.atan2(dx,-dz);p.step+=dist*4.9;
     p.x+=dx*dist/(len*scale);p.z+=dz*dist/(len*scale)
   }
 }
}
function checkImpacts(){
 if(!bike.mounted||bike.speed<1.05||bike.air>.3)return;
 let s=Math.sin(bike.dir),c=Math.cos(bike.dir);
 for(let p of residents){
   if(p.noKO||p.down||p.medic||p.inCar)continue;
   if(p.job==='cashier'||townTime-p.hit<6.2)continue;
   const dx=(p.x-bike.x)*scale,dz=(p.z-bike.z)*scale;
   let along=dx*s-dz*c,across=dx*c+dz*s;
   if(Math.hypot(across,along-clamp(along,-.52,.62))>.57)continue;
   estateMemory.record('bike',p);
   p.hit=townTime;p.fall=p.job==='repair'?p.dir+Math.PI:p.route?bike.dir+(across<0?-.63:.63):p.dir;
   reportCrime('Potrącenie rowerem');bike.speed*=.46;bike.angle*=.48;protest(p);break
 }
}
function drawPeople(eye,segment){
 neighbours.draw(segment);
 for(let p of residents){
   if(p.inCar)continue;
   const body=p.bed||p;
   let X=(body.x-470)*scale,Z=(body.z-310)*scale;
   if(Math.hypot(X-eye[0],Z-eye[2])>115&&eye[1]<40)continue;
   const base=shopFloor(body.x,body.z)+(p.bed?(p.bed.height+.1)*p.bed.lift:0),t=townTime+p.id*2.7+(p.storyTime||0);
   const age=p.down?Math.min(1,townTime-p.hit):townTime-p.hit;
   const ease=u=>{u=clamp(u,0,1);return u*u*(3-2*u)};
   let fall=ease(age/.45)*(1-ease((age-2.2)/1.22));
   let react=1-ease((age-4.1)/.48),pose=p.fighting?0:1-react,dir=p.lookUntil>townTime&&!p.fighting?Math.atan2(x-p.x,p.z-z):p.dir;
   if(react){
     const face=age<3.36?p.fall:Math.atan2(x-p.x,p.z-z);
     dir+=Math.atan2(Math.sin(face-dir),Math.cos(face-dir))*react
   }
   const seated=['sit','beer','textSeat'].includes(p.job),sit=p.fighting||p.returning?0:seated*(1-ease(age/.37)*(1-ease((age-4)/.6)));
   const repair=(p.job==='repair'&&!p.returning)*pose,walk=p.dodge||p.provoked&&p.drivingWalk?1:p.drivingWalk||p.returning||!p.schedule&&p.route&&p.wait<=0&&!p.blocked?pose:0;
   let stride=Math.sin(p.step)*walk,bob=.026*Math.abs(stride)+.006*Math.sin(t*3);
   let hip=.93-.38*(p.bend||0)-.32*sit-.39*repair+bob,lean=.04+.28*(p.bend||0)+repair*(.36+.035*Math.sin(t*5));
   if(p.storyTime)lean+=p.laugh?.065*Math.sin(t*21):.03*Math.sin(t*4);
   if(p.bench)lean+=sit*(.11+.024*Math.sin(t*1.8));
   if(p.fighting)lean-=.23*Math.max(0,1-(townTime-p.lastHit)/.27);
   if(p.bed){
     const delta=p.bed.dir-p.fall;
     dir=p.fall+Math.atan2(Math.sin(delta),Math.cos(delta))*p.bed.lift
   }
   if(p.down)dir+=Math.PI;
   const recoil=p.down&&!p.bed&&p.kickedAt?Math.sin(Math.PI*clamp((townTime-p.kickedAt)/.29,0,1)):0;
   let a=fall*(p.down?-1.555:1.555),cs=Math.cos(a),sn=Math.sin(a),s=Math.sin(dir),c=Math.cos(dir);
   function point([f,h,r]){
     if(recoil)f+=.105*recoil*Math.max(0,1-Math.abs(h-.98));
     const ahead=f*cs+(h-.85)*sn+fall*(p.bed?0:p.down?-.86:seated?1.23:.86);
     return [X+ahead*s+r*c,base+.85+(h-.85)*cs-f*sn-.67*fall,Z-ahead*c+r*s]
   }
   const rod=(u,v,r,color,end=r)=>segment(point(u),point(v),r,color,end);
   const pants=p.firefighter?0x292d34:p.medic?0xce351d:p.officer?0x192638:p.id%2?0x344263:0x484441,shoe=0x302a29,skin=p.skin;
   let head=lean+.046,top=hip+.72;
   const limb=npcRenderer.pose(p,eye,point,hip,lean,head,top);
   if(!limb){
     rod([0,hip-.05,0],[lean,hip+.48,0],.156,p.coat,.192);
     rod([lean,hip+.47,0],[lean+.02,hip+.62,0],.071,skin)
   }
   if(p.medic){
     rod([0,hip+.07,0],[lean*.4,hip+.15,0],.18,0xedf6b1);
     rod([lean,hip+.32,0],[lean,hip+.38,0],.2,0xf2f2da);
     rod([lean+.18,hip+.23,.08],[lean+.18,hip+.31,.08],.022,0xfafafa);
     rod([lean+.18,hip+.27,.04],[lean+.18,hip+.27,.12],.02,0xfafafa)
   }
   if(p.firefighter||p.roadCrew){
     const stripe=0xe0ef66;
     rod([head,top+.055,0],[head,top+.20,0],.176,p.firefighter?0xdc3021:0xf9b52c,.111);
     rod([head+.03,top+.05,0],[head+.03,top+.075,0],.186,0xf5c541);
     rod([0,hip+.09,0],[lean*.4,hip+.15,0],.184,stripe);
     rod([lean,hip+.32,0],[lean,hip+.37,0],.20,stripe);
     if(p.firefighter)rod([-.16,hip+.03,0],[-.13,hip+.5,0],.104,0xa9bbc0)
   }
   if(p.officer){
     rod([head,top+.064,0],[head,top+.161,0],.139,0x1b2b48,.124);
     rod([head+.08,top+.079,0],[head+.19,top+.079,0],.048,0x152031,.025);
     rod([head+.119,top+.12,0],[head+.138,top+.12,0],.023,0xdbe0dc);
     rod([0,hip+.04,0],[0,hip+.11,0],.17,0x121722);
     rod([lean,hip+.32,0],[lean,hip+.362,0],.194,0xb7d8ed);
     rod([lean+.165,hip+.24,.08],[lean+.169,hip+.295,.08],.034,0xe3c178)
   }
   if(p.job==='cashier'){
     rod([.192,hip+.31,.085],[.192,hip+.31,.016],.024,0xfcf3ba);
     rod([.205,hip+.32,-.02],[.21,hip+.32,-.11],.016,0xe6cc6d)
   }
   if(repair)rod([head,top+.082,0],[head,top+.158,0],.14,p.coat,.098);
   for(let j of [-1,1]){
     let ankle=[.29*j*stride+.39*sit+.09*repair,.105+walk*.13*Math.max(0,j*Math.cos(p.step)),j*.115];
     let knee=[.06+.16*j*stride+.38*sit+.25*repair,.51+.093*sit-.23*repair+.084*Math.abs(stride),j*.13];
     if(!limb){
       rod([0,hip,j*.093],knee,.098,pants,.076);
       rod(knee,ankle,.079,pants,.048);
       rod([ankle[0]-.06,ankle[1]-.033,ankle[2]],[ankle[0]+.178,ankle[1]-.043,ankle[2]],.069,shoe,.056)
     }
     let shoulder=[lean,hip+.406,j*.164],elbow=[lean-.095*j*stride,hip+.114,j*.224];
     let hand=[.15-.27*j*stride+.22*sit,hip-.07+.11*sit,j*.225];
     if(p.job==='cashier'||p.job==='fishingSeller'||customerAtTill(p)){
       elbow=[.17,hip+.19,j*.22];hand=[.49,hip+.19+.07*Math.sin(t*4+j),j*.16]
     }
     if(p.openingGate&&!react&&!p.fighting){
       elbow=[.27,hip+.2,j*(.21+.16*p.openingGate)];
       hand=[.57-.14*p.openingGate,hip+.24,j*(.14+.43*p.openingGate)]
     }
     if(p.spraying){
       elbow=[.19,hip+.19,j*.22];hand=[.52+.08*j,hip+.32+.035*j,j*.04]
     }
     if(p.arguing){
       elbow=[.26,hip+.31,.24*j];hand=[.46,hip+.48+.23*Math.sin(t*7+j),j*.33]
     }
     if(p.elder&&p.bag){
       hand=[.22-.08*j*stride,hip-.06,j*.32];neighbours.bagMesh(segment,point(hand),j)
     }else if(p.bag&&j===1){
       rod([hand[0],hand[1]-.12,hand[2]],hand,.025,0xe5d6ae);
       rod([hand[0],hand[1]-.39,hand[2]],[hand[0],hand[1]-.1,hand[2]],.145,0xe5d6ae,.108)
     }
     if(p.job==='dronePilot'){
       elbow=[.16,hip+.27,j*.19];
       hand=[.34,hip+.29+.012*Math.sin(t*3+j),j*.055]
     }
     if(p.job==='call'&&j===1){elbow=[.22,hip+.25,.32];hand=[.084,top-.035,.167]}
     if(p.job.startsWith('text')){elbow=[.1,hip+.139,j*.224];hand=[.378,hip+.31+.018*Math.sin(10*t+j),j*.062]}
     if(p.bench&&sit>.9&&j===-1){
       const wave=p.telling?.5+.5*Math.sin(t*5):0;
       elbow=[.2,hip+.13,-.24];
       hand=p.telling?[.45,hip+.23+.2*wave,-.29-.09*Math.sin(t*3)]:[.40,hip+.085,-.18]
     }
     if(p.job==='beer'&&j===1){
       let drink=p.telling?0:ease((Math.sin(t*1.3)-.23)*1.7);
       elbow=[.184+.176*drink,hip+.075+.23*drink,.25];
       hand=[.39-.123*drink,hip+.045+.497*drink,.137-.111*drink];
       if(!react&&!p.fighting){
         let bottle=d=>[hand[0]-d*.56*drink,hand[1]+d*(1-.28*drink),hand[2]];
         rod(bottle(-.112),bottle(.088),.039,0x5a3817);
         rod(bottle(-.066),bottle(.024),.04,0xf0bd49);
         rod(bottle(.088),bottle(.141),.039,0x5a3817,.017);
         rod(bottle(.141),bottle(.22),.017,0x5a3817)
       }
     }
     if(repair){
       elbow=[.46,.665,j*.213];hand=[.57,.352+.089*Math.sin(t*6+j),j*.078];
       if(j===1)rod(hand,[.64,.33,0],.018,0xd3dadb)
     }
     if(j===1&&!react&&!p.fighting&&!p.bag&&(p.greetUntil>townTime||p.partner)){
       elbow=[.17,hip+.32,.37];hand=[.28,hip+.62+.07*Math.sin(t*7),.38+.09*Math.sin(t*5)]
     }
     if(p.fighting){
       const strike=j===1&&p.punchAt?Math.pow(clamp(1-(p.punchAt-townTime)/.35,0,1),3):0;
       elbow=[.17+strike*.31,hip+.21+strike*.19,j*.26];
       hand=[.31+.52*strike,hip+.55,j*(.16-.11*strike)]
     }
     if(p.medic){
       rod(knee.map((v,i)=>v*.48+ankle[i]*.52),knee.map((v,i)=>v*.28+ankle[i]*.72),.084,0xedf6b1);
       if(p.grip){
         elbow=[lean+.09,hip+.14,j*.225];hand=[.15,ambulance.bed.height,j*.26]
       }
     }
     if(react){
       elbow=[.08,hip+.24,j*.38];
       hand=[.06,hip+.19+.5*(1-fall)+.106*Math.sin(12*t),j*.55]
     }
     if(p.down){
       elbow=[0,hip+.12,j*.21];hand=[.035,hip-.16,j*.21]
     }
     if(p.officer&&j===1&&!(p.down||batons.some(b=>b.owner===p))){
       const swing=p.punchAt?clamp(1-(p.punchAt-townTime)/.28,0,1):0;
       const tilt=p.fighting?.16+swing*1.65:2.55;
       const end=d=>[hand[0]+Math.sin(tilt)*d,hand[1]+Math.cos(tilt)*d,hand[2]+.025];
       rod(end(-.115),end(.49),.024,0x161a21,.018);
       rod(end(.04),end(.077),.033,0x474b54)
     }
     if(limb)limb(j,shoulder,elbow,hand,knee,ankle);
     else{
       rod(shoulder,elbow,.073,p.coat,.056);rod(elbow,hand,.055,p.coat,.037);
       rod(hand,[hand[0]+.046,hand[1]+.019,hand[2]],.043,skin)
     }
   }
   if(!react&&!p.fighting&&p.job==='dronePilot'){
     const c=[.34,hip+.28,0];
     rod([c[0],c[1]-.06,-.1],[c[0],c[1]-.06,.1],.016,0x3a3d43);
     rod([c[0]-.05,c[1]-.075,0],[c[0]+.05,c[1]-.075,0],.03,0xb9bfc7,.045);
     rod([c[0]+.045,c[1]-.055,0],[c[0]+.105,c[1]+.02,0],.013,0x2e3138);
     rod([c[0]-.045,c[1]-.055,0],[c[0]-.105,c[1]+.02,0],.013,0x2e3138);
     rod([c[0],c[1]+.015,-.028],[c[0]+.03,c[1]+.05,-.028],.011,0x565b63);
     rod([c[0],c[1]+.015,.028],[c[0]+.03,c[1]+.05,.028],.011,0x565b63)
   }
   if(!react&&!p.fighting&&p.job==='call')rod([.098,top-.089,.131],[.072,top+.063,.131],.034,0x202428);
   if(!react&&!p.fighting&&p.job.startsWith('text')){
     rod([.383,hip+.26,0],[.423,hip+.43,0],.048,0x1b2532);
     rod([.34,hip+.29,0],[.37,hip+.406,0],.024,0x80e4f2)
   }
 }
}
// The drone pilot by blok 49: white shirt, bald with a beard, black shorts, controller in both hands.
resident(685,169,2.6,'dronePilot',0xffffff);
const pilot=residents[residents.length-1];
pilot.noKO=true;
const people={tick(dt){updatePeople(dt)}};
