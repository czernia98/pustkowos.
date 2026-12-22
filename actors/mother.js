// Matka, ~50. Public: mother.place(x,z,dir), hide(), preview(), pose, build(loft,oval).
// Uses the hero's mesh primitives, map units and townTime. No autonomous spawning.
const mother=(()=>{
 const pose={visible:false,x:0,z:0,dir:0,turn:0,speech:0};
 function place(x,z,dir){
   Object.assign(pose,{visible:true,x,z,dir,turn:0,speech:0})
 }
 let previousCamera;
 function hide(){
   pose.visible=false;
   if(previousCamera){hero.third=previousCamera.third;pitch=previousCamera.pitch;yaw=previousCamera.yaw;previousCamera=null}
 }
 function preview(){
   if(bike.mounted||drone.view||fly)return false;
   for(const a of [0,.45,-.45,.95,-.95,Math.PI]){
     const dir=yaw+a,s=Math.sin(dir),c=Math.cos(dir);
     const clear=d=>inside(x+s*d/scale,z-c*d/scale)&&!solid.hit(x+s*d/scale,z-c*d/scale,1,1.72)&&!trafficSolid(x+s*d/scale,z-c*d/scale);
     if(![.5,1,1.5,2,2.55].every(clear))continue;
     const px=x+s*2.55/scale,pz=z-c*2.55/scale;
     if(Math.hypot(px-bike.x,pz-bike.z)*scale<1.35)continue;
     place(px,pz,dir+Math.PI);
     previousCamera??={third:hero.third,pitch,yaw};
     yaw=dir;pitch=-.31;hero.third=false;return true
   }
   return false
 }
 function build(loft,oval,gesture=0,t=townTime){
   const breath=.007*Math.sin(t*2.17),sway=.009*Math.sin(t*1.35);
   const robe=0x8b4168,shadow=0x662e51,trim=0xd38b9e,edge=0xf3c2b9;
   const skin=0xd79c7c,hair=0x2a2025,lock=0x402c30,silver=0x897776;
   // Soft slippers and a calf-length wrapped hem.
   for(const j of [-1,1]){
     const f=j*.035,r=j*.105;
     loft([[0,f+.045,r,0,0],[.005,f+.045,r,.142,.069],[.034,f+.045,r,.146,.071,0x43333c],
       [.076,f+.046,r,.129,.067],[.106,f+.054,r,.104,.062],[.114,f+.046,r,0,0]],shadow,14);
     oval(f+.044,.098,r,.029,.026,.067,trim);
     loft([[.056,f,r,.054,.047],[.16,f,r,.045,.042],[.35,f+.017,r,.068,.061],[.49,f+.035,r,.07,.07]],0xc38d73)
   }
   loft([[.315,.026,0,0,0],[.316,.026,0,.191,.263],[.345,.026,0,.193,.265,trim],
     [.49,.023,0,.183,.245],[.73,0,0,.168,.229],[.86,0,0,.168,.218],
     [.974,.003,0,.132,.179,shadow],[1.04,.008,0,.157,.195],
     [1.168+breath,.019,0,.174,.205],[1.279+breath,.01,0,.139,.215],
     [1.334+breath,.004,0,.105,.17],[1.365+breath,0,0,.081,.09],[1.37,0,0,0,0]],robe,20,.034);
   loft([[.323,.204,.068,.014,.014],[.55,.19,.06,.014,.014],[.81,.16,.054,.012,.014],[.977,.137,.04,.011,.014]],trim,8);
   loft([[.932,.006,0,.157,.203],[.944,.006,0,.164,.208,trim],[1.016,.005,0,.163,.204],[1.026,.005,0,.159,.199,trim]],shadow,20);
   oval(.171,.977,.054,.044,.043,.058,trim);
   for(const j of [-1,1]){
     loft([[.685+j*.047,.176,.064+j*.07,.015,.022],[.81,.18,.057+j*.04,.015,.024],[.963,.19,.05+j*.013,.019,.027]],j>0?trim:shadow,8);
     // Patch pockets and folded shawl collar.
     loft([[.661,.109,j*.151,.017,.056],[.682,.12,j*.151,.027,.067],
       [.816,.118,j*.154,.023,.067],[.841,.117,j*.154,.026,.068,trim]],shadow,10);
     loft([[1.012,.154,j*.006,.019,.022],[1.15,.188,j*.053,.023,.033],[1.25,.148,j*.098,.029,.039],
       [1.327,.09,j*.117,.04,.039],[1.371,.016,j*.098,.062,.032],[1.376,-.01,j*.076,0,0]],trim,10);
     if(gesture>0){
       const g=gesture*(j>0?1:.72);
       const e=[.13+.14*g,1+.12*g,j*(.27+.12*g)],p=[.12+.31*g,.78+.79*g,j*(.27+.17*g)];
       for(let i=0;i<11;i++){
         const a=i<6?[0,1.26,.205*j]:e,b=i<6?e:p;
         oval(...a.map((v,k)=>v+(b[k]-v)*(i%6)/6),.092,.096,.088,i>=9?trim:robe)
       }
       oval(p[0]+.04,p[1],p[2],.04,.066,.048,skin);
       for(let finger=0;finger<4;finger++){
         oval(p[0]+.051,p[1]+.065,p[2]+j*(finger-1.5)*.023,.014,.047-.005*Math.abs(finger-1),.012,skin)
       }
       oval(p[0]+.065,p[1]+.012,p[2]-.042*j,.017,.036,.018,skin);
       continue
     }
     const hand=.105+j*.018+sway;
     loft([[.813,hand,j*.263,.079,.076],[.885,hand-.022,j*.269,.082,.08,trim],
       [1.03,.005,j*.272,.094,.084],[1.105,-.008,j*.259,.089,.082],
       [1.261+breath,0,j*.212,.096,.082],[1.326+breath,0,j*.18,.067,.067],[1.34+breath,0,j*.168,0,0]],robe,12,.045);
     oval(hand,.766,j*.263,.044,.088,.035,skin);
     oval(hand+.034,.79,j*.244,.021,.045,.019,skin)
   }
   loft([[1.148,.184,0,0,0],[1.25,.145,0,.018,.077],[1.31,.10,0,.02,.095],[1.35,.04,0,.02,.07]],edge);
   oval(.009,1.374,0,.069,.104,.067,skin);
   // Head pivots independently of the shoulders for dialogue.
   const turn=pose.turn+.045*Math.sin(.84*t),s=Math.sin(turn),c=Math.cos(turn);
   const h=1.515+breath+.003*Math.sin(t*1.6);
   const point=(f,y,r)=>[.044+c*f-s*r,h+y,s*f+c*r];
   const detail=(f,y,r,...dims)=>oval(...point(f,y,r),...dims);
   function strand(rows,col,n=10){
     loft(rows.map(([y,f,r,d,w])=>{const [a,b,z]=point(f,y,r);return [b,a,z,d,w]}),col,n)
   }
   strand([[-.138,.046,0,0,0],[-.118,.038,0,.062,.065],[-.068,.009,0,.104,.098],
     [.006,0,0,.122,.114],[.084,-.006,0,.116,.111],[.13,-.014,0,.079,.078],[.15,-.021,0,0,0]],skin,18);
   strand([[-.516,-.145,0,0,0],[-.443,-.16,0,.062,.133],[-.28,-.146,0,.077,.175],
     [-.118,-.098,0,.081,.158],[.025,-.054,0,.111,.145],[.113,-.025,0,.122,.127],
     [.161,-.016,0,.092,.093],[.183,-.021,0,0,0]],hair,16);
   const blink=1-.93*Math.max(0,1-Math.abs(t%4.3-2.1)/.095);
   detail(.116,-.032,0,.026,.036,.018,0xc3896c);
   detail(.112,-.081,0,.009,.006+.012*pose.speech,.033,0x803e47);
   detail(.11,-.091-.009*pose.speech,0,.008,.005,.026,0xbc706b);
   for(const j of [-1,1]){
     detail(.113,.001,j*.043,.008,.009*blink,.023,0xf2e5d6);
     detail(.12,.001,j*.043,.006,.009*blink,.009,0x372523);
     if(gesture){
       for(let k=0;k<5;k++)detail(.113,.019+.0035*k,j*(.022+.011*k),.009,.006,.009,lock)
     }else detail(.111,.025,j*.045,.008,.006,.031,lock);
     detail(.109,-.017,j*.046,.005,.003,.022,0xb87862);
     detail(.091,-.051,j*.07,.007,.012,.017,0xd18c73);
     detail(.014,-.041,j*.112,.026,.044,.018,skin);
     detail(.019,-.082,j*.118,.012,.016,.011,0xe6b55f);
     strand([[-.44+j*.038,.119,j*.168,0,0],[-.356,.126,j*.167,.047,.04],
       [-.26,.084,j*.166,.067,.055],[-.16,.031,j*.133,.071,.047],
       [-.033,.026,j*.117,.056,.034],[.073,.063,j*.099,.057,.042],
       [.125,.073,j*.069,.042,.053],[.16,.039,.017,.039,.058],[.17,.022,0,0,0]],j>0?hair:lock);
     strand([[-.27,.138,j*.158,0,0],[-.179,.092,j*.136,.008,.006],
       [-.048,.078,j*.117,.006,.005],[.065,.118,j*.094,.005,.005],[.123,.114,j*.057,0,0]],silver,6);
     for(let k=0;k<2;k++){
       const r=j*(.05+k*.062);
       strand([[-.55+k*.045,-.145,r,0,0],[-.415,-.194,r,.038,.049],
         [-.248,-.191,r,.035,.057],[-.106,-.151,r*.91,.041,.046],[.06,-.123,r*.76,.033,.036],[.145,-.057,r*.55,0,0]],k?hair:lock)
     }
   }
 }
 return {pose,place,hide,preview,build}
})();
