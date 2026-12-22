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
     const start=batches[0].length;
     galleryBlocks.build(gallery);markBuilding(start);continue
   }
   if(p.length===16&&Math.hypot(e+268.6,s-218.9)<.1){oldChurch298();continue}
   if(p.length===17&&Math.hypot(e+290.25,s-313)<.1){market305(p);continue}
   if(church){largeChurch015(p);continue}
   if(p.length===4&&Math.hypot(e+461.75,s-336.65)<.1){fishing394(p);continue}
   const col=school?'e5c992':water?'b5dce0':kind==='m'?pick(['d9d3bb','e5dec7','d6d7bf']):'baa998';
   if(p.length===4&&Math.hypot(e+471.3,s-374.25)<.1){postOffice393();continue}
   fixedLevel=elevation(X,Z);
   const top=H;
   const start=batches[0].length;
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
   markBuilding(start);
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
   if(solid.hit(x,z,4,1))continue;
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
const garages=[];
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
