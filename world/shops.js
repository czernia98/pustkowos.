// Both street fronts face local -Z. Positive screen X points north.
const signs=document.createElement('canvas');
signs.width=1024;signs.height=1024;
function shops(x,z,a,W,D,H,B,market){
 const S=(u,y,v,w,h,d,c,t=0,k=0)=>B(-u,y,-D/2-v,w,h,d,c,t,k);
 const ivory='eee9db',steel='41494b',glass='47606b',green='159347';
 function sign(row,txt,u,y,v,w,h,bg,fg){
   let ctx=signs.getContext('2d');
   ctx.fillStyle='#'+bg;ctx.fillRect(0,row*64,1024,64);
   ctx.font='900 51px Segoe UI';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.fillStyle='#'+fg;ctx.save();ctx.translate(512,row*64+30);
   ctx.scale(Math.min(980/ctx.measureText(txt).width,16*h/w),1);ctx.fillText(txt,0,0);ctx.restore();
   S(u,y,v,w,h,.08,bg,20+row)
 }
 function pane(u,y,v,w,h,n=2){
   S(u,y,v,w+.14,h+.14,.12,ivory);
   S(u,y,v+.075,w,h,.045,glass,4);
   for(let j=1;j<n;j++)S(u-w/2+w*j/n,y,v+.11,.055,h,.06,ivory);
   S(u,y-h/2-.08,v+.08,w+.24,.065,.28,steel)
 }
 function stairs(u,w){
   for(let k=0;k<4;k++)S(u,.095*(4-k),.98+k*.32,w,.19*(4-k),1.2,'a39e94');
   for(let side of [-1,1])for(let k=0;k<5;k++){
     let p=u+side*(w/2-.09);
     S(p,1.12-.14*k,.68+k*.43,.05,1.06,.05,steel);
     S(p,1.65-.14*k,.68+k*.43,.065,.064,.47,'976649')
   }
   if(market||u!==-11.8){
     pane(u,1.93,.27,w-.48,2.25);S(u,1.15,.42,w-.43,.59,.08,'a6aaa1')
   }
   const roof=market?3.35:3.85;
   S(u,roof,.96,w+.66,.12,2.12,steel);
   for(let j of [-1,1])S(u+j*(w/2-.08),(roof+.7)/2,market?1.52:.92,.07,roof-.7,.07,steel)
 }
 function locker(u,w,v,color,one){
   S(u,1.15,v,w,2.26,.91,color);
   let count=Math.floor(w/.5);
   for(let i=0;i<count;i++){
     let p=u-w/2+(i+.5)*w/count;
     for(let k=0;k<6;k++)S(p,.27+k*.343,v+.467,w/count-.023,.322,.036,one?'147052':'e8e7de');
   }
   S(u,2.3,v,w+.22,.15,1.12,steel);S(u,1.44,v+.51,.45,.52,.06,'202932');
   S(u,1.49,v+.55,.29,.23,.025,'6591a0');
   sign(one?2:1,one?'one box':'InPost',u-w*.25,1.52,v+.56,w*.37,.42,one?'147052':'fff9df',one?'ffffff':'292e33');
   area(x+(-u*Math.cos(a*rad)+(D/2+v)*Math.sin(a*rad))/scale,z+(-u*Math.sin(a*rad)-(D/2+v)*Math.cos(a*rad))/scale,w/scale,1/scale,a,2.35)
 }
 if(market){
   S(-4.9,3,-D/2,W-9.8,6,D,'c4c4bd',6);S(10.06,2.48,-D/2,9.78,4.96,D,'d3cec2',6);
   S(-4.9,6.03,-D/2,W-9.53,.18,D+.26,steel);S(10,5,-D/2,10,.16,D+.18,steel);
   S(0,.44,.03,W,.88,.18,'666968');S(0,2.85,.075,W,1.38,.14,'d47a52',6);
   for(let p of [-14.7,5.05,14.8])S(p,p>10?2.45:3,.16,.47,p>10?4.9:6,.46,'b8b8b3');
   pane(-4.9,4.29,.17,18.86,1.46,10);pane(11,2.96,.21,6.98,1.33,5);
   for(let i=0;i<5;i++)sign(8+i,['PIECZYWO','NABIAŁ','OWOCE','WARZYWA','DELIKATESY'][i],-12.47+3.78*i,4.3,.32,3.69,1.32,i%2?'736472':'626071','eee5d9');
   stairs(-10,3.6);
   for(let i=0;i<24;i++){
     let h=.76-i*.03;S(-8+i*.25,h/2,1.03,.256,h,1.58,'a8a195');
     S(-8+i*.25,h+.88,1.81,.26,.055,.06,'965f3d');
     if(i%4===0)S(-8+i*.25,h+.44,1.81,.05,.88,.05,steel)
   }
   sign(0,'JUBILATKA',-10.1,6.56,.04,8.5,1.03,'514344','ff865f');
   sign(3,'OFERTA DNIA',-.7,2.19,.25,3,.99,'ffdb85','913c30');
   S(6.4,3.45,.42,2.2,1.12,.8,'8b929b');
   for(let p of [5.92,6.9])S(p,3.45,.84,.83,.83,.1,'273345',0,1);
   locker(-19.3,7.6,.65,'838681',false);locker(11.9,4.85,1.28,'154d40',true);
   return
 }
 const half=W/2;
 // Street furniture and two willows along the grassy strip by the shops.
 for(let u of [-6.65,13.95]){
   S(u,4.4,5.6,.46,8.8,.47,'73563e',9);
   for(let i=0;i<13;i++){
     let t=i*2.4,r=1.45+.89*Math.sin(i*4.8),p=u+r*Math.cos(t),v=5.6+r*Math.sin(t);
     S(p,9.3+Math.sin(i),v,3.8,4,3.7,i%2?'688237':'879442',5,1);
     S(p,7.44+Math.sin(i),v,.84,4.7,.84,'75943d',5,1)
   }
 }
 for(let u of [-13.7,3.6])for(let i=0;i<5;i++){
   let p=u+i*.55;
   S(p,.61,4.15,.42,.045,.045,steel);
   for(let j of [-1,1])S(p+j*.19,.31,4.15,.044,.62,.045,steel)
 }
 S(0,3.8,6.45,.14,7.6,.14,steel);S(0,7.6,6.9,.26,.18,1.12,steel);
 S(0,(H+3.92)/2,-D/2-.78,W,H-3.92,D-1.56,'e5e4ce',6);
 S((half-7)/2,1.96,-D/2,half+7,3.92,D,'e5e4ce',6);
 S((half-7)/2,1.96,-.78,half+7,3.92,1.57,'a1b679',6);
 S((-half-7)/2,1.96,-(D+10)/2,half-7,3.92,D-10,'e5e4ce',6);
 buildStore(S,sign);
 S(0,H,-D/2,W+.23,.2,D+.26,steel);
 S(0,H-.34,-.78,W,.62,1.57,ivory);
 for(let i=0;i<8;i++){
   let step=W/8,p=(i-3.5)*step,loggia=[0,3,4,7].includes(i);
   if(!loggia)S(p,(H+3.9)/2,-.78,step,H-3.9,1.56,'e9e9d4',6);
   for(let l=0;l<4;l++){
     let floor=3.92+l*2.88;
     if(loggia){
       S(p,floor+1.42,-1.55,step,2.85,.13,i==3||i==4?'dec268':'acc18c',6);
       S(p,floor,-.75,step,.2,1.6,ivory);
       S(p-step/2+.1,floor+1.42,-.75,.2,2.86,1.6,ivory);
       pane(p,floor+1.21,-1.42,2.68,2.19,3);
       S(p,floor+1,-.05,step,.055,.06,steel);
       for(let k=-8;k<=8;k++)S(p+k*.222,floor+.51,-.05,.029,.99,.032,steel);
       if((i+l)%3===0){S(p,floor+.88,.06,1.2,.22,.26,'945339');for(let k=-2;k<=2;k++)S(p+k*.22,floor+1.06,.09,.34,.31,.32,'548037',5,1)}
     }else{
       pane(p,floor+1.51,.03,i%3?2.32:1.46,1.46,2);
       if(i==1||i==5){pane(p+.8,floor+1.18,.16,.8,2.11,1);S(p+.8,floor+.84,.37,.98,.05,.06,steel);for(let k=-3;k<=3;k++)S(p+.8+k*.14,floor+.48,.37,.026,.75,.03,steel)}
     }
   }
 }
 S(half-.11,H/2,-.77,.22,H,1.55,ivory);
 for(let i=4;i<12;i++)pane((i-5.5)*W/12,1.98,.06,W/12-.23,1.91,1);
 for(let u of [-14.45,-8.93])pane(u,1.98,.06,3.09,1.84,2);
 for(let p of [-11.8,-4.55,.18,9.78])stairs(p,1.92);
 sign(4,'żabka  café',-11.52,3.34,.42,9.34,.66,'11953f','ffffff');
 sign(5,'SALON KOSMETYCZNY      cool nails',.71,3.34,.42,13.43,.66,'25313b','f7f4e8');
 sign(6,'Salon fryzjerski  Bożena',13.37,2.01,.26,4.1,.65,'cac8b9','373536');
 for(let p of [-14.7,-8.6])sign(7,'żabka',p,2,.22,1.9,1.47,'76bd39','ffffff');
 for(let p of [-8.14,8.14]){
   S(p,H/2,-D,3.4,H,.15,'a5b886',6);
   S(p,1.19,-D-.2,1.67,2.38,.24,'334e45');S(p,1.51,-D-.35,1.34,1.44,.08,glass,4);
   S(p,2.63,-D-.76,2.62,.16,1.62,steel);
   for(let l=1;l<5;l++)S(p,l*2.88+1.12,-D-.14,1.62,1.24,.12,glass,4)
 }
 for(let p of [-14,-11,-5,-2,2,5,11,14])for(let l=0;l<5;l++){
   S(p,l*2.88+2,-D-.09,1.85,1.56,.16,ivory);S(p,l*2.88+2,-D-.19,1.68,1.4,.06,glass,4);S(p,l*2.88+2,-D-.24,.08,1.42,.05,ivory)
 }
}
