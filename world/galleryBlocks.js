// B400 and B410: a single two-storey gallery house. Local +v faces the courtyard.
// Average long axis of the two surveyed rectangles, with opposite front normals.
const galleryBlocks=(()=>{
 const length=55.76,depth=7.20,end=length/2,front=depth/2,wall=front-1.91;
 const pitch=3.08,roof=7.38,opening=1.81,tread=.34;
 const axis=Math.atan2(49.1,26.5);
 const blocks=[
   {id:'B400',e:-310.25,s:451.95,a:axis-Math.PI,level:2.44,steps:3},
   {id:'B410',e:-335.80,s:465.85,a:axis,level:2.48,steps:4}
 ];
 for(const b of blocks){
   const c=Math.cos(b.a),s=Math.sin(b.a);
   b.point=(u,v)=>localMap(b.e+c*u-s*v,b.s+s*u+c*v);
   b.local=(e,z)=>[(e-b.e)*c+(z-b.s)*s,(z-b.s)*c-(e-b.e)*s]
 }
 function match(e,s){return blocks.find(b=>Math.hypot(b.e-e,b.s-s)<.15)}
 function ground(X,Z,base){
   const e=(X-440)*scale,z=(Z-222)*scale;
   if(e< -357||e> -288||z<420||z>498)return base;
   for(const b of blocks){
     const [u,v]=b.local(e,z);
     if(Math.abs(u)>end||v<wall)continue;
     if(v<=front)return b.level;
     if(Math.abs(u)<=opening&&v<=front+b.steps*tread)
       return Math.max(base,b.level-.155*Math.ceil((v-front)/tread))
   }
   return base
 }
 function build(b){
   const angle=b.a/rad,B=frame(...b.point(0,0),angle);
   const plaster='dfc884',cream='efe0b3',stone='a69e87',cap='71544a',metal='444949',white='eeeae0';
   const bay=(length-.50)/10;
   const paints=[['739ca6','197450','7b4973'],['86a8b2','1b7959','78536f'],
     ['dfc688','cc692e','c3ac79'],['e4d7ba','e38839','cab786'],
     ['eae6d7','237956','d8c693'],['efe9d9','22815f','d8c693'],
     ['cebf99','dd8039','bfae84'],['c6d0b1','cf7134','c3af7d'],
     ['b7ccb8','619455','b9b683'],['c7d8b8','539055','c5b687']];
   const solidBox=(u,v,w,d,h)=>area(...b.point(u,v),w/scale,d/scale,angle,h);
   const old=fixedLevel;fixedLevel=b.level;
   // Recess both galleries inside the footprint, with continuous blank end walls.
   B(0,roof/2,(wall-front)/2,length-.32,roof,front+wall,plaster,6);
   solidBox(0,(wall-front)/2,length,front+wall,roof+.9);
   B(0,-1.03,0,length+.025,2.02,depth+.025,stone,6);
   for(const side of [-1,1]){
     B(side*(end-.12),roof/2,0,.24,roof,depth,plaster,6);
     solidBox(side*(end-.12),0,.24,depth,roof+.9);
     B(side*(end+.012),.12,0,.04,.27,depth,'c7bfa6',6);
     for(const v of [-front+.05,front-.05])B(side*(end-.11),3.12,v,.25,6.23,.12,'d9c38b',6)
   }
   B(0,-.074,0,length+.06,.148,depth+.12,'b8b199',6);
   for(let i=1;i<=b.steps;i++){
     const v=front+(i-.5)*tread;
     B(0,-.155*i-.55,v,opening*2,1.10,tread+.008,'aaa48f',6);
     B(0,-.155*i-.021,v+.16,opening*2+.02,.044,.047,'e0d9c4')
   }
   for(const side of [-1,1]){
     B(side*(opening+.09),-.51,front+b.steps*tread*.5,.18,1.08,b.steps*tread,'b5ad94',6);
     solidBox(side*(opening+.09),front+b.steps*tread*.5,.18,b.steps*tread,1.9)
   }
   // Overhanging deck, apron beam, inset shadow line and sheet-metal coping.
   B(0,pitch-.135,front-.89,length-.39,.27,2.09,'bbb499',6);
   B(0,pitch-.285,front+.015,length-.46,.22,.21,'bea970',6);
   B(0,pitch-.37,front+.13,length-.46,.052,.04,'8a7b59');
   B(0,6.57,front-.91,length-.42,1.62,2.01,plaster,6);
   B(0,5.743,front-.87,length-.5,.054,1.91,'cdbb90',6);
   B(0,roof+.04,0,length+.36,.13,depth+.38,metal);
   B(0,roof+.127,0,length+.13,.066,depth+.14,'6b6861');
   for(const side of [-1,1]){
     B(0,roof-.045,side*(front+.17),length+.42,.15,.13,'474442');
     for(const u of [-end+1.12,end-1.12]){
       const outlet=elevation(...b.point(u,side*(front+.18)))-b.level+.14;
       B(u,(outlet+7.28)/2,side*(front+.18),.102,7.28-outlet,.105,'69574a');
       B(u,outlet,side*(front+.26),.112,.105,.27,'51483d');
       for(let i=0;i<5;i++)B(u,.42+i*1.54,side*(front+.18),.135,.045,.14,metal)
     }
   }
   for(let i=0;i<5;i++){
     const u=(i-2)*bay*2;
     B(u,roof+.26,-.64,1.61,.26,1.06,metal);
     B(u,roof+.68,-.64,1.31,.84,.72,'b47356',6);
     for(let j=0;j<4;j++)B(u,roof+.39+j*.18,-.64,1.33,.019,.74,'d4b28b');
     B(u,roof+1.13,-.64,1.51,.12,.87,'79736b');
     for(const side of [-1,1]){
       B(u+side*.35,roof+.934,-.64, .29,.14,.746,'382f2a');
       B(u+side*.35,roof+1.23,-.64,.26,.17,.27,metal);
       B(u+side*.35,roof+1.34,-.64,.33,.06,.33,'80766a')
     }
   }
   function windowUnit(u,h,v,side,w,H,n,trim){
     mapEditor.group('window',()=>{
       B(u,h,v+side*.049,w+.17,H+.17,.115,trim);
       B(u,h,v+side*.112,w,H,.032,'476170',4);
       for(let j=1;j<n;j++)B(u+w*(j/n-.5),h,v+side*.142,.064,H+.02,.044,trim);
       B(u,h-H*.554,v+side*.126,w+.29,.064,.276,'83796a');
       B(u,h+H*.5+.068,v+side*.107,w+.19,.04,.125,cream)
     })
   }
   function door(u,y,i){
     const paint=['543b30','633e30','394844','423637','654737'][i%5];
     mapEditor.group('door',()=>{
       B(u,y+1.106,wall+.067,1.105,2.212,.118,'382e29');
       B(u,y+1.061,wall+.135,.953,2.122,.048,paint);
       B(u,y+1.61,wall+.165,.69,.685,.025,'293f46',4);
       B(u,y+1.62,wall+.186,.033,.69,.024,paint);
       for(let j=0;j<2;j++)B(u,y+.39+j*.53,wall+.164,.736,.448,.025,'49332b');
       B(u+.37,y+1.04,wall+.19,.053,.212,.04,'af9260');
       B(u+.306,y+1.075,wall+.226,.166,.03,.046,'dbc28c');
       B(u,y+.025,wall+.177,1.12,.05,.38,'938978');
       B(u,y+.014,wall+.625,.806,.028,.423,i%2?'635440':'404c43');
       B(u+.66,y+1.39,wall+.074,.098,.139,.073,'e5dac4');
       B(u+.66,y+1.405,wall+.115,.048,.045,.017,'544737');
       B(u,y+2.403,wall+.128,.36,.19,.236,metal);
       B(u,y+2.388,wall+.215,.294,.13,.134,'f8ebbf',93)
     })
   }
   function flowers(u,h,v,i){
     B(u,h+.11,v,.84,.22,.239,i%2?'914c36':'584338');
     B(u,h+.214,v,.89,.049,.274,'a66c4b');
     for(let j=-1;j<=1;j++){
       B(u+j*.254,h+.29,v,.36,.25,.296,'3f6b36',5,1);
       B(u+j*.254+.027,h+.414+(j===0?.045:0),v,.136,.125,.146,['db543f','f5dd91','d55c87'][(i+j+3)%3],0,1)
     }
   }


   for(let i=0;i<10;i++){
     const u=(i-4.5)*bay,colors=paints[i],hand=i%2?1:-1;
     const trim=i%3===0?'644736':white;
     for(let l=0;l<2;l++){
       const y=l*pitch,H=l?2.686:pitch-.27;
       B(u,y+H/2,wall+.017,bay+.004,H,.038,colors[l],99);
       door(u+hand*1.25,y,i);
       windowUnit(u-hand*.83,y+1.462,wall+.037,1,1.386,1.576,2,trim);
       // The rear has windows on both floors, with no landings or entrances.
       windowUnit(u-hand*.94,y+1.48,-front,-1,1.84,1.54,3,white);
       windowUnit(u+hand*1.19,y+1.62,-front,-1,.88,1.24,2,white);
       const gap=!l&&(i===4||i===5)?opening:0;
       const center=u+Math.sign(u)*gap/2,width=bay-gap;
       B(center,y+.50,front+.015,width,.746,.164,l?'cfb67b':colors[2],6);
       B(center,y+.914,front+.016,width+.019,.086,.254,cap);
       for(const j of [-1,1])B(center+j*(width*.5-.118),y+.08,front,.14,.16,.133,stone);
       if(!l)solidBox(center,front,width,.21,1.95);
       if((i+2*l)%3===1)flowers(u+hand*.42,y+.957,front,i);
       if(l&&i%3===0){
         // A folding chair tucked against the wall, clear of the doorway.
         const k=u-hand*2.08;
         B(k,y+.463,wall+.485,.47,.06,.423,'876044');
         B(k,y+.774,wall+.289,.47,.37,.056,'9a7151');
         for(const j of [-1,1]){
           B(k+j*.20,y+.48,wall+.296,.036,.96,.04,metal);
           B(k+j*.20,y+.23,wall+.642,.036,.46,.04,metal)
         }
       }
     }
     B(u,6.69,front+.111,.335,.411,.052,'ede4cb');
     for(let j=0;j<5;j++)B(u,6.574+j*.056,front+.14,.251,.022,.023,'797968');
     if(i===2||i===3||i===6){
       for(let j=0;j<3;j++)B(u,5.47-j*.122,front-.24,bay,.013,.013,'504640')
     }
   }
   for(let i=1;i<10;i++){
     const u=(i-5)*bay;
     for(let l=0;l<2;l++){
       if(!l&&i===5)continue;
       const y=l*pitch,h=l?2.69:2.86;
       B(u,y+h/2,front-.081,.16,h,.224,paints[i][l],6);
       B(u,y+.66,front-.08,.175,1.32,.232,i%2?'825946':'715040',6);
       B(u,y+h-.068,front-.08,.236,.135,.274,cream);
       if(!l)solidBox(u,front-.081,.18,.24,roof)
     }
   }
   fixedLevel=old
 }
 // Leave both the entrance and the drawn paths clear. Each planting is editable.
 function plant(pixels){
   for(const b of blocks){
     const rows=[[-23.1,1.05],[-21.9,1.26],[-17,2.77],[-13.8,1.63],[-10,3.54],[-5.7,1.39],
       [4.1,1.68],[6.3,2.34],[12.4,1.13],[15.2,3.17],[21.4,1.86],[22.8,1.24]];
     for(const [u,h] of rows){
       const v=front+1.12+.19*Math.cos(u*2);
       const [x,z]=b.point(u,v);
       if([0,.31,.62].some(d=>{
         const [a,c]=b.point(u,v+d);
         return pixels[4*(4096*Math.floor((c+700)*atlasScale)+Math.floor((a+1200)*atlasScale))+3]
       }))continue;
       const B=frame(x,z,b.a/rad);
       mapEditor.group('tree',()=>{
         B(0,h*.36,0,.108,h*.78,.108,'594737',9);
         for(let j=0;j<5;j++){
           const width=(.77+.28*h)*(1-j*.158);
           B(.054*Math.cos(u+j),h*(.27+.142*j),.045*Math.sin(j+u),width,h*.39,width*.93,
             ['254731','315638','376440','416a38','567c41'][j],5,1)
         }
       })
     }
   }
 }
 // Choose a clear viewpoint facing the front, even after scenery edits.
 function view(id){
   const b=blocks.find(b=>b.id===id);
   for(const v of [13,16,18,10])for(const u of [-31,-21,12,0,-6,6]){
     const [x,z]=b.point(u,v);
     if(!inside(x,z)||solid.some(t=>t(x,z,1.2,1.72)))continue;
     const [a,d]=b.point(u< -25?-17:0,front);
     return [[x,z],Math.atan2(a-x,z-d),.17]
   }
   return [b.point(0,10),b.a,.17]
 }
 return {match,build,ground,view,plant}
})();
