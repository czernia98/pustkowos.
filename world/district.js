// Local east / south metres relative to 21.510 E, 50.116 N.
const localMap=(e,s)=>[440+e/scale,222+s/scale];
const boundary=district.bounds.map(p=>localMap(...p));
const heightGrid=district.heights;
function elevation(X,Z){
 const u=Math.max(0,Math.min(314.999,((X-440)*scale+680)/4));
 const v=Math.max(0,Math.min(269.999,((Z-222)*scale+360)/4));
 const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,k=i+j*316;
 const A=heightGrid[k],B=heightGrid[k+1],C=heightGrid[k+316],D=heightGrid[k+317];
 return (a+b<=1?A+(B-A)*a+(C-A)*b:D+(C-D)*(1-a)+(B-D)*(1-b))*.01
}
const worldH=(x,z)=>churchGround(x/scale+470,z/scale+310);
let fixedLevel=null;
const landVertices=[],roofVertices=[];
function buildGround(){
 for(let j=0;j<270;j++)for(let i=0;i<315;i++){
   const k=i+j*316,x=i*4-680-30*scale,z=j*4-360-88*scale;
   const a=heightGrid[k]*.01,b=heightGrid[k+1]*.01,c=heightGrid[k+316]*.01,d=heightGrid[k+317]*.01;
   const dx=(a+c-b-d)/8,dz=(a+b-c-d)/8;
   landVertices.push(x,a,z,dx,1,dz,x+4,b,z,dx,1,dz,x,c,z+4,dx,1,dz,
     x+4,b,z,dx,1,dz,x+4,d,z+4,dx,1,dz,x,c,z+4,dx,1,dz)
 }
}
// B393. Local +v faces the street, +u faces the access road.
const postAngle=-Math.atan2(5.3,27.7);
function postPoint(u,v){
 const c=Math.cos(postAngle),s=Math.sin(postAngle);
 return localMap(-471.3+c*u-s*v,374.25+s*u+c*v)
}
// Junction west of B393, in metres east along the main road and north up the side street.
function postCorner(e,n){
 const length=Math.hypot(167,34);
 return localMap(-483+(167*e-34*n)/length,419-(34*e+167*n)/length)
}
let postAccess,postGravel,postPaving;
function districtRoads(){
 for(const [type,points] of district.lines){
   const p=points;
   // Separate the sidewalk from the carriageway and round the corner towards B393.
   if(type==='pedestrian'&&p.length===2&&p[0][0]===-517&&p[0][1]===252&&p[1][0]===-483&&p[1][1]===419){
     roads.push([5.8/scale,...p.flatMap(v=>localMap(...v))]);
     const walk=[postCorner(4.3,Math.hypot(167,34)),postCorner(4.3,7),
       postCorner(4.7,6),postCorner(5.8,5.25),postCorner(30.8,6.1)];
     paths.push([2.1/scale,...walk.flat()]);
     continue
   }
   const foot=['path','footway','pedestrian','cycleway','track'].includes(type);
   const width=foot?2.1:type==='tertiary'?6.6:type==='service'?4.1:5.5;
   let run=[];
   function finish(){if(run.length>2)(foot?paths:roads).push([width/scale,...run]);run=[]}
   for(let j=1;j<p.length;j++){
     let [x,z]=p[j-1],[u,v]=p[j],n=Math.ceil(Math.hypot(u-x,v-z)/5);
     for(let k=0;k<n;k++){
       let a=x+(u-x)*(k+.5)/n,b=z+(v-z)*(k+.5)/n;
       if(a> -108&&a<149&&b>-75&&b<141){finish();continue}
       if(!run.length)run.push(...localMap(x+(u-x)*k/n,z+(v-z)*k/n));
       run.push(...localMap(x+(u-x)*(k+1)/n,z+(v-z)*(k+1)/n))
     }
   }
   finish()
 }
 // From the street between B292 and B295, past B304 and the shop to B393.
 const gravel=[[-476.6,220.96],[-474.3,230],[-473.2,238],[-473.9,248],
   [-474.6,264],[-474.1,284],[-474.8,301],[-477.1,310],[-476.1,316],
   fishingWorld(-13,-4.65),fishingWorld(6,-4.65),[-463.5,359],[-459.4,380]];
 const paving=[[-458.1,386.8],[-452.5,411.58]];
 const route=(width,points)=>[width/scale,...points.flatMap(v=>localMap(...v))];
 postGravel=route(4.1,gravel);
 postPaving=route(2.5,[gravel[gravel.length-1],...paving]);
 postAccess=route(4.1,[...gravel,...paving]);
 roads.push(postAccess)
}
// Red outline opposite B304. u follows the row south, v points towards the gravel road.
const garageAngle=Math.atan2(139,34),garageFront=7.7,garageLength=12*3.45;
function garagePoint(u,v){
 const c=Math.cos(garageAngle),s=Math.sin(garageAngle);
 return localMap(-457.8+c*u-s*v,287.7+s*u+c*v)
}
function paintPostAccess(){
 // Join both ends of the crossing to the sidewalks at the rounded corner.
 for(const landing of [
   [2.1/scale,...postCorner(-15,4.7),...postCorner(-3.55,5.1)],
   [2.1/scale,...postCorner(3.55,5.2),...postCorner(5.8,5.25)]
 ])line(landing,true);
 // Continuous gravel apron from the road to the doors.
 g.beginPath();
 g.moveTo(...garagePoint(-garageLength/2,garageFront));
 g.lineTo(...garagePoint(garageLength/2,garageFront));
 for(const p of [[-477,310],[-474.8,301],[-474.1,284],[-474.5,269]])g.lineTo(...localMap(...p));
 g.closePath();g.fillStyle='#000000';g.fill();
 // Gravel runs continuously from the lane to the shop steps and garage.
 paintRect(...localMap(...fishingWorld(0,-1.5)),9.6/scale,3/scale,FISH_ANGLE,'#000000');
 paintRect(...localMap(...fishingWorld(-6.425,-.9)),3.45/scale,4.8/scale,FISH_ANGLE,'#000000');
 line(postGravel,false,false,'#000000');
 line(postPaving,true,false,'#ffffff');
 line([2.15/scale,...postPoint(0,14.4),...postPoint(0,17.4),...postPoint(10.8,17.4)],true,false,'#ffffff')
}
function sportsSurfaces(){
 paintRect(...localMap(-297.5,213),23/scale,17/scale,-3,'#00ff00');
 paintRect(...localMap(-297,238),39/scale,42/scale,-3,'#00ff00');
 paintRect(...localMap(-271.6,221.66),15.8/scale,24/scale,48.7,'#00ff00');
 paintRect(...localMap(-287.18,325.64),47/scale,11.8/scale,-14.036,'#00ff00');
 for(let i=-5;i<=5;i++)paintRect(...localMap(-287.47+i*2.52,324.52-i*.63),.18/scale,5.6/scale,-14.036,'#808000');
 paintRect(...localMap(-28,393),61/scale,13/scale,-27,'#00ff00');
 paintRect(...localMap(-9,386),19/scale,16/scale,-27,'#00ff00');
 for(const [x,z,w,d,a] of [[3,295,36,16,0],[3,304,8,7,0],[61,260,15,7,-16],[65,261,8,8,0]]){
   paintRect(...localMap(x,z),w/scale,d/scale,a,'#00ff00')
 }
 for(const [type,p] of district.greens){
   let color=({pitch:'#00ffff',stadium:'#ff00ff',swimming_pool:'#0080ff',parking:'#808000',playground:'#00ff00'})[type];
   if(type==="swimming_pool")continue;
   if(!color||p.length>10&&type==='playground')continue;
   g.beginPath();for(const v of p)g.lineTo(...localMap(...v));g.closePath();g.fillStyle=color;g.fill();
   if(type==='pitch'||type==='parking'){
     g.lineWidth=.38/scale;g.strokeStyle='#0000ff';g.stroke()
   }
   if(type==='pitch'&&p.length===5&&!isOrlik(p)){
     const mid=(a,b)=>a.map((v,i)=>(v+b[i])/2);
     let a=mid(p[0],p[1]),b=mid(p[2],p[3]);
     g.beginPath();g.moveTo(...localMap(...a));g.lineTo(...localMap(...b));g.stroke();
     g.beginPath();g.arc(...localMap(...mid(a,b)),Math.min(9,Math.hypot(b[0]-a[0],b[1]-a[1])*.16)/scale,0,Math.PI*2);g.stroke()
   }
 }
}
// Horizontal trapezoids avoid filling concave schoolyards with roof triangles.
function roof(p,h){
 const zs=[...new Set(p.map(v=>v[1]))].sort((a,b)=>a-b);
 function point(x,z){roofVertices.push(x-30*scale,h,z-88*scale,0,1,0)}
 for(let i=1;i<zs.length;i++){
   let a=zs[i-1],b=zs[i],edges=[];
   p.forEach(([x,z],k)=>{
     let [u,v]=p[(k+1)%p.length];
     if(Math.min(z,v)>a||Math.max(z,v)<b)return;
     edges.push([x+(u-x)*(a-z)/(v-z),x+(u-x)*(b-z)/(v-z)])
   });
   edges.sort((l,r)=>l[0]+l[1]-r[0]-r[1]);
   for(let j=1;j<edges.length;j+=2){
     const [l,L]=edges[j-1],[r,R]=edges[j];
     point(l,a);point(L,b);point(r,a);point(r,a);point(L,b);point(R,b)
   }
 }
}
function makeDistrict(){
 // Level the immediate pool deck before generating terrain triangles.
 for(let j=190;j<=220;j++)for(let i=150;i<=176;i++){
   let x=i*4-680+26.25,z=j*4-360-466;
   if(Math.abs(x*.88295-z*.46947)<35&&Math.abs(x*.46947+z*.88295)<20)heightGrid[j*316+i]=193
 }
 // The terrain survey interpolates through the walls. Level the entrance apron.
 for(let j=178;j<199;j++)for(let i=154;i<178;i++){
   const x=i*4-680+18,z=j*4-360-415;
   const u=x*.891-z*.454,v=x*.454+z*.891;
   if(u>-30&&u<30&&v>=-30&&v<=19)heightGrid[j*316+i]=201
 }
 levelOrlik();levelChurchSteps();buildGround();
 buildNemo();outdoorPool();garageRow304();
 for(const {p,H,kind} of district.structures){
   const xs=p.map(a=>a[0]),zs=p.map(a=>a[1]);
   const e=(Math.min(...xs)+Math.max(...xs))/2,s=(Math.min(...zs)+Math.max(...zs))/2;
   if(e>-106&&e<140&&s>-68&&s<138&&['m','h'].includes(kind))continue;
   const [X,Z]=localMap(e,s),church=Math.hypot(e+297,s-238)<6,school=kind==='k',water=kind==='pool';
   const gallery=galleryBlocks.match(e,s);
   if(gallery){
     rand(); // Preserve the material draw used by the original residential facade.
     galleryBlocks.build(gallery);continue
   }
   if(p.length===16&&Math.hypot(e+268.6,s-218.9)<.1){oldChurch298();continue}
   if(p.length===17&&Math.hypot(e+290.25,s-313)<.1){market305(p);continue}
   if(church){largeChurch015(p);continue}
   if(p.length===4&&Math.hypot(e+461.75,s-336.65)<.1){fishing394(p);continue}
   const col=school?'e5c992':water?'b5dce0':kind==='m'?pick(['d9d3bb','e5dec7','d6d7bf']):'baa998';
   if(p.length===4&&Math.hypot(e+471.3,s-374.25)<.1){postOffice393();continue}
   fixedLevel=elevation(X,Z);
   const top=H;
   roof(p,top+fixedLevel);
   for(let i=0;i<p.length;i++){
     let [a,b]=p[i],[u,v]=p[(i+1)%p.length],L=Math.hypot(u-a,v-b);
     if(L<.05)continue;
     const ang=Math.atan2(v-b,u-a)/rad,[x,z]=localMap((a+u)/2,(b+v)/2),B=frame(x,z,ang);
     const low=Math.min(-1,elevation(x,z)-fixedLevel-1);
     B(0,(top+low)/2,0,L+.08,top-low,.27,col,6);
     area(x,z,L/scale,1,ang,top);
     if(L>3)B(0,top-.12,0,L+.1,.24,.41,'515966');
     if(L>3&&H>3.7&&kind!=='t'){
       let n=Math.max(1,Math.floor(L/3.5)),floors=water?1:Math.min(6,Math.max(1,Math.round(H/3.3)));
       for(let j=0;j<n;j++)for(let l=0;l<floors;l++){
         const f=(j+.5)*L/n-L/2,h=(l+.52)*H/floors;
         if(L>9&&!l&&Math.abs(f)<.8)continue;
         mapEditor.group('window',()=>{
         B(f,h,0,water?2.9:1.75,water?3.8:1.52,.32,'ecede5');
         B(f,h,0,water?2.72:1.61,water?3.64:1.37,.35,'425d71',4);
         B(f,h,0,.07,1.42,.37,'eeeeea')
         });
       }
       if(L>9){
         mapEditor.group("door",()=>{
         if(n%2){
           const h=.52*H/floors;
           B(0,h,0,water?2.9:1.75,water?3.8:1.52,.32,'ecede5');
           B(0,h,0,water?2.72:1.61,water?3.64:1.37,.35,'425d71',4);
           B(0,h,0,.07,1.42,.37,'eeeeea')
         }
         B(0,1.14,0,1.45,2.29,.43,'39494b');
         B(0,2.42,0,2.43,.16,2.6,water?'268096':'707674')
         });
       }
       if(water)B(0,top-.53,0,L,.77,.44,'217ea8')
     }
   }
   fixedLevel=null
 }
 for(const [type,p] of district.greens){
   if(type==='bleachers'){
     const [x,z]=localMap(-193,465),B=frame(x,z,64);
     for(let i=0;i<7;i++)B(0,.19*i,3-i,42,.49,1.04,i%2?'377bb0':'e5e3d8')
   }
   if(type!=='pitch'||p.length!==5||isOrlik(p))continue;
   for(const i of [1,3]){
     const [a,b]=p[i],[u,v]=p[i+1],B=frame(...localMap((a+u)/2,(b+v)/2),Math.atan2(v-b,u-a)/rad);
     for(const j of [-3.6,3.6])B(j,1.2,0,.13,2.4,.13,'ffffff');
     B(0,2.4,0,7.35,.13,.13,'ffffff');
     for(let k=-12;k<=12;k++)B(k*.3,1.15,-1.2,.027,2.3,.027,'e6e9df');
     for(let k=0;k<=8;k++)B(0,.29*k,-1.2,7.2,.026,.026,'e6e9df');
     for(let j of [-3.6,3.6])B(j,2.36,-.6,.06,.06,1.2,'ffffff')
   }
 }
 buildOrlik();sportsQuarter();stadiumFence();postGarden393();
 const pixels=g.getImageData(0,0,4096,4096).data;
 for(const [e,s,h] of district.trees){
   if(Math.hypot(e+297,s-238)<20)continue;
   const shopX=e+288.5,shopZ=s-320.35;
   if(Math.abs(.97014*shopX-.24254*shopZ)<23&&Math.abs(.24254*shopX+.97014*shopZ+3)<14)continue;
   const U=(e+53.5)*.891-(s-341.5)*.454,V=(e+53.5)*.454+(s-341.5)*.891;
   if(U>-46&&U<20&&V<36&&V>(U<-21?-16:-36))continue;
   if((e>-63&&e<12&&s>436&&s<498)||(e>-52&&e<15&&s>387&&s<444)||(e>-15&&e<21&&s>298&&s<365)||(e>51&&e<71&&s>260&&s<274))continue;
   const [x,z]=localMap(e,s);
   if(solid.some(test=>test(x,z,4,1)))continue;
   const ix=Math.floor((x+1200)*atlasScale),iz=Math.floor((z+700)*atlasScale);
   if(pixels[(iz*4096+ix)*4+3])continue;
   // These two surveyed trees form the pair of tall pines in front of the post office.
   if((e===-472&&s===399)||(e===-469&&s===397)){
     postPine(x,z,h+3);
     continue
   }
   forestTrees.push([x,z]);
   mapEditor.group('tree',()=>{
   box(x,h*.32,z,.33,h*.68,.33,'674a39',0,9);
   const w=Math.min(8,h*.54);
   box(x,h*.7,z,w,h*.62,w,pick(['436139','526d38','304d39','658342']),0,5,1)
   });
 }
 galleryBlocks.plant(pixels);
 scatterMushrooms(pixels);
}
// Origin at the threshold. Positive forward distance points out onto the apron.
const garages=[];
function garageShell(x,z,a,width,depth,height,color){
 const g={x,z,dir:a+Math.PI,width,depth,level:fixedLevel,open:0,parts:[]};
 garages.push(g);
 const G=frame(x,z,a/rad);
 for(const side of [-1,1])G(side*(width/2-.04),height/2,-depth/2,.08,height,depth,color,13);
 G(0,(height-.13)/2,-depth+.04,width,height-.13,.08,color,13);
 // Keep the entire footprint reserved for scenery, even while the doors are open.
 const c=Math.cos(a),s=Math.sin(a);
 area(x+s*depth/2/scale,z-c*depth/2/scale,width/scale,depth/scale,a/rad);
 solid.push((X,Z,r=0,Y=1)=>{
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
function postPine(x,z,h){
 forestTrees.push([x,z]);
 mapEditor.group('tree',()=>{
   const B=frame(x,z,0);
   B(0,h*.36,0,.41,h*.75,.41,'654532',9);
   B(0,h*.785,0,.28,h*.23,.28,'a56b44',9);
   for(let i=0;i<8;i++){
     const a=i*2.4+x,r=i<5?1.55:.75;
     frame(x,z,a/rad)(.7,h*.72+i*.39,0,.13,2.1,.13,'80593e',7,1);
     B(r*Math.cos(a),h*.79+i*.42,r*Math.sin(a),3.7,3.2,3.55,i%2?'435b35':'314e32',5,1)
   }
 })
}
function postGarden393(){
 for(const [u,v,h] of [[-11.7,16.3,14],[5.3,25.9,17],[8.1,21.5,15],[7.7,30,16]])
   postPine(...postPoint(u,v),h);
 // Short sections follow the sloping lawn and can be moved individually in the editor.
 function hedge(u,v,angle){
   const B=frame(...postPoint(u,v),angle);
   mapEditor.group('hedge2',()=>{
     B(0,.14,0,1.9,.38,.55,'354629');
     B(0,.59,0,2.03,.82,.87,'365529',90)
   })
 }
 for(let i=0;i<10;i++)hedge(-12+2*i,32.8,postAngle/rad);
 for(let i=0;i<12;i++)hedge(-13,31.8-2*i,postAngle/rad+90);

 // Beyond the trimmed corner the hedge runs up the street and turns towards B292.
 // Keep its irregular profile stable without affecting the district's random sequence.
 let seed=292;
 const next=()=> (seed=seed*16807%2147483647)/2147483647;
 const yaw=-Math.atan2(34,167)/rad;
 function roughHedge(e,n,angle){
   const B=frame(...postCorner(e,n),angle+next()*5-2.5);
   const height=.89+.34*next(),sparse=next()<.14;
   mapEditor.group('hedge2',()=>{
     B(0,.14,0,1.92,.34,.54,'41452a');
     for(const side of [-1,1]){
       const worn=sparse&&side===1;
       const h=worn ? .3+next()*.22 : height+next()*.18;
       const x=side*(.46+.08*next()),z=.2*next()-.1;
       const color=worn?'757041':next()<.35?'526532':'365627';
       B(x,h/2+.1,z,.99+next()*.11,h,.77+.24*next(),color,90);
       B(x+.22*next()-.11,h+.05,z,.69+.26*next(),.3+.24*next(),.8,color,5,1);
       if(worn)B(x,.49,z,.046,.8,.046,'796040',7,1)
     }
   })
 }
 for(let n=34;n<=184;n+=2){
   if(n===124||n===126)continue; // Passage opposite B304.
   roughHedge(7.25+.17*Math.sin(n*.27),n,yaw-90)
 }
 for(let e=8;e<=26;e+=2)roughHedge(e,185+.05*(e-8),yaw)
}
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
// B305. The street frontage follows vertices 14–16 of the cadastral outline.
function market305(p){
 const angle=-Math.atan(.25)/rad,c=Math.cos(angle*rad),s=Math.sin(angle*rad);
 const point=(u,v)=>localMap(-288.5+c*u-s*v,320.35+s*u+c*v);
 const B=frame(...point(0,0),angle),metal='514542',red='bf3030',silver='a3a5a1';
 const barrier=(u,v,w,d,h)=>area(...point(u,v),w/scale,d/scale,angle,h);
 fixedLevel=elevation(...point(0,0));
 roof(p,fixedLevel+3.46);
 p.forEach(([x,z],i)=>{
   const [X,Z]=p[(i+1)%p.length],L=Math.hypot(X-x,Z-z),a=Math.atan2(Z-z,X-x)/rad;
   const mid=localMap((x+X)/2,(z+Z)/2);
   frame(...mid,a)(0,1.27,0,L+.08,4.52,.23,'c4b8a2',6);
   area(...mid,L/scale,.27/scale,a,3.54)
 });
 // Separate pitched sections, with raised centre, gutters and ridge caps.
 for(const [l,r,lift] of [[-20.8,-1.7,0],[-1.7,14.9,.26],[14.9,20.8,0]]){
   const u=(l+r)/2,w=r-l;
   for(const j of [-1,1]){
     const v=-7.65+j*4.1;
     B(u,4.62+lift,v,w,.19,8.2,'ad523e',j===1?67:68);
     B(u,3.38+lift,-7.65+j*8.15,w,.14,.15,metal);
     for(const k of [l+.09,r-.09])B(k,3.92+lift,v,.17,1.34,8.18,'c5b9a2',j===1?69:70)
   }
   B(u,5.82+lift,-7.65,w,.21,.23,'a94932');
   B(u,3.36+lift/2,-.01,w,.32+lift,.31,'775041')
 }
 for(let i=0;i<13;i++)for(let row=0;row<(i<6?2:1);row++){
   const v=-6.66+row*1.65;
   B(-17.7+1.12*i,3.79-.28*v,v,1.1,.07,1.62,'243444',71)
 }
 for(let [u,v,w] of [[1,-5.7,1.09],[4.12,-4.88,.59],[12,-6.8,.33],[-10,-9,.45]]){
   B(u,5.17,v,w,2.4,.88,'9f4734',6);B(u,6.39,v,w+.15,.1,1.02,'5a3830');
   for(let j of [-1,0,1])B(u+j*w*.29,6.17,v+.45,w*.17,.19,.04,'402f2b')
 }
 B(-3,3,.177,34,.34,.09,red);B(9.96,1.43,.157,9.7,3.42,.07,'cf853e',6);
 B(-.2,.26,.192,40.5,.58,.09,'918984');
 for(const u of [-4.3,5.12,15.2,-19.8])B(u,1.56,.27,.12,3.68,.13,metal);
 for(const u of [-10.2,-6.28,-2.36,1.56]){
   B(u,2.7,.21,2.86,.8,.14,metal);B(u,2.7,.29,2.71,.66,.05,'172331');
   B(u,2.7,.33,.06,.66,.04,silver);B(u,2.29,.31,3,.069,.29,metal);
   B(u+1.72,2.22,.25,.16,.22,.13,'f2dfbe')
 }
 B(-3.92,.98,.26,17.1,.07,.07,metal);
 B(-15.9,1.46,.21,6.65,3.16,.19,red);
 for(let i=0;i<6;i++){
   const u=-18.37+i*.99;
   B(u,1.29,.34,.99,2.76,.11,metal);B(u,1.3,.41,.902,2.57,.05,'324858',4);
   B(u,2.38,.46,.91,.095,.03,metal);
   B(u,.29,.46,.91,.18,.03,metal);
   B(u,1.05,.45,.91,.047,.03,'d9d4c8');
   if(i===2||i===3)B(u+(i===2?.37:-.37),1.25,.48,.04,.48,.065,silver)
 }
 for(let i=0;i<2;i++){
   let u=7.61+3.63*i;
   B(u,1.9,.24,2.77,2.16,.1,metal);B(u,1.9,.307,2.6,2,.05,'ffffff',72+i);
   B(u,1.9,.35,.058,2.12,.04,silver)
 }
 B(9.42,1.55,.23,.81,1.8,.08,red);B(9.42,1.6,.29,.68,1.17,.06,'e6c382');
 B(17.37,1.19,.174,3.45,2.75,.12,'85898a');
 for(let i=0;i<12;i++)B(17.37,.37+i*.19,.25,3.44,.025,.04,'565b5c');
 fixedLevel=null;
 // Cart shelter on the apron.
 fixedLevel=elevation(...point(-16.9,5.1));
 barrier(-16.9,5.1,2.7,4.1,2.35);
 for(let j of [-1,1]){
   for(let k of [-1,1])B(-16.9+j*1.33,1.05,5.1+k*2.03,.065,2.53,.066,silver);
   B(-16.9+j*1.33,.75,5.1,.06,.06,4.1,silver)
 }
 B(-16.9,2.33,5.1,2.96,.093,4.47,'dad3bd');
 for(let x of [-17.47,-16.39])for(let i=0;i<8;i++){
   const v=3.59+i*.42;
   B(x,.55,v,.65,.035,.74,'889194');
   for(let j of [-1,1]){
     B(x+j*.31,.89,v,.034,.04,.74,silver);
     B(x+j*.31,.72,v,.028,.33,.033,metal);
     for(let k of [-.22,0,.22])B(x+k,.72,v+j*.36,.02,.35,.02,'919997')
   }
   for(let y of [.56,.74,.87])B(x,y,v+.36,.66,.021,.027,silver);
   B(x,.94,v+.35,.71,.065,.075,red);
   for(let j of [-1,1]){
     B(x+j*.29,.54,v+.25,.032,.8,.04,silver);B(x+j*.29,.14,v+.25,.073,.19,.19,'32343a',0,1);
     B(x+j*.29,.5,v,.04,.038,.76,silver)
   }
 }
 fixedLevel=elevation(...point(11,3.45));
 barrier(11,3.45,1.86,4.4,1.56);
 B(11,.63,3.45,1.85,.72,4.4,'c3c6c6');B(11,1.19,3.78,1.72,.59,3.49,'253643',4);
 B(11,1.51,3.78,1.76,.08,3.51,'c3c6c6');
 for(let j of [-1,1]){
   for(let z of [2.05,4.85]){
     B(11+j*.88,.33,z,.24,.68,.68,'27272b',0,1);
     B(11+j*.99,.33,z,.04,.39,.39,silver,0,1)
   }
   for(let z of [2.06,3.65,4.88,5.48])B(11+j*.86,1.18,z,.071,.6,.095,silver);
   B(11+j*.73,.96,5.66,.25,.53,.04,'ae2024')
 }
 B(11,.64,5.67,.61,.15,.035,'f9f8ef');
 fixedLevel=null;
 for(const [u,v,w,d] of [[20.4,2.55,.08,5.1],[18.07,5.1,4.66,.08],[15.74,4.25,.08,1.7]]){
   B(u,.9,v,w,1.82,d,'7c8585',63);B(u,1.79,v,w,.05,d,silver);
   barrier(u,v,w,d,1.85);
   for(let j of [-1,1])B(u+j*w/2,.83,v+j*d/2,.09,2.04,.09,silver)
 }
}
function marketArtwork(){
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=1024;
 const g=canvas.getContext('2d');
 let seed=305;
 const next=()=> (seed=seed*16807%2147483647)/2147483647;
 g.fillStyle='#45281b';g.fillRect(0,0,768,1024);
 for(let i=0;i<140;i++){
   let x=next()*768,y=next()*512,r=32+next()*48;
   const shade=g.createRadialGradient(x-.32*r,y-.38*r,2,x,y,r);
   shade.addColorStop(0,'#ffe8ac');shade.addColorStop(.24,['#bcdf44','#f7401e','#feb631','#6bae31'][Math.floor(x/192)]);shade.addColorStop(1,'#52250e');
   g.fillStyle=shade;g.beginPath();g.arc(x,y,r,0,7);g.fill();
   g.fillStyle='#40652a';g.beginPath();g.ellipse(x,y-r*.61,20,8,-.4,0,7);g.fill()
 }
 for(let i=0;i<12;i++){
   g.save();g.translate((i%4)*198+93,600+Math.floor(i/4)*176);g.rotate(-.64);
   const shade=g.createLinearGradient(0,-83,0,83);
   shade.addColorStop(0,'#743012');shade.addColorStop(.4,'#e6a14a');shade.addColorStop(1,'#743416');
   g.fillStyle=shade;g.beginPath();g.ellipse(0,0,131,82,0,0,7);g.fill();
   g.fillStyle='#f9cc89';for(let j of [-63,0,63]){g.beginPath();g.ellipse(j,0,11,52,-.41,0,7);g.fill()}g.restore()
 }
 return canvas
}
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
