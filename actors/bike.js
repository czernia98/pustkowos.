// Local coordinates are forward, up and right in metres, relative to rear axle.
const bike={mounted:false,first:false,air:0,v:0},R=.263,L=1.04,clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
function parkBike(){
 Object.assign(bike,{x:432+Math.sin(.65)*2.65/scale,z:395-Math.cos(.65)*2.65/scale,
   dir:-.65,speed:0,rev:0,turn:0,angle:0,spin:0,crank:0,mounted:false,look:0,tilt:0,air:0,v:0});
}
function bikePoint([f,h,r]){
 const c=Math.cos(bike.angle),s=Math.sin(bike.angle),d=f*c-h*s-L/2;
 return [(bike.x-470)*scale+d*Math.sin(bike.dir)+r*Math.cos(bike.dir),
 R+bike.air+f*s+h*c,(bike.z-310)*scale-d*Math.cos(bike.dir)+r*Math.sin(bike.dir)]
}
function createActorMesh(){
 const vao=gl.createVertexArray(),verts=[],buffer=gl.createBuffer(),parts=new Float32Array(44000);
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
 function segment(a,b,r,color,end=r){
   if(Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])<.00001)return;
   const dh=worldH(a[0],a[2]);parts.set([a[0],a[1]+dh,a[2],b[0],b[1]+dh,b[2],(color>>16)/255,(color>>8&255)/255,(color&255)/255,r,end],count*11);count++
 }
 const tube=(a,b,r,c,end=r)=>segment(bikePoint(a),bikePoint(b),r,c,end);
 const red=0xc72d22,metal=0xd1d8d5,dark=0x25232a,cream=0xffe6ae,leather=0x673c28;
 function arc(x,y,z,r,thick,c,n=32,start=0,len=2*Math.PI){
   let p=t=>[x+r*Math.cos(t),y+r*Math.sin(t),z];
   for(let i=0;i<n;i++)tube(p(start+i*len/n),p(start+(i+1)*len/n),thick,c)
 }
 function buildBike(eye){
   if(Math.hypot(eye[0]-(bike.x-470)*scale,eye[2]-(bike.z-310)*scale)>95)return;
   for(let x of [0,L]){
     arc(x,0,0,R-.022,.023,dark);arc(x,0,0,.218,.012,metal);
     for(let j of [-1,1])arc(x,0,j*.018,.234,.004,cream);
     arc(x,0,0,.296,.019,red,19,x?.66:.18,2.32);
     tube([x,0,-.066],[x,0,.066],.032,metal);
     for(let i=0;i<20;i++){
       let a=i*Math.PI/10-bike.spin,point=r=>[x+r*Math.cos(a),r*Math.sin(a),0];
       tube([x,0,i%2?.023:-.023],point(.217),.0025,0xaab3b9);
       if(i%10===0)tube(point(.133),point(.194),.011,0xffa229)
     }
   }
   for(let j of [-1,1]){
     let rear=[0,0,j*.055];
     tube(rear,[.41,.03,j*.04],.014,red);tube(rear,[.32,.42,j*.018],.013,red);
     tube([L,0,j*.056],[.94,.328,j*.026],.017,red,.023);
     tube(rear,[-.17,.348,j*.077],.008,metal);
     tube([-.24,.35,j*.074],[.23,.35,j*.074],.011,metal);
     tube([.84,.821,0],[.82,.946,j*.19],.015,metal);
     tube([.82,.946,j*.19],[.71,.935,j*.31],.024,dark);
     tube([.82,.946,j*.19],[.8,.91,j*.19],.011,metal);
     tube([.8,.91,j*.19],[.73,.886,j*.28],.007,metal);
   }
   for(let k=0;k<6;k++)tube([k*.084-.22,.35,-.074],[k*.084-.22,.35,.074],.008,metal);
   tube([-.25,.31,-.04],[-.25,.31,.04],.026,0xff3a23);
   tube([.41,.03,0],[.315,.47,0],.025,red);
   tube([.315,.47,0],[.278,.62,0],.017,metal);
   tube([.19,.608,0],[.43,.625,0],.087,leather,.035);
   tube([.39,.108,0],[.92,.403,0],.041,red);
   tube([.584,.216,0],[.665,.261,0],.052,metal);
   tube([.64,.25,-.052],[.56,.228,-.052],.011,dark);
   for(let i of [.72,.75])tube([i,.108+(i-.39)*.557,0],[i+.016,.108+(i-.374)*.557,0],.042,cream);
   tube([.95,.31,0],[.89,.52,0],.034,red);
   tube([.89,.52,0],[.84,.83,0],.017,metal);
   tube([.97,.435,0],[1.063,.435,0],.036,metal,.056);
   tube([1.063,.435,0],[1.071,.435,0],.05,0xffefb5);
   tube([.82,.934,-.173],[.825,.98,-.173],.012,metal);
   tube([.825,.973,-.173],[.825,1.005,-.173],.033,metal);
   arc(.41,.026,.067,.087,.011,metal,18);
   tube([0,.045,.067],[.41,.12,.067],.014,red);
   tube([0,-.04,.067],[.41,-.059,.067],.006,dark);
   if(!bike.mounted)tube([.355,.015,0],[.24,-R,-.24],.01,metal);
   for(let j of [-1,1]){
     let f=.41+j*.148*Math.cos(bike.crank),h=.026-j*.148*Math.sin(bike.crank);
     tube([.41,.026,j*.09],[f,h,j*.097],.012,metal);
     tube([f,h,j*.09],[f,h,j*.19],.025,dark);
   }
 }
 return eye=>{
   count=0;
   buildBike(eye);
   drawMushrooms(eye,segment);
   drawBatons(eye,segment);
   drawPeople(eye,segment);drawCats(eye,segment);drawDogs(eye,segment);drawPigeons(eye,segment);districtLife.hoses(segment);
   gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
   gl.bufferSubData(gl.ARRAY_BUFFER,0,parts.subarray(0,count*11));
   gl.drawArraysInstanced(gl.TRIANGLES,0,verts.length/6,count)
 }
}
function nearBike(){return !fly&&Math.hypot(x-bike.x,z-bike.z)*scale<3.15}
function useBike(){
 if(!bike.mounted){
   if(!nearBike())return;
   bike.mounted=true;bike.look=bike.tilt=0;hero.air=0;hero.v=0;x=bike.x;z=bike.z;
 }else{
   for(let a of [1,-1,0,2]){
     let dir=bike.dir+a*Math.PI/2,X=bike.x+Math.sin(dir)/scale,Z=bike.z-Math.cos(dir)/scale;
     if(!valid(X,Z,1.72))continue;
     x=X;z=Z;y=1.72;yaw=bike.dir;pitch=-.33;
     bike.mounted=false;bike.speed=bike.rev=bike.angle=bike.turn=0;bike.air=bike.v=0;break
   }
 }
}
function bikeCameraYaw(){
 return bike.dir+bike.look+(bike.first?0:.29+.36*bike.angle)
}
function ride(dt,gas,steer){
 const b=bike;
 if(!health&&fight.ko>0){
   if(b.v>0||b.air>0){
    const was=b.air;
    b.v-=18*dt;
    b.air=Math.max(0,b.air+b.v*dt);
    if(b.air===0){b.v=0;if(was>0)sound.combat('land')}
   }
   b.speed=Math.max(0,b.speed-2.6*dt);
   b.angle+=(0-b.angle)*Math.min(1,4*dt);
   b.turn*=Math.exp(-2.5*dt);
   if(b.speed>0){
    const sv=b.speed,dir=b.dir+dt*b.turn*Math.min(sv,2.1)*(1-.46*b.angle);
    const X=b.x+Math.sin(dir)*sv*dt/scale,Z=b.z-Math.cos(dir)*sv*dt/scale;
    if(valid(X,Z,1.72+b.air)){b.dir=dir;b.x=X;b.z=Z;b.spin+=sv*dt/R}
    else b.speed=0
   }
   checkCatImpacts();checkImpacts();
   deathCamera();
   return
 }
 if(b.v>0||b.air>0){
  const was=b.air;
  b.v-=18*dt;
  b.air=Math.max(0,b.air+b.v*dt);
  if(b.air===0){b.v=0;if(was>0)sound.combat('land')}
 }
 let max=keys.has('ShiftLeft')||keys.has('ShiftRight')?9:5.7;
 if(gas>0){
  b.rev=Math.max(0,b.rev-4*dt);
  b.speed=clamp(b.speed+dt*(b.speed>max?-1.5:3.3*(1-b.speed/max)),0,9)
 }else if(gas<0&&b.speed<.15){
  b.speed=Math.max(0,b.speed-3*dt);
  b.rev=clamp(b.rev+1.5*dt,0,1.4)
 }else if(gas<0){
  b.rev=0;
  b.speed=clamp(b.speed-7*dt,0,9)
 }else{
  b.speed=clamp(b.speed-.91*dt,0,9);
  b.rev=Math.max(0,b.rev-2*dt)
 }
 let sv=b.speed-b.rev;
 let want=keys.has('ControlLeft')&&b.speed>2;
 b.angle+=clamp((want?.83:0)-b.angle,-2.25*dt,1.68*dt);
 b.turn+=(steer-b.turn)*(1-Math.exp(-9*dt));
 let dist=sv*dt,dir=b.dir+dt*b.turn*Math.min(sv*.92,2.1)*(1-.46*b.angle);
 let X=x+Math.sin(dir)*dist/scale,Z=z-Math.cos(dir)*dist/scale;
 if([-.77,-.38,0,.4,.77].every(f=>valid(X+Math.sin(dir)*f/scale,Z-Math.cos(dir)*f/scale,1.72+b.air))){
   b.dir=dir;b.x=x=X;b.z=z=Z;b.spin+=dist/R;
   if(gas>0)b.crank+=dist*1.77
 }else b.speed=0;
 checkCatImpacts();checkImpacts();
 let heading=bikeCameraYaw();
 if(b.first){
   let eye=bikePoint([.55,1.36,0]);
   draw(eye,heading,clamp(-.39+b.tilt+b.angle*.42,-1.3,1.15))
 }else{
   let back=0,orbit=heading;
   for(let i=.18;i<3.62;i+=.12){
     if(!valid(x-Math.sin(orbit)*i/scale,z+Math.cos(orbit)*i/scale,1.8))break;
     back=i
   }
   let eye=[(x-470)*scale-back*Math.sin(orbit),1.81+back*.105+b.air*.45,(z-310)*scale+back*Math.cos(orbit)];
   draw(eye,orbit,clamp(b.tilt-Math.atan2(eye[1]-1.01-.18*b.angle,back+.24),-1.42,.75))
 }
 statusText.textContent='Składak  •  '+Math.round(Math.abs(sv)*3.6)+' km/h  •  '+(b.air>.05?'SKOK':b.angle>.1?'WHEELIE  '+Math.round(b.angle/rad)+'°':b.rev>.05?'COFANIE':b.first?'Widok z siodełka':'Widok zza roweru')
}
