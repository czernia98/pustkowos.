// B393 Poczta Polska: facade frames, panes, lettering plaque and door.
function postOffice393(){
 const angle=postAngle/rad,B=frame(...postPoint(0,0),angle);
 const white='eeeede',grey='9296a2',dark='303943',trim='e4e3d6';
 fixedLevel=elevation(...postPoint(0,14.1));
 B(0,.02,0,13.8,2.24,28.24,'504643',6);
 B(0,7.16,0,13.74,12.08,28.2,white,6);
 area(...postPoint(0,0),13.8/scale,28.2/scale,angle,13.2);

 // The roof profile slopes along the rotated frame's depth.
 const R=frame(...postPoint(0,0),angle-90);
 for(const side of [-1,1]){
   R(0,14.11,side*3.65,29.24,.2,7.3,'414954',side>0?67:68);
   for(const end of [-1,1])R(end*14,13.33,side*3.435,.22,1.56,6.87,grey,side>0?69:70);
   B(side*7.28,13.03,0,.16,.17,29.25,dark);
   for(const end of [-1,1])B(side*6.92,6.56,end*14.1,.11,13.2,.12,dark)
 }
 B(0,15.15,0,.26,.18,29.35,dark);
 for(const z of [-8,5,11]){
   B(2.6,14.74,z,1.05,1.35,.67,'b4b1a6',6);
   B(2.6,15.45,z,1.19,.12,.8,dark);
   for(const x of [2.28,2.6,2.92])B(x,15.22,z+.34,.2,.17,.03,dark)
 }

 // Each facade frame has its positive depth pointing outdoors.
 function pane(F,x,y,barred=false,door=false){
   const h=door?2.36:1.55,w=door?1.03:1.53;
   mapEditor.group('window',()=>{
     F(x,y,.06,w,h,.14,trim);
     F(x,y,.138,w-.15,h-.15,.035,'405365',4);
     F(x,y,.17,.072,h,.05,trim);
     F(x,y-h/2,.13,w+.14,.065,.31,'737779');
     if(barred){
       for(let i=-3;i<=3;i++)F(x+i*.19,y,.21,.025,h,.03,dark);
       for(const dy of [-.38,.38])F(x,y+dy,.22,w,.028,.03,dark)
     }
   })
 }
 for(const side of [-1,1]){
   const F=frame(...postPoint(0,side*14.1),angle+(side<0?180:0));
   F(0,12.36,.018,13.73,1.68,.04,grey,6);
   pane(F,0,13.36);
   F(3.35,8.52,.02,1.52,4.7,.05,grey,6);
   for(let floor=0;floor<4;floor++){
     const y=3+floor*3;
     if(floor)F(-1.68,y,.02,3.36,1.54,.05,grey,6);
     for(const x of [-3.35,0,3.35])if(floor||x||side<0)pane(F,x,y,!floor&&side>0)
   }

   const S=frame(...postPoint(side*6.87,0),angle-side*90);
   for(const x of [-8,-4.7,0,4.7,8]){
     for(let i=0;i<4;i++)pane(S,x,3+i*3);
     S(x,.6,.05,1.06,.59,.12,'252e33')
   }
   for(const end of [-1,1]){
     const x=end*12.32;
     pane(S,x,3);
     for(const dx of [-1.56,1.56]){
       S(x+dx,6.2,1.5,.25,13.9,.26,white,6);
       area(...postPoint(side*8.37,-side*(x+dx)),.26/scale,.25/scale,angle,13.15)
     }
     for(let i=1;i<=3;i++){
       const y=1.36+i*3;
       pane(S,x-.75,y+1.23,false,true);pane(S,x+.62,y+1.64);
       S(x,y,.85,3.5,.18,1.73,white);
       S(x,y,1.73,3.55,.21,.09,dark);
       for(const dx of [-1.71,1.71])S(x+dx,y,.86,.09,.21,1.74,dark);
       for(let j=1;j<=4;j++){
         S(x,y+j*.27,1.68,3.4,.093,.058,dark);
         for(const dx of [-1.67,1.67])S(x+dx,y+j*.27,.84,.06,.093,1.68,dark)
       }
     }
     S(x,13.19,.98,3.74,.11,2.02,dark,14)
   }
 }

 // The lettering atlas reads from right to left on a +Z face.
 function plaque(row,text,x,y,z,w,h,bg,fg){
   const ctx=signs.getContext('2d');
   ctx.save();ctx.translate(512,row*64+32);ctx.scale(-16*h/w,1);
   ctx.fillStyle='#'+bg;ctx.fillRect(-32*w/h,-32,64*w/h,64);
   ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 49px Arial';
   ctx.fillStyle='#'+fg;ctx.fillText(text,0,1,59*w/h);ctx.restore();
   B(x,y,z,w,h,.055,bg,20+row)
 }
 plaque(13,'26',-5.48,4.49,14.15,.88,.68,white,dark);
 mapEditor.group('door',()=>{
   B(0,1.75,14.18,2.5,2.9,.17,'453b3b');
   for(const side of [-1,1]){
     B(side*.48,1.69,14.29,.93,2.49,.08,'303138');
     B(side*.23,1.83,14.34,.22,1.94,.04,'516070',4);
     B(side*1.52,1.86,15.78,.075,2.78,.075,'514442')
   }
   B(.1,1.59,14.4,.045,.41,.075,'c9c4aa');
   B(0,3.25,15.02,3.42,.15,1.96,'524444',14);
   plaque(14,'Poczta Polska',0,3.26,16.02,3.32,.42,'b41428','fff8eb');
   for(let i=0;i<3;i++)B(0,.12-i*.085,15.01+i*.32,2.92,.78-i*.17,1.8+i*.64,'99958f')
 });
 area(...postPoint(0,15.25),3.12/scale,2.42/scale,angle,.51);
 // Red letter box beside the steps.
 B(3.45,.49,15.45,.09,1.5,.09,'87342e');
 B(3.45,1.18,15.45,.58,.5,.32,'cc1526');
 B(3.45,1.45,15.45,.63,.07,.39,'ed2834');
 B(3.45,1.3,15.62,.42,.055,.03,'361d20');
 B(3.45,1.12,15.62,.23,.12,.02,'f5e5c4');
 area(...postPoint(3.45,15.45),.58/scale,.32/scale,angle,1.49);
 fixedLevel=null
}
