// B020. Local +v faces the outdoor pool, +u points towards the driveway.
function nemoLabels(){
 const c=document.createElement('canvas');c.width=1024;c.height=1024;
 const g=c.getContext('2d');
 g.fillStyle='#fffcf2';g.fillRect(0,0,1024,1024);
 g.textAlign='center';g.fillStyle='#183759';g.font='bold 62px Arial';
 g.fillText('KOMPLEKS BASENÓW',512,102);
 g.fillStyle='#ee8127';g.strokeStyle='#83432c';g.lineWidth=9;
 g.beginPath();g.moveTo(388,262);g.lineTo(211,192);g.lineTo(220,380);g.closePath();g.fill();g.stroke();
 g.beginPath();g.ellipse(530,296,207,129,0,0,7);g.fill();g.stroke();
 for(let i of [450,535]){g.fillStyle='white';g.fillRect(i,184,30,223)}
 g.fillStyle='#19395a';g.beginPath();g.arc(648,266,16,0,7);g.fill();
 g.font='900 169px Arial';g.fillText('NEMO',512,578);
 g.font='bold 52px Arial';g.fillText('PUSTKÓW–OSIEDLE',512,652);
 g.font='bold italic 108px Georgia';g.fillText('Gmina',320,909);
 g.fillStyle='#e07c29';g.fillText('Dębica',682,909);
 return c
}
function buildNemo(){
 const origin=localMap(-18,415),B=frame(...origin,-27);
 const white='f6f3e8',metal='40505b',silver='aab6bd',orange='cd702c',glass='286578';
 fixedLevel=2.18;
 function site(u,v){return localMap(-18+u*.891+v*.454,415-u*.454+v*.891)}
 function wing(x,z,w,d,h,col=white){
   B(x,(h-1.6)/2,z,w,h+1.6,d,col,6);
   B(x,h,z,w+.26,.16,d+.26,silver);
   B(x,.25,z,w+.06,.54,d+.06,'aaa99f');
   area(...site(x,z),w/scale,d/scale,-27,h)
 }
 function pane(x,z,y,w,h,cols,rows,side){
   B(x,y,z,w,h,.115,glass,54);
   for(let i=0;i<=cols;i++)B(x-w/2+w*i/cols,y,z+side*.078,.066,h+.08,.06,silver);
   for(let j=0;j<=rows;j++)B(x,y-h/2+h*j/rows,z+side*.078,w,.063,.064,silver)
 }
 wing(-.3,1,55,31.5,6.45);
 wing(-5,-18.7,38.2,8.4,6.45);
 wing(9.8,14.4,10.3,7.3,11.86);
 wing(9.8,-16.5,10.3,15,11.86);
 wing(20.8,-14.5,12.7,3.8,4.62);
 // Curved standing-seam roof, divided into strips along the span.
 for(let i=0;i<48;i++){
   const v=-24.85+(i+.5)*.61,h=10.6-2.52*((v+10.2)/14.64)**2;
   B(v,(h+6.46)/2,-2.8,.615,h-6.46,36,'606f79');
   B(v,h,-2.8,.623,.14,36.4,metal);
   B(v,h+.08,-2.8,.043,.045,36.4,silver)
 }
 for(let side of [-1,1]){
   const back=side===1,z=back?16.82:-22.97;
   for(let i=0;i<5;i++){
     let u=-20.7+4.42*i;
     pane(u,z,3.54,back?2.48:2.24,3.68,2,3,side);
     B(u,1.64,z+side*.15,2.7,.14,.4,silver)
   }
   for(let i=0;i<10;i++)pane(-21+i*2.52,back?15.25:-20.88,7.19,2.1,1.2,1,1,side);
   if(back){
     pane(10.2,18.13,5.3,3.3,9.12,2,5,1);
     B(0,5.98,17.2,42,.18,1.45,white)
   }else{
     pane(9.78,-24.12,5.08,8.92,9.56,6,6,-1);
     for(const u of [7.6,13.13])B(u,5.1,-24.34,1.13,9.57,.2,orange);
     B(9.72,10.91,-24.16,7.36,1.84,.12,white,56);
     for(let i=0;i<6;i++)B(5.96+i*1.52,9.99,-24.61,.09,.08,1.21,metal);
     B(1.51,3.91,-23.06,5,3.72,.1,white,55)
   }
 }
 // Tower side glazing and portholes.
 B(15.04,5.06,-21.38,.13,9.5,4.92,glass,54);
 for(let i=0;i<=6;i++)B(15.13,.34+1.58*i,-21.38,.09,.067,4.97,silver);
 for(let i=0;i<=3;i++)B(15.13,5.06,-23.84+1.64*i,.09,9.5,.06,silver);
 B(19.2,5.58,-15.08,8.37,2.35,.96,'899ca6');
 for(const [h,z] of [[2.55,-16.46],[5.66,-15.62]]){
   B(16.57,h,z,1.55,1.55,.16,metal,0,1);
   B(16.57,h,z-.077,1.32,1.32,.15,glass,4,1)
 }
 pane(22.5,-16.52,1.94,4.1,2.72,4,1,-1);
 for(const k of [-1,1])B(22.5+k*.14,1.57,-16.69,.048,.59,.09,silver);
 B(22.5,.34,-16.7,6.3,.57,.72,'a69c88');
 B(22.5,3.38,-17.07,6.75,.15,2.53,white);
 B(22.5,4.08,-16.54,1.69,1.21,.08,white,55);
 for(let i=0;i<6;i++)B(22.5,.54-i*.127,-17-i*.43,6.3,.24,.46,'aaa595',3);
 for(let j of [-3,0,3])for(let i=0;i<=6;i++){
   B(22.5+j,1.03-i*.127,-17-i*.43,.056,.97,.056,metal);
   B(22.5+j,1.51-i*.127,-17-i*.43,.071,.07,.45,metal)
 }
 for(let i=0;i<26;i++){
   B(17.7,.43-.036*i,-17-i*.43,2,.34,.45,'bbb8a9',3);
   B(16.74,1.59-.036*i,-17-i*.43,.05,.058,.45,metal);
   if(i%3===0)B(16.74,1.09-.036*i,-17-i*.43,.05,1,.05,metal)
 }
 for(let i=0;i<=23;i++){
   const u=-22+i*1.14;
   B(u,.51,-23.68,.043,1.12,.043,metal)
 }
 B(-8.9,1.07,-23.68,26.3,.05,.05,metal);
 for(let u of [-18,-11,-4])bench(B,u,-25.5);
 fixedLevel=null;
}
const basinCenter=localMap(-26.25,466);
function outdoorPool(){
 const B=frame(...basinCenter,-28),tile='c7eaf0',rim='f5f2db',rail='cbd6da';
 fixedLevel=1.96;
 // 56 x 25 m, 2 m below the free surface. The rest of the mapped footprint is coping.
 B(0,-2.25,0,56.5,.18,25.5,tile,57);
 for(let i of [-1,1]){
   B(0,-1.12,i*12.61,56.5,2.21,.25,tile,57);
   B(i*28.11,-1.12,0,.25,2.21,25.4,tile,57);
   B(0,.01,i*12.77,57.15,.12,.58,rim);
   B(i*28.28,.01,0,.6,.12,25,rim);
   B(0,-.065,i*14.64,62,.13,3.2,'e6d9ba',3);
   B(i*29.84,-.065,0,2.62,.13,26.2,'e6d9ba',3);
   B(0,.008,i*13.24,56.9,.02,.22,'929a9d')
 }
 for(let i=-4;i<=4;i++){
   B(0,-2.14,i*2.5,52,.025,.18,'25659d');
   for(let j of [-26,26])B(j,-2.14,i*2.5,.2,.025,1.4,'25659d')
 }
 for(const u of [-21,21])for(const j of [-1,1]){
   for(const k of [-.38,.38]){
     B(u+k,-.38,j*12.18,.052,2.24,.052,rail);
     B(u+k,.39,j*12.9,.052,.77,.052,rail);
     B(u+k,.75,j*12.54,.06,.06,.77,rail)
   }
   for(let h=-1.38;h<0;h+=.31)B(u,h,j*12.18,.8,.046,.16,rail)
 }
 area(...basinCenter,56/scale,25/scale,-28,.96);
 const [x,z]=basinCenter;
 solid.addSpecial((X,Z,r=0,Y=1)=>Y<=2.1&&Math.abs((X-x)*.88295-(Z-z)*.46947)<28/scale+r&&Math.abs((X-x)*.46947+(Z-z)*.88295)<12.5/scale+r);
 fixedLevel=null
}
