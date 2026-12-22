// Interior metres. The desk faces -Z. All moving objects and wrists use the same timeline.
const bedroom=(()=>{
 const mix=(a,b,u)=>a+(b-a)*u,lerp=(a,b,u)=>a.map((v,i)=>mix(v,b[i],u));
 function pose(t,speech){
   const f=(a,b)=>{let u=clamp((t-a)/(b-a),0,1);return u*u*(3-2*u)};
   const pulse=(a,b,c,d)=>f(a,b)-f(c,d);
   const exit=f(56.4,57.5),leave=f(57.5,60.8),cross=f(6.7,9.5),arrive=.347*f(0,1.35)+.653*f(2.15,4.6);
   const sit=pulse(9.45,10.55,56.35,57.45);
   const drink=pulse(13.45,14.48,15.1,16.3),grab=pulse(12.1,12.85,15.6,16.35);
   const pull=pulse(17.25,18.1,19.65,20.28),bag=pulse(18.35,19.15,19.6,20.54);
   const reach=pulse(20.32,21.46,22,23.28);
   const puff=pulse(25,26,27.56,28.43),light=pulse(23.23,24.08,24.88,25.58);
   const cough=pulse(28.35,28.6,29.85,30.23)*Math.sin(7*t)**2;
   const listen=f(30.42,31.9)-exit;
   const turn=f(6.6,7.36)-f(8.65,9.5);
   const dir=turn*1.52+listen*(-2.58)-exit*3.14+Math.PI*.98*pulse(1,1.52,2.1,2.85)+.53*pulse(57.55,58.4,59.72,60.65);
   const X=-1.24*(1-cross)-1.22*leave,Z=2.92*(1-arrive)+.14*turn+3.46*leave;
   const body=([a,h,r])=>[X+Math.cos(dir)*r+Math.sin(dir)*a,h,Z+Math.sin(dir)*r-Math.cos(dir)*a];
   const walk=Math.max(pulse(0,.35,1.1,1.38),pulse(2.2,2.65,4.1,4.59),turn,pulse(57.5,58,60.4,60.85));
   hero.walk=walk;hero.phase=t*7;hero.visible=true;
   const waist=.935-.395*sit+.03*walk*Math.abs(Math.sin(hero.phase));
   const lean=.02-.115*pulse(10.47,11,11.44,12.15)+.09*pull+.215*reach+.09*cough+.02*Math.sin(t*2.7)*sit+.102*exit*(1-leave);
   const door=1-f(1.69,2.14)+f(30,30.65);
   const knob=f(5.36,6.21),hands={};
   const rest=j=>[.22,.69,.27*j];
   const beer=lerp(lerp([.496,.913,.22],[.363,1.027,.149],grab),[lean+.43,waist+.59,.012],drink);
   const packet=lerp(lerp([.57-.29*pull,.642,-.345],[.368,1,-.185],bag),[.472,.813,-.119],f(19.6,20.54));
   const green=lerp(lerp([.59-.36*f(21.86,22.43),.195,.417],[.327,.946,.04],f(22.39,23.4)),[lean+.254,waist+.332,.008],puff);
   // Carry the prop to the desktop before turning to the door.
   const pipe=lerp(green,[.58,.886,.387],f(28.24,29.23));
   if(t>1&&t<2.66)hands[1]=lerp([.1,.86,.27],[.49,1.04,.36],pulse(1,1.55,2.13,2.66));
   if(t>4.25&&t<6.85)hands[1]=lerp([.08,.83,.3],[.421,1.193+.02*Math.cos(knob*3),.12-.036*knob],pulse(4.25,5.25,6.25,6.85));
   if(sit){
     let right=lerp([.07,.82,.29],rest(1),sit),left=lerp([.07,.82,-.29],rest(-1),sit);
     right=lerp(right,[beer[0]-.028,beer[1],beer[2]+.051],pulse(11.45,12.1,16.32,16.95));
     left=lerp(left,[beer[0],beer[1]+.208,beer[2]-.044],pulse(12.23,12.91,13.3,13.83));
     left=lerp(left,[.36-.29*pull,.645,-.36],pulse(16.7,17.25,18.08,18.45));
     left=lerp(left,[packet[0],packet[1]+.035,packet[2]-.044],pulse(18.07,18.4,20.45,20.85));
     right=lerp(right,[.35-.32*f(20.6,21.38),.53,.29],pulse(20.1,20.6,21.28,21.83));
     right=lerp(right,[pipe[0]-.025,pipe[1]+.09,pipe[2]+.06],pulse(21.32,21.95,29.24,29.82));
     left=lerp(left,[pipe[0]-.036,pipe[1]+.139,pipe[2]-.189],light);
     left=lerp(left,[lean+.29,1.108,-.052],pulse(28.32,28.72,29.87,30.4));
     hands[1]=right;hands[-1]=left
   }
   const momX=-1.24+.85*f(55.48,57.45),momZ=3.12-1.08*f(30.32,31.62)-.16*f(55.48,57.45);
   const face=[momX,1.477,momZ],actor=[X,waist+.51,Z];
   let eye=[1.91-.28*f(0,4.8),1.84,-1.41+1.23*f(0,4.8)],target=lerp([-1.24,1.15,2.58],actor,f(.2,2.2));
   if(t>=4.65){eye=[-.75,1.32,.037];target=[-1.16,1.18,-.46]}
   if(t>=6.67){eye=[1.84,1.54,-.58];target=lerp(actor,[.03,.96,-.11],f(8.7,10.8))}
   if(t>=11.5){eye=[1.14,1.324,-.84];target=[.07,1.125,-.24]}
   if(t>=16.8){eye=[-1.02,1.11,.36];target=[-.29,.691,-.38]}
   if(t>=20.12){eye=[.626,.437+.62*f(21.98,23.35),.725];target=[.324,.428+.49*f(21.98,23.35),-.359]}
   if(t>=23.5){eye=[-.34,1.39,-.684];target=[-.078,1.092,-.325]}
   if(t>=25.4){eye=[1.04,1.37,-.857];target=[.025,1.123,-.185]}
   if(t>=30){eye=[.23,1.32,.21];target=face}
   if(t>=32&&t<39||t>=46&&t<51){eye=[momX+.51,1.57,momZ-.87];target=[momX+.04,1.39,momZ-.09]}
   if(t>=39&&t<46){eye=[1.82,1.43,1.985];target=[-.46,1.14,.91]}
   if(t>=51){eye=[2.138,1.56,-.249];target=lerp([-.48,1.13,.91],actor,f(56.46,58.9))}
   return {t,body,waist,lean,sit,hands,door,knob,beer,drink,packet,pipe,pull,light,eye,target,momX,momZ,speech,f}
 }
 function build(q,{loft,oval,tri,bottleMesh,transform,flush}){
   const {t,door,knob,beer,drink,packet,pipe,pull,light,momX,momZ,speech,f}=q;
   const wood=0x9b6946,dark=0x412d2c,black=0x252632,metal=0xa8a3a1,paper=0xe6d7b6;
   function box(x,y,z,w,h,d,col,a=0){
     const c=Math.cos(a),s=Math.sin(a);
     let p=Array.from({length:8},(_,i)=>{
       const u=(i&1?.5:-.5)*w,v=(i&4?.5:-.5)*d;
       return {p:[x+u*c-v*s,y+(i&2?.5:-.5)*h,z+v*c+u*s],v:0}
     });
     for(const [a,b,c,d] of [[0,2,3,1],[4,5,7,6],[0,4,6,2],[1,3,7,5],[0,1,5,4],[2,6,7,3]]){
       tri(p[a],p[b],p[c],col);tri(p[c],p[d],p[a],col)
     }
   }
   const B=box;
   // Old parquet, nicotine-stained wallpaper, scuffed wainscot.
   B(0,-.055,.43,4.88,.1,4.9,dark);
   for(let i=0;i<24;i++)for(let j=0;j<5;j++)B(-2.3+i*.2,-.019,-1.475+j*.96,.197,.038,.956,[0x865939,0x966546,0x774f3b,0x976d51][(i+j*7)%4]);
   B(0,2.74,.5,4.9,.1,5,paper);
   for(const k of [-1,1]){
     B(k*2.42,1.35,.4,.06,2.7,4.83,0xaa9e84);B(k*2.38,.093,.4,.05,.18,4.83,dark);
     for(let i=0;i<24;i++)B(k*2.387,1.42,-1.9+i*.2,.012,2.6,.026,0x978c77)
   }
   B(0,1.35,-1.96,4.8,2.7,.07,0xc0ad8e);
   B(.86,1.35,2.69,3.14,2.7,.1,0xc3b194);B(-2.05,1.35,2.69,.75,2.7,.1,0xc3b194);
   B(-1.19,2.43,1+1.69,1,.54,.1,0xc3b194);B(-1.2,1.34,4,3.3,2.78,.09,0x956346);
   B(-1.1,0,3.46,3,.04,1.58,wood);
   B(-2.39,1.35,3.4,.09,2.7,1.62,0x775241);B(-1.22,2.72,3.4,2.6,.08,1.62,0xb19a76);
   for(const x of [-1.695,-.697])B(x,1.08,2.61,.086,2.16,.19,dark);
   B(-1.194,2.16,2.61,1.09,.08,.19,dark);
   const a=-1.48*door;
   function panel(u,h,v,w,H,d,col){B(-1.67+u*Math.cos(a)-v*Math.sin(a),h,2.625+u*Math.sin(a)+v*Math.cos(a),w,H,d,col,a)}
   panel(.48,1.066,0,.965,2.13,.068,wood);
   for(let i=0;i<3;i++)panel(.48,1.31+i*.286,-.037,.75,.22,.022,0xd3c5a1);
   panel(.84,.981,-.07,.06,.221,.064,metal);panel(.78,1.03,-.103,.18,.036,.046,dark);
   // Unmade bed and threadbare striped blanket.
   B(1.78,.2,1.39,1.05,.38,2.14,dark);B(1.78,.435,1.39,1.03,.146,2.12,paper);
   oval(1.75,.532,2.18,.444,.12,.246,0xd6c9ad);
   for(let i=0;i<18;i++)B(1.71+.061*Math.sin(i),.549+.036*Math.cos(i*1.6),.42+.077*i,1.13,.119,.122,i%5?0x405e6d:0x9ca9a2,.06*Math.sin(i*.62));
   B(1.21,.34,.943,.098,.456,1.28,0x3e5863);
   B(-.29,.013,1.13,2.42,.022,1.53,0x7d3931);
   for(let i=0;i<9;i++)B(-.29,.026, .46+i*.165,2.36,.008,.038,i%2?0x53333a:0xbb8954);
   // Posters, radiator and window.
   B(.42,1.68,-1.905,2.08,1.48,.052,paper);
   for(let j of [-1,1]){
     B(.42+j*.49,1.68,-1.867,.923,1.35,.039,0xd28d7e);
     for(let i=0;i<6;i++)B(.03+j*.49+i*.154,1.158,-1.84,.151,.41+.254*Math.cos(i*2),.016,0x675871);
     for(let i=0;i<7;i++)B(.45+j*(1+i*.054),1.623,-1.776+.027*(i%2),.091,1.81,.062,i%2?0x89604c:0xa97455)
   }
   B(.4,.91,-1.775,2.2,.06,.32,paper);
   for(let i=0;i<19;i++)B(-.4+i*.089,.495,-1.799,.076,.658,.139,metal);
   for(let i=0;i<3;i++){
     B(-2.373,1.68,.12+i*.78,.02,.87,.61,black);
     for(let k=0;k<6;k++)B(-2.357,1.42+.08*k,.12+i*.78,.022,.069,.5-.058*k,[0xc85442,0x3a867b,0xcdaa65][i]);
     B(-2.356,2,.12+i*.78,.021,.047,.43,paper)
   }
   // Cabinet and stacked hi-fi with a moving volume pointer.
   B(-1.247,.43,-.859,1.484,.86,.658,wood);
   for(let i=0;i<3;i++){B(-1.25,.18+i*.259,-.52,1.42,.231,.042,0x7c5039);B(-1.25,.19+i*.259,-.48,.27,.04,.06,metal)}
   for(let k of [-1,1]){
     const x=-1.26+k*.472;
     B(x,1.232,-.73,.362,.753,.506,black);
     for(const [h,r] of [[1.093,.15],[1.427,.074]]){
       oval(x,h,-.477,r,r,.027,0x535360);oval(x,h,-.453,r*.77,r*.77,.024,0x161624);oval(x,h,-.437,r*.34,r*.34,.02,metal)
     }
   }
   for(let i=0;i<3;i++)B(-1.26,.953+.181*i,-.731,.575,.174,.519,i===1?0x504f55:0x343542);
   B(-1.26,1.356,-.465,.478,.104,.016,0x102023);
   for(let i=0;i<21;i++){
     const h=.012+.067*(1-.7*knob)*Math.abs(Math.sin(i*2+t*9));
     B(-1.47+i*.021,1.314+h/2,-.452,.014,h,.011,i>16?0xff8245:0x65efbd)
   }
   for(let i=0;i<6;i++)B(-1.462+i*.061,.977,-.455,.049,.043,.039,metal);
   oval(-1.14,1.172,-.46,.096,.096,.046,black);oval(-1.14,1.172,-.427,.081,.081,.031,metal);
   for(let i=0;i<15;i++)B(-1.14+.112*Math.sin(i*.3-2.1),1.172+.112*Math.cos(i*.3-2.1),-.464,.009,.009,.013,paper);
   for(let i=0;i<6;i++)B(-1.14+.011*i*Math.sin(1.4-knob*3),1.172+.011*i*Math.cos(1.4-knob*3),-.396,.011,.012,.008,black);
   flush();
   // Desk and sliding drawer. Hinged right cupboard opens out toward the chair.
   B(.045,.75,-.774,1.678,.073,.77,wood);
   for(const x of [-.76,.131,.787])B(x,.368,-.786,.046,.733,.714,wood);
   B(.465,.065,-.735,.651,.083,.696,dark);
   B(-.329,.632,-.381+.29*pull,.801,.145,.05,wood);
   B(-.329,.63,-.341+.29*pull,.204,.031,.067,metal);
   B(-.329,.572,-.702+.29*pull,.795,.035,.61,dark);
   const swing=f(20.63,21.45)*1.59;
   B(.761-.305*Math.cos(swing),.39,-.391+.305*Math.sin(swing),.611,.643,.046,wood,-swing);
   B(.76-.533*Math.cos(swing),.535,-.346+.533*Math.sin(swing),.066,.054,.072,metal);
   // Office swivel chair, CRT monitor, lamp, keyboard, tangled clutter.
   const chair=-2.58*f(30.42,31.9);
   B(0,.441,0,.534,.107,.52,black,chair);
   B(-.299*Math.sin(chair),.787,.299*Math.cos(chair),.488,.649,.113,black,chair);
   B(0,.234,0,.093,.433,.093,metal);
   for(let j=0;j<5;j++){
     let a=j*1.257;B(.153*Math.cos(a),.101,.153*Math.sin(a),.341,.048,.067,black,a);oval(.293*Math.cos(a),.05,.293*Math.sin(a),.054,.05,.054,black)
   }
   B(-.35,1.061,-.935,.573,.492,.343,0xb9a98e);B(-.35,1.07,-.751,.497,.381,.04,black);
   B(-.35,1.07,-.726,.454,.336,.015,0x30485a);B(-.35,.809,-.919,.328,.04,.211,metal);
   B(-.421,.808,-.597,.494,.04,.158,paper);
   for(let i=0;i<12;i++)for(let j=0;j<3;j++)B(-.637+i*.039,.832,-.642+j*.045,.034,.013,.038,0xa69b85);
   B(.7,1.178,-1.016,.031,.774,.042,black);B(.598,1.562,-1.016,.24,.039,.037,black);
   loft([[1.411,.495,-1.016,.16,.16],[1.577,.495,-1.016,.064,.064]],0xbd5131);
   oval(.495,1.416,-1.016,.084,.056,.084,0xffe6a3);
   for(let i=0;i<29;i++){
     const x=i%2?1.07+.088*Math.sin(i):-.14-.319*Math.cos(i),z=.478+(i*.817)%1.65;
     if(i%4)B(x,.038+i*.0007,z,.152,.012,.217,i%3?paper:0x688394,i*2.731);
     else oval(x,.092,z,.146,.069,.107,i%3?0x363548:0x695646)
   }
   for(let i=0;i<6;i++){
     const x=i<3?.05+.11*i:-1.47-.115*i,z=i<3?-.976:.21+i*.23,h=i<3?.793:.023;
     loft([[h,x,z,.038,.038],[h+.149,x,z,.038,.038],[h+.16,x,z,.031,.031,metal],[h+.16,x,z,0,0,metal]],i%2?0xac3731:0x568366)
   }
   flush();
   // Hand props are modelled in forward / height / right coordinates.
   const at=([u,h,r],angle=0)=>transform(([a,b,c])=>[r+c,h+b*Math.cos(angle)+a*Math.sin(angle),-u-a*Math.cos(angle)+b*Math.sin(angle)]);
   at(beer,drink*1.39);bottleMesh();
   if(t<13.12)oval(0,.206,0,.025,.01,.025,0xd6c077);
   else B(.21+.125*f(13.12,13.64),.8+.44*(1-f(13.12,13.64)),-.478,.04,.012,.038,0xd6c077);
   B(packet[2],packet[1],-packet[0],.139,.04,.102,0xb6b799);
   B(packet[2],packet[1]+.022,-packet[0]+.043,.142,.006,.009,0xda6657);
   at(packet);for(let i=0;i<8;i++)oval(.017*Math.sin(i*4),.024,-.045+i*.013,.023,.014,.017,i%2?0x556130:0x77873d);
   at(pipe);
   loft([[-.1,0],[-.1,.108],[-.072,.106],[.009,.095],[.068,.048],[.069,.037],[.256,.037],[.26,.046],[.28,.046],[.28,.03],[.251,.03]].map(([h,r])=>[h,0,0,r,r]),0x21834f,16);
   for(const h of [-.076,.079,.252])loft([[h,0,0,h<0?.111:.041,h<0?.111:.041],[h+.013,0,0,h<0?.111:.041,h<0?.111:.041]],0x93d786);
   loft([[.003,0,-.058,.019,.018],[.131,0,-.132,.019,.018],[.161,0,-.144,.041,.039],[.186,0,-.144,.044,.041]],metal);
   oval(0,.185,-.144,.038,.009,.037,t>24.36&&t<27.9?0xff6821:dark);
   if(light>.02){
     const [a,h,r]=q.hands[-1];B(r+.042,h,-a,.033,.096,.029,0xc53624);B(r+.042,h+.055,-a,.033,.025,.031,metal);
     if(t>24.11&&t<24.88){oval(.035,.22,-.147,.017,.041+.011*Math.sin(t*55),.016,0xff7c14);oval(.043,.207,-.15,.011,.022,.01,0xffec94)}
   }
   flush();
   if(t>=30){
     mother.pose.speech=speech;mother.pose.turn=.08*Math.sin(t*3);
     transform(([a,h,r])=>[momX+.51*a+.86*r,h,momZ-.86*a+.51*r]);
     mother.build(loft,oval,(.44+.24*speech+.27*Math.sin(t*4.4))*f(30.46,31.24)*(1-f(55.6,56.7)),t);
     flush()
   }
 }
 return {pose,build}
})();
