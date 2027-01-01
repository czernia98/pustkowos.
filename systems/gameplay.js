const ui=id=>document.getElementById(id);
const items={
 tent:{name:'Namiot',icon:'<path fill="#68834b" stroke="#d4dfac" stroke-width="2" d="M3 52 21 13 43 16 61 48 36 52Z"/><path fill="#abc47d" d="M4 51 21 15 36 51Z"/><path fill="#283a2f" d="M11 51 21 25 29 51Z"/><path stroke="#ffbf64" stroke-width="3" d="M18 7 37 53M24 7 3 53"/>'},
 mushroom:{name:'Muchomor',icon:'<path fill="#fff2c5" d="M27 29h10l4 24q-9 8-18 0Z"/><path fill="#ffe5ae" d="M23 41l9-10 10 10Z"/><path fill="#fa3a2a" stroke="#fdad68" stroke-width="2" d="M5 31Q11 7 32 7T59 31Q34 43 5 31Z"/><g fill="#fff9df"><circle cx="23" cy="17" r="4"/><circle cx="38" cy="13" r="3"/><circle cx="15" cy="27" r="3"/><circle cx="32" cy="27" r="4"/><circle cx="48" cy="24" r="3"/></g>'},
 bottle:{name:'Pusta butelka',icon:'<path fill="#84431a" stroke="#f1ba70" stroke-width="2" d="M27 6H37V22Q45 26 45 34V57H19V34Q19 26 27 22Z"/><path stroke="#f8dabb" stroke-width="3" d="M26 7H38M24 33V50"/><path fill="#cb9c55" d="M19 36H45V46H19Z"/>'},
 wafer:{name:'Prince Polo',hp:25,icon:'<g transform="rotate(-28 32 32)"><path fill="#f3bd35" d="M3 19H61V45H3Z"/><path fill="#862f23" d="M8 22H56V42H8Z"/><path fill="#fff5c9" d="M14 25l5 4 4-6 4 6 5-4-1 6H15Z"/><text x="12" y="39" font-size="9" font-weight="bold" fill="#fff">PRINCE</text></g>'},
 beer:{name:'Piwo',hp:15,icon:'<path fill="#b06928" d="M26 6H38V20Q46 25 46 32V56H18V32Q18 25 26 20Z"/><path fill="#f8d458" d="M24 4H40V10H24ZM18 30H46V50H18Z"/><circle fill="#216046" cx="32" cy="40" r="9"/><path stroke="#fff3ba" stroke-width="3" d="M32 34V46M28 36L32 40L36 36"/>'},
 energy:{name:'VOLT',hp:0,icon:'<g><ellipse cx="32" cy="15" rx="11" ry="3.5" fill="#d9dde0"/><path fill="#c2322e" d="M21 15v34a11 3.5 0 0 0 22 0V15Z"/><ellipse cx="32" cy="49" rx="11" ry="3.5" fill="#9a2521"/><rect x="21" y="24" width="22" height="13" fill="#fff3e0"/><text x="23" y="34" font-size="8" font-weight="bold" fill="#c2322e">VOLT</text></g>'},
 baton:{name:'Pałka',icon:'<path d="M12 52 L45 19" stroke="#161a21" stroke-width="10" stroke-linecap="round"/><path d="M41 23 L52 12" stroke="#474b54" stroke-width="13" stroke-linecap="round"/>'}
};
const bag=Array(10).fill(null),pack=ui('pack');
let bottleCount=0;
const bottleBag={name:'Reklamówka z pustymi butelkami',icon:
 '<path d="M17 33Q14 5 31 5T47 33" fill="none" stroke="#c7e4dc" stroke-width="5"/>'+
 '<g stroke="#ecc589" stroke-width="1.5"><path fill="#904b22" d="M12 14h6v10l5 4v20H9V29l4-5Z"/><path fill="#48734a" d="M30 8h6v12l5 5v21H25V25l5-5Z"/><path fill="#884622" d="M48 13h6v11l4 4v19H43V28l5-4Z"/></g>'+
 '<path fill="#d2eee9" stroke="#f4ffff" stroke-width="2" d="M5 25l26 7 28-7-5 32Q32 63 10 57Z"/><path d="M14 30l6 23m27-23-6 23" stroke="#91bab7" stroke-width="3"/>'};
