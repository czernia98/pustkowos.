const helpBar=document.getElementById('help'),walkHelp=helpBar.textContent;
let playerRunning=false,playerWalking=false;
const keys=new Set();let draw,x,z,y,yaw,pitch,fly,last;
function reset(top=false){lowerAim();throwing.zoom=1;parkBike();parkDrone();hero.heading=.65;hero.walk=0;hero.air=0;hero.v=0;hero.shoulder=0;stamina=100;x=top?319:432;z=top?610:395;y=top?Math.max(840,940*innerHeight/innerWidth):1.72;yaw=top?0:.65;pitch=top?-1.57:-.32;fly=top}
function resizeGameCanvas(){
 const factor=graphicsProfiles[preferences.graphics].scale;
 const w=Math.max(1,Math.round(innerWidth*factor)),h=Math.max(1,Math.round(innerHeight*factor));
 if(canvas.width!==w)canvas.width=w;
 if(canvas.height!==h)canvas.height=h
}
function bindGameInput(){
onresize=resizeGameCanvas;resizeGameCanvas();
canvas.onpointerdown=sound.begin;
onmousemove=e=>{if(firstQuest.active||opening.active||mapEditor.active||minimap.open)return;forageCursor=e.buttons?null:{u:e.clientX/innerWidth,v:1-e.clientY/innerHeight};if(developerPanel.open||optionsPanelEl.open||pack.open)return;const sens=.002*preferences.mouse/100/throwing.zoom;if(document.pointerLockElement||e.buttons){if(drone.view){drone.dir+=e.movementX*sens;drone.tilt=clamp(drone.tilt-e.movementY*sens,-.85,1.35);return}if(bike.mounted){bike.look=clamp(bike.look+e.movementX*sens,-2.9,2.9);bike.tilt=clamp(bike.tilt-e.movementY*sens,-.76,.86);return}yaw+=e.movementX*sens;pitch=Math.max(-1.57,Math.min(1.57,pitch-e.movementY*sens))}};
onkeydown=e=>{
if(firstQuest.active||opening.active||developerPanel.open)return;
if(e.code==='KeyM'&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
 if(!e.repeat&&!optionsPanelEl.open&&!pack.open&&(health||minimap.open))minimap.toggleMap();
 return
}
if(minimap.open)return;
if(e.code==='F2'&&!mapEditor.active&&!pack.open){
 e.preventDefault();
 if(!e.repeat)document.getElementById('openDeveloper').click();
 return
}
if(e.ctrlKey&&['KeyW','KeyA','KeyS','KeyD','KeyE','KeyQ','KeyC','KeyG','Space','ShiftLeft','ShiftRight'].includes(e.code))e.preventDefault();
if(e.code==='KeyO'&&!pack.open&&!e.ctrlKey&&!e.altKey&&!e.metaKey){if(!e.repeat)toggleOptions();return}
if(optionsPanelEl.open){if(!e.repeat&&['KeyN','KeyV'].includes(e.code))sound.controls(e.code);return}
if(e.code==='KeyI'&&!e.repeat){toggleBag();return}
if(pack.open||!health)return;
if(e.code==='Space')e.preventDefault();keys.add(e.code);if(e.repeat)return;sound.begin();sound.controls(e.code);
if(!mapEditor.active&&firstQuest.use(e.code))return;
if(e.code==='KeyT'&&(neighbours.talk()||estateMemory.talk()))return;
if(e.code==='KeyE'&&!fly&&!drone.view&&!bike.mounted){
 if(neighbours.use())return;
 if(atTill()&&checkout.usual)return purchase(checkout.usual)
}
if(atFishingTill()){
 if(e.code==='KeyT')return greetFishingSeller();
 if(['KeyE','Digit1','Numpad1'].includes(e.code))return buyTent()
}
if(/^Digit[123]$/.test(e.code)){
 if(atTill()&&e.code!=='Digit3')purchase(e.code);else useItem(Number(e.code.slice(-1))-1);return
}
if(e.code==='KeyX'){if(drone.view){exitDroneView();return}if(drone.session){drone.session=0;drone.line='';return}if(atTill())purchase('KeyX');return}
if(e.code==='Space')tryJump();
if(e.code==='KeyB'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!mapEditor.active)benchStories.tip();
if(e.code==='KeyT')benchStories.talk()||petCat()||petDog()||feedPigeons()||greetWalker();
if(e.code==='KeyG')punch();
if(e.code==='KeyF'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!mapEditor.active)kick();
if(e.code==='KeyE'&&!meal&&!fly&&!shopFloor(x,z)){
 if(drone.view){exitDroneView();return}
 if(nearPilot()){startDroneView();return}
 if(!gatherMushroom()){
  if(batonBlocked)notifyPlayer('Masz już pałkę · kolejnej nie podniesiesz');
  else if(!gatherBaton())useBike()
 }
}
if(!bike.mounted&&!fly&&!drone.view&&e.code==='KeyC')hero.third=!hero.third;
if(bike.mounted&&e.code==='KeyC'){bike.first=!bike.first;bike.look=bike.tilt=0}
};
onkeyup=e=>keys.delete(e.code);onblur=()=>{lowerAim();keys.clear();fight.block=false};
}
function valid(X,Z,Y){return inside(X,Z)&&(Y>2||!trafficSolid(X,Z))&&!solid.hit(X,Z,1,Y)}
const systems=[daylight,districtLife,people,neighbours,estateMemory,cat,dog,pigeon,traffic,ambulance,batons];
const fpsCounter=document.getElementById('fpsCounter');
let fpsStart=null,fpsFrames=0;
function updateFps(now){
 if(fpsStart===null){
   fpsStart=now;fpsFrames=0;fpsCounter.textContent='— FPS';return
 }
 fpsFrames++;
 const elapsed=now-fpsStart;
 if(elapsed<750)return;
 fpsCounter.textContent=Math.round(fpsFrames*1000/elapsed)+' FPS';
 fpsStart=now;fpsFrames=0
}
document.addEventListener('visibilitychange',()=>{fpsStart=null});
function tick(now){
 let dt=clamp((now-last)/1000,0,.05);last=now;
 if(meal?.search){
   const elapsed=Math.max(0,now-meal.stamp)/1000;
   meal.stamp=Math.max(meal.stamp,now);
   if(!document.hidden&&!mapEditor.active&&!minimap.open&&!developerPanel.open&&!optionsPanelEl.open&&!pack.open)meal.elapsed+=elapsed
 }
 if(opening.active){opening.tick(now);requestAnimationFrame(tick);return}
 if(firstQuest.active){firstQuest.tick(dt);requestAnimationFrame(tick);return}
 benchStories.pause(document.hidden||mapEditor.active||minimap.open||developerPanel.open||optionsPanelEl.open||pack.open);
 if(mapEditor.active){mapEditor.tick(dt);requestAnimationFrame(tick);return}
 if(minimap.open||developerPanel.open||optionsPanelEl.open||pack.open){fpsStart=null;requestAnimationFrame(tick);return}
 if(preferences.fps)updateFps(now);
 for(const s of systems)s.tick?.(dt);
 playerWalking=playerRunning=false;
 benchStories.tick();gameplay.tick();throwing.tick(dt);gameplay.combat(dt);store.tick();drone.tick(dt);
 stamina=Math.min(100,stamina+10*dt);
 ui('stam').textContent='WYTRZYMAŁOŚĆ  '+Math.round(stamina)+' / 100';
 ui('stamFill').style.width=stamina+'%';
 let key=k=>+keys.has('Key'+k),a=key('W')-key('S'),b=key('D')-key('A'),v=(!health||meal?.search||meal?.gather?0:focused()&&fight.block?.44:1)*(keys.has('ShiftLeft')||keys.has('ShiftRight')?6:2.7)*(fly?Math.max(4,y*.18):1)*dt/Math.max(1,Math.hypot(a,b)),s=Math.sin(yaw),c=Math.cos(yaw);
 if(bike.mounted){
   helpBar.textContent='W pedałuj · S hamuj (cofanie gdy stoisz) · A/D skręcaj · Shift sprint · Ctrl na jednym kole · Spacja skok · C kamera · E zsiądź';
   ride(dt,a,b);sound.update(dt,0);requestAnimationFrame(tick);return
 }
 if(drone.view){
   helpBar.textContent='W przód · S hamuj / cofnij · A/D bokiem · mysz skręt · Spacja wyżej · LShift niżej · E/X lądowanie';
   droneRide(dt,a,b);sound.update(dt,0);requestAnimationFrame(tick);return
 }
 firstQuest.update();
 const storyteller=benchStories.near();
 helpBar.textContent=firstQuest.hint()||neighbours.hint()||estateMemory.hint()||(storyteller?benchStories.hint(storyteller):fishSeller.near?'E · Kup namiot　 T · Rozmawiaj z ekspedientem':holdingBottle()?'Pusta butelka · Przytrzymaj PPM, aby celować · LPM rzut · '+(throwing.slot<3?(throwing.slot+1):'I – plecak')+' schowaj':nearCat()?'T · Pogłaskaj kota':nearDog()?'Pogłaszcz psa (T)':nearPigeon()?'Nakarm gołębie (T)':nearWalker()?'T · Zagadnij przechodnia · F kopnięcie':walkHelp);
 if(hero.v>0||hero.air>0){
  const was=hero.air;
  hero.v-=18*dt;
  hero.air=Math.max(0,hero.air+hero.v*dt);
  if(hero.air===0){hero.v=0;if(was>0)sound.combat('land')}
 }
 const oldX=x,oldZ=z;let X=x+(a*s+b*c)*v/scale,Z=z+(b*s-a*c)*v/scale,Y=Math.min(1800,Math.max(1.72,y+(key('E')-key('Q'))*v));
 if(valid(X,z,y))x=X;if(valid(x,Z,y))z=Z;if(fly&&valid(x,z,Y))y=Y;else if(!fly)y=1.72+shopFloor(x,z);
 const travel=Math.hypot(x-oldX,z-oldZ)*scale;
 playerWalking=!fly&&travel>0;
 playerRunning=playerWalking&&(keys.has('ShiftLeft')||keys.has('ShiftRight'))&&travel>=2.5*dt;
 sound.update(dt,hero.air>0?0:travel);statusText.textContent=nearBike()?'E  •  Wsiądź na składak':(fly?'Lot · '+y.toFixed(1)+' m':'Spacer')+'   /   '+(document.pointerLockElement?'Aktywny':'Kliknij lub przeciągnij myszą');
 playerCamera(dt,x-oldX,z-oldZ);requestAnimationFrame(tick)}
async function startGame(){
 await mapEditor.setup();
 daylight.setup();estateMemory.restore();
 populateStreets();districtLife.setup();spawnDogOwners();spawnNeighbours();benchStories.setup();neighbours.setup();estateMemory.setup();firstQuest.setup();
 draw=init();
 reset();pigeon.setup();bindGameInput();
 if(location.hash==="#edytor"){document.getElementById("cinema").hidden=true;mapEditor.open()}else opening.setup();
 last=performance.now();
 tick(last)
}
const gameReady=startGame();
