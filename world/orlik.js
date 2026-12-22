// The two Orlik footprints are independent of the stadium inside the running track.
const isOrlik=p=>p.length===5&&p[0][1]>=308&&p[0][1]<=350&&p[0][0]<-50;
const sportsAngle=-27;
function orlikPoint(u,v){
 const c=Math.cos(sportsAngle*rad),s=Math.sin(sportsAngle*rad);
 return localMap(-53.5+c*u-s*v,341.5+s*u+c*v)
}
function levelOrlik(){
 for(let j=160;j<192;j++)for(let i=135;i<170;i++){
   const x=i*4-680+53.5,z=j*4-360-341.5;
   const u=x*.891-z*.454,v=x*.454+z*.891;
   if(u>-46&&u<21&&v<37&&v>(u<-20?-16:-37))heightGrid[j*316+i]=185
 }
}
function courtAtlas(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=2048;
 const g=canvas.getContext('2d');
 for(let i=0;i<2;i++){
   const w=i?20:30,h=w*2;
   g.save();g.translate(512+i*1024,1024);g.scale(1024/w,2048/h);
   g.beginPath();g.rect(-w/2,-h/2,w,h);g.clip();
   g.fillStyle=i?'#ac4932':'#659335';g.fillRect(-w/2,-h/2,w,h);
   if(!i)for(let k=-30;k<30;k+=6){g.fillStyle='#729e3e';g.fillRect(-15,k,30,3)}
   const line=(x,y,u,v)=>{g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()};
   const arc=(x,y,r,a=0,b=2*Math.PI)=>{g.beginPath();g.arc(x,y,r,a,b);g.stroke()};
   g.strokeStyle='#fff9de';g.lineWidth=.135;
   if(!i){
     g.strokeRect(-14,-28,28,56);line(-14,0,14,0);arc(0,0,5);
     for(const side of [-1,1]){
       g.save();g.scale(1,side);
       g.strokeRect(-10,19,20,9);g.strokeRect(-4,25,8,3);
       arc(0,22,5,Math.PI+.644,Math.PI*2-.644);
       arc(0,22,.12);arc(-14,28,.8,-Math.PI/2,0);arc(14,28,.8,Math.PI,1.5*Math.PI);
       g.restore()
     }
   }else{
     // Faded multipurpose markings under the transverse basketball court.
     g.strokeStyle='#ffcb86';g.lineWidth=.083;
     g.strokeRect(-9,-18,18,36);g.strokeRect(-4.5,-9,9,18);
     for(let j of [-1,1]){
       line(-4.5,j*3,4.5,j*3);arc(0,18*j,6.45,j>0?Math.PI:0,j>0?2*Math.PI:Math.PI);
       g.strokeRect(-8,5*j,16,11*j);line(0,5*j,0,16*j)
     }
     g.strokeStyle='#fff7da';g.lineWidth=.105;
     g.strokeRect(-9.45,-7.5,18.9,15);line(0,-7.5,0,7.5);arc(0,0,1.65);
     for(const j of [-1,1]){
       g.save();g.scale(j,1);g.strokeRect(4.1,-2.45,5.35,4.9);
       arc(4.1,0,1.8,Math.PI/2,Math.PI*1.5);g.setLineDash([.23,.19]);
       arc(4.1,0,1.8,-Math.PI/2,Math.PI/2);g.setLineDash([]);
       arc(8.15,0,6.65,Math.PI/2,Math.PI*1.5);line(8.15,6.65,9.45,6.65);line(8.15,-6.65,9.45,-6.65);
       g.restore()
     }
   }
   g.restore()
 }
 return canvas
}
function buildOrlik(){
 const B=frame(...orlikPoint(0,0),sportsAngle),green='1f5547',white='fffcee';
 fixedLevel=1.85;
 B(0,.012,0,30,.05,60,'699037',61);
 B(-31.8,.012,8.6,20,.05,40,'ac4932',62);
 B(-18.45,.006,8.75,6.85,.044,43.5,'d6cbb3',3);
 function barrier(u,v,w,d,h){area(...orlikPoint(u,v),w/scale,d/scale,sportsAngle,h)}
 function mesh(u,v,X,Z,h,color=green){
   const dx=X-u,dz=Z-v,L=Math.hypot(dx,dz),a=sportsAngle+Math.atan2(dz,dx)/rad;
   const mid=orlikPoint((u+X)/2,(v+Z)/2);
   frame(...mid,a)(0,h/2,0,L,h,.014,color,60)
 }
 // Split the fence at each open gate. Only posts and mesh segments block movement.
 function fence(u,v,X,Z,h){
   const dx=X-u,dz=Z-v,L=Math.hypot(dx,dz),n=Math.ceil(L/3.6);
   mesh(u,v,X,Z,h);
   barrier((u+X)/2,(v+Z)/2,Math.abs(dx)+.09,Math.abs(dz)+.09,h);
   for(let k=0;k<=n;k++)B(u+k*dx/n,h/2,v+k*dz/n,.087,h+.09,.087,green);
   for(const y of new Set([.09,3,h]))B((u+X)/2,y,(v+Z)/2,Math.abs(dx)+.055,.052,Math.abs(dz)+.055,green)
 }
 for(const j of [-1,1])fence(-16.5,j*32,16.5,j*32,5);
 fence(16.5,-32,16.5,32,3);
 fence(-16.5,-32,-16.5,-2,3);
 fence(-16.5,.4,-16.5,32,3);
 fence(-43,-13,-20.4,-13,3);fence(-43,30,-20.4,30,3);fence(-43,-13,-43,30,3);
 fence(-20.4,-13,-20.4,3.8,3);fence(-20.4,6.2,-20.4,30,3);
 for(let [x,z] of [[-16.5,-.8],[-20.4,5]]){
   B(x,2.52,z,.115,.09,2.45,green);
   for(let j of [-1,1])B(x,1.3,z+j*1.2,.15,2.6,.15,green)
 }
 for(let z of [11,18,25]){
   const seat=frame(...orlikPoint(-19.68,z),sportsAngle-90);
   bench(seat,0,0)
 }
 for(const j of [-1,1]){
   const a=j*28,b=j*29.55;
   B(0,2.06,a,5.12,.105,.105,white);
   mesh(-2.5,b,2.5,b,2,white);
   for(let k of [-2.5,2.5]){
     B(k,1,a,.105,2,.105,white);B(k,1,b,.055,2,.055,white);
     B(k,2,j*28.78,.07,.07,1.55,white);mesh(k,a,k,b,2,white);
     barrier(k,a,.11,.11,2.1)
   }
   for(let k=-2.5;k<=2.5;k+=.2)B(k,2,j*28.78,.012,.014,1.55,white);
   const v=8.6,u=-31.8+10.66*j,r=-31.8+8.15*j;
   B(u,1.8,v,.16,3.6,.16,green);B(u,.95,v,.31,1.9,.31,'27618a');
   barrier(u,v,.31,.31,3.7);
   B(u-j,3.31,v,2.1,.13,.14,green);
   B(r+j*.43,3.48,v,.09,1.09,1.8,white);
   for(let k of [-1,1]){
     B(r+j*.37,3.31,v+k*.3,.03,.46,.038,'ba3525');
     B(r+j*.37,3.31+k*.23,v,.03,.038,.63,'ba3525')
   }
   B(r+j*.3,3.05,v,.26,.055,.09,'dd4822');
   for(let k=0;k<24;k++){
     const a=k*Math.PI/12;
     B(r+.232*Math.sin(a),3.05,v+.232*Math.cos(a),.067,.038,.067,'ee4c19',0,1);
     if(k%2===0)B(r+.19*Math.sin(a),2.86,v+.19*Math.cos(a),.016,.36,.016,white)
   }
   for(let z of [-24,-5,24]){
     const x=j===1?17.2:-17.1;
     B(x,4.3,z,.145,8.6,.145,'adb4ad');
     B(x,8.55,z,.42,.34,1.52,'555d62');
     B(x-j*.23,8.53,z,.066,.32,1.47,white)
   }
 }
 fixedLevel=null
}
