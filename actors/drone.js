// The blok-49 drone pilot's DJI-style quad: hover, hard-cut flight view, and the pilot's lines.
const drone={x:0,z:0,alt:6.8,dir:2.6,v:0,vUp:0,strafe:0,spin:0,pitch:0,roll:0,tilt:0,view:false,flown:false,session:0,line:'',talkAt:0};
const droneLines={28:'Siema, chcesz polatać dronem?',29:'Elo byku chcesz drona?',30:'Siema wariacie obczaj moją zabawkę, chcesz polatać?',31:'No i co fajne nie? Chcesz jeszcze ?',32:'Dobrze Ci poszło, jak coś to wbijaj po więcej.'};
const droneHudEl=document.getElementById('droneHud');
function parkDrone(){
 drone.x=pilot.x;drone.z=pilot.z;drone.alt=6.8;drone.dir=pilot.dir;
 drone.v=0;drone.vUp=0;drone.strafe=0;drone.spin=0;drone.pitch=0;drone.roll=0;drone.tilt=0;
 drone.view=false;drone.flown=false;drone.session=0;drone.line='';drone.talkAt=0;
 sound.drone(false)
}
function nearPilot(){
 return !drone.view&&!fly&&!bike.mounted&&health&&!meal&&Math.hypot(x-pilot.x,z-pilot.z)*scale<3.5
}
function pilotSay(i){
 drone.line=droneLines[i];
 drone.talkAt=townTime+2.2;
 sound.pilotVoice(pilot,i)
}
function updateDrone(dt){
 drone.spin+=dt*(drone.view?13+Math.hypot(drone.v,drone.strafe)*2.2:2.6);
 if(drone.view){droneHudEl.hidden=true;return}
 if(nearPilot()&&!drone.session&&townTime>drone.talkAt){
  drone.session=1;
  const pool=drone.flown?[31,32]:[28,29,30];
  pilotSay(pool[Math.floor(Math.random()*pool.length)])
 }
 if(!nearPilot())drone.session=0;
 droneHudEl.hidden=!drone.session;
 if(drone.session)droneHudEl.textContent=drone.line+'\n[E] polatam   ·   [X] nie'
}
function startDroneView(){
 if(!nearPilot())return;
 drone.view=true;drone.session=0;drone.line='';
 drone.tilt=0;drone.pitch=0;drone.roll=0;
 hero.visible=false;
 sound.drone(true);
 if(throwing.slot>=0){throwing.slot=-1;refreshBag()}
 if(throwing.aim)lowerAim();
 fight.block=false;fight.guard=0;fight.pending=false;
 helpBar.textContent='W przód · S hamuj / cofnij · A/D bokiem · mysz skręt · Spacja wyżej · LShift niżej · E lądowanie'
}
function exitDroneView(){
 if(!drone.view)return;
 drone.view=false;drone.flown=true;
 drone.v=0;drone.vUp=0;drone.strafe=0;drone.pitch=0;drone.roll=0;
 drone.session=1;
 pilotSay([31,32][Math.floor(Math.random()*2)]);
 sound.drone(false);
 helpBar.textContent=walkHelp
}
function moveDrone(d,dt){
 const s=Math.sin(d.dir),c=Math.cos(d.dir);
 let vx=s*d.v+c*d.strafe,vz=-c*d.v+s*d.strafe;
 const X=d.x+vx*dt/scale,Z=d.z+vz*dt/scale;
 // Slide along obstacles like the player, dropping only the blocked velocity.
 if(valid(X,d.z,d.alt))d.x=X;else vx=0;
 if(valid(d.x,Z,d.alt))d.z=Z;else vz=0;
 d.v=s*vx-c*vz;
 d.strafe=c*vx+s*vz;
 const alt=clamp(d.alt+d.vUp*dt,1.5,40);
 if(valid(d.x,d.z,alt))d.alt=alt;
 else d.vUp=0;
 if(d.alt<=1.51||d.alt>=39.9)d.vUp*=.5
}
function droneRide(dt,a,b){
 const d=drone;
 const max=9;
 if(a>0)d.v=clamp(d.v+6.5*dt,0,max);
 else if(a<0){
  if(d.v>.25)d.v=Math.max(0,d.v-16*dt);
  else d.v=Math.max(-4,d.v-3.2*dt)
 }else if(d.v>0)d.v=Math.max(0,d.v-2.4*dt);
 d.strafe=clamp(d.strafe+dt*(b>0?7.5:b<0?-7.5:0)-d.strafe*3.2*dt,-4.2,4.2);
 d.vUp=clamp(d.vUp+dt*(keys.has('Space')?8.5:keys.has('ShiftLeft')?-8.5:0)-d.vUp*2.8*dt,-4.5,4.5);
 moveDrone(d,dt);
 d.pitch+=(clamp(d.vUp*.045,-.4,.4)-d.pitch)*(1-Math.exp(-5*dt));
 d.roll+=(clamp(d.strafe*.05,-.42,.42)-d.roll)*(1-Math.exp(-5*dt));
 let back=0,orbit=d.dir;
 const px=(d.x-470)*scale,pz=(d.z-310)*scale;
 for(let i=.18;i<5.1;i+=.12){
  if(!valid(470+(px-Math.sin(orbit)*i)/scale,310+(pz+Math.cos(orbit)*i)/scale,d.alt+.4))break;
  back=i
 }
 let eyeY=Math.max(d.alt+.4+back*.1,worldH(px,pz)+.35);
 // Chase cam (bike-style): behind and slightly above the drone, aimed at the quad —
 // the drone sits at screen center and W flies straight ahead.
 draw([px-Math.sin(orbit)*back,eyeY,pz+Math.cos(orbit)*back],orbit,clamp(d.tilt-Math.atan2(eyeY-d.alt,back+.24),-1.25,1.45));
 statusText.textContent='Dron  ·  '+Math.round(Math.hypot(d.v,d.strafe)*3.6)+' km/h  ·  '+d.alt.toFixed(1)+' m'+(d.vUp>.4?'  ↑':d.vUp<-.4?'  ↓':'')
}
function createDroneMesh(){
 const vao=gl.createVertexArray(),verts=[],buffer=gl.createBuffer(),parts=new Float32Array(4400);
 gl.bindVertexArray(vao);
 for(let i=0;i<10;i++){
  let point=(j,y)=>[Math.cos(j*Math.PI/5),y,Math.sin(j*Math.PI/5)];
  for(let [j,y] of [[i,0],[i,1],[i+1,0],[i+1,0],[i,1],[i+1,1]])verts.push(...point(j,y),...point(j,0));
  for(let y of [0,1])for(let v of [[0,y,0],point(i,y),point(i+1,y)])verts.push(...v,0,y*2-1,0)
 }
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STATIC_DRAW);
 for(let i=0;i<6;i++){
  if(i===2){gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,parts.byteLength,gl.DYNAMIC_DRAW)}
  gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i===5?2:3,gl.FLOAT,false,i<2?24:44,(i<2?i:i-2)*12);gl.vertexAttribDivisor(i,i<2?0:1)
 }
 let count=0;
 function dPoint([f,h,r]){
  const cs=Math.cos(drone.pitch),sn=Math.sin(drone.pitch);
  const ff=f*cs+h*sn,hh=-f*sn+h*cs;
  const cr=Math.cos(drone.roll),sr=Math.sin(drone.roll);
  const h2=hh*cr-r*sr,r2=hh*sr+r*cr;
  const s=Math.sin(drone.dir),c=Math.cos(drone.dir);
  return [(drone.x-470)*scale+ff*s+r2*c,drone.alt+h2+.024*Math.sin(townTime*2.3+drone.x*3),(drone.z-310)*scale-ff*c+r2*s]
 }
 function body(a,b,r,color,end=r){
  const p=dPoint(a),q=dPoint(b);
  if(Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])<.00001)return;
  const dh=worldH(p[0],p[2]);
  parts.set([p[0],p[1]+dh,p[2],q[0],q[1]+dh,q[2],(color>>16)/255,(color>>8&255)/255,(color&255)/255,r,end],count*11);count++
 }
 return eye=>{
  const px=(drone.x-470)*scale,pz=(drone.z-310)*scale;
  if(Math.hypot(eye[0]-px,eye[2]-pz)>140)return;
  count=0;
  const frame=0x262a30,arm=0x34383f,pod=0x41464e,blade=0x9aa3ad;
  body([-.15,.02,0],[.17,.02,0],.03,frame,.05);
  body([-.10,-.02,0],[.10,-.02,0],.05,arm,.07);
  body([0,-.04,0],[0,.08,0],.04,frame,.055);
  body([.17,.02,0],[.22,-.02,0],.02,frame,.028);
  body([.22,-.03,0],[.245,-.035,0],.013,0x121417,.017);
  for(let k=0;k<4;k++){
   const a=Math.PI/4+k*Math.PI/2,dx=Math.cos(a)*.7071,dz=Math.sin(a)*.7071;
   body([dx*.15,.025,dz*.15],[dx*.3,.045,dz*.3],.016,arm,.021);
   const mx=dx*.3,mz=dz*.3;
   body([mx,.045,mz],[mx,.1,mz],.026,pod,.03);
   body([mx,.09,mz],[mx,.115,mz],.034,frame,.027);
   const spin=drone.spin+(k%2?Math.PI/2:0);
   for(let j=0;j<2;j++){
    const b=spin+j*Math.PI/2;
    body([mx-Math.cos(b)*.15,.108,mz-Math.sin(b)*.15],[mx+Math.cos(b)*.15,.108,mz+Math.sin(b)*.15],.0065,blade,.004)
   }
  }
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,parts.subarray(0,count*11));
  gl.drawArraysInstanced(gl.TRIANGLES,0,verts.length/6,count);
  gl.bindVertexArray(null)
 }
}
drone.tick=(dt)=>updateDrone(dt);
