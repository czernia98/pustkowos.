// B304: twelve garages with swinging doors (the shared garages array lives in district.js).
// Origin at the threshold. Positive forward distance points out onto the apron.
function garageShell(x,z,a,width,depth,height,color){
 const g={x,z,dir:a+Math.PI,width,depth,level:fixedLevel,open:0,parts:[]};
 garages.push(g);
 const G=frame(x,z,a/rad);
 for(const side of [-1,1])G(side*(width/2-.04),height/2,-depth/2,.08,height,depth,color,13);
 G(0,(height-.13)/2,-depth+.04,width,height-.13,.08,color,13);
 // Keep the entire footprint reserved for scenery, even while the doors are open.
 const c=Math.cos(a),s=Math.sin(a);
 area(x+s*depth/2/scale,z-c*depth/2/scale,width/scale,depth/scale,a/rad);
 solid.addSpecial((X,Z,r=0,Y=1)=>{
   if(Y>height+.3||Math.abs(X-x)>16+r||Math.abs(Z-z)>16+r)return false;
   const dx=(X-x)*scale,dz=(Z-z)*scale,pad=r*scale;
   const f=dz*c-dx*s,right=dx*c+dz*s;
   if(g.open===1&&f>0&&f<width/2+pad&&Math.abs(Math.abs(right)-width/2)<pad+.06)return true;
   return f<pad&&f>-depth-pad&&Math.abs(right)<width/2+pad&&
     (g.open<1||Math.abs(right)>width/2-.08-pad||f< -depth+.08+pad)
 });
 // Build closed doors with the walls. Keep their instance offsets for hinge animation.
 return (u,y,v,w,h,d,col,material=0,batch=0)=>{
   const offset=batches[batch].length;
   G(u,y,v,w,h,d,col,material,batch);
   g.parts.push({batch,offset,u,v})
 }
}
function garageRow304(){
 const pitch=garageLength/12,depth=5.45,front=depth/2,v=garageFront-front;
 const doors=['aeb6b7','969e9c','a7aeab','697972','b5babc','93877a','9fa9aa'];
 const trim='42494a';

 for(let i=0;i<12;i++){
   const u=(i-5.5)*pitch;
   const G=frame(...garagePoint(u,v),garageAngle/rad);
   fixedLevel=elevation(...garagePoint(u,garageFront))+.04;
   const zinc=doors[(i*3+2)%doors.length];
   G(0,-.12,0,pitch,.42,depth+.16,'96928a');
   const D=garageShell(...garagePoint(u,garageFront),garageAngle,pitch,depth,2.42,'a7aeaf');
   G(0,2.46,0,pitch-.01,.095,depth+.28,i%4?'707b7f':'626c70',14);
   G(-pitch/2+.03,2.53,0,.06,.065,depth+.28,trim,14);
   G(0,2.52,front+.08,pitch,.14,.12,trim);
   D(0,1.29,.04,.05,2.39,.08,trim);
   for(const j of [-1,1]){
     G(j*1.67,1.29,front+.04,.1,2.4,.09,trim);
     D(j*.82,1.27,.04,1.58,2.32,.055,zinc,15);
     for(const y of [.46,1.98])D(j*1.59,y,.1,.22,.07,.045,trim,0,1)
   }
   D(.09,1.15,.1,.105,.23,.055,trim);
   D(.17,1.19,.16,.2,.035,.055,'d0d0bf',0,1)
 }
 fixedLevel=null
}
