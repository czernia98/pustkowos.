// OSM address polygons, in the same east/south metres as district.js.
const sportsBuildings=[[[53.55,264.79],[55.9,273.11],[68.7,269.5],[66.34,261.19]],[[-0.7,306.16],[-1.22,305.78],[-0.41,304.4],[-6.31,300.93],[-7.15,302.32],[-10.82,300.3],[-14.91,307.41],[-11.33,309.5],[-12.12,310.85],[-6.26,314.32],[-5.42,312.91],[-3,314.28],[-1.16,317.65],[-1.12,319.13],[-4.61,319.1],[-4.72,331.08],[-5.86,331.08],[-5.95,349.77],[-4.74,349.77],[-4.78,361.83],[1.44,361.86],[1.44,363.46],[4.13,363.48],[4.13,361.88],[10.32,361.88],[10.36,349.84],[11.58,349.9],[11.61,331.14],[10.47,331.17],[10.44,319.21],[6.89,319.19],[6.91,317.71],[8.91,314.46],[11.3,312.99],[12.12,314.41],[17.9,311.09],[17.17,309.63],[20.79,307.56],[16.7,300.37],[13.48,302.16],[12.25,301.09],[6.36,304.38],[7.16,305.76],[6.6,306.09]]];
// Source control points in the 1800 x 1600 EPSG:2180 aerial image.
// Columns count visual panel groups, not electrical capacity.
const solarRows=[
 [1516,262,24,6,-3],[1517,325,24,6,-3],[1514,390,24,6,-3],
 [1505,455,20,6,-3],[1497,520,20,6,-3],[1436,586,8,6,-3],
 [905,957,19,2,-27],[921,976,13,2,-27],[934,1019,14,2,-27],
 [1263,900,8,12,-27,true]
].map(([px,py,n,m,a,roof])=>{
 const e=px*.2-247.165,b=-228.108-py*.2;
 return [e+.0336*b,.0336*e-b,n,m,a,roof]
});
function civicSigns(){
 const c=document.createElement('canvas');c.width=1024;c.height=512;
 const g=c.getContext('2d');
 ['BANK SPÓŁDZIELCZY','OŚRODEK ZDROWIA','BANKOMAT','36 B'].forEach((label,i)=>{
   g.fillStyle=i===1||i===3?'#165476':'#05603c';g.fillRect(0,i*128,1024,128);
   g.fillStyle='white';g.font='bold 92px Arial';g.textAlign='center';g.textBaseline='middle';
   g.save();g.translate(512,i*128+65);g.scale(925/g.measureText(label).width,1);g.fillText(label,0,0);g.restore()
 });
 return c
}
function sportsQuarter(){
 const ivory='fff4dc',steel='384553',glass='385269';
 function hip(x,z,w,d,a,base,rise){
   const c=Math.cos(a*rad),s=Math.sin(a*rad);
   const vert=([u,v,h])=>roofVertices.push(x+u*c-v*s-30*scale,fixedLevel+base+h,z+u*s+v*c-88*scale,0,1,0);
   let A=[-w/2,-d/2,0],B=[w/2,-d/2,0],C=[w/2,d/2,0],D=[-w/2,d/2,0];
   const u=Math.max(0,(w-d)/2),v=Math.max(0,(d-w)/2),E=[-u,-v,rise],F=[u,v,rise];
   for(const t of [[A,B,E],[B,C,F],[C,D,F],[D,A,E],[E,B,F],[D,E,F]])t.forEach(vert);
   frame(...localMap(x,z),a)(0,base,0,w,.17,d,steel)
 }
 sportsBuildings.forEach((p,index)=>{
   const bank=!index,high=bank?3.53:4.08;
   fixedLevel=elevation(...(bank?localMap(61,267):localMap(3,312)));
   p.forEach(([a,b],i)=>{
     const [u,v]=p[(i+1)%p.length],L=Math.hypot(u-a,v-b),angle=Math.atan2(v-b,u-a)/rad;
     const [X,Z]=localMap((u+a)/2,(b+v)/2),B=frame(X,Z,angle);
     area(X,Z,L/scale,1,angle,high);
     B(0,(high-1)/2,0,L+.08,high+1,.24,bank?'f1ead4':'e7bf80',6);
     B(0,.15,0,L+.07,.67,.29,bank?'827f74':'894d39');
     if(!bank)for(const y of [1.32,2.52])B(0,y,0,L+.04,.52,.27,'b77954');
     B(0,high-.18,0,L+.04,.13,.42,steel);
     if(L<2.6)return;
     const n=Math.max(1,Math.floor(L/2.95));
     for(let j=0;j<n;j++){
       let x=L*((j+.5)/n-.5);
       if(bank&&i===3&&Math.abs(x)<4||!bank&&i===43&&Math.abs(x)<1.7)continue;
       B(x,1.81,0,1.59,1.7,.32,ivory);
       B(x,1.81,0,1.43,1.53,.34,glass,4);
       B(x,1.81,0,.065,1.54,.38,ivory);
       B(x,.96,0,1.74,.08,.51,'d0c8b7')
     }
   });
   if(bank){
     hip(61.1,267.16,14.2,9.3,-15.7,high,2.74);
     hip(61.9,263,4.6,4.3,-15.7,3.2,1.76)
   }else{
     hip(-6.3,307.7,14.3,12.4,30,high,3.32);
     hip(12.1,307.7,14.3,12.4,-30,high,3.32);
     hip(2.87,313.3,11.4,14.2,0,high,3.7);
     hip(2.87,340.5,16.3,44.1,0,high,3.8);
     for(const z of [339,356])hip(2.87,z,18.3,15.1,0,high+.11,4.35);
     for(const [x,z] of [[-8,307],[13,308],[2,323],[5,342],[1,355]]){
       const B=frame(...localMap(x,z),0);
       B(0,6.42,0,1.45,3.1,.94,'ebdcbb');B(0,8,0,1.63,.18,1.13,steel)
     }
   }
   const B=bank?frame(...localMap(60,262.97),-15.7):frame(...localMap(2.9,306),0);
   B(0,1.27,-.28,2.45,2.65,.42,ivory);
   for(const j of [-1,1]){
     B(j*.55,1.22,-.51,1.03,2.35,.07,glass,4);
     B(j*.13,1.1,-.58,.05,.59,.09,ivory);
     B(j*2.35,1.37,-2.16,.11,2.77,.11,steel)
   }
   B(0,2.76,-1.2,5.23,.16,2.55,steel);
   B(0,3.18,-2.45,5.13,.77,.1,steel,bank?48:49);
   if(bank){
     B(-2.87,1.14,-.38,1.18,2.26,.55,'3d5554');B(-2.87,1.53,-.68,.74,.56,.05,'7baeb5');
     B(-2.87,1.04,-.72,.69,.08,.25,'c3c6c6');B(-2.87,2.33,-.65,1.46,.34,.08,steel,50)
   }else{
     B(2.08,1.8,-.25,.84,.83,.09,ivory);
     B(2.08,1.8,-.32,.19,.61,.07,'bb3130');B(2.08,1.8,-.33,.6,.18,.07,'bb3130')
   }
   fixedLevel=null
 });
 for(const x of [-16,-9,15,22]){
   const B=frame(...localMap(x,298),0);
   B(0,1.85,0,.09,3.7,.09,steel);B(0,3.82,0,.42,.42,.42,ivory,0,1);
   for(let j of [-1,1])B(1.5+j*.84,.24,0,.08,.49,.42,'933527');
   for(let i=0;i<4;i++)B(1.5,.51,i*.13-.21,2.02,.08,.109,'b74026');
   B(1.5,.83,.23,2,.29,.08,'b74026')
 }
 for(const [x,z,n,m,a,onRoof] of solarRows){
   const [X,Z]=localMap(x,z),B=frame(X,Z,a),w=n*1.67,d=m*1.07;
   const y=onRoof?2.18+6.85:1.55;
   fixedLevel=onRoof?0:elevation(X,Z);
   if(!onRoof){
     area(X,Z,w/scale,d/scale,a,2.65);
     for(let i=0;i<n;i+=2)for(const j of [-1,1]){
       const h=y-j*d*.11;
       B((i+.7-n/2)*1.67,h/2-.22,j*d*.34,.115,h+.45,.115,'849296')
     }
   }
   for(let j=0;j<m;j++)for(let i=0;i<n;i++){
     const v=(j+.5-m/2)*1.07;
     B((i+.5-n/2)*1.67,y-(onRoof?0:.32*v),v,1.65,.072,1.06,'224879',onRoof?53:52)
   }
   fixedLevel=null
 }
}
// East/south metres. Keep the entrance centred on the service road, inside the cycle path.
function stadiumFence(){
 const angle=-14,c=Math.cos(angle*rad),s=Math.sin(angle*rad);
 const point=(u,v=0)=>[-25.2+c*u-s*v,276.2+s*u+c*v];
 const path=[point(4.5),[24,264],[48,258],[91,250],[74,285],[69,314],[68,339],[62,353],
 [58,421],[43,471],[42,497],[47,519],[-2,525],[-99,553],[-174,568],[-205,531],
 [-230,486],[-252,419],[-266,368],[-264,346],[-251,334],[-193,319],[-169,312],point(-3.1)];
 const iron='354e47',blue='19498a',cap='193759';
 for(let i=1;i<path.length;i++){
   const [x,z]=path[i-1],[X,Z]=path[i],dx=X-x,dz=Z-z;
   const a=Math.atan2(dz,dx)/rad,L=Math.hypot(dx,dz),n=Math.ceil(L/3.3),w=L/n;
   const at=t=>localMap(x+dx*t,z+dz*t);
   area(...at(.5),L/scale,.21/scale,a,2.1);
   for(let j=0;j<n;j++){
     const B=frame(...at((j+.5)/n),a),brick=(i<=3||i>=path.length-3)&&j%2===1;
     B(0,-.08,0,w+.02,.62,.23,'89857a',6);
     B(0,.23,0,w+.01,.066,.26,'b2a998');
     B(0,1.08,0,w,1.68,.012,iron,63);
     for(const h of [.3,1.92])B(0,h,0,w+.03,.057,.055,iron);
     if(i===1&&!j)continue;
     const P=frame(...at(j/n),a);
     if(brick){
       P(0,.92,0,.36,2.32,.36,'dfd8bd',6);
       P(0,2.09,0,.43,.09,.43,'78786a');
       for(let k=1;k<=10;k++)P(0,.25+k*.16,0,.366,.012,.366,'918f84')
     }else P(0,.9,0,.1,2.23,.1,iron)
   }
 }
 const B=frame(...localMap(...point(0)),angle);
 fixedLevel=elevation(...localMap(...point(0)));
 for(let u of [-3.1,2.85,4.5]){
   B(u,.98,0,.32,2.4,.36,blue);B(u,2.19,0,.42,.1,.46,cap);
   area(...localMap(...point(u)),.36/scale,.38/scale,angle,2.25);
   if(u===2.85)continue;
   for(let k of [-1,1])B(u+k*.104,3.54,0,.056,2.77,.12,cap);
   for(let k=0;k<11;k++)B(u,2.3+k*.25,0,.21,.028,.09,blue)
 }
 B(.7,4.89,0,7.66,.105,.15,cap);
 B(.7,5.57,0,5.98,1.42,.155,cap);
 B(.7,5.57,-.09,5.9,1.34,.04,'ffffff',64);
 function leaf(u,v,w,a){
   const p=localMap(...point(u,v)),F=frame(...p,angle+a);
   area(...p,w/scale,.1/scale,angle+a,2);
   F(0,.26,0,w,.23,.086,blue);F(0,1.95,0,w,.08,.08,blue);
   F(0,1.27,0,w,.028,.047,cap);
   const count=Math.ceil(w/.167);
   for(let j=0;j<=count;j++)F(w*(j/count-.5),1.1,0,.026,1.69,.035,blue)
 }
 leaf(3.68,0,1.42,0);
 leaf(-2.87,1.41,2.83,87);leaf(2.78,1.41,2.83,87);
 B(9.26,1.11,-.23,3.47,1.52,.045,'ffffff',65);
 B(5.85,1.37,-.24,2.26,.9,.046,'ffffff',66);
 fixedLevel=null
}
function entranceSigns(){
 const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=1024;
 const g=canvas.getContext('2d');
 function rect(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h)}
 function label(str,x,y,size,color='#fff'){
   g.font='bold '+size+'px Arial';g.textAlign='center';g.fillStyle=color;g.fillText(str,x,y)
 }
 rect(0,0,1536,1024,'#f7f5de');
 const sky=g.createLinearGradient(0,0,0,340);sky.addColorStop(0,'#114b99');sky.addColorStop(1,'#30bbe0');
 rect(0,0,1536,340,sky);
 for(let i of [0,930]){
   for(let k=0;k<7;k++){
     g.beginPath();g.moveTo(i+k*102,340);g.lineTo(i+175+k*45,133);
     g.lineWidth=7;g.strokeStyle='#1268af';g.stroke()
   }
   for(let k=0;k<10;k++)rect(i+17,145+k*19,566,2,'#90e4ec')
 }
 label('BASEN KRYTY I STREFA RELAKSU',303,54,32);
 label('BASEN ZEWNĘTRZNY I REKREACJA',1230,54,30);
 label('PŁYWALNIA  •  SAUNY  •  JACUZZI',303,97,22);
 label('LETNIE ATRAKCJE  •  ZJEŻDŻALNIE',1230,97,22);
 g.beginPath();g.ellipse(768,130,176,195,0,0,Math.PI*2);g.fillStyle='#fffbec';g.fill();
 label('KOMPLEKS',768,76,37,'#164676');label('BASENÓW',768,122,39,'#164676');
 label('NEMO',768,205,79,'#ee762c');label('PUSTKÓW-OSIEDLE',768,249,26,'#164676');
 rect(0,342,1536,340,'#10794b');rect(94,419,72,177,'white');rect(42,471,177,72,'white');
 label('APTEKA',865,473,150);label('ŚWIĘTEJ RODZINY',865,554,73);label('pn–pt   8–18       sob   8–13    ↑',865,647,68);
 label('BANK SPÓŁDZIELCZY',768,823,106,'#126242');label('←  BANKOMAT',768,971,143,'#126242');
 return canvas
}