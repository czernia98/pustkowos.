const hero={third:true,visible:false,phase:0,walk:0,heading:.65,air:0,v:0};
function playerCamera(dt,dx,dz){
 if(!health&&fight.ko>0){deathCamera();return}
 const speed=Math.hypot(dx,dz)*scale/Math.max(.001,dt);
 hero.phase+=speed*dt*(speed>4?3.5:4.7);
 hero.walk+=(Math.min(1,speed/2.5)-hero.walk)*(1-Math.exp(-14*dt));
 if(meal?.search)hero.heading=Math.atan2(meal.search.x-x,z-meal.search.z);
 else if(focused()||meal||holdingBottle()||townTime-throwing.release<.4)hero.heading=yaw;
 else if(speed>.05&&!fly){
   let a=Math.atan2(dx,-dz)-hero.heading;
   hero.heading+=Math.atan2(Math.sin(a),Math.cos(a))*(1-Math.exp(-13*dt))
 }
 let X=(x-470)*scale,Z=(z-310)*scale;
 // Baton assist only when a pickup is actually possible — carrying a baton (or riding, flying,
 // aiming, mid-meal, airborne, indoors) must not pull the camera / turn the model.
 const batonForage=!fly&&!bike.mounted&&!meal&&!throwing.aim&&health&&hero.air<=0&&!shopFloor(x,z)&&!bag.includes('baton')&&batons.some(b=>Math.abs(b.x-x)<10&&Math.hypot(b.x-x,b.z-z)*scale<4);
 const forage=meal?.search||meal?.gather||mushrooms.some(m=>!m.picked&&Math.abs(m.x-x)<10&&Math.hypot(m.x-x,m.z-z)*scale<4)||batonForage;
 hero.shoulder=(hero.shoulder||0)*Math.exp(-dt*8)+(forage ? .6 : 0)*(1-Math.exp(-dt*8));
 let back=0,tilt=clamp(pitch-.07,-1.05,.17),s=Math.sin(yaw),c=Math.cos(yaw);
 if(hero.third&&!throwing.aim&&!fly&&!shopFloor(x,z)){
   if(hero.shoulder>.001&&valid(x+c*hero.shoulder/scale,z+s*hero.shoulder/scale,1.25)){
     X+=c*hero.shoulder;Z+=s*hero.shoulder
   }
   for(let d=.15;d<=3.35;d+=.1){
     let h=1.08-d*Math.sin(tilt),r=d*Math.cos(tilt);
     if(!valid(470+(X-s*r)/scale,310+(Z+c*r)/scale,h))break;
     back=d
   }
 }
 hero.visible=back>1.18;
 let shake=fight.shake*.093*Math.sin(townTime*112);
 if(!hero.visible)return draw([(x-470)*scale,y+hero.air,(z-310)*scale],yaw+shake,pitch+shake);
 draw([X-s*back*Math.cos(tilt),1.08-back*Math.sin(tilt)+hero.air*.45,Z+c*back*Math.cos(tilt)],yaw+shake,tilt+shake)
}
function makeHero(){
 const vao=gl.createVertexArray(),buf=gl.createBuffer(),data=new Float32Array(400000);
 gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);
 gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
 for(let [loc,n,offset] of [[0,3,0],[1,3,3],[4,3,6],[5,2,9]]){
   gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,n,gl.FLOAT,false,44,offset*4)
 }
 const black=0x202026,light=0x303036,rib=0x141419,blue=0x536785,shoe=0xfaf8ef,skin=0xd69870;
 let cursor,world,heroGround;
 function tri(a,b,c,color,print){
   let [x,y,z]=a.p,dx=b.p[0]-x,dy=b.p[1]-y,dz=b.p[2]-z,ex=c.p[0]-x,ey=c.p[1]-y,ez=c.p[2]-z;
   let nx=dy*ez-dz*ey,ny=dz*ex-dx*ez,nz=dx*ey-dy*ex,len=Math.hypot(nx,ny,nz);
   if(len<1e-8)return;
   for(let q of [a,b,c]){
     data.set([q.p[0],q.p[1]+heroGround,q.p[2],nx/len,ny/len,nz/len,(color>>16)/255,(color>>8&255)/255,(color&255)/255,print?q.u:-2,q.v],cursor);cursor+=11
   }
 }
 // Horizontal cross sections: height, forward, right, depth radius, width radius.
 function loft(rows,color,N=12,fold=0,tag=false){
   let prev;
   for(let k=0;k<rows.length;k++){
     let [h,f,r,depth,width,shade]=rows[k],ring=[];
     for(let i=0;i<N;i++){
       let a=i*2*Math.PI/N,wave=1+fold*Math.sin(3*a+2.6*k);
       let side=Math.sin(a)*width*wave;
       ring.push({p:world([f+depth*Math.cos(a)*wave,h,r+side]),u:.5+side/.422,v:(.538-(h-waist))/.259})
     }
     if(prev)for(let i=0;i<N;i++){
       let j=(i+1)%N,paint=tag&&Math.cos((i+.5)*2*Math.PI/N)<-.28;
       tri(prev[i],ring[i],prev[j],shade||color,paint);tri(prev[j],ring[i],ring[j],shade||color,paint)
     }
     prev=ring
   }
 }
 function oval(f,h,r,d,v,w,col){
   loft([[-1,0],[-.66,.78],[0,1],[.66,.78],[1,0]].map(([dy,radius])=>[h+dy*v,f,r,d*radius,w*radius]),col,10)
 }
 function bottleMesh(){
   loft([[-.125,0],[-.12,.044],[.062,.044],[.11,.02],[.186,.017],[.192,.022],[.205,.022],[.205,.014],[.178,.014]].map(([h,r])=>[h,0,0,r,r]),0x83461b);
   loft([[-.081,0,0,.045,.045],[-.018,0,0,.045,.045]],0xe4b548);
   oval(-.026,.061,.031,.009,.038,.007,0xd39851)
 }
 function heldMushroom(bites){
   if(bites>=3)return;
   const size=1-bites*.27;
   loft([[-.085,0],[-.077,.039],[.04,.024],[.054,.048],[.069,.026],[.093,.025]].map(([h,r])=>[h,0,0,r,r]),0xffedc3);
   loft([[.077,0],[.087,.122,0xffdbaf],[.11,.117,0xc41c13],[.15,.082],[.168,.046],[.174,0]].map(([h,r,col])=>[.077+(h-.077)*size,0,0,r*size,r*size,col]),0xf53221,16);
   for(let i=0;i<8;i++){
     const a=i*2.4,r=i===0?0:i%2?.065:.105;
     oval(Math.cos(a)*r*size,.077+size*(i===0?.098:i%2?.083:.048),Math.sin(a)*r*size,.013*size,.009*size,.013*size,0xfff8d7)
   }
 }
 function heldBaton(){
   // Grip at local origin, shaft runs along the local height axis.
   const rings=(rows,color)=>loft(rows.map(([h,r])=>[h,0,0,r,r]),color,12);
   rings([[-.145,0],[-.14,.037],[-.119,.043],[-.102,.031],[.105,.031],[.125,.038],[.148,.033],[.644,.036],[.664,.029],[.674,.015],[.676,0]],0x1b2029);
   rings([[.081,.032],[.089,.049],[.116,.049],[.125,.039]],0x515968);
   rings([[.147,.034],[.163,.034]],0x858d96);
   for(let h of [-.099,-.078,.064])rings([[h,.031],[h+.005,.035],[h+.012,.031]],0x363944)
 }
 function batonGrip(hand,az,el){
   const body=world,cs=Math.cos(az),sn=Math.sin(az),up=Math.sin(el),flat=Math.cos(el);
   world=([f,h,r])=>{
     const along=h*flat+f*up;
     return body([hand[0]+along*cs-r*sn,hand[1]+h*up-f*flat,hand[2]+along*sn+r*cs])
   };
   heldBaton();
   oval(0,0,0,.076,.085,.075,skin);
   for(let k=-1;k<=2;k++)oval(.056,(k-.5)*.032,-.023,.033,.021,.048,skin);
   world=body
 }
 // Solve the elbow on the circle between shoulder and wrist, bending outwards.
 function batonElbow(shoulder,hand){
   const v=hand.map((x,i)=>x-shoulder[i]),d=Math.hypot(...v),axis=v.map(x=>x/d);
   const pole=[-.5,-1,.76],dot=pole.reduce((sum,x,i)=>sum+x*axis[i],0);
   const bend=pole.map((x,i)=>x-dot*axis[i]);
   const radius=Math.sqrt(Math.max(0,.34**2-d*d/4))/Math.max(.001,Math.hypot(...bend));
   return shoulder.map((x,i)=>x+v[i]*.5+bend[i]*radius)
 }
 function submit(){
   gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);
   gl.bufferSubData(gl.ARRAY_BUFFER,0,data.subarray(0,cursor));gl.drawArrays(gl.TRIANGLES,0,cursor/11)
 }
 let waist;
 return ()=>{
   if(opening.door){
     cursor=0;heroGround=0;opening.door(tri);submit()
   }
   const shot=opening.room;
   if(shot){
     cursor=0;waist=.97;heroGround=0;world=p=>p;
     // Keep the set, props and cast in separate draws within the existing mesh budget.
     bedroom.build(shot,{loft,oval,tri,bottleMesh,transform(fn){world=fn},flush(){
       if(cursor)submit();cursor=0;world=p=>p
     }})
   }
   const m=mother.pose;
   if(!shot&&m.visible&&Math.hypot(m.x-x,m.z-z)*scale<100){
     const sin=Math.sin(m.dir),cos=Math.cos(m.dir);
     cursor=0;waist=.97;
     heroGround=churchGround(m.x,m.z)+shopFloor(m.x,m.z);
     world=([f,h,r])=>[(m.x-470)*scale+sin*f+cos*r,h,(m.z-310)*scale-cos*f+sin*r];
     mother.build(loft,oval);
     submit()
   }
   if(drone.view)return;
   const dead=!health&&fight.ko>0,ride=bike.mounted&&!dead;
   const eating=meal&&!ride&&!fly,boxing=focused()&&!eating,handsOnly=!ride&&!hero.visible;
   const follow=townTime-throwing.release,carrying=holdingBottle(),throwPose=carrying||(!ride&&!fly&&follow<.37&&!meal);
   const shopping=neighbours.carrying&&!dead&&!ride&&!fly&&!shot;
   const armed=!shopping&&!dead&&!ride&&!fly&&!shot&&!eating&&!throwPose&&bag.includes('baton');
   if(handsOnly&&!shopping&&!armed&&!boxing&&!eating&&!throwPose&&!throwing.shots.length&&!throwing.shards.length)return;
   cursor=0;
   let kx=x,kz=z,kh=hero.heading,fall=0,lift=0;
   if(dead){
     ({X:kx,Z:kz,dir:kh,fall,lift}=corpseState());
     heroGround=churchGround(kx,kz)+shopFloor(kx,kz);
   }else heroGround=churchGround(x,z);
   if(handsOnly&&(armed||shopping))kh=yaw;
   let s=Math.sin(kh),c=Math.cos(kh);
   world=ride?bikePoint:([f,h,r])=>[(x-470)*scale+s*f+c*r,h+y-1.72+hero.air,(z-310)*scale-c*f+s*r];
   if(dead){
     const a=fall*1.555,cs=Math.cos(a),sn=Math.sin(a);
     world=([f,h,r])=>{
       const ahead=f*cs+(h-.85)*sn+fall*.86;
       return [(kx-470)*scale+ahead*s+r*c,.85+(h-.85)*cs-f*sn-.67*fall+lift,(kz-310)*scale-ahead*c+r*s]
     }
   }
   if(handsOnly&&(eating||throwPose||armed||shopping)){
     world=([f,h,r])=>{
       const a=f*Math.cos(pitch)-(h-1.72)*Math.sin(pitch);
       return [(x-470)*scale+s*a+c*r,y+hero.air+f*Math.sin(pitch)+(h-1.72)*Math.cos(pitch),(z-310)*scale-c*a+s*r]
     }
   }
   if(shot){heroGround=0;world=shot.body}
   const kickTime=boxing&&fight.kicking&&!dead&&!shot?townTime-fight.attack:1;
   const easeKick=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
   const chamber=easeKick(kickTime/.17)*(1-easeKick((kickTime-.42)/.24));
   const extend=easeKick((kickTime-.15)/.13)*(1-easeKick((kickTime-.31)/.18));
   let stride=dead?0:Math.sin(hero.phase)*hero.walk*(1-chamber);
   let u=ride?clamp(bike.rev/.7,0,1):0;
   const digging=eating&&meal.search;
   const time=digging?meal.elapsed:0;
   const reachBin=easeKick((time-.28)/.72)*easeKick((6-time)/.78);
   const crouch=digging?.51*reachBin:meal?.gather?Math.sin(Math.PI*clamp((townTime-meal.start)/meal.duration,0,1))**2:0;
   waist=ride?.666+.07*u:.935+.036*Math.abs(stride)-.44*crouch;
   let base=ride?.27:0,lean=ride?.162-.10*u:.018+hero.walk*.052+.36*crouch;
   if(digging){
     waist-=.035*reachBin*Math.sin(time*5);
     lean+=reachBin*(.205+.025*Math.cos(time*4))
   }
   waist-=chamber*(fight.low?.094:.035);
   lean+=extend*(fight.low?.205:-.175);
   const weapon=armed?batonPose(boxing?fight.swing:null,townTime-fight.attack,fight.block,handsOnly):null;
   const twist=weapon?weapon[5]:0;
   lean+=twist*.52;
   if(shot){waist=shot.waist;lean=shot.lean}
   for(let j of [-1,1]){
     let swing=j*stride,lift=ride?0:Math.max(0,j*Math.cos(hero.phase))*hero.walk*(1-chamber);
     let af=ride?.354+j*.148*Math.cos(bike.crank):.334*swing;
     let ah=ride?.145-j*.148*Math.sin(bike.crank):.094+.165*lift;
     let ar=j*(ride?.143:.124);
     if(u){
       af+=u*(.42-af)+.055*u*Math.sin(townTime*5.5+j*1.7);
       ah+=u*(-.17-ah);
       ar+=u*(j*.26-ar)
     }
     let dx=af-base,dy=ah-waist,l=Math.hypot(dx,dy),bend=ride?Math.sqrt(Math.max(0,(.438+.05*u)**2-l*l/4))/l:0;
     let kf=ride?base+dx/2-dy*bend:.185*swing+.104*lift+.04+.29*crouch;
     let kh=ride?waist+dy/2+dx*bend:.513+.076*lift-.17*crouch;
     let kr=j*(ride?.161:.13);
     if(shot){af+=(.42-af)*shot.sit;kf+=(.41-kf)*shot.sit;kh+=(.48-kh)*shot.sit}
     const kickingLeg=j===1&&chamber>0;
     if(kickingLeg){
       // Lift the knee, extend into the strike, then fold back before planting.
       af+=(.29-af)*chamber+extend*(fight.low?.29:.56);
       ah+=(.56-ah)*chamber+extend*(fight.low?-.18:.41);
       ar-=.07*chamber;
       const df=af-base,dh=ah-waist,len=Math.hypot(df,dh);
       const bend=Math.sqrt(Math.max(0,.438**2-len*len/4))/len;
       kf=base+df/2-dh*bend;kh=waist+dh/2+df*bend
     }
     if((!handsOnly||kickingLeg)&&(!ride||!bike.first)){
       loft([[ah-.093,af+.057,ar,0,0],[ah-.093,af+.057,ar,.169,.071],[ah-.051,af+.057,ar,.173,.074,0xdeddd8],[ah+.005,af+.056,ar,.159,.069],[ah+.066,af,ar,.095,.063],[ah+.085,af,ar,0,0]],shoe,14);
       for(let n=0;n<3;n++)oval(af+.072+n*.022,ah+.053-.01*n,ar,.009,.009,.047,0xd4d3ce);
       if(kickingLeg){
         // Rotate each trouser section with its bone, including horizontal poses.
         const body=world;
         function leg(f,h,r,F,H,R,w){
           const length=Math.hypot(F-f,H-h);
           world=([a,b,d])=>body([f+(a*(H-h)+b*(F-f))/length,h+(b*(H-h)-a*(F-f))/length,r+d+b*(R-r)/length]);
           loft([[-.05,0,0,.08,.08],[.045,0,0,w,.107],[length*.62,0,0,w*.95,.11],[length,0,0,w,.116],[length+.055,0,0,.08,.07]],blue,14,.06);
           world=body
         }
         leg(af,ah+.05,ar,kf,kh,kr,.126);
         leg(kf,kh,kr,base,waist,.094,.145)
       }else if(shot&&shot.sit>.66){
         loft([[ah+.01,af,ar,.099,.085],[ah+.052,af,ar,.128,.116],[ah+.153,af,ar,.107,.099],[kh,kf,kr,.117,.111]],blue,12,.04);
         for(let n=0;n<6;n++)oval(kf*(1-n/5),kh+(waist-kh)*n/5,kr,.134,.113,.113,blue)
       }else loft([[ah+.014,af,ar,.096,.076],[ah+.034,af,ar,.139,.109],[ah+.086,af-.016,ar,.143,.126],[ah+.118,af,ar,.111,.095,0x40516b],[ah+.162,af+.01,ar,.145,.12],[(kh+ah)/2,af*.52+kf*.48,ar,.12,.115],[kh-.053,kf-.019,kr,.117,.11],[kh,kf,kr,.134,.12],[kh+.06,kf,kr,.113,.109,0x485d76],[(kh+waist)/2,(kf+base)/2,j*.11,.15,.13],[waist+.046,base,j*.094,.154,.133]],blue,14,.075)
     }
     let hand=ride?[.765,.947,j*.243]:[.048-.281*swing,waist-.118+.067*Math.abs(swing),j*.298];
     let elbow=ride?[.53,.968,j*.296]:[.005-.165*swing,waist+.152,j*.294];
     if(shot&&shot.hands[j]){
       hand=shot.hands[j];
       elbow=[hand[0]*.45+lean*.55,(hand[1]+waist+.41)*.5-.14,j*.34];
       for(let n=0;n<12;n++){
         const a=n<6?[lean,waist+.42,j*.205]:elbow,b=n<6?elbow:hand;
         oval(...a.map((v,i)=>v+(b[i]-v)*(n%6)/6),.084,.085,.081,n>=10?rib:black)
       }
       oval(...hand,.059,.067,.05,skin);
       for(let i=0;i<4;i++)oval(hand[0]+.042,hand[1]+.037-i*.023,hand[2]-.017*j,.035,.014,.042,skin);
       continue
     }
     if(dead){hand=[.4,.9,j*.5];elbow=[.08,1.02,j*.44]}
     if(handsOnly&&!shopping&&!eating&&!boxing&&!throwPose&&!(armed&&j===1))continue;
     if(digging){
       // Left hand braces the rim, right hand sweeps inside the liner.
       const k=reachBin,swirl=Math.sin(time*5.2+.49*Math.sin(time*3));
       const target=j<0?[.58,.86,-.15]:[.71+.082*swirl,.76+.112*Math.cos(time*6.4)+.04*Math.sin(time*3),.05+.096*Math.cos(time*4)];
       hand=hand.map((v,i)=>v+(target[i]-v)*k);
       const shoulder=[lean,waist+.41,j*.184];
       elbow=[.1+.4*k,waist+.16+.16*k+.045*k*j*swirl,j*(.28+.055*k)];
       for(let n=0;n<12;n++){
         const a=n<6?shoulder:elbow,b=n<6?elbow:hand;
         oval(...a.map((v,i)=>v+(b[i]-v)*(n%6)/6),.084,.085,.081,n>=10?rib:black)
       }
       oval(...hand,.073,.052,.054,skin);
       continue
     }
     if((eating||throwPose)&&handsOnly&&j<0)continue;
     if(throwPose&&j===1){
       const reach=carrying?0:Math.sin(Math.PI*clamp(follow/.37,0,1));
       hand=handsOnly?[.58+.22*reach,1.39+.29*reach+(throwing.aim?.17:0),.24-.16*reach]:
         [.24+.47*reach,1.03+.53*reach+.03*swing,.34-.16*reach];
       elbow=[hand[0]*.49,hand[1]*.73+.36,.34];
       for(let n=0;n<12;n++){
         const a=n<6?[lean,waist+.41,.184]:elbow,b=n<6?elbow:hand;
         oval(...a.map((v,i)=>v+(b[i]-v)*(n%6)/6),.077,.081,.078,n>9?rib:black)
       }
       oval(hand[0]-.031,hand[1],hand[2]+.03,.057,.068,.052,skin);
       if(carrying){
         const body=world;
         world=([f,h,r])=>body([hand[0]+f,hand[1]+h,hand[2]+r]);
         bottleMesh();world=body
       }
       for(let n=0;n<4;n++)oval(hand[0]-.041,hand[1]+.041-.022*n,hand[2],.023,.012,.044,skin);
       continue
     }
     if(eating&&j===1){
       const t=townTime-meal.start,beer=meal.beer,energy=meal.energy,drink=beer||energy;
       const u=clamp(Math.min(t/.55,(meal.duration-t)/.52),0,1);
       const lift=u*u*(3-2*u),bite=meal.mushroom?.5-.5*Math.cos(Math.max(0,t-.56)*Math.PI*2/.53):drink?0:.5-.5*Math.cos(Math.max(0,t-.55)*10);
       const angle=meal.gather?0:lift*(drink?1.64+.09*Math.sin(t*11):1.32-.33*bite);
       const reach=handsOnly?.47:beer?.455:energy?.45:.366;
       hand=[.31+(reach-.31)*lift+.05*bite,1.04+lift*(handsOnly?.515:beer?.53:.48)-.032*bite,.32-lift*(handsOnly?.226:.30)];
       elbow=[.12+lift*.17,1.08+lift*.24,.34+lift*.04];
       if(meal.gather){
         const rise=clamp((t-.54)/.38,0,1);
         hand=handsOnly?[.58+.33*crouch,1.35+.24*crouch,.26-.2*crouch]:
           [.24+.47*crouch,.91-.76*crouch+.19*rise,.31-.21*crouch];
         elbow=[.12+.36*crouch,waist+.13,.34]
       }
       for(let n=0;n<=12;n++){
         const a=n<6?[lean,waist+.41,.184]:elbow,b=n<6?elbow:hand,k=n<6?n/6:(n-6)/6;
         oval(...a.map((v,i)=>v+(b[i]-v)*k),.081,.084,.082,n>10?rib:black)
       }
       oval(hand[0]-.028,hand[1],hand[2]+.03,.059,.072,.054,skin);
       for(let n=0;n<4;n++)oval(hand[0]-.042,hand[1]+.042-.023*n,hand[2],.023,.013,.043,skin);
       const body=world;
       world=([f,h,r])=>body([hand[0]+f*Math.cos(angle)-h*Math.sin(angle),hand[1]+h*Math.cos(angle)+f*Math.sin(angle),hand[2]+r]);
       if(meal.mushroom||meal.gather){
         if(meal.gather?.picked){
           const m=meal.gather,grip=world;
           const progress=clamp((t-.54)/.28,0,1),k=progress*progress*(3-2*progress);
           const ground=churchGround(m.x,m.z)+shopFloor(m.x,m.z);
           const origin=[(m.x-470)*scale,ground-heroGround+(m.kind==='baton'?.08:.105),(m.z-310)*scale];
           world=point=>{
             const target=grip(point),offset=[point[2],point[1],point[0]];
             return target.map((value,i)=>value*k+(origin[i]+offset[i]*1.35)*(1-k))
           };
           if(m.kind==='baton')heldBaton();else heldMushroom(0)
         }else if(meal.mushroom)heldMushroom(meal.sips)
       }else if(beer){
         loft([[-.125,0],[-.12,.044],[.062,.044],[.11,.02],[.187,.017],[.192,.02],[.205,.02],[.206,0]].map(([h,r])=>[h,0,0,r,r]),0x63330f);
         loft([[-.078,.045],[.044,.045]].map(([h,r])=>[h,0,0,r,r]),0xf4c449);
         oval(-.043,-.012,0,.006,.04,.031,0x23653a);
         loft([[.141,0,0,.019,.019],[.17,0,0,.019,.019]],0xeecf74)
       }else if(energy){
         loft([[-.1,0],[-.095,.058],[.095,.058],[.1,.03],[.105,0]].map(([h,r])=>[h,0,0,r,r]),0xc2322e);
         oval(-.1,0,0,.008,.058,.058,0xd9dde0);
         oval(.105,0,0,.008,.058,.058,0xd9dde0);
         oval(-.02,0,0,.006,.061,.061,0xfff3e0)
       }else{
         const top=t<.69?.15:t<1.24?.112:.074;
         const bar=(a,b,d,w,col)=>loft([[a,0,0,0,0],[a,0,0,d,w],[b,0,0,d,w],[b,0,0,0,0]],col,8);
         bar(-.118,.054,.023,.043,0xecc34d);
         bar(-.086,.034,.024,.044,0xb12520);
         bar(.054,top,.019,.037,0x582e1d);
         bar(top-.006,top,.018,.036,0xe0b57c)
       }
       world=body;continue
     }
     if(boxing||(armed&&j===1)){
       const age=townTime-fight.attack,strong=fight.combo===3;
       const grip=armed&&j===1;
       const active=!armed&&j===(fight.combo===2?1:-1);
       const hit=active&&!fight.kicking?clamp(age/.14,0,1)*clamp(1-(age-.14)/(strong?.31:.17),0,1):0;
       let guard=fight.block?.12:0;
       let lateral=j*(.162-.126*hit-guard*.51+(strong?.19*Math.sin(Math.PI*hit):0));
       hand=[.355+lean*.6*chamber+hit*(strong?.61:.51),1.515+guard+.06*hit,lateral];
       elbow=[.13+.39*hit,1.18+guard+.28*hit,j*(.284-.18*hit)];
       const shoulder=[lean+j*twist*.48,waist+.41,j*.184];
       let pose=weapon;
       if(grip){
         if(!boxing&&!handsOnly)pose=[.12-.17*swing,waist+.025,.343,.23,-.83];
         hand=pose.slice(0,3);
         elbow=batonElbow(shoulder,hand)
       }else if(armed){
         hand[0]-=twist*.7;hand[2]-=.085;elbow[2]-=.063
       }
       for(let n=0;n<=12;n++){
         const arm=n<6?shoulder:elbow,end=n<6?elbow:hand,k=n<6?n/6:(n-6)/6;
         let pos=arm.map((v,i)=>v+(end[i]-v)*k);
         oval(...pos,.092,.089,.086,n>10?rib:black)
       }
       if(grip){batonGrip(hand,pose[3],pose[4]);continue}
       oval(...hand,.086,.084,.077,skin);
       for(let k=-1;k<=2;k++)oval(hand[0]+.069,hand[1]+.017,hand[2]+(k-.5)*.032,.033,.048,.021,skin);

       continue
     }
     if(shopping){
       hand=handsOnly?[.56+.032*j*stride,1.48+.012*stride,j*.315]:[.22-.08*j*stride,waist+.015,j*.354];
       elbow=handsOnly?[.22,1.23,j*.34]:[.04,waist+.18,j*.33];
       const [u,v,w]=hand,color=j<0?0xeedfb9:0xe9f0e2;
       loft([[v-.46,u,w,0,0],[v-.44,u,w,.14,.088],[v-.24,u,w,.155,.099,0x378056],[v-.15,u,w,.135,.082],[v-.135,u,w,0,0]],color,10,.08);
       for(const side of [-1,1])loft([[v-.16,u+side*.095,w,.018,.018],[v-.075,u+side*.075,w,.014,.014],[v,u,w,.02,.02]],color,6)
     }
     let [f,h,r]=hand,[ef,eh,er]=elbow;
     oval(f,h,r,.046,ride?.043:.079,.04,skin);
     if(ride){
       loft([[h-.062,f-.04,r,.045,.045],[h-.044,f-.076,r,.082,.062,rib],
         [h-.025,(ef+f)/2,er,.145,.076],[eh+.018,(ef+f)/2,er,.15,.084],
         [eh+.069,ef+.063,er,.11,.07],[eh+.082,ef,er,0,0]],black);
       if(bike.first)continue
     }
     loft([[ride?eh-.07:h+.035,ride?ef:f,ride?er:r,.06,.053],[ride?eh:h+.105,ride?ef:f,ride?er:r,.071,.061,rib],[(eh+(ride?eh+.12:h+.22))/2,(ef+(ride?ef:f))/2,er,.1,.091],[eh+.081,ef,er,.103,.096],[waist+.379,base+lean,j*.246,.112,.097],[waist+.49,base+lean,j*.204,.089,.073],[waist+.519,base+lean,j*.183,0,0]],black,12,.075)
   }
   if(!handsOnly&&(!ride||!bike.first)){
     loft([[-.06,.146,.207],[.012,.154,.218,rib],[.069,.191,.262],[.121,.163,.239],[.185,.186,.253],[.251,.17,.247],[.412,.18,.264],[.498,.159,.246],[.55,.133,.154],[.57,0,0]].map(([h,d,w,col])=>[waist+h,base+lean*h/.51,0,d,w,col]),black,20,.034,true);
     let head=base+lean+.027,H=waist+.69;
     oval(base+.184+lean*.24,waist+.13,0,.026,.092,.147,light);
     loft([[-.217,.14,.153],[-.151,.171,.187],[-.064,.174,.165],[.064,.181,.166],[.147,.155,.14],[.205,.091,.077],[.22,0,0]].map(([h,d,w])=>[H+h,head-.027,0,d,w]),black,16,.036);
     oval(head+.112,H-.014,0,.083,.15,.126,rib);
     oval(head+.144,H-.025,0,.064,.125,.095,skin);
     oval(head+.201,H-.039,0,.023,.025,.016,0xb87a5d);
     oval(head+.201,H-.083,0,.009,.005,.033,0x603837);
     for(let j of [-1,1]){
       oval(head+.204,H+.013,j*.043,.008,.009,.032,rib);
       oval(head+.205,H-.006,j*.043,.008,.007,.013,rib);
       oval(head+.158,H-.258,j*.062,.008,.091,.007,rib)
     }
   }
   for(const b of throwing.shots){
     const t=b.age*14,cs=Math.cos(t),sn=Math.sin(t),a=Math.sin(b.dir),d=Math.cos(b.dir);
     world=([f,h,r])=>{
       const forward=f*cs+h*sn;
       return [(b.x-470)*scale+forward*a+r*d,b.h-heroGround+h*cs-f*sn,(b.z-310)*scale-forward*d+r*a]
     };
     bottleMesh()
   }
   world=p=>p;
   for(const b of throwing.shards){
     const X=(b.x-470)*scale,Z=(b.z-310)*scale,H=b.h-heroGround;
     const v=(x,y,z)=>({p:[X+x,H+y,Z+z],u:0,v:0});
     tri(v(0,.039,0),v(-.025,-.024,.018),v(.028,-.016,-.024),b.vx>0?0xc8803c:0x78401d,false)
   }
   submit()
 }
}