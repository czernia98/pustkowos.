// B298 old church: nave, recessed portal, oculi, and the chapel poster sheet.
// B298: local +Z follows the recessed entrance towards B015.
function oldChurch298(){
 const angle=48.7,c=Math.cos(angle*rad),s=Math.sin(angle*rad);
 const point=(u,v)=>localMap(-274.6+c*u-s*v,224.3+s*u+c*v);
 const B=frame(...point(0,0),angle);
 const plaster='f4f1e7',trim='8b9094',lead='505961',stone='b8ab96',oak='513529';
 fixedLevel=elevation(...point(0,0));
 function block(x,z,w,d,h){
   B(x,(h-.8)/2,z,w,h+.8,d,plaster);
   B(x,-.11,z,w+.055,1.08,d+.055,stone,6);
   B(x,h,z,w+.19,.14,d+.19,trim);
   B(x,h+.074,z,w+.22,.046,d+.22,lead);
   area(...point(x,z),w/scale,d/scale,angle,h)
 }
 block(0,-8.66,8.9,11.06,6.83);
 block(.07,-14.72,4.35,1.17,5.25);
 block(0,-1.85,4,2.7,9.52);
 // Low pitched nave roof and standing seams.
 for(const side of [-1,1]){
   const t=side===1?74:75;
   B(side*2.29,7.23,-8.67,4.58,.11,11.31,lead,t);
   for(let i=0;i<20;i++)B(side*2.29,7.3,-14.23+i*.58,4.58,.03,.032,trim,t);
   B(side*2.21,6.79,-14.19,4.42,.83,.09,plaster,t);
   B(side*2.21,6.79,-3.14,4.42,.83,.09,plaster,t);
 }
 B(0,7.61,-8.67,.17,.12,11.36,trim);
 function oculus(F,h,d,r){
   F(0,h,d,2*r,2*r,.16,oak,0,1);
   F(0,h,d+.061,1.81*r,1.81*r,.13,'243650',0,1);
   F(0,h,d+.126,.042,1.8*r,.034,'171f2a');
   F(0,h+.23*r,d+.122,1.7*r,.029,.035,'252939')
 }
 oculus(B,6.44,-.49,.79);
 // Recessed portal, half-round moulding, paired doors.
 B(0,2.94,-.49,2.46,2.39,.14,stone,0,1);
 B(0,2.94,-.437,2.29,2.21,.12,plaster,0,1);
 B(0,1.33,-.415,2.38,2.75,.22,oak);
 B(0,2.88,-.02,3.98,.16,1.15,lead);
 B(0,2.77,-.02,3.96,.09,1.09,stone);
 B(0,.044,.023,3.19,.14,1.07,'978f83');
 for(let j of [-1,1]){
   B(j*.535,1.31,-.282,1.03,2.54,.12,'d9d3be');
   B(j*.535,2.03,-.21,.74,.75,.052,'263447');
   B(j*.113,1.23,-.16,.037,.39,.066,oak);
   B(j*.535,.86,-.214,.74,1.24,.023,'c8c0ab');
   B(j*1.36,1.33,-.293,.13,2.72,.35,plaster);
   block(j*3.2,-1.61,2.4,3.22,8.51);
   B(j*3.17,2.05,.014,.15,.71,.043,'322d2c');
   B(j*3.17,1.68,.04,.22,.05,.1,trim);
   block(j*5.42,-12.17,1.96,4.09,3.62);
   const F=frame(...point(j*4.45,0),angle-j*90);
   for(let k of [-5.06,-8.48,-11.88]){
     const W=frame(...point(j*4.45,k),angle-j*90);
     oculus(W,5.25,.012,.635)
   }
   for(let h of [2.05,5.74])F(j*1.54,h,-.03,.19,.68,.04,'323035');
   for(let z of [-5.12,-6.03,-9.41,-12.8]){
     F(-j*z,2.3,z<-10?1.98:.04,.54,.73,.07,'393334');
     F(-j*z,2.3,z<-10?2.02:.08,.029,.73,.03,trim)
   }
   B(j*5.43,3.18,-6.65,2.1,.77,7.02,plaster,6);
   B(j*5.46,3.61,-8.69,2.21,.12,11.36,lead);
   B(j*5.45,3.51,-8.69,2.22,.093,11.37,trim);
   for(let v of [-3.61,-5.95,-8.29]){
     B(j*6.06,1.24,v,.43,3.22,.43,'e4ddcd',76,1);
     area(...point(j*6.06,v),.43/scale,.43/scale,angle,2.88)
   }
   B(j*4.49,5.22,-3.34,.1,3.33,.1,trim);
   B(j*6.45,1.51,-14.12,.1,4.07,.1,trim);
   const sign=frame(...point(j*6.41,-11.92),angle-j*90);
   sign(0,2.09,0,2.39,1.5,.07,stone);
   sign(0,2.09,.053,2.29,1.4,.052,'ffffff',77)
 }
 for(let [v,h,w] of [[-1.6,9.61,.62],[-13.06,7.54,.96]]){
   for(let i of [-1,1])for(let j of [-1,1])B(i*w*.39,h+.48,v+j*w*.39,.115,1.05,.115,plaster);
   B(0,h+1,v,w+.23,.104,w+.23,trim);
   B(0,h+1.12,v,w*.67,.15,w*.67,plaster);
   if(v<-5)B(0,h+.53,v,.32,.49,.32,'44372e',0,1)
 }
 B(0,11.47,-1.6,.062,1.59,.062,'302923');
 B(0,11.83,-1.6,.87,.059,.059,'302923');
 fixedLevel=null;
 for(let j of [-1,1])for(let k=0;k<5;k++){
   const F=frame(...point(j*8.15,-3-k*1.9),angle);
   F(0,.54,0,.099,1.08,.099,oak);
   F(0,1.03,0,.77,1.12,.77,'345729',5,1);
   F(0,.25,0,1.18,.74,1.37,'45662c',5,1)
 }
}
function chapelPoster(){
 const canvas=document.createElement('canvas');canvas.width=640;canvas.height=400;
 const g=canvas.getContext('2d'),bg=g.createLinearGradient(0,0,630,400);
 bg.addColorStop(0,'#556936');bg.addColorStop(1,'#0c201c');g.fillStyle=bg;g.fillRect(0,0,640,400);
 for(let i=0;i<75;i++){
   g.fillStyle=['#779244','#c7b567','#244529'][i%3];
   g.beginPath();g.ellipse((i*73)%270,400-(i*139)%390,16,6,i,0,7);g.fill()
 }
 g.fillStyle='#ffefb0';g.fillRect(124,67,13,258);g.fillRect(52,147,157,13);
 g.textAlign='right';g.font='bold 34px Arial';g.fillStyle='white';
 ['W MOIM SERCU','TWOJE','SCHRONIENIE.','PRZYJDŹ!'].forEach((l,i)=>g.fillText(l,612,78+82*i));
 return canvas
}
