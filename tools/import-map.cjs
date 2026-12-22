const fs=require('fs'),xml=fs.readFileSync('data/pustkow.osm','utf8'),nodes={},ways=[];
for(let m of xml.matchAll(/<node id="(\d+)"[^>]* lat="([^"]+)" lon="([^"]+)"/g))nodes[m[1]]=[+m[3],+m[2]];
for(let m of xml.matchAll(/<way id="(\d+)"[^>]*>([\s\S]*?)<\/way>/g)){let tags=Object.fromEntries([...m[2].matchAll(/<tag k="([^"]+)" v="([^"]+)"/g)].map(t=>t.slice(1))),p=[...m[2].matchAll(/<nd ref="(\d+)"/g)].map(t=>nodes[t[1]]);ways.push({...tags,p,id:m[1]})}
function center(p){return [0,1].map(i=>{let v=p.map(a=>a[i]);return (Math.min(...v)+Math.max(...v))/2})}
const xy=([x,y])=>[Math.round((x-21.51)*71500),Math.round((50.116-y)*111230)];

const bounds=[[21.501,50.117],[21.508,50.119],[21.5175,50.118],[21.5175,50.112],[21.511,50.1099],[21.502,50.1105]].map(xy);
function within([x,y],p){let ok=false;p.forEach(([a,b],i)=>{const [u,v]=p[(i+1)%p.length];if((b>y)!=(v>y)&&x<a+(u-a)*(y-b)/(v-b))ok=!ok});return ok}
const grid=f=>fs.readFileSync('data/'+f+'.asc','utf8').trim().split(/\r?\n/).slice(5).flatMap(s=>s.trim().split(/\s+/).map(Number));
const dem=grid('grunt'),dsm=grid('dachy');
function sample(x,z,data=dem){
 let i=Math.floor((800.165+.999*x+.0336*z)/2),j=Math.floor((499.892+.999*z-.0336*x)/2);
 return data[j*750+i]
}
let heights=[];
for(let z=-360;z<=720;z+=4)for(let x=-680;x<=580;x+=4){
 let h=0;for(let u of [-1,1])for(let v of [-1,1])h+=sample(x+u,z+v);
 heights.push(Math.round(25*h)-19000)
}
const structures=[];
for(let feature of fs.readFileSync('data/budynki.gml','utf8').split('<wfs:member>').slice(1)){
 const kind=feature.match(/<ewns:RODZAJ>(.*?)</)?.[1];
 for(let [,list] of feature.matchAll(/<gml:exterior><gml:LinearRing><gml:posList>(.*?)</g)){
 const p=[...list.matchAll(/([\d.]+) ([\d.]+)/g)].map(([,n,e])=>{
 let a=e-679387.165,b=n-252878.108;
 return [Math.round((a+.0336*b)*10)/10,Math.round((.0336*a-b)*10)/10]
 }).slice(0,-1);
 const [x,z]=center(p);
 if(!within([x,z],bounds))continue;
 const hs=[];
 for(let [a,b] of p)for(let t of [.22,.5,.75]){
 let u=a+(x-a)*t,v=b+(z-b)*t;
 if(within([u,v],p))hs.push(sample(u,v,dsm)-sample(u,v))
 }
 hs.sort((a,b)=>a-b);
 let H=hs[Math.floor(hs.length*.55)];
 H=H>2&&H<39?Math.round(H*10)/10:kind==='m'?7:4;
 if(x>-107&&x<139&&z>-68&&z<138)console.log(kind,Math.round(x),Math.round(z),H);
 structures.push({p,H,kind})
 }}
const lines=ways.filter(w=>w.highway).map(w=>[w.highway,w.p.map(xy)]);
const greens=ways.filter(w=>w.natural==='wood'||w.leisure||w.amenity==='parking').map(w=>[w.natural||w.leisure||w.amenity,w.p.map(xy)]);
console.log(structures.length,Math.min(...heights),Math.max(...heights),dem.length,dsm.length);
const trees=[];
let seed=3617;const rand=()=> (seed=seed*16807%2147483647)/2147483647;
for(let a=-640;a<536;a+=10)for(let b=-335;b<678;b+=10){
 const x=Math.round(a+rand()*9),z=Math.round(b+rand()*9);
 if(!within([x,z],bounds)||x>-121&&x<155&&z>-76&&z<150)continue;
 const h=sample(x,z,dsm)-sample(x,z);
 if(h>4&&h<36)trees.push([x,z,Math.round(h)])
}
fs.writeFileSync('data/geodata.js','// GUGiK NMT + NMPT, EGiB powiat debicki, roads and land use (c) OpenStreetMap contributors ODbL\nconst district='+JSON.stringify({bounds,structures,lines,greens,heights,trees})+';');
