// Collect only trunks that survived the scene's placement filters.
const forestTrees=[],mushrooms=[],sporeLight=new Float32Array(16);
let mushroomTarget=null,visionStart=-100,forageCursor=null;
function scatterMushrooms(pixels){
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)*scale;
 const trunks=forestTrees.map(([x,z])=>({x,z}));
 // Keep the map generator's random stream independent of the collectibles.
 let state=5723;
 const random=()=>((state=state*16807%2147483647)/2147483647);
 for(const tree of trunks){
   if(random()>.105)continue;
   const a=random()*2*Math.PI,r=(1.3+random()*2)/scale;
   const m={x:tree.x+r*Math.sin(a),z:tree.z+r*Math.cos(a),phase:a};
   if(!inside(m.x,m.z)||mushrooms.some(q=>dist(m,q)<32))continue;
   let nearby=0,closest=Infinity;
   for(const q of trunks){
     const d=dist(q,m);if(d<12)nearby++;closest=Math.min(closest,d)
   }
   if(nearby<4||closest<1.1||solid.some(t=>t(m.x,m.z,3,1)))continue;
   const u=Math.floor((m.x+1200)*atlasScale),v=Math.floor((m.z+700)*atlasScale);
   let grass=true;
   for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
     if(pixels[((v+i)*4096+u+j)*4+3]!==0)grass=false
   }
   if(grass)mushrooms.push(m)
 }
}
function drawMushrooms(eye,segment){
 for(const m of mushrooms){
   const X=(m.x-470)*scale,Z=(m.z-310)*scale;
   if(m.picked||Math.abs(X-eye[0])>36||Math.hypot(X-eye[0],Z-eye[2])>36)continue;
   const ring=(y,h,r,R,color)=>segment([X,y,Z],[X,h,Z],r,color,R);
   ring(-.04,.08,.063,.043,0xf2deb3);ring(.08,.205,.043,.033,0xfff5dd);
   ring(.132,.157,.075,.038,0xffedcd);
   ring(.177,.199,.044,.176,0xffdbac);
   ring(.199,.237,.176,.153,0xbd1620);ring(.237,.292,.153,.094,0xff3020);
   ring(.292,.316,.094,.035,0xf74525);ring(.316,.32,.035,.002,0xf9532b);
   for(let k=0;k<13;k++){
     const a=k*2.4,r=k===0?0:k%2?.084:.139,h=k===0?.32:k%2?.297:.251;
     const u=Math.cos(a),v=Math.sin(a);
     segment([X+r*u,h-.009,Z+r*v],[X+(r+.009)*u,h+.007,Z+(r+.009)*v],.022,0xfff9df,.014)
   }
   for(let k=0;k<5;k++){
     const a=m.phase+k*2.4+townTime*.8,h=.19+((townTime*.24+k*.2)%1)*.52;
     const u=X+.22*Math.cos(a),v=Z+.22*Math.sin(a);
     segment([u,h,v],[u,h+.022,v],.012,0xffeb91,.004)
   }
 }
}
function projectMushrooms(eye,yawView,tilt){
 sporeLight.fill(0);mushroomTarget=null;
 const sy=Math.sin(yawView),cy=Math.cos(yawView),st=Math.sin(tilt),ct=Math.cos(tilt);
 let n=0,near=false;
 const aspect=canvas.width/canvas.height;
 for(const m of mushrooms){
   if(m.picked||Math.abs((m.x-470)*scale-eye[0])>28)continue;
   const dx=(m.x-470)*scale-eye[0],dz=(m.z-310)*scale-eye[2];
   if(Math.hypot(dx,dz)>28)continue;
   const dy=churchGround(m.x,m.z)+.245-eye[1],forward=dx*sy-dz*cy;
   const depth=forward*ct+dy*st;
   if(depth<.18)continue;
   const k=.74*throwing.zoom/depth;
   const u=.5+k*(dx*cy+dz*sy)/aspect,v=.5+k*(dy*ct-forward*st);
   if(u<-.1||u>1.1||v<-.1||v>1.1)continue;
   if(n<4)sporeLight.set([u,v,depth,k*(.42+.04*Math.sin(townTime*3+m.phase))],4*n++);
   if(fly||bike.mounted||meal||throwing.aim||!health||hero.air>0||shopFloor(x,z))continue;
   const d=Math.hypot(m.x-x,m.z-z)*scale;
   if(d>2.25||!visibleFrom({x,z},m,2.25))continue;
   near=true;
   const cursor=!document.pointerLockElement&&forageCursor;
   const miss=Math.hypot((u-.5)*aspect,v-.5);
   if(miss<.21*k+.024||cursor&&Math.hypot((u-cursor.u)*aspect,v-cursor.v)<.21*k+.018)mushroomTarget=m
 }
 ui('forageDot').hidden=!near;
 ui('forageHint').hidden=!mushroomTarget;
}
function gatherMushroom(){
 const m=mushroomTarget;
 if(!m||m.picked||bike.mounted||hero.air>0||throwing.aim||Math.hypot(m.x-x,m.z-z)*scale>2.25)return false;
 const slot=bag.indexOf(null);
 if(slot<0){notifyPlayer('Brak miejsca w plecaku');return true}
 throwing.slot=-1;lowerAim();fight.block=fight.pending=false;
 meal={gather:m,slot,start:townTime,duration:1.12};
 mushroomTarget=null;
 return true
}
function updateForaging(elapsed){
 if(meal.gather&&elapsed>=.54&&!meal.gather.picked){
   const m=meal.gather;
   m.picked=true;
   if(m.kind==='baton')removeBaton(m);
   bag[meal.slot]=m.kind==='baton'?'baton':'mushroom';refreshBag();
   notifyPlayer((m.kind==='baton'?'Podniesiono pałkę':'Zebrano muchomora')+'  ·  '+(meal.slot<3?'Klawisz '+(meal.slot+1):'I – plecak'))
 }
 if(meal.mushroom&&meal.sips<3&&elapsed>=.56+meal.sips*.53){
   meal.sips++;sound.combat('crunch')
 }
}