function storeBottle(slot=bag.indexOf(null)){
 const old=bag.indexOf('bottle');
 if(old>=0)slot=old;
 if(slot<0)return -1;
 bag[slot]='bottle';bottleCount++;refreshBag();return slot
}
function takeBottles(n){
 const slot=bag.indexOf('bottle');
 if(slot<0)return;
 bottleCount=Math.max(0,bottleCount-n);
 if(!bottleCount)bag[slot]=null;
 throwing.slot=-1;lowerAim();refreshBag()
}
let health=100,stamina=100,selected=-1,noticeEnd=0;
function notifyPlayer(text,duration=1.6){
 ui('notice').textContent=text;ui('notice').hidden=false;noticeEnd=townTime+duration
}
function refreshBag(){
 function cell(id,i){
   const stack=id==='bottle'&&bottleCount>1,item=stack?bottleBag:items[id];
   return '<button class="slot '+(selected===i?'selected':'')+(throwing.slot===i?' equipped':'')+'" data-index="'+i+'"><span>'+(i+1)+'</span>'+(item?'<svg viewBox="0 0 64 64">'+item.icon+'</svg>'+(stack?'<b class="quantity">×'+bottleCount+'</b>':'')+(pack.open?item.name+'<br>'+(id==='tent'?'Sprzęt biwakowy':id==='mushroom'?'Halucynacje · 30 s':id==='bottle'?'Zwrot lub rzut':id==='baton'?'Broń · cios ×1,5 · zasięg ×1,5':item.hp?'+ '+item.hp+' HP':'Wytrzym. → 100%'):''):'—')+'</button>'
 }
 ui('quick').innerHTML=bag.slice(0,3).map(cell).join('');
 ui('slots').innerHTML=bag.map(cell).join('');
 ui('count').textContent=bag.filter(Boolean).length+' / 10  ·  '+checkout.money+' zł  ·  '+health+' HP  ·  '+Math.round(stamina)+' wytrzym.';
 ui('consume').disabled=!bag[selected]||!health||bag[selected]==='tent';
 ui('consume').textContent=bag[selected]==='tent'?'Namiot w plecaku':bag[selected]==='mushroom'?'Zjedz muchomora':bag[selected]==='bottle'?(throwing.slot===selected?'Schowaj butelkę':'Weź do ręki'):bag[selected]==='baton'?'Pałka · używana w walce':'Użyj przedmiotu';
 ui('hp').textContent='ŻYCIE   '+health+' / 100';ui('fill').style.width=health+'%';
 ui('stam').textContent='WYTRZYMAŁOŚĆ   '+Math.round(stamina)+' / 100';ui('stamFill').style.width=stamina+'%';
 checkout.beer=bag.filter(i=>i==='beer').length;checkout.wafer=bag.filter(i=>i==='wafer').length;checkout.energy=bag.filter(i=>i==='energy').length
}
let meal=null;
function updateMeal(){
 if(!meal)return;
 const elapsed=meal.search?meal.elapsed:townTime-meal.start;
 if(!health||fly||bike.mounted||drone.view){if(meal.beer){storeBottle(meal.slot)}meal=null;return}
 if(meal.search){
   const b=meal.search,k=clamp(elapsed/.65,0,1);
   const u=meal.fromX+(b.stopX-meal.fromX)*k,v=meal.fromZ+(b.stopZ-meal.fromZ)*k;
   if(!valid(u,v,y)){meal=null;notifyPlayer('Podejdź do kosza z drugiej strony');return}
   x=u;z=v;hero.heading=Math.atan2(b.x-x,z-b.z)
 }else updateForaging(elapsed);
 if(elapsed>=meal.duration){
   const done=meal;meal=null;
   if(done.search){firstQuest.collect(done.search);return}
   if(done.mushroom){visionStart=townTime;notifyPlayer('Halucynacje · 30 s')}
   if(done.beer||done.energy)sound.combat('burp');
   if(done.beer){equipBottle(storeBottle(done.slot))}
   return
 }
 if((meal.beer||meal.energy)&&elapsed>=.54+meal.sips*.36&&meal.sips<3){
   sound.combat('gulp');meal.sips++
 }
 if(meal.beer&&elapsed>.52&&elapsed<1.6)reportCrime('Picie piwa')
}
function useItem(i){
 if(neighbours.carrying)return;
 if(!health)return;
 if(!bag[i])return notifyPlayer('Puste miejsce · zakupy w Żabce [Z]');
 if(meal)return;
 if(fly||bike.mounted||drone.view)return notifyPlayer('Użyj przedmiotu na piechotę');
 if(pack.open)pack.close();
 fight.block=false;fight.pending=false;
 const id=bag[i];
 if(id==='tent')return notifyPlayer('Namiot w plecaku');
 if(id==='bottle')return equipBottle(i);
 if(id==='baton')return notifyPlayer('Pałka służy do bicia  ·  LPM / G');
 throwing.slot=-1;lowerAim();
 if(id==='mushroom'){
   meal={mushroom:true,sips:0,start:townTime,duration:2.16};
   bag[i]=null;selected=-1;refreshBag();return
 }
 if(id==='energy'){
  meal={energy:true,sips:0,start:townTime,duration:2};
  stamina=100;bag[i]=null;selected=-1;refreshBag();
  sound.combat('drink');notifyPlayer('VOLT  ·  Wytrzym. 100%');return
 }
 const beer=id==='beer';
 meal={beer,slot:i,sips:0,start:townTime,duration:beer?2.12:1.75};
 let item=items[id],gain=Math.min(item.hp,100-health);
 health+=gain;bag[i]=null;selected=-1;refreshBag();sound.combat(beer?'drink':'heal');
 notifyPlayer(item.name+(gain?'  +'+gain+' HP':''))
}
function tryJump(){
 if(!health||fly||meal||fight.block||drone.view)return;
 if(bike.mounted?bike.air>0:hero.air>0)return;
 if(stamina<20){if(townTime>noticeEnd)notifyPlayer('Zmęczony');return}
 stamina-=20;refreshBag();
 const g=18,v=Math.sqrt(2*g*(bike.mounted?1.1:.5));
 if(bike.mounted){bike.v=v}
 else{hero.v=v}
 sound.combat('jump')
}
function toggleBag(){
 if(pack.open){pack.close();return}
 if(!health||meal)return;
 lowerAim();keys.clear();fight.block=false;selected=-1;
 if(document.pointerLockElement)document.exitPointerLock();
 pack.showModal();refreshBag()
}
pack.onclose=()=>{selected=-1;keys.clear();refreshBag()};
ui('closeBag').onclick=toggleBag;
ui('consume').onclick=()=>useItem(selected);
ui('slots').onclick=e=>{
 const target=e.target.closest('[data-index]');if(!target)return;
 let i=Number(target.dataset.index);
 if(selected===-1){if(bag[i])selected=i}
 else{if(throwing.slot===selected)throwing.slot=i;else if(throwing.slot===i)throwing.slot=selected;
 [bag[i],bag[selected]]=[bag[selected],bag[i]];selected=-1}
 refreshBag()
};
const fight={block:false,attack:-10,swing:null,kicking:false,low:false,ready:0,combo:0,pending:false,guard:0,shake:0,down:0,ko:0,koBike:false,koSide:1,koX:0,koZ:0,koHdg:0,opponent:null,flash:null};
function facing(p,heading=yaw){
 let dx=(p.x-x)*scale,dz=(p.z-z)*scale;
 return (dx*Math.sin(heading)-dz*Math.cos(heading))/Math.max(.001,Math.hypot(dx,dz))
}
function targetNPC(){
 let best=null,range=bag.includes('baton')?2.52:1.68;
 for(let p of residents){
   let d=Math.hypot(p.x-x,p.z-z)*scale;
   if(p.noKO||p.down||p.medic||p.inCar||d>range||townTime-p.hit<4.6||facing(p)<.44||Math.abs(shopFloor(p.x,p.z)-shopFloor(x,z))>.43)continue;
   if(!valid((x+p.x)/2,(z+p.z)/2,y))continue;
   range=d;best=p
 }
 return best
}
function attackBlocked(){
 return neighbours.carrying||holdingBottle()||meal||bike.mounted||fly||pack.open||!health||fight.block||townTime<fight.ready||drone.view
}
function punch(){
 if(attackBlocked())return;
 fight.kicking=false;
 fight.combo=townTime-fight.attack<.86?fight.combo%3+1:1;
 fight.swing=bag.includes('baton')?batonSwings[fight.combo-1]:null;
 fight.attack=townTime;fight.ready=townTime+(fight.swing?.duration??(fight.combo===3?.59:.33));
 fight.pending=true;fight.guard=townTime+1.35;hero.heading=yaw;
 fight.whoosh=!!fight.swing;
 if(!fight.swing)sound.combat('swing')
}
// A fallen resident is anchored at the feet. Aim at the closest point
// on the body to the projected boot, including when approached from the side.
function kickTarget(low){
 let best=null,score=Infinity;
 const s=Math.sin(yaw),c=Math.cos(yaw);
 for(const p of residents){
   if(p.noKO||p.medic||p.inCar||p.bed||Math.abs(x-p.x)*scale>3.5||Math.abs(z-p.z)*scale>3.5)continue;
   const down=!!p.down;
   if(low!==undefined&&low!==down)continue;
   if(down?p.hp!==0||townTime-p.hit<.45:townTime-p.hit<4.6)continue;
   let X=p.x,Z=p.z;
   if(down){
     const u=Math.sin(p.fall),v=-Math.cos(p.fall);
     const t=clamp(((x-X)*scale+.74*s)*u+((z-Z)*scale-.74*c)*v,.08,1.66);
     X+=u*t/scale;Z+=v*t/scale
   }
   const dx=(X-x)*scale,dz=(Z-z)*scale,f=dx*s-dz*c,r=Math.abs(dx*c+dz*s);
   if(f<.02||Math.hypot(dx,dz)>(down?1.18:1.55)||r>.35+.23*f)continue;
   const rank=Math.abs(f-(down?.74:1.04))+.95*r;
   if(rank>=score||Math.abs(shopFloor(X,Z)-shopFloor(x,z))>.43||!valid((x+X)/2,(z+Z)/2,y))continue;
   best={p,x:X,z:Z,down};score=rank
 }
 return best
}
function kick(){
 if(attackBlocked()||hero.air>0||hero.v>0)return;
 fight.swing=null;fight.kicking=true;fight.low=!!kickTarget()?.down;fight.combo=0;
 fight.attack=townTime;fight.ready=townTime+.71;fight.pending=true;
 fight.guard=townTime+1.35;hero.heading=yaw;sound.combat('swing')
}
function landKick(){
 const target=kickTarget(fight.low);
 if(!target||hero.air>0)return;
 const {p,down}=target;
 if(!down)return damageNPC(p,32,yaw,false,false,true);
 p.kickedAt=townTime;
 reportCrime('Napaść na przechodnia');
 sound.combat('hit');burst(target,'ŁUP!')
}
function focused(){return !bike.mounted&&!fly&&(fight.block||fight.guard>townTime)}
function burst(p,text){
 fight.flash={p,text,start:townTime};fight.shake=.13;
 ui('impact').textContent=text
}
function projectHit(eye,angle,tilt){
 let node=ui('impact'),f=fight.flash,age=f?townTime-f.start:1;
 node.hidden=true;if(age>.46)return;
 let dx=(f.p.x-470)*scale-eye[0],dz=(f.p.z-310)*scale-eye[2],dy=(f.p.down?.34:1.56)+shopFloor(f.p.x,f.p.z)-eye[1]+age;
 let side=dx*Math.cos(angle)+dz*Math.sin(angle),forward=dx*Math.sin(angle)-dz*Math.cos(angle);
 let depth=forward*Math.cos(tilt)+dy*Math.sin(tilt);if(depth<.12)return;
 node.hidden=false;node.style.left=clamp(innerWidth*.5+innerHeight*.74*side/depth,80,innerWidth-80)+'px';
 node.style.top=clamp(innerHeight*(.5-.74*(dy*Math.cos(tilt)-forward*Math.sin(tilt))/depth),65,innerHeight-65)+'px';
 node.style.opacity=Math.min(1,(.46-age)*5);
 node.style.transform='translate(-50%,-50%) rotate(-9deg) scale('+(1+.4*Math.sin(age*12))+')'
}
function stopFight(p){
 if(p.provoked&&!p.officer){p.way=null;p.drivingWalk=false}
 p.provoked=false;p.fighting=false;p.punchAt=0;p.stunned=0;p.hp=100;
 if(p.officer){p.home=null;p.returning=false;return}
 if(p.home)p.returning=true
}
function returnToActivity(p,dt){
 const dx=p.home.x-p.x,dz=p.home.z-p.z,d=Math.hypot(dx,dz);
 if(d*scale<.08){
   Object.assign(p,p.home);p.home=null;p.returning=false;return
 }
 p.dir=Math.atan2(dx,-dz);
 const step=Math.min(d,dt*1.52/scale);
 p.x+=dx*step/d;p.z+=dz*step/d;p.step+=dt*7
}
function strike(){
 let p=targetNPC();if(!p)return;
 const baton=bag.includes('baton');
 damageNPC(p,Math.round([0,21,26,38][fight.combo]*(baton?1.5:1)),yaw,false,baton)
}
function damageNPC(p,damage,dir,thrown,baton,kicked=false){
 if(p.noKO||p.down||p.medic)return;
 reportCrime('Napaść na przechodnia');
 if(thrown||!p.fighting)estateMemory.record(thrown?'throw':'fight',p);
 if(!p.fighting){
   p.home??={x:p.x,z:p.z,dir:p.dir};p.returning=false;p.hp=100;p.fighting=true;p.nextPunch=townTime+.66;p.punchAt=0
 }
 if(thrown){p.way=null;p.provoked=true;p.punchAt=0;p.nextPunch=townTime+.71}
 p.hp=Math.max(0,p.hp-damage);p.lastHit=townTime;p.stunned=townTime+(thrown||kicked||fight.combo===3?.46:.18);
 p.dir=Math.atan2(x-p.x,p.z-z);fight.opponent=p;
 sound.combat(baton?'baton':'hit');burst(p,(p.hp?(kicked?'KOP!':thrown?'TRAFIENIE!':baton?['','TRACH!','TRZES!','ŁUP!'][fight.combo]:['','BAM!','BACH!','ŁUP!'][fight.combo]):'K.O.!')+'  −'+damage);
 let push=kicked?.4:thrown?.22:fight.combo===3?.46:.12;
 let X=p.x+Math.sin(dir)*push/scale,Z=p.z-Math.cos(dir)*push/scale;
 if(!p.officer&&valid(X,Z,y)&&Math.hypot(X-p.home.x,Z-p.home.z)*scale<(p.driver?6:2.8)){p.x=X;p.z=Z}
 if(!p.hp){
   stopFight(p);p.hit=townTime;p.fall=dir;fight.opponent=null;fight.combo=0;callAmbulance(p)
 }
}
function combatTick(dt){
 if(townTime>noticeEnd)ui('notice').hidden=true;
 fight.shake=Math.max(0,fight.shake-dt);
 ui('hurt').style.opacity=Math.min(.85,fight.shake*3);
 if(!health){
   if(townTime<fight.down)return;
   reset();fight.ko=0;fight.down=0;health=100;refreshBag();notifyPlayer('Powrót na osiedle')
 }
 if(fly||bike.mounted||drone.view){fight.guard=0;fight.block=false;fight.pending=false}
 if(fight.pending&&fight.swing&&fight.whoosh&&townTime-fight.attack>=fight.swing.impact-.115){
   fight.whoosh=false;sound.combat('swing')
 }
 if(fight.pending&&townTime-fight.attack>=(fight.swing?.impact??(fight.kicking?.28:.14))){fight.pending=false;if(fight.kicking)landKick();else strike()}
 for(let p of residents){
   if(!p.fighting)continue;
   let d=Math.hypot(p.x-x,p.z-z)*scale;
   if(fly||townTime-p.hit<4.6||(p.officer?d>2.1:d>(p.provoked?48:p.driver?7:5)||(bike.mounted&&!p.driver)||townTime-p.lastHit>(p.provoked?19:9))){stopFight(p);continue}
   p.dir=Math.atan2(x-p.x,p.z-z);
   if(p.punchAt&&townTime>=p.punchAt){
     p.punchAt=0;
     if(d<1.53&&!drone.view&&valid((p.x+x)/2,(p.z+z)/2,y)){
       let blocked=fight.block&&facing(p)>.28,damage=blocked?2:p.officer?17:14;
       health=Math.max(0,health-damage);refreshBag();sound.combat(blocked?'block':'hit');
       fight.shake=blocked?.06:.24;notifyPlayer(blocked?'BLOK  −2 HP':'−14 HP',.52);
       if(!health){
         neighbours.drop();fight.down=townTime+2.6;fight.ko=townTime;
         fight.koBike=bike.mounted;fight.koSide=bike.turn<0?-1:1;
         fight.koX=bike.mounted?bike.x:x;fight.koZ=bike.mounted?bike.z:z;
         fight.koHdg=bike.mounted?bike.dir:hero.heading;
         fight.pending=false;fight.block=false;fight.guard=0;meal=null;keys.clear();
         hero.air=0;hero.v=0;hero.walk=0;hero.phase=0;
         const bi=bag.indexOf('baton');
         if(bi>=0){bag[bi]=null;refreshBag();spawnBaton(fight.koX+Math.cos(fight.koHdg)*.5/scale,fight.koZ+Math.sin(fight.koHdg)*.5/scale,townTime+60)}
         residents.filter(q=>q.fighting).forEach(stopFight);fight.opponent=null;ui('enemy').hidden=true;
         notifyPlayer('K.O. · Zaraz wracasz na osiedle',2.6);return
       }
     }
   }
   if(townTime<p.stunned)continue;
   if(p.driver||p.provoked)p.drivingWalk=d>1.08&&!p.punchAt;
   if(p.provoked&&!p.officer&&p.drivingWalk&&d>1.35){
     policeStep(p,[x,z],dt);continue
   }
   if(d>1.08&&!p.punchAt){
     const n=Math.min(d-1.08,dt*(p.provoked?3.5:1.72))/d,X=p.x+(x-p.x)*n,Z=p.z+(z-p.z)*n;
     if(!p.officer&&(p.provoked||Math.hypot(X-p.home.x,Z-p.home.z)*scale<(p.driver?6:2.8))){
       if(valid(X,p.z,1.72))p.x=X;
       if(valid(p.x,Z,1.72))p.z=Z;
       p.step+=dt*9
     }
   }
   if(d<(p.officer?1.46:1.35)&&townTime>p.nextPunch){p.punchAt=townTime+.39;p.nextPunch=townTime+1.62}
 }
 const enemy=fight.opponent;
 ui('enemy').hidden=!enemy?.fighting;
 if(enemy?.fighting){
   ui('enemyHp').style.width=enemy.hp+'%';
   ui('enemyName').textContent=enemy.punchAt?'NADCHODZI CIOS · BLOK!':(enemy.officer?'Policjant  ':enemy.driver?'Kierowca  ':'Rywal  ')+enemy.hp+' HP'
 }
}
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onmousedown=e=>{
 if(firstQuest.active)return;
 if(!document.pointerLockElement){canvas.requestPointerLock();if(!holdingBottle())return}
 if(meal)return
 if(e.button===2&&holdingBottle()){aimBottle();return}
 if(e.button===0&&throwing.aim){throwBottle();return}
 if(e.button===0)punch();
 if(e.button===2&&!neighbours.carrying&&!bike.mounted&&!fly&&!drone.view&&!throwing.aim)fight.block=true
};
window.onmouseup=e=>{if(e.button===2){fight.block=false;lowerAim()}};
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement){fight.block=false;lowerAim()}});
refreshBag();
const gameplay={tick(){updateMeal()},combat(dt){combatTick(dt)}};
