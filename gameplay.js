const ui=id=>document.getElementById(id);
const items={
 wafer:{name:'Prince Polo',hp:25,icon:'<g transform="rotate(-28 32 32)"><path fill="#f3bd35" d="M3 19H61V45H3Z"/><path fill="#862f23" d="M8 22H56V42H8Z"/><path fill="#fff5c9" d="M14 25l5 4 4-6 4 6 5-4-1 6H15Z"/><text x="12" y="39" font-size="9" font-weight="bold" fill="#fff">PRINCE</text></g>'},
 beer:{name:'Piwo',hp:15,icon:'<path fill="#b06928" d="M26 6H38V20Q46 25 46 32V56H18V32Q18 25 26 20Z"/><path fill="#f8d458" d="M24 4H40V10H24ZM18 30H46V50H18Z"/><circle fill="#216046" cx="32" cy="40" r="9"/><path stroke="#fff3ba" stroke-width="3" d="M32 34V46M28 36L32 40L36 36"/>'},
 energy:{name:'VOLT',hp:0,icon:'<g><ellipse cx="32" cy="15" rx="11" ry="3.5" fill="#d9dde0"/><path fill="#c2322e" d="M21 15v34a11 3.5 0 0 0 22 0V15Z"/><ellipse cx="32" cy="49" rx="11" ry="3.5" fill="#9a2521"/><rect x="21" y="24" width="22" height="13" fill="#fff3e0"/><text x="23" y="34" font-size="8" font-weight="bold" fill="#c2322e">VOLT</text></g>'}
};
const bag=Array(10).fill(null),pack=ui('pack');
let health=100,stamina=100,selected=-1,noticeEnd=0;
function notifyPlayer(text,duration=1.6){
 ui('notice').textContent=text;ui('notice').hidden=false;noticeEnd=townTime+duration
}
function refreshBag(){
 function cell(id,i){
   let item=items[id];
   return '<button class="slot '+(selected===i?'selected':'')+'" data-index="'+i+'"><span>'+(i+1)+'</span>'+(item?'<svg viewBox="0 0 64 64">'+item.icon+'</svg>'+(pack.open?item.name+'<br>'+(item.hp?'+ '+item.hp+' HP':'Wytrzym. → 100%'):''):'—')+'</button>'
 }
 ui('quick').innerHTML=bag.slice(0,3).map(cell).join('');
 ui('slots').innerHTML=bag.map(cell).join('');
 ui('count').textContent=bag.filter(Boolean).length+' / 10  ·  '+checkout.money+' zł  ·  '+health+' HP  ·  '+Math.round(stamina)+' wytrzym.';
 ui('consume').disabled=!bag[selected]||!health;
 ui('consume').textContent='Użyj przedmiotu';
 ui('hp').textContent='ŻYCIE   '+health+' / 100';ui('fill').style.width=health+'%';
 ui('stam').textContent='WYTRZYMAŁOŚĆ   '+Math.round(stamina)+' / 100';ui('stamFill').style.width=stamina+'%';
 checkout.beer=bag.filter(i=>i==='beer').length;checkout.wafer=bag.filter(i=>i==='wafer').length;checkout.energy=bag.filter(i=>i==='energy').length
}
let meal=null;
function updateMeal(){
 if(!meal)return;
 const elapsed=townTime-meal.start;
 if(!health||fly||bike.mounted||elapsed>meal.duration){meal=null;return}
 if(meal.beer&&elapsed>.52&&elapsed<1.6)reportCrime('Picie piwa')
}
function useItem(i){
 if(!health)return;
 if(!bag[i])return notifyPlayer('Puste miejsce · zakupy w Żabce [Z]');
 if(meal)return;
 if(fly||bike.mounted)return notifyPlayer('Użyj przedmiotu na piechotę');
 if(pack.open)pack.close();
 fight.block=false;fight.pending=false;
 const id=bag[i];
 if(id==='energy'){
  meal={energy:true,start:townTime,duration:2};
  stamina=100;bag[i]=null;selected=-1;refreshBag();
  sound.combat('drink');notifyPlayer('VOLT  ·  Wytrzym. 100%');return
 }
 const beer=id==='beer';
 meal={beer,start:townTime,duration:beer?2.12:1.75};
 let item=items[id],gain=Math.min(item.hp,100-health);
 health+=gain;bag[i]=null;selected=-1;refreshBag();sound.combat('heal');
 notifyPlayer(item.name+(gain?'  +'+gain+' HP':''))
}
function tryJump(){
 if(!health||fly||meal||fight.block)return;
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
 if(!health)return;
 keys.clear();fight.block=false;selected=-1;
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
 else{[bag[i],bag[selected]]=[bag[selected],bag[i]];selected=-1}
 refreshBag()
};
const fight={block:false,attack:-10,ready:0,combo:0,pending:false,guard:0,shake:0,down:0,opponent:null,flash:null};
function facing(p){
 let dx=(p.x-x)*scale,dz=(p.z-z)*scale;
 return (dx*Math.sin(yaw)-dz*Math.cos(yaw))/Math.max(.001,Math.hypot(dx,dz))
}
function targetNPC(){
 let best=null,range=1.68;
 for(let p of residents){
   let d=Math.hypot(p.x-x,p.z-z)*scale;
   if(p.inCar||d>range||townTime-p.hit<4.6||facing(p)<.44||Math.abs(shopFloor(p.x,p.z)-shopFloor(x,z))>.43)continue;
   if(!valid((x+p.x)/2,(z+p.z)/2,y))continue;
   range=d;best=p
 }
 return best
}
function punch(){
 if(meal||bike.mounted||fly||pack.open||!health||fight.block||townTime<fight.ready)return;
 fight.combo=townTime-fight.attack<.86?fight.combo%3+1:1;
 fight.attack=townTime;fight.ready=townTime+(fight.combo===3?.59:.33);
 fight.pending=true;fight.guard=townTime+1.35;hero.heading=yaw;sound.combat('swing')
}
function focused(){return !bike.mounted&&!fly&&(fight.block||fight.guard>townTime)}
function burst(p,text){
 fight.flash={p,text,start:townTime};fight.shake=.13;
 ui('impact').textContent=text
}
function projectHit(eye,angle,tilt){
 let node=ui('impact'),f=fight.flash,age=f?townTime-f.start:1;
 node.hidden=true;if(age>.46)return;
 let dx=(f.p.x-470)*scale-eye[0],dz=(f.p.z-310)*scale-eye[2],dy=1.56+shopFloor(f.p.x,f.p.z)-eye[1]+age;
 let side=dx*Math.cos(angle)+dz*Math.sin(angle),forward=dx*Math.sin(angle)-dz*Math.cos(angle);
 let depth=forward*Math.cos(tilt)+dy*Math.sin(tilt);if(depth<.12)return;
 node.hidden=false;node.style.left=clamp(innerWidth*.5+innerHeight*.74*side/depth,80,innerWidth-80)+'px';
 node.style.top=clamp(innerHeight*(.5-.74*(dy*Math.cos(tilt)-forward*Math.sin(tilt))/depth),65,innerHeight-65)+'px';
 node.style.opacity=Math.min(1,(.46-age)*5);
 node.style.transform='translate(-50%,-50%) rotate(-9deg) scale('+(1+.4*Math.sin(age*12))+')'
}
function stopFight(p){
 p.fighting=false;p.punchAt=0;p.stunned=0;p.hp=100;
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
 reportCrime('Napaść na przechodnia');
 if(!p.fighting){
   p.home??={x:p.x,z:p.z,dir:p.dir};p.returning=false;p.hp=100;p.fighting=true;p.nextPunch=townTime+.66;p.punchAt=0
 }
 const damage=[0,21,26,38][fight.combo];
 p.hp=Math.max(0,p.hp-damage);p.lastHit=townTime;p.stunned=townTime+(fight.combo===3?.46:.18);
 p.dir=Math.atan2(x-p.x,p.z-z);fight.opponent=p;
 sound.combat('hit');burst(p,(p.hp?['','BAM!','BACH!','ŁUP!'][fight.combo]:'K.O.!')+'  −'+damage);
 let push=fight.combo===3?.46:.12;
 let X=p.x+Math.sin(yaw)*push/scale,Z=p.z-Math.cos(yaw)*push/scale;
 if(!p.officer&&valid(X,Z,y)&&Math.hypot(X-p.home.x,Z-p.home.z)*scale<(p.driver?6:2.8)){p.x=X;p.z=Z}
 if(!p.hp){
   stopFight(p);p.hit=townTime;p.fall=yaw;fight.opponent=null;fight.combo=0
 }
}
function combatTick(dt){
 if(townTime>noticeEnd)ui('notice').hidden=true;
 fight.shake=Math.max(0,fight.shake-dt);
 ui('hurt').style.opacity=Math.min(.85,fight.shake*3);
 if(!health){
   if(townTime<fight.down)return;
   reset();health=100;refreshBag();notifyPlayer('Powrót na osiedle')
 }
 if(fly||bike.mounted){fight.guard=0;fight.block=false;fight.pending=false}
 if(fight.pending&&townTime-fight.attack>=.14){fight.pending=false;strike()}
 for(let p of residents){
   if(!p.fighting)continue;
   let d=Math.hypot(p.x-x,p.z-z)*scale;
   if(fly||townTime-p.hit<4.6||(p.officer?d>2.1:d>(p.driver?7:5)||(bike.mounted&&!p.driver)||townTime-p.lastHit>9)){stopFight(p);continue}
   p.dir=Math.atan2(x-p.x,p.z-z);
   if(p.punchAt&&townTime>=p.punchAt){
     p.punchAt=0;
     if(d<1.53&&valid((p.x+x)/2,(p.z+z)/2,y)){
       let blocked=fight.block&&facing(p)>.28,damage=blocked?2:p.officer?17:14;
       health=Math.max(0,health-damage);refreshBag();sound.combat(blocked?'block':'hit');
       fight.shake=blocked?.06:.24;notifyPlayer(blocked?'BLOK  −2 HP':'−14 HP',.52);
       if(!health){
         fight.down=townTime+2.6;fight.pending=false;fight.block=false;keys.clear();
         residents.filter(q=>q.fighting).forEach(stopFight);fight.opponent=null;ui('enemy').hidden=true;
         notifyPlayer('K.O. · Zaraz wracasz na osiedle',2.6);return
       }
     }
   }
   if(townTime<p.stunned)continue;
   if(p.driver)p.drivingWalk=d>1.08&&!p.punchAt;
   if(d>1.08&&!p.punchAt){
     const n=Math.min(d-1.08,dt*1.72)/d,X=p.x+(x-p.x)*n,Z=p.z+(z-p.z)*n;
     if(!p.officer&&valid(X,Z,y)&&Math.hypot(X-p.home.x,Z-p.home.z)*scale<(p.driver?6:2.8)){p.x=X;p.z=Z}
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
 if(!document.pointerLockElement){canvas.requestPointerLock();return}
 if(e.button===0)punch();
 if(e.button===2&&!bike.mounted&&!fly)fight.block=true
};
window.onmouseup=e=>{if(e.button===2)fight.block=false};
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement)fight.block=false});
refreshBag();