// B015. Origin at the north portal. The cadastral outline is in east/south metres.
function levelChurchSteps(){
 for(let j=142;j<=146;j++)for(let i=94;i<=97;i++)heightGrid[j*316+i]=108
}
function churchGround(X,Z){
 const ground=elevation(X,Z),x=(X-440)*scale+297.8,z=(Z-222)*scale-220.4;
 if(Math.abs(x)>4||Math.abs(z)>7)return galleryBlocks.ground(X,Z,ground);
 const u=x*.99863-z*.05234,v=x*.05234+z*.99863;
 if(Math.abs(u)>2.63||v< -5.83||v>0)return ground;
 return 1.08+(v>=-2.125?1.565:1.54-.15*Math.min(9,Math.floor((-v-2.125)/.37)))
}
const churchSurfaces=new Map();
function largeChurch015(outline){
 const a=-3,c=Math.cos(a*rad),s=Math.sin(a*rad);
 const point=(u,v)=>localMap(-297.8+c*u-s*v,220.4+s*u+c*v);
 const B=frame(...point(0,0),a),level=fixedLevel=1.08;
 const stone='c6bdb0',plaster='edc696',metal='40545a',edge='30383c',glass='243047',iron='362d30';
 const world=([x,y,z])=>[-297.8+c*x-s*z-30*scale,y+level,220.4+s*x+c*z-88*scale];
 function triangle(color,A,D,E){
   const P=world(A),Q=world(D),R=world(E),[x,y,z]=Q.map((q,i)=>q-P[i]),[u,v,w]=R.map((q,i)=>q-P[i]);
   const n=[y*w-z*v,z*u-x*w,x*v-y*u],len=Math.hypot(...n);
   if(len<.000001)return;
   if(!churchSurfaces.has(color))churchSurfaces.set(color,[]);
   const out=churchSurfaces.get(color);
   for(const p of [P,Q,R])out.push(...p,...n.map(t=>t/len))
 }
 function quad(col,A,D,E,F){triangle(col,A,D,E);triangle(col,E,F,A)}
 const path=outline.map(([x,z])=>[c*(x+297.8)+s*(z-220.4),-s*(x+297.8)+c*(z-220.4)]);
 const height=(x,z)=>7.45+15.2*Math.pow(Math.max(0,1-Math.hypot(x/21,z/38)),1.52);
 // Tapered standing-seam roof, spreading out from the cross.
 const width=z=>z<0?4.1:z<1?6.7:z<2.6?10.6:z<9?10.6+(z-2.6)*.8:Math.sqrt(Math.max(.01,1-((z-18)/19.35)**2))*18.87;
 const roofPoint=(t,z,lift=0)=>{let x=t*width(z);return [x,height(x,z)+lift,z]};
 const rows=[-.46,0,.7,1,1.8,2.6,4,6,8,9,...Array.from({length:27},(_,i)=>10+i),36.6,37,37.25,37.35];
 for(let i=1;i<rows.length;i++){
   const v=rows[i-1],z=rows[i];
   for(let j=-38;j<38;j++){
     let t=j/38,u=(j+1)/38;
     quad(metal,roofPoint(t,v),roofPoint(t,z),roofPoint(u,z),roofPoint(u,v));
     quad(edge,roofPoint(t,v,.028),roofPoint(t,z,.028),roofPoint(t+.002,z,.028),roofPoint(t+.002,v,.028))
   }
   for(let j of [-1,1]){
     quad(edge,roofPoint(j,v),roofPoint(j,z),roofPoint(j,z,-.23),roofPoint(j,v,-.23));
     quad(stone,roofPoint(j,v,-.23),roofPoint(j,z,-.23),roofPoint(.83*j,z,-.24),roofPoint(.83*j,v,-.24))
   }
 }
 // Fill the top of each stepped bay all the way to the curved roof.
 path.forEach(([x,z],i)=>{
   const [u,v]=path[(i+1)%path.length],L=Math.hypot(x-u,z-v),angle=Math.atan2(v-z,u-x)/rad;
   const mid=point((x+u)/2,(z+v)/2),F=frame(...mid,a+angle),h=height((x+u)/2,(z+v)/2);
   area(...mid,L/scale,.28/scale,a+angle,h);
   const sections=Math.ceil(L/.42);
   for(let k=0;k<sections;k++){
     let at=t=>[x+(u-x)*t,z+(v-z)*t], [X,Z]=at(k/sections),[U,V]=at((k+1)/sections);
     quad(i===12?'d7d0c4':plaster,[X,.7,Z],[U,.7,V],[U,height(U,V)+.01,V],[X,height(X,Z)+.01,Z])
   }
   F(0,.01,0,L+.09,1.94,.34,'8b5543',6);F(0,1,0,L+.08,.17,.48,stone);
   if([1,5,19,23,27,31,33,48,50,53,37,42].includes(i)){
     // The outline runs counterclockwise in east/south coordinates. Local +Z faces outside.
     const w=Math.min(1.47,L*.81),top=[37,42].includes(i)?5.67:h-.68,bottom=[37,42].includes(i)?3:1.26;
     arched(F,w,bottom,top,.06);
     F(-L*.48,h/2,.12,.09,h,.1,edge)
   }
 });
 function arched(F,w,base,top,d){
   const y=top-w*.5,H=y-base;
   for(let [pad,col] of [[0,iron],[.082,glass]]){
     F(0,y,d+pad,w-pad*2,w-pad*2,.115,col,0,1);
     F(0,base+H/2,d+pad,w-pad*2,H,.114,col)
   }
   F(0,(top+base)/2,d+.15,.048,top-base,.06,iron);
   for(let m=y;m>base;m-=1.23)F(0,m,d+.155,w,.057,.05,iron);
   F(0,base,d+.08,w+.24,.105,.36,stone)
 }
 // North entrance, concrete fins and rose window.
 for(let j of [-1,1]){
   B(j*.255,24.02,.18,.46,7.36,.74,stone);
   B(0,26.06+j*.258,.16,4.52,.46,.78,stone);
   for(const [x,z,h,w] of [[2.28,-.16,23.48,.65],[5.16,.85,19.92,.68],[8.46,2.91,16.7,.78]]){
     B(j*x,h/2,z,w,h,1.02,stone);
     B(j*(x+.21),h*.29,z-.53,.32,h*.58,.35,'b5ada4');
     B(j*x,h,z,w+.072,.08,1.12,metal);
     if(x>4)for(let k=0;k<16;k++){
       let cap=h-1.08*Math.sqrt(1-((15-k)/16)**2);
       B(j*(x+w*.48+k*.077),cap-1.36,z,.085,2.72,.69,stone)
     }
   }
   const W=(x,y,d,w,h,b,col,t=0,m=0)=>B(j*4.28+x,y,.9-d,w,h,b,col,t,m);
   arched(W,1.02,1.29,16.26,.01);
   const G=(x,y,d,w,h,b,col,t=0,m=0)=>B(j*7.24+x,y,2.99-d,w,h,b,col,t,m);
   arched(G,1.58,1.26,13.43,.04);
   B(j*2.85,10,-.04,1.46,19.61,.24,'e7ae74');
   B(j*.76,2.96,-.13,1.48,2.97,.23,'70351f');
   for(let k=0;k<3;k++)for(let m=0;m<2;m++)B(j*(.4+m*.7),2+k*.94,-.253,.6,.8,.049,'914b27');
   B(j*.14,2.79,-.32,.055,.59,.055,'d6ac5a')
 }
 B(0,16.69,-.07,3.98,3.98,.28,iron,0,1);
 B(0,16.69,-.19,3.71,3.71,.19,glass,0,1);
 for(let i=-4;i<=4;i++)B(i*.38,16.69,-.28,.046,2*Math.sqrt(3.42-(i*.38)**2),.045,'887867');
 B(0,9.53,-.115,.88,9.61,.19,iron);
 B(0,9.53,-.223,.68,9.48,.04,glass);
 for(let k=0;k<8;k++)B(0,5+k*1.23,-.26,.78,.062,.047,iron);
 B(0,4.59,-.84,4.34,.19,1.82,edge);
 for(let j of [-1,1])area(...point(2.57*j,-2.95),.09/scale,5.75/scale,a,2.4);
 B(0,.49,-1.06,5.22,2.15,2.18,'9e8174');
 for(let i=0;i<10;i++){
   const h=1.55-i*.15;
   B(0,h-.51,-2.31-i*.37,5.24,1,.39,stone);
   for(let j of [-1,1]){
     B(j*2.55,h+.42,-2.31-i*.37,.044,.88,.045,iron);
     B(j*2.55,h+.88,-2.31-i*.37,.064,.068,.39,iron)
   }
 }

 // Southern lantern with a bowed stained-glass screen and pointed metal hood.
 const lantern=(u,v)=>[u*5.18,30.5-3.68*u*u-8*v];
 const peak=(u,v)=>16.12-4.1*Math.abs(u)+.75*v;
 for(let k=-16;k<16;k++){
   let l=k/16,r=(k+1)/16;
   const P=(u,v,y)=>{const [x,z]=lantern(u,v);return [x,y,z]};
   const H=(u,v)=>P(u,v,peak(u,v));
   quad(metal,H(l,0),H(r,0),H(r,1),H(l,1));
   quad(edge,H(l,0),H(r,0),P(r,0,peak(r,0)-.69),P(l,0,peak(l,0)-.69));
   quad('415c85',P(l,0,9.3),P(r,0,9.3),P(r,0,peak(r,0)-.68),P(l,0,peak(l,0)-.68));
   quad(stone,P(l,0,7.44),P(r,0,7.44),P(r,0,9.42),P(l,0,9.42));
   const [x,z]=lantern(l,0),[u,v]=lantern(r,0),F=frame(...point((x+u)/2,(z+v)/2),a+Math.atan2(v-z,u-x)/rad);
   for(let h=9.51;h<peak(r,0)-.71;h+=.72)F(0,h,.046,Math.hypot(u-x,v-z)+.025,.075,.08,'824638');
   if(k%4===0)B(x,(peak(l,0)+8.7)/2,z,.135,peak(l,0)-10.02,.16,'834939')
 }
 for(let j of [-1,1]){
   const [x,z]=lantern(j,0);
   B(x,10.32,z-4,.14,3.54,8.05,'3c4956')
 }
 B(0,17.42,30,.065,3.14,.064,edge);B(0,18.19,30,1.08,.055,.055,edge);
 // Memorial niche with brick backing, stone surround and a stylised white relief.
 B(0,3.15,35.35,5.24,4.35,.2,'806d62',6);
 B(0,5.21,35.31,5.24,3.63,.18,'66564e',0,1);
 B(0,3.13,35.5,4.78,4.02,.17,'905549');
 for(let i=0;i<24;i++)B(0,1.29+i*.158,35.596,4.78,.013,.024,'67463f');
 for(let i=0;i<20;i++){
   const l=i/20,r=(i+1)/20;
   const drape=(t,h)=>[-1.16+1.48*t+h*(.64-.97*t),1.63+2.01*h,36.16+.084*Math.cos(t*31)+.17*(1-h)];
   quad(i%3?'f5ebd6':'d9d2c2',drape(l,0),drape(r,0),drape(r,1),drape(l,1))
 }
 B(0,1.18,35.67,5.31,.24,1.04,stone);
 B(0,1.44,35.8,3.2,.36,.78,'925640');
 for(let [x,y,w,h] of [[-.45,2.52,1.18,1.94],[-.47,3.58,.65,.82],[.28,2.11,2.29,.69],[1.17,2.48,.61,.6],[-.14,1.8,2.7,.53]])
   B(x,y,35.94,w,h,.51,'fff6df',0,1);
 for(let j of [-1,1])for(let i=0;i<12;i++)
   B(j*(1.46+i*.067),2.82+.24*Math.cos(i*2),35.64,.18,2.98+.43*Math.sin(i*3),.2,'ad9984',6);
 fixedLevel=null;
 for(let j of [-1,1]){
   const fence=frame(...point(j*12.2,-10.65-j*.83),a-3.9);
   for(let i=-48;i<=48;i++){
     let h=1.04+.115*Math.cos(i*.32);
     fence(i*.18,h*.5,0,.03,h,.033,iron);
     fence(i*.18,h-.12,0,.2,.035,.038,iron)
   }
   fence(0,-.045,0,17.4,.46,.19,'845a4d');
   area(...point(j*12.2,-10.65-j*.83),17.4/scale,.17/scale,a-3.9,1.23);
   for(let k=0;k<14;k++){
     const plant=frame(...point(j*(2.85+k*.91),37.7-0.037*k*k),a);
     plant(0,.39,0,1.27,.91,1.42,'51752a',5,1);
     if(k%4===0)plant(0,.87,0,.84,1.65,.85,'355b27',5,1)
   }
   for(let k=0;k<16;k++){
     const F=frame(...point(j*(4.1+k*.89),-7.53),a);
     F(0,.4,0,1.28,.94,1.3,'537527',5,1);
     if(k%5===0)F(0,1.14,0,.84,2.48,.88,'304e23',5,1)
   }
 }
}