// Map positions in pixels, limb dimensions and velocities in metres.
const residents=[],caption=document.getElementById('shout');
let townTime=0,captionUntil=0,shoutIndex=0;
function resident(x,z,dir,job,coat,route=null){
 const id=residents.length;
 residents.push({x,z,dir,job,coat,route,id,step:0,next:1,wait:0,hit:-99,
   hair:[0x42291c,0x231e21,0xbdb7a6,0x975121][id%4],
   skin:[0xe2ab81,0xbd805f,0xf1bc91][id%3]})
}
function walk(points,color){
 resident(...points[0],0,'walk',color,points)
}
for(let j of [0,1,2]){
 let ring=Array.from({length:36},(_,k)=>{
   let a=(k*(j===1?-1:1)+j*12)*Math.PI/18;
   return [481+39*Math.cos(a),335+39*Math.sin(a)]
 });
 walk(ring,[0xa13d39,0x2d687b,0xcd8934][j])
}
function walkPlan(x,y,u,v,color){
 const [,a,b,c,d]=planLine([0,x,y,u,v]);
 walk([[a,b],[c,d]],color)
}
walkPlan(535,544,563,485,0x557147);
walkPlan(502,498,523,574,0x845378);
walkPlan(719,426,797,403,0x418883);
walkPlan(348,413,323,331,0xc95a33);
walkPlan(799,524,940,484,0x4f5c99);
for(let [x,z,job,c] of [[420,412,'beer',0x94502c],[448,374,'sit',0x5578aa],
 [520,355,'textSeat',0xa65361],[495,290,'beer',0x576a3d],[600,210,'sit',0x854375],[221,317,'textSeat',0x435978]]){
 resident(x+2*Math.cos(-17*rad)/scale,z+2*Math.sin(-17*rad)/scale,-17*rad,job,c)
}
resident(423,407,2.88,'talk',0x567b92);
resident(451,369,2.92,'talk',0x796341);
resident(426,378,2.4,'call',0xba5834);
resident(464,392,.6,'text',0x477876);
resident(315,465,1.3,'call',0x995284);
resident(212,249,2.1,'text',0x39699c);
function addMechanic(cx,cz){
 const cars=parkedCars.slice().sort((a,b)=>Math.hypot(a.x-cx,a.z-cz)-Math.hypot(b.x-cx,b.z-cz));
 for(let car of cars)for(let side of [-1,1]){
   const c=Math.cos(car.a),s=Math.sin(car.a);
   let X=car.x+(side*1.6*c-1.35*s)/scale,Z=car.z+(side*1.6*s+1.35*c)/scale;
   if(!inside(X,Z)||solid.some(t=>t(X,Z,2))||cars.some(other=>other!==car&&Math.hypot(X-other.x,Z-other.z)*scale<2.2))continue;
   resident(X,Z,car.a-side*Math.PI/2,'repair',0x385173);return
 }
}
addMechanic(462,406);addMechanic(303,287);
const cashier=setupShop();
const yells=['Ej! Patrz, jak jedziesz!','O rany! Zwolnij trochę!','Halo! To nie tor wyścigowy!','Uważaj, człowieku!','No pięknie! Kto ci dał ten rower?!'];
function protest(p){
 const line=yells[shoutIndex++%yells.length];
 caption.textContent=line;caption.hidden=false;captionUntil=townTime+3.1;
 sound.protest(p,(shoutIndex-1)%yells.length)
}
function updatePeople(dt){
 townTime+=dt;
 if(townTime>captionUntil)caption.hidden=true;
 for(let p of residents){
   if(p.inCar)continue;
   if(p.returning&&townTime-p.hit>=4.6){returnToActivity(p,dt);continue}
   if(!p.route||p.fighting||townTime-p.hit<4.6)continue;
   if(p.wait>0){if(p.job==='customer')serveCustomer(p);p.wait-=dt;continue}
   let [X,Z]=p.route[p.next],dx=X-p.x,dz=Z-p.z,len=Math.hypot(dx,dz);
   let dist=dt*(1.02+.14*(p.id%4));
   if(len*scale<=dist){
     p.x=X;p.z=Z;
     if(p.job==='customer')customerStop(p);
     p.next=(p.next+1)%p.route.length;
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
   if(p.inCar)continue;
   if(p.job==='cashier'||townTime-p.hit<6.2)continue;
   const dx=(p.x-bike.x)*scale,dz=(p.z-bike.z)*scale;
   let along=dx*s-dz*c,across=dx*c+dz*s;
   if(Math.hypot(across,along-clamp(along,-.52,.62))>.57)continue;
   p.hit=townTime;p.fall=p.job==='repair'?p.dir+Math.PI:p.route?bike.dir+(across<0?-.63:.63):p.dir;
   reportCrime('Potrącenie rowerem');bike.speed*=.46;bike.angle*=.48;protest(p);break
 }
}
function drawPeople(eye,segment){
 for(let p of residents){
   if(p.inCar)continue;
   let X=(p.x-470)*scale,Z=(p.z-310)*scale;
   if(Math.hypot(X-eye[0],Z-eye[2])>115&&eye[1]<40)continue;
   const base=shopFloor(p.x,p.z),t=townTime+p.id*2.7,age=townTime-p.hit;
   const ease=u=>{u=clamp(u,0,1);return u*u*(3-2*u)};
   let fall=ease(age/.45)*(1-ease((age-2.2)/1.22));
   let react=1-ease((age-4.1)/.48),pose=p.fighting?0:1-react,dir=p.dir;
   if(react){
     const face=age<3.36?p.fall:Math.atan2(x-p.x,p.z-z);
     dir+=Math.atan2(Math.sin(face-dir),Math.cos(face-dir))*react
   }
   const seated=['sit','beer','textSeat'].includes(p.job),sit=p.fighting||p.returning?0:seated*(1-ease(age/.37)*(1-ease((age-4)/.6)));
   const repair=(p.job==='repair'&&!p.returning)*pose,walk=p.drivingWalk||p.returning||p.route&&p.wait<=0?pose:0;
   let stride=Math.sin(p.step)*walk,bob=.026*Math.abs(stride)+.006*Math.sin(t*3);
   let hip=.93-.32*sit-.39*repair+bob,lean=.04+repair*(.36+.035*Math.sin(t*5));
   if(p.fighting)lean-=.23*Math.max(0,1-(townTime-p.lastHit)/.27);
   let a=fall*1.555,cs=Math.cos(a),sn=Math.sin(a),s=Math.sin(dir),c=Math.cos(dir);
   function point([f,h,r]){
     const ahead=f*cs+(h-.85)*sn+fall*(seated?1.23:.86);
     return [X+ahead*s+r*c,base+.85+(h-.85)*cs-f*sn-.67*fall,Z-ahead*c+r*s]
   }
   const rod=(u,v,r,color,end=r)=>segment(point(u),point(v),r,color,end);
   const pants=p.officer?0x192638:p.id%2?0x344263:0x484441,shoe=0x302a29,skin=p.skin;
   rod([0,hip-.05,0],[lean,hip+.48,0],.156,p.coat,.192);
   rod([lean,hip+.47,0],[lean+.02,hip+.62,0],.071,skin);
   let head=lean+.046,top=hip+.72;
   rod([head,top-.12,0],[head,top+.085,0],.094,skin,.118);
   rod([head-.018,top+.044,0],[head-.026,top+.138,0],.133,p.hair,.091);
   if(p.officer){
     rod([head,top+.064,0],[head,top+.161,0],.139,0x1b2b48,.124);
     rod([head+.08,top+.079,0],[head+.19,top+.079,0],.048,0x152031,.025);
     rod([head+.119,top+.12,0],[head+.138,top+.12,0],.023,0xdbe0dc);
     rod([0,hip+.04,0],[0,hip+.11,0],.17,0x121722);
     rod([lean,hip+.32,0],[lean,hip+.362,0],.194,0xb7d8ed);
     rod([lean+.165,hip+.24,.08],[lean+.169,hip+.295,.08],.034,0xe3c178)
   }
   if(p.job==='cashier'){
     rod([head-.12,top+.06,0],[head-.13,top-.24,0],.103,p.hair,.119);
     rod([.192,hip+.31,.085],[.192,hip+.31,.016],.024,0xfcf3ba);
     rod([.205,hip+.32,-.02],[.21,hip+.32,-.11],.016,0xe6cc6d)
   }
   rod([head+.097,top-.039,0],[head+.137,top-.045,0],.022,skin,.013);
   if(repair)rod([head,top+.082,0],[head,top+.158,0],.14,p.coat,.098);
   for(let j of [-1,1]){
     rod([head+.101,top-.012,j*.044],[head+.115,top-.012,j*.044],.012,shoe);
     let ankle=[.29*j*stride+.39*sit+.09*repair,.105+walk*.13*Math.max(0,j*Math.cos(p.step)),j*.115];
     let knee=[.06+.16*j*stride+.38*sit+.25*repair,.51+.093*sit-.23*repair+.084*Math.abs(stride),j*.13];
     rod([0,hip,j*.093],knee,.098,pants,.076);
     rod(knee,ankle,.079,pants,.048);
     rod([ankle[0]-.06,ankle[1]-.033,ankle[2]],[ankle[0]+.178,ankle[1]-.043,ankle[2]],.069,shoe,.056);
     let shoulder=[lean,hip+.406,j*.164],elbow=[lean-.095*j*stride,hip+.114,j*.224];
     let hand=[.15-.27*j*stride+.22*sit,hip-.07+.11*sit,j*.225];
     if(p.job==='cashier'||(p.job==='customer'&&p.wait>0&&p.next===6)){
       elbow=[.17,hip+.19,j*.22];hand=[.49,hip+.19+.07*Math.sin(t*4+j),j*.16]
     }
     if(p.job==='call'&&j===1){elbow=[.22,hip+.25,.32];hand=[.084,top-.035,.167]}
     if(p.job.startsWith('text')){elbow=[.1,hip+.139,j*.224];hand=[.378,hip+.31+.018*Math.sin(10*t+j),j*.062]}
     if(p.job==='beer'&&j===1){
       let drink=ease((Math.sin(t*1.3)-.23)*1.7);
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
     if(p.fighting){
       const strike=j===1&&p.punchAt?Math.pow(clamp(1-(p.punchAt-townTime)/.35,0,1),3):0;
       elbow=[.17+strike*.31,hip+.21+strike*.19,j*.26];
       hand=[.31+.52*strike,hip+.55,j*(.16-.11*strike)]
     }
     if(react){
       elbow=[.08,hip+.24,j*.38];
       hand=[.06,hip+.19+.5*(1-fall)+.106*Math.sin(12*t),j*.55]
     }
     if(p.officer&&j===1){
       const swing=p.punchAt?clamp(1-(p.punchAt-townTime)/.28,0,1):0;
       const tilt=p.fighting?.16+swing*1.65:2.55;
       const end=d=>[hand[0]+Math.sin(tilt)*d,hand[1]+Math.cos(tilt)*d,hand[2]+.025];
       rod(end(-.115),end(.49),.024,0x161a21,.018);
       rod(end(.04),end(.077),.033,0x474b54)
     }
     rod(shoulder,elbow,.073,p.coat,.056);rod(elbow,hand,.055,p.coat,.037);
     rod(hand,[hand[0]+.046,hand[1]+.019,hand[2]],.043,skin)
   }
   if(!react&&!p.fighting&&p.job==='call')rod([.098,top-.089,.131],[.072,top+.063,.131],.034,0x202428);
   if(!react&&!p.fighting&&p.job.startsWith('text')){
     rod([.383,hip+.26,0],[.423,hip+.43,0],.048,0x1b2532);
     rod([.34,hip+.29,0],[.37,hip+.406,0],.024,0x80e4f2)
   }
 }
}