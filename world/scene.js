let seed=731;function rand(){seed=seed*16807%2147483647;return seed/2147483647}
const pick=a=>a[Math.floor(rand()*a.length)],parkedCars=[];
// Coordinates and radii use map units. Expand both local axes before rotation
// so even a padded corner of an angled wall is found in the query's one cell.
function areaIndex(maxRadius){
 const cell=6/scale,cells=new Map(),all=[],special=[];
 function add(test,x,z,w,d,c,s){
   all.push(test);
   const u=w/2+maxRadius,v=d/2+maxRadius;
   const dx=Math.abs(c)*u+Math.abs(s)*v,dz=Math.abs(s)*u+Math.abs(c)*v;
   const right=Math.floor((x+dx)/cell),bottom=Math.floor((z+dz)/cell);
   for(let i=Math.floor((x-dx)/cell);i<=right;i++){
     for(let j=Math.floor((z-dz)/cell);j<=bottom;j++){
       const key=i*8192+j;
       let bucket=cells.get(key);
       if(!bucket)cells.set(key,bucket=[]);
       bucket.push(test)
     }
   }
 }
 // Custom footprints (including moving garage doors) keep their live tests.
 function addSpecial(test){all.push(test);special.push(test)}
 function scan(x,z,r,y){return all.some(test=>test(x,z,r,y))}
 function hit(x,z,r=0,y=1){
   if(r>maxRadius)return scan(x,z,r,y);
   const bucket=cells.get(Math.floor(x/cell)*8192+Math.floor(z/cell));
   if(bucket)for(let i=0;i<bucket.length;i++)if(bucket[i](x,z,r,y))return true;
   for(let i=0;i<special.length;i++)if(special[i](x,z,r,y))return true;
   return false
 }
 return {add,addSpecial,hit,scan,get length(){return all.length}}
}
const solid=areaIndex(4),clear=areaIndex(5);
let buildingScene=true;
function inside(x,z){let ok=false;boundary.forEach(([a,b],i)=>{let [c,d]=boundary[(i+1)%boundary.length];if((b>z)!=(d>z)&&x<a+(z-b)*(c-a)/(d-b))ok=!ok});return ok}
function frame(x,z,a){
 let c=Math.cos(a*rad),s=Math.sin(a*rad);
 return (u,y,v,w,h,d,col,t=0,k=0)=>box(x+(u*c-v*s)/scale,y,z+(u*s+v*c)/scale,w,h,d,col,a,t,k)
}
function area(x,z,w,d,a,h=0){
 // Editor repaints roads after construction without reserving them again.
 if(!buildingScene&&!h)return;
 let c=Math.cos(a*rad),s=Math.sin(a*rad);
 let test=(X,Z,r=0,Y=1)=>Y<h+.25&&Math.abs((X-x)*c+(Z-z)*s)<w/2+r&&Math.abs((Z-z)*c-(X-x)*s)<d/2+r;
 if(h)solid.add(test,x,z,w,d,c,s);
 if(buildingScene)clear.add((X,Z,r)=>test(X,Z,r,-1),x,z,w,d,c,s)
}
// Rasterize horizontal surfaces once. At junctions a pixel belongs to only one surface.
const ground=document.createElement('canvas');
ground.width=ground.height=4096;
const g=ground.getContext('2d',{willReadFrequently:true});
// Reserve margins for the roads extending past the satellite boundary.
const atlasScale=ground.width/3072;
g.scale(atlasScale,atlasScale);g.translate(1200,700);g.lineCap='round';g.lineJoin='round';
districtRoads();sportsSurfaces();
function paintRect(x,z,w,d,a,color){
 g.save();g.translate(x,z);g.rotate(a*rad);g.fillStyle=color;g.fillRect(-w/2,-d/2,w,d);g.restore()
}
function line(route,walk,edge=false,color=null){
 if(route===postAccess){
   if(edge)paintPostAccess();
   return
 }
 const [w,...p]=route;
 g.beginPath();g.moveTo(p[0],p[1]);
 for(let i=2;i<p.length;i+=2){
   let x=p[i-2],z=p[i-1],u=p[i]-x,v=p[i+1]-z;
   g.lineTo(p[i],p[i+1]);
   if(!edge)area(x+u/2,z+v/2,Math.hypot(u,v)+w,w+2,Math.atan2(v,u)/rad)
 }
 g.strokeStyle=color??(edge?'#0000ff':walk?'#00ff00':'#ff0000');g.lineWidth=w+(edge?1.2:0);g.stroke()
}
// Paint walkways first so a crossing never cuts a road in half.
for(let edge of [true,false]){
 paths.forEach(r=>line(r,true,edge));
 g.beginPath();g.arc(481,335,39,0,Math.PI*2);
 g.strokeStyle=edge?'#0000ff':'#00ff00';g.lineWidth=edge?5.4:4.4;g.stroke()
}
for(let route of roads)line(route,false,true);
for(let pad of aprons){paintRect(...pad,'#ff0000');area(...pad)}
for(let route of [...roads,...aisles])line(route,false);
const liveBays=[];
for(let [row,[x,z,w,d,a]] of parking.entries()){
 area(x,z,w,d,a);paintRect(x,z,w,d,a,'#808000');
 let B=frame(x,z,a),count=Math.round(w*planScale/7.5),stride=w*scale/count;
 for(let i=0;i<=count;i++){
   let p=(i-count/2)*stride;
   paintRect(x+p*Math.cos(a*rad)/scale,z+p*Math.sin(a*rad)/scale,.32,d-.4,a,'#0000ff');
   // Leave the adjacent spaces clear for turning and opening the door.
   if([0,15,16].includes(row)&&Math.abs(i-Math.floor(count/2))<=1){
     if(i===Math.floor(count/2)){
       const u=(p+stride/2)/scale;
       liveBays.push({row,x:x+u*Math.cos(a*rad),z:z+u*Math.sin(a*rad),a:a*rad})
     }
     continue
   }
   if(i===count||rand()<.36)continue;
   let u=p+stride/2,color=pick(['7f2531','314456','c6c5bd','47474a','eeeeed']);
   parkedCars.push({x:x+u*Math.cos(a*rad)/scale,z:z+u*Math.sin(a*rad)/scale,a:a*rad});
   B(u,.62,0,1.8,.76,4.15,color);B(u,1.2,.12,1.64,.55,2.4,'32404b',4);B(u,1.5,.12,1.67,.09,2.42,color);
   for(let j of [-1,1]){
     B(u+j*.836,1.2,.12,.06,.58,.12,color);B(u,.57,j*2.08,.54,.15,.035,'eeeae1');
     for(let k of [-1,1]){
       B(u+j*.82,.33,k*1.35,.27,.65,.68,'222326',0,1);
       B(u+j*.95,.33,k*1.35,.04,.36,.36,'a9a9a6',0,1);
       B(u+j*.61,.78,k*2.08,.43,.18,.05,k===1?'b5352c':'fff1cd')
     }
   }
 }
}
box(481,-.1,335,33,.36,33,'caab80',0,0,1);area(481,335,81,81,0);
for(let x of [472,489]){for(let j of [-1,1])for(let k of [-1,1])box(x+j*2,1.25,335+k*2,.14,2.5,.14,'b5422d');box(x,1.12,335,2,.18,2,'ca9637');box(x,2.6,335,2.4,.28,2.4,'398587')}
function bench(B,x,z){mapEditor.group('bench',()=>benchParts(B,x,z))}
function benchParts(B,x,z){
 for(let i=0;i<5;i++)B(x,.49,z+i*.105-.21,1.96,.059,.093,i%2?'98603f':'af7449');
 for(let i=0;i<3;i++)B(x,.69+i*.127,z+.25,1.96,.109,.052,'995d3c');
 for(let j of [-.77,.77]){
   B(x+j,.43,z,.06,.07,.61,'343934');
   B(x+j,.64,z+.265,.055,.76,.055,'343934');
   B(x+j,.69,z,.055,.05,.53,'343934');
   for(let k of [-.21,.21])B(x+j,.35,z+k,.061,.68,.06,'343934')
 }
}
function block49(B,W,D,H,levels,mint){
 // Local +Z faces the yellow blocks. Keep the loggias inside the footprint.
 const front=D/2,back=-front,recess=1.65,bay=W/3,white='f2efe3',rail='416957',trim='e8ebdf';
 B(0,H/2,-recess/2,W,H,D-recess,'c9cbb7',6);
 B(0,.29,0,W+.06,.58,D+.06,'82988a');
 B(0,H,0,W+.23,.18,D+.26,'535d5b');
 B(0,H-.34,front-.8,W,.61,1.66,white,6);
 function window49(...args){mapEditor.group('window',()=>pane49(...args))}
 function pane49(u,y,v,w,h,side,n){
   B(u,y,v+side*.045,w+.13,h+.13,.1,trim);
   B(u,y,v+side*.103,w,h,.03,'455961',4);
   for(let i=1;i<n;i++)B(u-w/2+w*i/n,y,v+side*.13,.065,h,.05,white);
   B(u,y-h/2-.07,v+side*.11,w+.22,.06,.24,'737f76')
 }
 bench(B,6,back-3.03);
 B(8,.51,back-3,.46,.88,.45,'327757');
 B(8,.98,back-3,.5,.09,.49,'293f37');
 for(let k=0;k<5;k++){
   let x=-6+k*.56;
   B(x,.68,back-2.95,.49,.055,.055,'566369');
   for(let j of [-.22,.22])B(x+j,.35,back-2.95,.055,.68,.055,'566369')
 }
 for(let i=-1;i<=1;i++){
   let u=i*bay;
   B(u,H/2,front-recess/2,3.55,H,recess,'c2d7c6',6);
   B(u,H/2,back,3.4,H,.15,mint,6);
   mapEditor.group('door',()=>{
   B(u,1.19,back-.14,1.95,2.38,.22,rail);
   pane49(u,1.47,back-.27,1.56,1.52,-1,2);
   B(u,2.56,back-.85,3,.16,1.88,'475852');
   });
   B(u,H+.38,back+2,1.4,.74,.85,'b3b7a9');
   for(let k=-1;k<=1;k++)B(u+k*.41,H+.83,back+2,.21,.23,.23,'505958');
   for(let j of [-1,1]){
     let edge=u+j*bay/2;
     if(j===1||i===-1){
       B(edge-j*.1,H/2,front-.82,.23,H,1.66,white,6);
       B(edge-j*.1,H/2,back-.06,.24,H,.28,'50826e')
     }
     B(u+j*4.9,.51,front+.63,5.9,.91,.85,'617d39',5);
     B(u+j*4.9,.49,back-2.46,5.7,.87,.85,'476631',5);
     for(let k=0;k<14;k++){
       let p=u+j*(2.25+k*.405),y=.82+.08*Math.sin(p*7);
       B(p,y,back-2.46,.75,.49,.89,k%3?'648039':'769346',5,1);
       B(p,y,front+.63,.77,.53,.91,'708b3c',5,1)
     }
   }
   for(let l=0;l<levels;l++){
     let floor=.58+l*2.88;
     window49(u,floor+1.48,front,2.1,1.36,1,3);
     if(l)window49(u,floor+.46,back-.08,2.05,1.08,-1,3);
     for(let j of [-1,1]){
       let p=u+j*(bay/4+.86),width=bay/2-1.8;
       B(p,floor,front-.82,width,.16,1.67,'c7c6b8');
       window49(p-j*1.25,floor+1.19,front-recess,1.35,2.21,1,2);
       window49(p+j*1.25,floor+1.5,front-recess,2.04,1.35,1,2);
       B(p+j*.31,floor+.46,front-.09,width-.62,.92,.17,white,6);
       B(p,floor+1.12,front-.09,width,.05,.05,rail);
       for(let k=0;k<=5;k++)B(p+width*(k/5-.5),floor+.58,front-.09,.038,1.11,.04,rail);
       window49(u+j*3.47,floor+1.21,back,1.23,2.14,-1,2);
       window49(u+j*6.38,floor+1.73,back,2.16,1.03,-1,3);
       B(u+j*3.47,floor+1,back-.24,1.47,.05,.05,rail);
       for(let k=-3;k<=3;k++)B(u+j*3.47+k*.225,floor+.56,back-.24,.034,.89,.035,rail)
     }
   }
 }
 for(let j of [-1,1]){
   B(j*W/2,H/2,-D/4,.24,H,D/2,'bfc4b0',6);
   for(let l=0;l<levels;l++){
     mapEditor.group('window',()=>{
     B(j*(W/2+.14),2.13+l*2.88,-3.45,.07,.87,.68,trim);
     B(j*(W/2+.19),2.13+l*2.88,-3.45,.05,.73,.54,'455961',4)
     });
   }
   // Raised green digits on the end wall.
   ['1010111','1010101','1110111','0010001','0010111'].forEach((row,r)=>{
     for(let k=0;k<7;k++)if(row[k]=='1')B(j*(W/2+.04),4.12-r*.14,4.7-j*(k-3)*.106,.06,.145,.11,'367d5d')
   })
 }
}
const modelSeeds=new Map();
for(let [x,z,w,d,a,f,col,name,model] of buildings){
 fixedLevel=elevation(x,z);
 // Repeat glazing and chimney details without changing the environment RNG.
 let detailSeed=seed;
 if(model){
   if(!modelSeeds.has(model))modelSeeds.set(model,seed);
   detailSeed=modelSeeds.get(model)
 }
 function detail(){rand();detailSeed=detailSeed*16807%2147483647;return detailSeed/2147483647}
 let W=w*scale,D=d*scale,H=f==1?4.7:f*2.88+.55,B=frame(x,z,a);
 if(model==='market'||model==='zabka'){
   H=model==='market'?6.1:15.8;
   if(model==='market')area(x,z,w,d,a,H+.25);
   else {area(x,z,w,d,a);solid.addSpecial(storeBlocked)}
   shops(x,z,a,W,D,H,B,model==='market');continue
 }
 area(x,z,w,d,a,H+.5);
 if(model==='block49'){
   block49(B,W,D,H,f,col);
   area(x,z,w+4,d+24,a);
   // Preserve the original random sequence for the other buildings and trees.
   for(let i=0;i<167;i++)rand();
   continue
 }
 B(0,H/2,0,W,H,D,'e2d9bf',6);B(0,.36,0,W+.1,.72,D+.1,'797670');B(0,H,0,W+.38,.25,D+.38,'55595c');
 for(let i=0;i<W/7;i++)B(i*7-W/2+2,H+.42,detail()*D*.55-D*.27,1.2,.85,.85,'908d82');
 for(let j of [-1,1]){
 let n=Math.max(3,Math.round(W/3.05)),step=W/n;
 for(let k of [-1,1]){
   let u=k*(W/2-.24);
   B(u,H/2,j*(D/2+.12),.115,H,.13,'59665f');
   for(let y=.45;y<H;y+=2.88)B(u,y,j*(D/2+.12),.15,.06,.17,'343f3b')
 }
 for(let i=0;i<n;i++){
 let u=(i+.5)*step-W/2,v=j*D/2,door=i%6==2;
 if(i%5<2||door)B(u,H/2+.24,v,step,H-.6,.06,col,6);
 for(let level=0;level<f;level++){
 let y=level*2.88+1.92,big=f==1||(!level&&name=='Żabka'),width=big?step-.22:door?1.15:1.75;
 if(big)y=2.2;
 mapEditor.group(door&&!level?'door':'window',()=>{
 B(u,y,v+j*.07,width+.16,big?2:1.56,.14,'f4f1de');
 B(u,y,v+j*.15,width,big?1.83:1.4,.045,['40505b','687580','344452','899092'][Math.floor(detail()*4)],4);
 B(u,y,v+j*.19,.07,big?1.9:1.46,.06,'f4f2e7');
 B(u,y-.77,v+j*.19,width+.25,.07,.29,'d8d6ca');
 if(door&&!level){B(u,1.15,v+j*.23,1.5,2.3,.14,'3c4748',4);B(u,2.65,v+j*.67,2.6,.15,1.65,'797778');
   for(let k of [-.77,0,.77])B(u+k,1.15,v+j*.32,.075,2.31,.07,'364d49');
   B(u,.29,v+j*.32,1.53,.5,.07,'405450');
   B(u+.14,1.12,v+j*.39,.04,.45,.065,'c2b9a2');
   B(u-.96,1.34,v+j*.125,.22,.33,.15,'464545');
   B(u,2.5,v+j*.52,.55,.09,.24,'fff3c8',93)
 }
 });
 if(level&&i%4==1&&j==1&&W>20){B(u,y-.95,v+j*.65,2.82,.15,1.38,'bcb8ae');B(u,y-.46,v+j*1.28,2.74,.91,.09,col);for(let k of [-1,1])B(u+k*1.34,y-.46,v+.67,.08,.91,1.25,'dbd6ca')}
 }}
 B(j*W/2,H/2,0,.09,H-.18,D-.16,col,6);
 for(let l=0;l<f;l++)mapEditor.group("window",()=>{B(j*(W/2+.08),1.9+l*2.88,0,.13,1.55,1.35,'eee9de');B(j*(W/2+.16),1.9+l*2.88,0,.04,1.39,1.2,'586571',4)});
 if(name){let y=name=='JUBILATKA'?4.98:3.47,v=j*(D/2+.31);
 B(0,y,v,Math.min(W,12),1.08,.14,name=='Żabka'?'218a45':col);
 let ctx=document.createElement('canvas').getContext('2d');ctx.canvas.width=140;ctx.canvas.height=16;ctx.font='bold 14px Arial';ctx.fillText(name,1,13);let data=ctx.getImageData(0,0,140,16).data;
 for(let q=0;q<2240;q++)if(data[q*4+3]>100)B(j*(q%140-ctx.measureText(name).width/2)*.074,y+(8-Math.floor(q/140))*.074,v+j*.09,.075,.075,.05,'fffcee')
 }
 }}
