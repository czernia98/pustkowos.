// Driving lanes: road polylines, the pre-computed driving lines and the reserved junctions.
// Distances on the driving lines are metres. Lane offsets are plan pixels.
function roadPoints(n){
 const [, ...p]=roads[n],out=[];
 for(let i=0;i<p.length;i+=2)out.push([p[i],p[i+1]]);
 return out
}
function lane(points,offset=3.9){
 const dense=[];
 for(let i=0;i<points.length;i++){
   const [u,v]=points[i];
   if(i){
     const [a,b]=points[i-1],len=Math.hypot(u-a,v-b);
     if(len>25){
       const k=11/len;
       dense.push([a+(u-a)*k,b+(v-b)*k],[u+(a-u)*k,v+(b-v)*k])
     }
   }
   dense.push([u,v])
 }
 points=dense;
 return points.map(([x,z],i)=>{
   const a=points[i-1]||points[i],b=points[i+1]||points[i];
   const left=Math.hypot(x-a[0],z-a[1])||1,right=Math.hypot(b[0]-x,b[1]-z)||1;
   const dx=(x-a[0])/left+(b[0]-x)/right,dz=(z-a[1])/left+(b[1]-z)/right;
   const len=Math.hypot(dx,dz);
   const r=offset/planScale/len*(i&&i<points.length-1?Math.min(1.5,2/len):1);
   return [x-dz*r,z+dx*r]
 })
}
const planPoint=(x,z)=>[x/planScale,(z-27)/planScale];
function drivingLine(points){
 const nodes=[],lengths=[];
 function add(q){
   const p=nodes.at(-1),d=p?Math.hypot(q[0]-p[0],q[1]-p[1])*scale:0;
   if(p&&d<.001)return;
   nodes.push(q);lengths.push((lengths.at(-1)||0)+d)
 }
 add(points[0]);
 for(let i=1;i<points.length-1;i++){
   const p=points[i];
   function trim(q){
     const u=q[0]-p[0],v=q[1]-p[1],k=Math.min(.46,9/(Math.hypot(u,v)||1));
     return [p[0]+u*k,p[1]+v*k]
   }
   const a=trim(points[i-1]),b=trim(points[i+1]);
   for(let j=0;j<=8;j++){
     const t=j/8,s=1-t;
     add([s*s*a[0]+2*t*s*p[0]+t*t*b[0],s*s*a[1]+2*t*s*p[1]+t*t*b[1]])
   }
 }
 add(points.at(-1));
 const length=lengths.at(-1);
 function at(d){
   d=clamp(d,0,length);
   let i=1,h=nodes.length-1;
   while(i<h){const mid=(i+h)>>1;if(lengths[mid]<d)i=mid+1;else h=mid}
   const t=(d-lengths[i-1])/(lengths[i]-lengths[i-1]);
   return [nodes[i-1][0]*(1-t)+nodes[i][0]*t,nodes[i-1][1]*(1-t)+nodes[i][1]*t]
 }
 return {length,at}
}
const mainStreet=roadPoints(0),westStreet=roadPoints(3),crossStreet=roadPoints(4);
const throughLines=[
 mainStreet,[...mainStreet.slice(0,2),...westStreet.slice(1)],
 [westStreet.at(-1),westStreet[3],crossStreet[0],...crossStreet.slice(1)],
 [...mainStreet.slice(0,3),...roadPoints(5).slice(1),...crossStreet.slice(2)],
 [mainStreet[0],mainStreet[1],westStreet[1],...crossStreet],
 [...crossStreet.slice(0,16),...roadPoints(8).slice(1),...roadPoints(9).slice(1)].reverse().concat([westStreet[1],mainStreet[1],mainStreet[0]])
].flatMap((p,i)=>[p,p.slice().reverse()].map(q=>drivingLine(lane(q,i?3.9:5.1))));
function parkingLines(b){
 const west=b.row===0,side=west||b.row===16?-1:1;
 const dock=[b.x,b.z],aisle=[b.x-side*Math.sin(b.a)*14/planScale,b.z+side*Math.cos(b.a)*14/planScale];
 const approach=west?[mainStreet[0],mainStreet[1],westStreet[1],planPoint(243,360)]:
   [westStreet[4],...roadPoints(6).slice(0,6)];
 const leave=west?[planPoint(260,410),...westStreet.slice(2)]:
   [...roadPoints(6).slice(0,6).reverse(),westStreet[2],westStreet[1],mainStreet[1],mainStreet[0]];
 // Back out in an arc so the bonnet points down the outbound lane.
 const outbound=lane(leave),dx=outbound[0][0]-aisle[0],dz=outbound[0][1]-aisle[1];
 const k=5/Math.hypot(dx,dz),tail=[aisle[0]-dx*k,aisle[1]-dz*k];
 return {enter:drivingLine([...lane(approach),aisle,dock]),
   reverse:drivingLine([dock,aisle,tail]),exit:drivingLine([tail,...outbound]),
   walk:west?[planPoint(220,385),planPoint(211,365),planPoint(222,403)]:
     b.row===15?[planPoint(575,529),planPoint(544,530),planPoint(557,501)]:
     [planPoint(611,582),planPoint(645,580),planPoint(666,574)]}
}
// Reserve the junction before entering, including while yielding to the player.
const junctions=[[215,268],[273,449],[341,648],[489,179],[540,370],[1053,600],[1178,405],[572,562]].map(([u,v])=>({pos:planPoint(u,v)}));
function junctionLimit(c){
 for(const node of junctions){
   const [u,v]=node.pos,d=Math.hypot(c.x-u,c.z-v)*scale;
   if(d>11||node.owner===c)continue;
   const [a,b]=c.line.at(c.travel+4);
   if(Math.hypot(a-u,b-v)*scale>=d)continue;
   if(node.owner&&node.owner.speed===0&&d<9){
     // A car already in the junction clears it before the queue behind it.
     const [f,r]=localCar(node.owner,c.x,c.z);
     if(f>0&&Math.abs(r)<2.1&&Math.cos(node.owner.dir-c.dir)>.68)node.owner=c
   }
   if(node.owner&&node.owner!==c)return Math.sqrt(7*Math.max(0,d-8));
   node.owner=c
 }
 return Infinity
}
