// Police baton: drops when its owner is K.O., glows softly, is picked up with E
// and becomes a weapon in the bag (1.5× fist damage, +50% reach).
const batons=[];
let batonTarget=null;
let batonBlocked=null;
const batonLight=new Float32Array(16);
function spawnBaton(x,z,until=0,owner=null){
 batons.push({x,z,until,owner,kind:'baton',phase:Math.random()*Math.PI*2,dir:Math.random()*Math.PI*2})
}
function removeBaton(b){
 const i=batons.indexOf(b);
 if(i>=0)batons.splice(i,1)
}
function updateBatons(){
 for(let i=batons.length-1;i>=0;i--)
  if(batons[i].until&&townTime>=batons[i].until)batons.splice(i,1)
}
function drawBatons(eye,segment){
 for(const b of batons){
  const X=(b.x-470)*scale,Z=(b.z-310)*scale;
  if(Math.abs(X-eye[0])>42||Math.hypot(X-eye[0],Z-eye[2])>42)continue;
  const s=Math.sin(b.dir),c=Math.cos(b.dir),h=shopFloor(b.x,b.z)+.032;
  const P=(f,r)=>[X+f*s+r*c,h,Z-f*c+r*s];
  segment(P(-.115,0),P(.49,0),.024,0x161a21,.018);
  segment(P(.04,0),P(.077,0),.033,0x474b54)
 }
}
function projectBatons(eye,yawView,tilt){
 batonLight.fill(0);batonTarget=null;batonBlocked=null;
 const sy=Math.sin(yawView),cy=Math.cos(yawView),st=Math.sin(tilt),ct=Math.cos(tilt);
 let n=0,near=false,bd=Infinity;
 const aspect=canvas.width/canvas.height;
 for(const b of batons){
  if(Math.abs((b.x-470)*scale-eye[0])>28)continue;
  const dx=(b.x-470)*scale-eye[0],dz=(b.z-310)*scale-eye[2];
  if(Math.hypot(dx,dz)>28)continue;
  const dy=churchGround(b.x,b.z)+shopFloor(b.x,b.z)+.09-eye[1],forward=dx*sy-dz*cy;
  const depth=forward*ct+dy*st;
  if(depth<.18)continue;
  const k=.74*throwing.zoom/depth;
  const u=.5+k*(dx*cy+dz*sy)/aspect,v=.5+k*(dy*ct-forward*st);
  if(u<-.1||u>1.1||v<-.1||v>1.1)continue;
  if(n<4)batonLight.set([u,v,depth,k*(.3+.04*Math.sin(townTime*1.7+b.phase))],4*n++);
  if(fly||bike.mounted||meal||throwing.aim||!health||hero.air>0||shopFloor(x,z))continue;
  const d=Math.hypot(b.x-x,b.z-z)*scale;
  if(d>2.25||!visibleFrom({x,z},b,2.25))continue;
  near=true;
  if(bag.includes('baton')){
    // Carrying: every baton in pickup range is off-limits — mark the nearest for the
    // E notice. Proximity-based, NOT aim-cone: at a natural (unaimed) pitch a ground
    // baton is almost never in the cone (in third person the crosshair sits on the
    // player's back), so a cone gate made the notice unreachable in real play.
    if(d<bd){bd=d;batonBlocked=b}
  }else{
    const cursor=!document.pointerLockElement&&forageCursor;
    const miss=Math.hypot((u-.5)*aspect,v-.5);
    if(miss<.21*k+.024||cursor&&Math.hypot((u-cursor.u)*aspect,v-cursor.v)<.21*k+.018)batonTarget=b
  }
 }
 ui('batonDot').hidden=!near;
 ui('batonHint').hidden=!batonTarget;
}
function gatherBaton(){
 const b=batonTarget;
 if(!b||bike.mounted||hero.air>0||throwing.aim||bag.includes('baton')||Math.hypot(b.x-x,b.z-z)*scale>2.25)return false;
 const slot=bag.indexOf(null);
 if(slot<0){notifyPlayer('Brak miejsca w plecaku');return true}
 throwing.slot=-1;lowerAim();fight.block=fight.pending=false;
 meal={gather:b,slot,start:townTime,duration:1.12};
 batonTarget=null;
 return true
}
batons.tick=(dt)=>updateBatons();

// [forward, height, right, yaw, elevation, shoulder advance]. Angles in radians.
// The contact key is crossed at full speed, not an easing stop.
const batonGuard=[.35,1.31,.32,.38,.99,0];
const batonSwings=[
 {impact:.23,duration:.52,
  wind:[.04,1.62,.62,1.99,.64,-.085],contact:[.75,1.44,.095,-.08,.04,.12],finish:[.42,1.08,-.24,-1.23,-.5,.115]},
 {impact:.22,duration:.51,
  wind:[.31,1.45,-.29,-1.85,.34,.11],contact:[.71,1.36,.06,.02,.08,.105],finish:[.16,1.55,.69,1.51,.36,-.09]},
 {impact:.32,duration:.73,
  wind:[.03,1.95,.36,.35,2.44,-.055],contact:[.76,1.53,.1,-.05,-.09,.135],finish:[.48,.91,.08,-.22,-1.03,.12]}
];
function batonPose(swing,age,block,firstPerson){
 const guard=firstPerson?[.49,1.42,.235,.14,1.01,0]:batonGuard;
 const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
 const smooth=t=>t*t*(3-2*t);
 if(swing&&age>=0&&age<swing.duration){
   const {wind,contact,finish,impact,duration}=swing;
   const start=impact-.115,end=impact+.103;
   if(age<start)return mix(guard,wind,smooth(age/start));
   if(age<impact)return mix(wind,contact,((age-start)/.115)**1.65);
   if(age<end)return mix(contact,finish,1-((end-age)/.103)**2);
   return mix(finish,guard,smooth((age-end)/(duration-end)))
 }
 return block?[.4,1.49,.22,-1.48,.43,.04]:guard
}