fixedLevel=null;
for(let i=0;i<2100;i++){
 let x=110+rand()*710,z=30+rand()*550;
 if(!inside(x,z)||clear.hit(x,z,3))continue;
 if(x>172&&x<229&&z>235&&z<305)continue;
 if(x>223&&x<284&&z>381&&z<467)continue;
 if(x>230&&z>150&&x<690&&z<460&&rand()<.78)continue;
 let h=8+rand()*13,c=pick(['445d32','597238','304d32','72823d']),pine=rand()<.68;
 forestTrees.push([x,z]);
 mapEditor.group('tree',()=>{
 let trunk=h*(pine?.75:.51)+.95;
 box(x,trunk/2,z,.39,trunk,.38,'795d43',0,9);
 for(let k=0;k<5;k++){
   let a=k*137+x*11,l=1.65+.24*k,d=l*.345/scale;
   box(x+d*Math.cos(a*rad),h*(pine?.75:.51)-l*.5+.43*k,z+d*Math.sin(a*rad),.19,l,.18,'72513d',a,7);
   box(x+d*.25*Math.cos(a*rad),.27,z+d*.25*Math.sin(a*rad),.22,.6,.21,'685440',a+180,7)
 }
 for(let j=0;j<7;j++){
   let w=2+rand()*3.5,X=x+rand()*9-4.5,Y=h*(pine?.75:.51)+rand()*3,Z=z+rand()*9-4.5;
   box(X,Y,Z,w,w*.86,w,c,0,5,1);
   if(j%2===0)box(X+w*.67*Math.cos(j),Y+w*.24,Z+w*.67*Math.sin(j),w*.56,w*.49,w*.58,c,0,5,1)
 }
 if(h<14&&!clear.hit(x,z,5)){
   for(let j=0;j<5;j++)box(x+1.9*Math.cos(j*2.4),.48+.12*j,z+1.9*Math.sin(j*2.4),1.46,1.16,1.38,j%2?'75893f':'556f36',0,5,1)
 }
 });
}
for(let [x,z] of [[420,412],[448,374],[520,355],[495,290],[290,252],[300,471],[221,317],[600,210],[341,232],[540,418]]){
 let B=frame(x,z,-17);mapEditor.group("lamp",()=>{B(0,3,0,.13,6,.13,'47494a');B(.4,6,0,1.1,.16,.4,'626564');B(.68,5.9,0,.61,.09,.34,'fff1ce',92);
 });bench(B,2,0)
}
for(let i=0;i<10600;i++){
 let x=115+rand()*695,z=35+rand()*540;
 if(!inside(x,z)||clear.hit(x,z,.6))continue;
 let h=.09+rand()*.16;
 box(x,-.025,z,h*2.7,h,h*2.7,pick(['81903b','bcc35a','78883a','a6ad48']),rand()*360,8,2)
}
makeDistrict();
buildingScene=false;
