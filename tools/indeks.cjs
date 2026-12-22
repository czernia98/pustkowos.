const fs=require('fs');
const src=['world/map.js','data/geodata.js','world/stadion.js','world/district.js'].map(f=>fs.readFileSync(f,'utf8')).join('\n');
const {roads,paths,aisles,parking,buildings,district,sportsBuildings,solarRows}=Function(src+';districtRoads();return {roads,paths,aisles,parking,buildings,district,sportsBuildings,solarRows}')()
const objects=[],r=v=>Math.round(v*100)/100,local=(x,z)=>[r((x-440)*.44),r((z-222)*.44)];
function rect([x,z,w,d,a]){
 const t=a*Math.PI/180;
 return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>local(x+(i*w*Math.cos(t)-j*d*Math.sin(t))/2,z+(i*w*Math.sin(t)+j*d*Math.cos(t))/2))
}
function center(p){return [0,1].map(i=>{let v=p.map(a=>a[i]);return r((Math.min(...v)+Math.max(...v))/2)})}
function add(p,source,name=''){
 let [x,y]=center(p),id='B'+String(objects.length+1).padStart(3,'0');
 objects.push({id,x,y,p,source,name})
}
buildings.forEach((b,i)=>add(rect(b),'world/map.js #'+i,({1:'Żabka',9:'Blok 49',12:'Jubilatka'})[i]||b[7]))
const names={112:'Kościół',424:'Szkoła • część wschodnia',425:'Szkoła • część zachodnia',136:'Szkoła • 34a',57:'Szkoła • klasy 1–3'};
const rest=[];
district.structures.forEach(({p},i)=>{
 const [e,s]=center(p),{kind}=district.structures[i];
 if(e>-106&&e<140&&s>-68&&s<138&&['m','h'].includes(kind))return;
 rest.push({p,i,e,s})
})
for(let i of [112,424,425,136,57])add(rest.find(o=>o.i===i).p,'data/geodata.js #'+i,names[i]);
add(district.greens.find(([k,p])=>k==='swimming_pool'&&p.length>6)[1].slice(0,-1),'world/district.js NEMO','Baseny NEMO');
rest.sort((a,b)=>Math.floor(a.s/65)-Math.floor(b.s/65)||a.e-b.e);
for(let {p,i} of rest)if(!names[i])add(p,'data/geodata.js #'+i,i===111?'Stary kościół':'')
add(sportsBuildings[0],'world/stadion.js 36C','Bank Spółdzielczy • 36C')
add(sportsBuildings[1],'world/stadion.js 36B','Ośrodek zdrowia • 36B')
fs.writeFileSync('data/numery-budynkow.json',JSON.stringify(objects,null,1))
let out='';
const points=p=>p.map(a=>a.join(',')).join(' ');
function poly(p,c){out+='<polygon points="'+points(p)+'" fill="'+c+'"/>'}
out+='<rect x="-710" y="-415" width="1320" height="1170" fill="#ecf1ee"/><defs><clipPath id="limit"><polygon points="'+points(district.bounds)+'"/></clipPath></defs><g clip-path="url(#limit)">';
poly(district.bounds,'#faf7ed');
for(let [x,z,h] of district.trees)out+='<circle cx="'+x+'" cy="'+z+'" r="'+Math.min(7,h*.46)+'" fill="#d9e8d5"/>';
for(let [k,p] of district.greens)if(k!=='sports_centre')poly(p,({pitch:'#93c89a',stadium:'#dca483',swimming_pool:'#80c9dd',parking:'#c5c6bf',playground:'#efcf86'})[k]||'#dee9d9');
for(const [k,p] of district.greens)if(k==='pitch'&&p[0][0]===-96)poly(p,'#bc5c42');
for(let [x,z,n,m,a] of solarRows)poly(rect([440+x/.44,222+z/.44,n*1.67/.44,m*1.07/.44,a]),'#365579');
for(let b of parking)poly(rect(b),'#c5c6bf');
function lines(list,col,extra){for(let [w,...p] of list){
 let a=[];for(let i=0;i<p.length;i+=2)a.push(local(p[i],p[i+1]));
 out+='<polyline fill="none" stroke="'+col+'" stroke-width="'+(w*.44+extra)+'" points="'+points(a)+'" stroke-linecap="round" stroke-linejoin="round"/>'
}}
lines(paths,'#dacbb0',0);lines([...roads,...aisles],'#bdc9c7',1);lines([...roads,...aisles],'#fff',0)
out+='</g><polygon points="'+points(district.bounds)+'" fill="none" stroke="#148579" stroke-width=".8" stroke-dasharray="4 2"/>';
function label(x,y,size,str,c='#173a42',anchor='middle'){out+='<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+c+'" text-anchor="'+anchor+'">'+str+'</text>'}
label(-655,-358,18,'PUSTKÓW–OSIEDLE','#153c43','start');
label(-655,-334,10,'Indeks budynków  /  '+objects.length+' obiektów','#277367','start');
label(-655,-315,6.8,'Numery robocze do zdjęć referencyjnych','#48666a','start');
label(-148,444,6,'CHEMIK','#204d39');
label(505,-284,10,'N');out+='<path d="M505 -278 l-6 21 6 -4 6 4Z" fill="#163943"/>';
out+='<path d="M-620 673 v5 h100 v-5" fill="none" stroke="#163943" stroke-width="1.5"/>';
label(-570,670,7,'100 m');label(-620,706,5,'EGiB • powiat dębicki    /    GUGiK    /    © OpenStreetMap contributors • ODbL','#3d5b5e','start');
label(338,594,8,'PUNKTY ORIENTACYJNE','#227567','start');
for(const [i,s] of ['B002   Żabka     /     B013   Jubilatka','B010   Blok 49    /     B015   Kościół','B016–B019   Szkoły','B020   Baseny NEMO','B430   Bank    /    B431   Ośrodek zdrowia'].entries())label(338,612+i*14,7,s,'#153c43','start');
function inside(x,y,p){let ok=false;p.forEach(([a,b],i)=>{let [u,v]=p[(i+1)%p.length];if((b>y)!=(v>y)&&x<a+(u-a)*(y-b)/(v-b))ok=!ok});return ok}
let taken=[],labels='',leaders='',moved=0,max=0;
for(let o of objects){
 let {id,x,y,p,name}=o;
 if(!inside(x,y,p)){
 let best=Infinity;
 for(let a=-40;a<=40;a++)for(let b=-40;b<=40;b++)if(a*a+b*b<best&&inside(x+a,y+b,p)){best=a*a+b*b;o.u=x+a;o.v=y+b}
 x=o.u??x;y=o.v??y
 }
 let u=x,v=y;
 outer:for(let d=0;d<80;d+=.7)for(let k=0;k<32;k++){
 const a=x+d*Math.cos(k*Math.PI/16),b=y+d*Math.sin(k*Math.PI/16);
 if(!taken.some(([i,j])=>Math.abs(i-a)<8.7&&Math.abs(j-b)<4.4)){
 u=r(a);v=r(b);max=Math.max(max,d);break outer
 }}
 taken.push([u,v])
 out+='<polygon id="'+id+'" stroke="#2e525a" stroke-width=".27" fill="'+(name?'#db8246':'#79969d')+'" points="'+points(p)+'"/>';
 if(Math.hypot(u-x,v-y)>1.75){moved++;leaders+='<path stroke="white" stroke-width="1" d="M'+x+' '+y+' L'+u+' '+v+'"/><path stroke="#303e43" stroke-width=".34" d="M'+x+' '+y+' L'+u+' '+v+'"/><circle cx="'+x+'" cy="'+y+'" r=".66" fill="#e36b29"/>'}
 labels+='<g data-id="'+id+'" transform="translate('+u+' '+v+')"><rect x="-4.05" y="-1.85" width="8.1" height="3.7" rx=".8" stroke="white" stroke-width=".19" fill="'+(name?'#a23f16':'#133d49')+'"/><text text-anchor="middle" fill="white" font-size="2.68" y=".96">'+id+'</text></g>';
}
console.log(objects.length,moved,max,objects.filter(o=>o.name).map(o=>o.id+' '+o.name))
let svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="-710 -415 1320 1170" font-family="Arial,sans-serif" font-weight="bold">'+out+'<g class="leaders" pointer-events="none">'+leaders+'</g>'+labels+'</svg>';
fs.writeFileSync('data/Mapa-budynkow.svg',svg)
fs.writeFileSync('data/Mapa-budynkow.html',`<!doctype html><html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Pustków • Indeks zdjęć</title>
<style>*{box-sizing:border-box}body{margin:0;font:15px system-ui;background:#ecf1ee;display:flex;flex-direction:column;height:100dvh}header,footer{display:flex;gap:8px;align-items:center;flex-wrap:wrap;background:#133d49;color:white;padding:11px 16px}b{margin-right:auto}button,input{font:inherit;border:none;padding:8px 11px;border-radius:6px}button{background:#ace7cd;color:#133d49;cursor:pointer}input{width:98px}main{flex:1;min-height:0}svg{width:100%;height:100%;touch-action:none;cursor:grab}svg.hide g[data-id]:not(.active),svg.hide .leaders{display:none}g[data-id],polygon[id]{cursor:pointer}.active rect,polygon.active{fill:#df3822;stroke:#ffdd50;stroke-width:.7}footer{font-size:13px}#msg{flex:1}a{color:white}</style>
<header><b>PUSTKÓW–OSIEDLE</b><form><input aria-label="Numer" placeholder="np. B015"><button>Szukaj</button></form><button id="minus">−</button><button id="plus">+</button><button id="home">Całość</button><button id="core">Osiedle</button><button id="toggle">Etykiety</button></header>
<main>${svg}</main><footer><span id="msg">Kliknij numer lub budynek. Przeciągaj mapę i powiększaj kółkiem myszy.</span><button id="copy" disabled>Kopiuj numer</button><a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a></footer>
<script>
const data=${JSON.stringify(objects.map(({id,x,y,name})=>({id,x,y,name})))};
const svg=document.querySelector('svg'),input=document.querySelector('input'),msg=document.getElementById('msg'),copy=document.getElementById('copy');
let cx=-50,cy=170,w=1320,drag,selected;
function show(){svg.setAttribute('viewBox',[cx-w/2,cy-w*1170/2640,w,w*1170/1320].join(' '))}
function pos(e){return new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())}
function zoom(f,p={x:cx,y:cy}){let n=Math.min(1600,Math.max(28,w*f));cx=p.x+(cx-p.x)*n/w;cy=p.y+(cy-p.y)*n/w;w=n;show()}
svg.onwheel=e=>{e.preventDefault();zoom(e.deltaY>0?1.24:.8,pos(e))};
svg.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,p:pos(e),id:e.target.closest('[data-id],polygon[id]')};svg.setPointerCapture(e.pointerId)};
svg.onpointermove=e=>{if(!drag)return;let p=pos(e);cx+=drag.p.x-p.x;cy+=drag.p.y-p.y;show()};
svg.onpointercancel=()=>drag=null;
svg.onpointerup=e=>{if(drag&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6&&drag.id)select(drag.id.dataset.id||drag.id.id,w>290);drag=null};
function select(id,focus){let o=data.find(a=>a.id===id);if(!o){msg.textContent='Nie znaleziono numeru';copy.disabled=true;return}
document.querySelectorAll('.active').forEach(el=>el.classList.remove('active'));
document.getElementById(id).classList.add('active');document.querySelector('[data-id="'+id+'"]').classList.add('active');
selected=id;input.value=id;copy.disabled=false;msg.textContent=id+(o.name?'  •  '+o.name:'')+'   /   Zdjęcie: '+id+'_front.jpg';
if(focus){cx=o.x;cy=o.y;w=110;show()}}
document.querySelector('form').onsubmit=e=>{e.preventDefault();select('B'+input.value.trim().toUpperCase().replace(/^B/,'').padStart(3,'0'),true)};
copy.onclick=async()=>{try{await navigator.clipboard.writeText(selected)}catch{input.value=selected;input.select();document.execCommand('copy')}};
document.getElementById('toggle').onclick=()=>svg.classList.toggle('hide');
document.getElementById('home').onclick=()=>{cx=-50;cy=170;w=1320;show()};
document.getElementById('core').onclick=()=>{cx=10;cy=28;w=306;show()};
document.getElementById('plus').onclick=()=>zoom(.6);document.getElementById('minus').onclick=()=>zoom(1.67)
</script></html>`)
fs.writeFileSync('data/indeks-test.html','<style>*{margin:0}svg{width:100%;height:100%}</style>'+svg.replace('-710 -415 1320 1170','-144 -88 322 244'))