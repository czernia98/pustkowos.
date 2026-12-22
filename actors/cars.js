// Civilian cars. Metres, +X passenger side, -Z forward. Shared instanced meshes.
// Length, width, height, belt line, wheelbase, tyre radius, windscreen and rear
// glass endpoints at belt and roof, roof width fraction, window divisions, spokes.
const estateCars=(()=>{
 const models=[
   ['BMW E36',4.43,1.70,1.36,.865,2.70,.30,1.04,-1.59,.48,-1.08,.86,2,5],
   ['BMW E46',4.47,1.76,1.42,.91,2.73,.315,1.13,-1.71,.48,-1.08,.83,2,7],
   ['Volkswagen Golf IV',4.15,1.74,1.45,.92,2.51,.31,1.16,-1.98,.49,-1.61,.87,2,6],
   ['Volkswagen Passat B5 kombi',4.68,1.74,1.50,.95,2.70,.32,1.22,-2.27,.53,-1.92,.88,3,7],
   ['Audi A4 B5',4.48,1.73,1.41,.89,2.62,.31,1.14,-1.70,.44,-.98,.84,2,5],
   ['Fiat 126p',3.05,1.38,1.34,.83,1.84,.255,.89,-1.29,.56,-.92,.91,2,4],
   ['Fiat Seicento',3.34,1.51,1.43,.88,2.20,.27,1.08,-1.62,.52,-1.34,.85,2,5],
   ['Daewoo Lanos',4.24,1.68,1.43,.9,2.52,.29,1.21,-1.68,.46,-.98,.80,2,6],
   ['Opel Astra G',4.11,1.71,1.43,.94,2.61,.30,1.20,-1.99,.53,-1.43,.85,2,5],
   ['Daewoo Matiz',3.50,1.49,1.50,.91,2.34,.267,1.27,-1.69,.55,-1.32,.82,2,6],
   ['Mercedes W210',4.79,1.80,1.44,.92,2.83,.327,1.23,-1.80,.55,-1.17,.85,2,8],
   ['Volkswagen Transporter T4',4.71,1.84,1.94,1.10,2.92,.337,1.67,-2.315,1.14,-2.18,.92,3,5]
 ].map(([name,length,width,height,belt,base,radius,front,rear,top,back,taper,windows,spokes],id)=>
   ({name,id,length,width,height,belt,base,radius,front,rear,top,back,taper,windows,spokes}));
 const palettes=[
   ['242632','892235','29436b'],['364153','adb7bd','234785'],['303337','30577a','b7babc'],
   ['c1c6c8','313842','385760'],['744049','b0b4b1','173d48'],['cd412b','e9c682','659ca9'],
   ['dca820','bd342a','605fa3'],['356156','922e40','a9b5b6'],['274772','8d999a','57283f'],
   ['94ae51','d69228','479aa2'],['2b3038','abada6','38544e'],['e8e4d7','38619b','9b392b']
 ];
 function assign(car,index,variant){
   car.model=models[index%models.length];
   if(variant%4!==3)car.color=palettes[car.model.id][variant%3]
 }
 // Do not advance the scenery RNG. Cover the entire catalogue in every 12 spaces.
 parkedCars.forEach((car,i)=>{
   assign(car,i*7+5,Math.floor(i/12)+i%5);
   car.dir=car.a+(i%3===1?Math.PI:0)
 });
 const paint=-1,trim=0x202129,steel=0xa7acb3,chrome=0xd6d9d4,glass=0x304658,red=0xa3242b,amber=0xee8c22,lens=0xfff3cf;
 function mesh(m){
   const {id,belt:B,height:H,base,radius:R,front:F,rear:A,top:G,back:D,taper,windows,spokes}=m;
   const L=m.length/2,W=m.width/2,T=H-.073,van=id===11,tiny=id===5,classic=tiny||van||id===0;
   const out=[],up=[0,1,0],nose=[0,0,-1],tail=[0,0,1],right=[1,0,0];
   let moving=0,axis=0;
   function quad(a,b,c,d,normal,color,type=0){
     const u=b.map((v,i)=>v-a[i]),v=c.map((n,i)=>n-a[i]);
     let x=u[1]*v[2]-u[2]*v[1],y=u[2]*v[0]-u[0]*v[2],z=u[0]*v[1]-u[1]*v[0];
     let length=Math.hypot(x,y,z);
     if(length<1e-8)return;
     if(x*normal[0]+y*normal[1]+z*normal[2]<0)length=-length;
     const rgb=color===paint?[-1,0,0]:[(color>>16)/255,(color>>8&255)/255,(color&255)/255];
     for(const p of d?[a,b,c,a,c,d]:[a,b,c])out.push(...p,x/length,y/length,z/length,...rgb,type,moving,axis,R)
   }
   function block(x,y,f,w,h,d,col,type=0){
     const p=Array.from({length:8},(_,i)=>[x+(i&1?.5:-.5)*w,y+(i&2?.5:-.5)*h,-f+(i&4?.5:-.5)*d]);
     for(const [a,b,c,d,n] of [[0,2,3,1,nose],[4,5,7,6,tail],[0,4,6,2,[-1,0,0]],[1,3,7,5,right],[0,1,5,4,[0,-1,0]],[2,6,7,3,up]])
       quad(p[a],p[b],p[c],p[d],n,col,type)
   }
   // Oval face plates for lamps, badges and wheel hubs.
   function disc(x,y,f,w,h,col,type=0,side=0,count=14){
     const p=[x,y,-f],n=side?[side,0,0]:f>0?nose:tail;
     const point=a=>[x+(side?0:Math.cos(a)*w),y+Math.sin(a)*h,-f+(side?Math.cos(a)*w:0)];
     for(let i=0;i<count;i++)quad(p,point(i*6.283185/count),point((i+1)*6.283185/count),null,n,col,type)
   }
   const hinge=F-.11,post=van?.41:tiny?-.16:id===6?-.24:.008;
   const bevel=classic?.084:.17;
   // Shoulders and rounded bumper corners. Split the driver's panel at its hinge.
   function ring(y,w,l,b){
     return [[w-b,y,-l],[w,y,-l+b],[w,y,l-b],[w-b,y,l],[-w+b,y,l],[-w,y,l-b],[-w,y,-l+b],[-w+b,y,-l]]
   }
   const sill=R*.65,bottom=ring(sill,W-.065,L-.082,bevel),wide=ring(B*.59,W,L,bevel),belt=ring(B,W*.956,L-.036,bevel);
   function band(lo,hi,color,doors=false){
     for(let i=0;i<8;i++){
       let j=(i+1)%8,a=lo[i],b=lo[j],c=hi[j],d=hi[i],n=[a[0]+b[0],0,a[2]+b[2]];
       if(doors&&(i===1||i===5)){
         const cut=(p,f)=>[p[0],p[1],-f];
         const [f,k]=i===5?[post,hinge]:[hinge,post];
         quad(a,cut(a,f),cut(d,f),d,n,color);
         moving=i===5?1:0;quad(cut(a,f),cut(a,k),cut(d,k),cut(d,f),n,color);moving=0;
         quad(cut(a,k),b,c,cut(d,k),n,color)
       }else quad(a,b,c,d,n,color)
     }
   }
   band(bottom,wide,paint,true);band(wide,belt,paint,true);
   const cap=ring(B+.036,W*.914,L-.118,bevel);
   band(belt,cap,paint);
   for(let i=0;i<8;i++)quad([0,B+.036,0],cap[i],cap[(i+1)%8],null,up,paint);
   block(0,.35,0,W*1.66,.25,L*1.68,trim);
   const w=W*.932,t=w*taper;
   // Centre glass and body-colour pillars follow the sloping roof on all four sides.
   function pane(a,b,c,d,n,pad,opening=false){
     const line=(s,e,u)=>s.map((v,i)=>v+(e[i]-v)*u);
     const point=(u,v)=>line(line(a,b,u),line(d,c,u),v);
     const p=point(pad,.062),q=point(1-pad,.062),r=point(1-pad,.937),s=point(pad,.937);
     if(opening)moving=1;
     quad(a,b,q,p,n,trim);quad(d,c,r,s,n,paint);quad(a,p,s,d,n,paint);quad(b,c,r,q,n,paint);
     quad(p,q,r,s,n,glass,101);moving=0
   }
   pane([-w,B+.033,-F],[w,B+.033,-F],[t,T,-G],[-t,T,-G],nose,.044);
   pane([-w,B+.033,-A],[w,B+.033,-A],[t,T,-D],[-t,T,-D],tail,.058);
   block(0,T+.03,(G+D)/2,2*t,.078,G-D+.035,paint);
   for(const j of [-1,1]){
     const n=[j,0,0],cuts=windows===3?[post,van?-.88:-1.07]:[post];
     const low=[F,...cuts,A],high=[G,...cuts,D];
     for(let i=0;i<windows;i++)
       pane([j*w,B+.033,-low[i]],[j*w,B+.033,-low[i+1]],[j*t,T,-high[i+1]],[j*t,T,-high[i]],n,i===0?.054:windows===2?.083:.057,i===0&&j<0);
     if(id===3||van)block(j*t*.82,H+.034,(G+D)/2,.048,.065,G-D-.18,trim);
     if(j===1&&(id===2||id===6||id===8))block(0,H-.035,D-.054,t*1.96,.07,.17,paint);
     if(tiny)for(let k=0;k<5;k++)block(j*W*.979,B-.084,-1.09+k*.047,.018,.112,.026,trim);
     moving=j<0?1:0;
     block(j*(W+.048),B+.117,hinge-.094,.218,.127,.148,tiny?trim:paint);
     block(j*(W+.063),B+.118,hinge-.173,.151,.083,.012,steel);
     block(j*W*.979,B-.108,post+.143,.027,.039,.159,classic?trim:chrome);
     moving=0;
     if(!tiny&&id!==6)block(j*W*.979,B-.108,van?post-.21:-.734,.024,.039,.159,classic?trim:chrome);
     for(const [from,to] of [[-L+bevel,post],[post,hinge],[hinge,L-bevel]]){
       moving=j<0&&from===post?1:0;
       block(j*W,B*.608,(from+to)/2,.017,classic?.066:.032,to-from-.006,id===10?chrome:trim);moving=0
     }
     block(j*W*.984,B*.776,base/2-.16,.026,.041,.092,amber);
     // Body-coloured arches, tyre tread, recessed wheel faces and spokes.
     for(const k of [-1,1]){
       const f=k*base/2+(tiny?0:van?.012:.035);
       const point=(x,r,a)=>[j*x,R+r*Math.sin(a),-f+r*Math.cos(a)];
       for(let i=0;i<16;i++){
         const a=i*Math.PI/8,b=a+Math.PI/8,normal=[0,Math.sin(a+.196),Math.cos(a+.196)];
         quad(point(W-.163,R,a),point(W+.028,R,a),point(W+.028,R,b),point(W-.163,R,b),normal,0x15151b);
         if(i<8)quad(point(W+.006,R+.01,a),point(W+.006,R+.044,a),point(W+.006,R+.044,b),point(W+.006,R+.01,b),n,trim)
       }
       disc(j*(W+.029),R,f,R,R,0x1e1e24,0,j,16);
       disc(j*(W+.032),R,f,R*.678,R*.678,steel,0,j,16);
       disc(j*(W+.034),R,f,R*.587,R*.587,tiny?0x848582:0x34363e,0,j,16);
       axis=-f;
       for(let i=0;i<spokes;i++){
         const a=i*6.283185/spokes,b=tiny?.48:van?.38:.168;
         quad(point(W+.036,R*.14,a-.39),point(W+.036,R*.62,a-b),point(W+.036,R*.62,a+b),point(W+.036,R*.14,a+.39),n,chrome)
       }
       axis=0;
       disc(j*(W+.04),R,f,R*.214,R*.214,steel,0,j,9);
       disc(j*(W+.042),R,f,R*.105,R*.105,trim,0,j,8)
     }
   }
   // Front fascia and rear clusters, including reversing lights and brake lenses.
   const h=B*.825;
   for(const j of [-1,1]){
     block(0,B*.478,j*(L-.006),2*W-.087,classic?.152:.092,.127,classic?trim:paint);
     block(0,B*.475,j*(L+.067),.529,.119,.022,0xf4efdc);
     block(.236*j,B*.475,j*(L+.081),.042,.115,.008,0x2757a3);
     for(let i=0;i<7;i++)block((i-3)*.053,B*.475,j*(L+.081),i%3?.031:.017,.064,.006,0x343546);
     if(!tiny)block(j*W*.631,B*.441,L+.064,.134,.054,.013,0xdedbc3)
   }
   block(0,B*.365,L-.004,W*.9,.076,.085,trim);
   if(id<2){
     const kidney=id===0?.146:.196;
     for(const j of [-1,1]){
       block(j*(kidney*.5+.013),h,L+.006,kidney+.024,.183,.026,chrome);
       block(j*(kidney*.5+.013),h,L+.023,kidney,.15,.014,trim);
       for(let i=0;i<4;i++)block(j*(.036+i*kidney*.231),h,L+.032,.009,.124,.006,steel)
     }
   }else if(id===10){
     block(0,h,L+.006,.55,.291,.034,chrome);
     block(0,h,L+.031,.503,.248,.019,trim);
     for(let i=-2;i<=2;i++)block(0,h+i*.046,L+.046,.49,.012,.014,chrome);
     block(0,h,L+.055,.017,.24,.012,chrome);
     disc(0,B+.073,L-.086,.046,.046,chrome);
     disc(0,B+.073,L-.083,.034,.034,trim)
   }else if(id===4){
     block(0,h,L,.69,.204,.052,chrome);block(0,h,L+.031,.651,.167,.029,trim);
     for(let k=0;k<4;k++){
       disc((k-1.5)*.064,h,L+.05,.044,.036,chrome);
       disc((k-1.5)*.064,h,L+.054,.033,.026,trim)
     }
   }else if(id===7){
     for(const j of [-1,1])disc(.145*j,h,L+.01,.122,.059,trim);
     disc(0,h,L+.019,.038,.03,chrome)
   }else if(id===9||tiny||id===6){
     block(0,h-.032,L,.31,.043,.018,trim);
     block(0,h,L+.013,.067,.067,.017,tiny?red:chrome)
   }else{
     block(0,h,L,.764,.199,.037,trim);
     for(let i=-1;i<=1;i++)block(0,h+i*.055,L+.023,.731,.016,.009,id===8?chrome:paint);
     disc(0,h,L+.042,.069,.069,chrome);disc(0,h,L+.044,.049,.049,trim)
   }
   for(const j of [-1,1]){
     const lamp=(x,y,w,h,oval=false)=>{
       if(oval){
         disc(x*j,y,L+.011,w/2+.016,h/2+.016,trim);
         disc(x*j,y,L+.018,w/2,h/2,lens,94)
       }else{
         block(x*j,y,L-.023,w+.032,h+.032,.077,trim);
         block(x*j,y,L+.019,w,h,.015,lens,94)
       }
     };
     switch(id){
       case 0:case 1:
         block(.498*j,h,L-.022,.478,.217,.071,trim);
         lamp(.382,h,id?.172:.153,.139,true);lamp(.577,h+.013,.168,.146,true);break;
       case 2:lamp(.557,h,.348,.189);disc(.605*j,h,L+.033,.077,.077,chrome);break;
       case 3:lamp(.564,h,.378,.15);break;
       case 4:lamp(.553,h,.367,.168);break;
       case 5:lamp(.451,h,.243,.166);break;
       case 6:lamp(.488,h,.307,.146,true);break;
       case 7:lamp(.515,h,.409,.158,true);break;
       case 8:lamp(.559,h,.356,.173);break;
       case 9:lamp(.461,h+.046,.222,.227,true);break;
       case 10:lamp(.399,h,.16,.154,true);lamp(.615,h+.023,.216,.204,true);break;
       case 11:lamp(.589,h,.37,.209);break
     }
     block(j*(W-.097),h-(tiny?.164:0),L-.023,.081,.099,.085,amber);
     const vertical=tiny||van||id===6||id===8,tw=vertical?.158:id===7?.405:.336,th=vertical?.31:.181;
     const tx=j*(W-.119-tw*.5),ty=vertical?B*.79:h;
     if(id===7||id===9)disc(tx,ty,-L-.017,tw*.49,.099,red,95);
     else block(tx,ty,-L,tw,th,.068,red,95);
     block(tx,ty+.24*th,-L-.038,tw*.92,th*.223,.014,amber);
     block(tx-j*tw*.257,ty-.18*th,-L-.04,tw*.327,th*.24,.017,0xadaea5,102)
   }
   block(0,h,-L,.115,.054,.029,steel);
   if(tiny)for(let k=0;k<4;k++)block(0,h+.075-.034*k,-L-.022,.526,.014,.026,trim);
   if(van)block(0,(T+B)/2,A-.043,.049,T-B,.081,paint);
   block(-W*.56,.208,-L+.041,.094,.069,.233,steel);
   return {vertices:new Float32Array(out),hinge}
 }
 // One draw per model for all paint variants. Static instances also cast shadows.
 function init(){
   const groups=models.map(model=>{
     const {vertices,hinge}=mesh(model);
     const vao=gl.createVertexArray();gl.bindVertexArray(vao);
     function attribute(loc,num,offset,instance=false){
       gl.enableVertexAttribArray(loc);
       gl.vertexAttribPointer(loc,num,gl.FLOAT,false,instance?56:52,offset*4);
       gl.vertexAttribDivisor(loc,instance?1:0)
     }
     gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
     attribute(0,3,0);attribute(1,3,3);attribute(4,3,6);attribute(6,4,9);
     const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
     attribute(2,3,0,true);attribute(3,3,3,true);attribute(5,2,6,true);attribute(7,4,8,true);attribute(8,2,12,true);
     return {vao,buf,hinge,count:vertices.length/13,instances:[]}
   });
   function add(c,parked,eye){
     const X=(c.x-470)*scale,Z=(c.z-310)*scale;
     if(eye&&eye[1]<40&&Math.hypot(X-eye[0],Z-eye[2])>155)return;
     const group=groups[c.model.id],rgb=parseInt(c.color,16);
     // Fit a plane to the four tyre contacts on sloped streets.
     const {base,width,radius}=c.model,track=width-.14;
     const dx=Math.cos(c.dir)/scale,dz=Math.sin(c.dir)/scale;
     const ground=(r,f)=>elevation(c.x+r*dx+f*dz,c.z+r*dz-f*dx);
     const fl=ground(-track/2,base/2),fr=ground(track/2,base/2);
     const bl=ground(-track/2,-base/2),br=ground(track/2,-base/2);
     let y=(fl+fr+bl+br)/4;
     const across=(fr+br-fl-bl)/(2*track),along=(bl+br-fl-fr)/(2*base);
     if(c.garage)y+=clamp((c.garage.depth/2+2-c.travel)/2,0,1)*(c.garage.level+.1-y);
     const on=!parked&&c.driver.inCar;
     group.instances.push(X,y,Z,(rgb>>16)/255,(rgb>>8&255)/255,(rgb&255)/255,
       c.dir,Math.sin(Math.PI*(c.door||0)),group.hinge,c.model.width*.47,
       on?(c.mode==='reverse'?3:c.speed<.3?2:1):0,parked?0:(c.mode==='reverse'?-1:1)*c.travel/radius,across,along)
   }
   return (program,eye)=>{
     for(const group of groups)group.instances.length=0;
     for(const c of parkedCars)add(c,true,eye);
     if(eye)for(const c of traffic)if(!c.police&&c.mode!=='away')add(c,false,eye);
     const flag=gl.getUniformLocation(program,'carMesh');
     gl.uniform1i(flag,1);
     for(const {vao,buf,count,instances} of groups){
       if(!instances.length)continue;
       gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);
       gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(instances),gl.STREAM_DRAW);
       gl.drawArraysInstanced(gl.TRIANGLES,0,count,instances.length/14)
     }
     gl.uniform1i(flag,0)
   }
 }
 return {models,assign,init}
})();
