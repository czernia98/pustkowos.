// Generator bez stanu gry. faceGenerator.options, clothing, generate, model, portrait, pool, drawBody.
// Model w jednostkach lokalnych, +Z do przodu, +Y w dół.
const faceGenerator=(()=>{
 const options={
  shape:['Kształt','Klasyczny','Szeroki','Podłużny'],
  skin:['Cera','#ffdbb6','#f3be91','#dc996d','#b87350','#86523e','#603d32'],
  style:['Fryzura','Krótka','Grzywka','Bob','Długie','Kok','Jeżyk','Łysina','Czapka'],
  hair:['Włosy','#30282a','#56392e','#865133','#b55432','#e0b664','#aaa6a0','#eee4ce'],
  beard:['Zarost','Brak','Wąsy','Bródka','Pełna broda'],
  eyes:['Oczy','Migdałowe','Wąskie','Otwarte'],
  iris:['Tęczówki','#5086ae','#619579','#99623d','#53423d','#838f96'],
  brows:['Brwi','Proste','Łuk','Ściągnięte','Uniesione'],
  nose:['Nos','Drobny','Prosty','Szeroki','Długi'],
  mouth:['Usta','Uśmiech','Spokojne','Szeroki uśmiech','Smutne','Półuśmiech'],
  glasses:['Oprawki','Brak','Okrągłe','Prostokątne'],
  marks:['Policzki','Gładkie','Piegi','Rumieńce','Zmarszczki'],
  cap:['Czapka','#257975','#335681','#b44735','#da9332','#744369','#424553'],
  sex:['Płeć','Kobieta','Mężczyzna'],
  top:['Góra','T-shirt','Bluza z kapturem','Kurtka','Sweter w pasy'],
  accent:['Kolor góry','#257975','#335681','#b44735','#da9332','#744369','#424553','#138044','#ffffff','#46553b'],
  bottom:['Dół','Jeansy','Szorty','Spódnica','Bojówki'],
  fabric:['Kolor dołu','#27374d','#53789c','#38363d','#71644f','#855046','#657252','#17171c'],
  shoes:['Obuwie','Trampki','Półbuty','Botki'],
  leather:['Kolor butów','#28262c','#784533','#ece2cf','#983f38','#314760']
 };
 const clothing=['top','accent','bottom','fabric','shoes','leather'];
 function generate(seed){
  let h=2166136261;
  for(const ch of String(seed))h=Math.imul(h^ch.codePointAt(0),16777619);
  function roll(n){
   let t=h=(h+0x6d2b79f5)|0;
   t=Math.imul(t^t>>>15,t|1);
   t^=t+Math.imul(t^t>>>7,t|61);
   return Math.floor(((t^t>>>14)>>>0)/4294967296*n)
  }
  const f={};
  // Keep the original sequence for the facial features and shirt colour.
  for(const [key,list] of Object.entries(options))
   if(key!=='sex'&&key!=='cap'&&(!clothing.includes(key)||key==='accent'))f[key]=roll(key==='accent'?6:list.length-1);
  f.cap=f.accent;
  if(roll(3)||[2,3,4].includes(f.style))f.beard=0;
  if(roll(3))f.glasses=0;
  f.sex=f.beard?1:roll(2);
  for(const key of clothing)if(key!=='accent')f[key]=roll(key==='fabric'?6:options[key].length-1);
  if(f.sex&&f.bottom===2)f.bottom=3;
  return f
 }
 const color=(f,key)=>options[key][1+f[key]],ink='#25202a';
 function features(g,f){
  const oval=(x,y,w,h,c)=>{
   g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,0,0,7);g.fill()
  };
  function curve(x,y,a,b,u,v,w,c=ink){
   g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(a,b,u,v);
   g.lineWidth=w;g.strokeStyle=c;g.lineCap='round';g.stroke()
  }
  // Od wewnętrznego do zewnętrznego kącika. Powieki zasłaniają brzegi tęczówki.
  function eye(x,s){
   const upper=[2.15,1.55,2.55][f.eyes],lower=[1.55,1.2,1.95][f.eyes];
   const inner=x-s*5.65,outer=x+s*6.15;
   g.save();
   g.translate(0,-2);
   g.beginPath();
   g.moveTo(inner,.45);
   g.quadraticCurveTo(x-s*.55,-2*upper,outer,-.45);
   g.quadraticCurveTo(x+s*.85,2*lower,inner,.45);
   g.closePath();
   g.fillStyle='#efe6d9';g.fill();
   g.save();g.clip();
   oval(x,-.3,2.85,2.85,ink);
   oval(x,-.3,2.5,2.5,color(f,'iris'));
   oval(x,-.3,1.42,1.42,'#191821');
   oval(x-.85,-.95,.49,.49,'#fff9ed');
   g.restore();
   curve(outer,-.45,x+s*.85,2*lower,inner,.45,.65,'#553630a6');
   curve(inner,.45,x-s*.55,-2*upper,outer,-.45,1.15);
   g.restore()
  }
  for(const s of [-1,1]){
   const x=s*13;
   if(f.marks===2)oval(s*19,9,7,3,'#da545655');
   if(f.marks===1)for(const [a,b] of [[13,8],[18,10],[22,7],[24,12],[16,6]])
    oval(s*a,b,.85,.85,'#702d2099');
   if(f.marks===3)for(const y of [2,6])curve(s*20,3,s*23,y,s*25,y,1,'#773c3288');
   eye(x,s);
   const brow=f.glasses?-2.5:0;
   curve(s*7,brow+[-10,-9,-7.5,-12][f.brows],x,brow+[-10.5,-14,-10,-13][f.brows],s*20,brow-10,2.1);
   if(f.glasses){
    g.beginPath();
    if(f.glasses===1)g.arc(x,-2,9,0,7);
    else g.roundRect(x-9,-9,18,14,3);
    g.strokeStyle=ink;g.lineWidth=2;g.stroke();
    curve(s*22,-4,s*25,-4,s*32,-4,2);
    curve(0,-3,s*2,-4,s*4,-3,2)
   }
  }
  if(f.mouth===2){
   oval(0,20,10,5,ink);curve(-7,19,0,21,7,19,2.5,'white')
  }else curve(-9,19,0,[27,19,19,12,23][f.mouth],9,f.mouth===4?16:19,2.5);
 }
 // Przekroje od góry do dołu: wysokość, szerokość, tył, przód.
 function body(f,parts){
  const female=f.sex===0, skin=color(f,'skin'),shirt=color(f,'accent');
  const pants=color(f,'fabric'),shoe=color(f,'leather'),cream='#f5ecd8';
  const chest=female?74:86,waist=female?62:78,hips=female?82:76;
  const bust=female?32:23,back=female?-35:-24;
  let bone='torso';
  function garment(x,c,rings,detail=''){parts.push({x,c,rings,detail,bone})}
  function oval(x,y,z,w,h,d,c){
   const r=Math.min(w/4,h/4,d/4);
   garment(x,c,[[y-h/2,w-2*r,z-d/2+r,z+d/2-r],
    [y-h/2+r,w,z-d/2,z+d/2],[y+h/2-r,w,z-d/2,z+d/2],
    [y+h/2,w-2*r,z-d/2+r,z+d/2-r]])
  }
  garment(0,shirt,[[48,34,-16,16],[51,chest-13,-20,20],[58,chest,-22,22],
   [72,chest+1,-23,female?28:23],[83,chest+2,-23,bust],[91,chest,-23,bust-1],
   [104,waist+5,-22,23],[116,waist,-20,20],[128,waist+3,-21,21],
   [142,hips,-23,23],[150,hips+1,-24,24]],'torso');
  bone='hips';
  garment(0,pants,[[144,hips-5,-21,21],[154,hips,-27,22],
   [167,hips+2,back,23],[177,hips,back+3,22],[186,hips-6,-21,19],[190,64,-17,16]]);
  bone='torso';
  if(f.top===1){
   oval(0,59,-23,chest-6,32,28,shirt);
   oval(0,129,20,42,18,8,shirt)
  }
  if(f.top===2)oval(0,51,0,45,14,39,shirt);
  bone='skirt';
  if(f.bottom===2)garment(0,pants,[[149,hips,-24,23],[166,hips+3,back-1,24],
   [186,89,back-1,26],[223,99,back-2,30],[226,98,back-1,29]]);
  for(const s of [-1,1]){
   const arm=s*(chest/2+8),leg=s*20;
   bone='arm';
   garment(arm,shirt,[[55,10,-8,8],[58,20,-14,14],[63,25,-17,17],
    [70,27,-18,18],[89,25,-17,17],[103,23,-16,16]],'sleeve');
   bone='forearm';
   garment(arm,f.top===0?skin:shirt,[[99,21,-14,14],[121,22,-15,15],[165,18,-12,12]]);
   oval(arm,176,1,18,26,24,skin);
   // Pod spódnicą zostaw tylko zakładkę przy dolnym brzegu (y=226).
   bone='thigh';
   if(f.bottom===2)garment(leg,skin,[[220,35,-19,19],[235,33,-18,18]]);
   else garment(leg,pants,[[169,35,-19,19],[184,39,-21,21],
    [205,37,-20,20],[235,33,-18,18]]);
   bone='shin';
   garment(leg,[1,2].includes(f.bottom)?skin:pants,[[233,32,-17,17],
    [255,32,-18,17],[285,28,-15,15],[307,27,-14,14]]);
   bone='thigh';
   if(f.bottom===3)oval(leg,208,19,26,23,9,pants);
   bone='foot';
   if(f.shoes===2)oval(leg,295,0,34,35,38,shoe);
   garment(leg,shoe,[[301,29,-17,16],[306,34,-19,24],[311,36,-19,32],
    [317,36,-19,35],[326,36,-19,35]],'shoe');
   oval(leg,326,8,37,6,55,f.shoes===0?cream:ink)
  }
 }
 // Tekstura rysów jest próbkowana tylko z przodu głowy i służy do wszystkich obrotów.
 function faceTexture(f){
  const c=document.createElement('canvas');
  c.width=c.height=320;
  const g=c.getContext('2d');
  g.scale(4,4);g.translate(40,40);
  g.fillStyle=color(f,'skin');g.fillRect(-40,-40,80,80);
  features(g,f);
  return g.getImageData(0,0,320,320).data
 }
 // Położenie w pionie, szerokość względna, tył i przód głowy.
 // Osobne krzywe pozwalają cofnąć potylicę i wysunąć brodę bez zmiany rysów.
 function headProfile(f,w,h){
  const jaw=[.82,.88,.79][f.shape]-(f.sex===0?.045:0);
  const chin=[.43,.51,.39][f.shape]-(f.sex===0?.035:0);
  const points=[
   [-1,0,-4,-4],[-.98,.25,-12,4],[-.91,.54,-21,14],
   [-.79,.76,-27,21],[-.63,.90,-31,25],[-.43,.96,-33,28],
   [-.29,.95,-33,29],[-.14,.94,-32,28], // skronie
   [.02,.98,-30,29],[.14,1,-27,30],    // kości policzkowe
   [.32,.95,-22,29],[.47,(.95+jaw)/2,-16,28],
   [.61,jaw,-9,28],[.69,jaw-.05,-4,27], // kąty żuchwy
   [.80,(jaw+chin)/2,4,26],[.91,chin,11,26],
   [.97,chin*.67,15,24],[1,chin*.34,18,21]
  ];
  const rings=[];
  // Interpolacja Hermite'a z poziomą styczną przy lokalnych ekstremach.
  function slope(i,k){
   if(i===0||i===points.length-1)return 0;
   const a=points[i-1],b=points[i],c=points[i+1];
   const l=(b[k]-a[k])/(b[0]-a[0]),r=(c[k]-b[k])/(c[0]-b[0]);
   return l*r>0?2*l*r/(l+r):0
  }
  for(let i=0;i<points.length-1;i++){
   const a=points[i],b=points[i+1],step=b[0]-a[0];
   for(const t of [0,.5]){
    const mix=k=>a[k]+(b[k]-a[k])*t*t*(3-2*t)
     +step*t*(1-t)*((1-t)*slope(i,k)-t*slope(i+1,k));
    rings.push([(a[0]+step*t)*h/2,mix(1)*w,mix(2),mix(3)])
   }
  }
  rings.push([h/2,chin*.34*w,18,21]);
  return rings
 }
 function model(f,full=false){
  const parts=[],skin=color(f,'skin'),hair=color(f,'hair'),shirt=color(f,'accent');
  const w=[61,67,57][f.shape],h=[75,71,81][f.shape],t=f.style;
  let bone='neck';
  function surface(x,c,rings,detail=''){
   parts.push({x,c,rings,detail,steps:40,bone})
  }
  // Przesunięcie środka kolejnych przekrojów pozwala zakrzywić pasmo włosów.
  function oval(x,y,z,rx,ry,rz,c,lean=0){
   const rings=[];
   for(let i=0;i<=12;i++){
    const a=Math.PI*i/12,r=Math.sin(a),dy=-Math.cos(a);
    rings.push([y+ry*dy,2*rx*r,z-rz*r,z+rz*r,lean*dy])
   }
   surface(x,c,rings)
  }
  if(full)body(f,parts);
  else oval(0,75,0,58,26,24,shirt);
  surface(0,skin,[[20,29,-14,13],[42,26,-13,12],[53,33,-16,16]]);
  oval(0,51,0,20,5,18,shirt);
  bone='head';
  const skull=headProfile(f,w,h);
  surface(0,skin,skull,'face');
  for(const s of [-1,1])oval(s*w*.49,3,0,4.7,8,5,skin,s*-.9);
  const depth=[4,7,8,11][f.nose];
  oval(0,6,28,[3,3.8,5.4,4][f.nose],[3,5,4,6][f.nose],depth,skin);
  if(f.beard===1)for(const s of [-1,1])oval(s*5,14,27,6,2.4,2.6,hair,s*2);
  if(f.beard===2)oval(0,31,20,9,8,7,hair);
  if(f.beard===3)surface(0,hair,skull.map(([y,a,b,d])=>
   [y+2,a*1.07,b-1,d+2]),'beard');
  if(t!==6){
   surface(0,t===7?color(f,'cap'):hair,skull.map(([y,a,b,d])=>
    [y-3,a*1.105,b-4,d+3]),'hair');
   if(t===7)oval(0,-22,27,30,3,19,color(f,'cap'));
   if(t===4)oval(0,-34,-22,16,15,16,hair);
   if(t===5)for(let i=-2;i<=2;i++)
    oval(i*10,-36+1.6*i*i,4,7,11,13,hair,3);
   if(t===2||t===3){
    const end=t===3?59:30;
    surface(0,hair,[[-29,w*.68,-30,-9],[-14,w,-36,-4],[4,w+6,-35,-3],
     [end*.7,w+7,-32,-3],[end-3,w+1,-28,-7],[end,w*.78,-24,-10]]);
    for(const s of [-1,1]){
     surface(s*w/2,hair,[[-23,5,-12,12,-7*s],[-13,12,-15,17,-3*s],
      [3,14,-14,16],[end*.6,14,-12,15,s],[end-5,10,-10,11],[end,1,-1,1,-4*s]])
    }
   }
  }
  return parts
 }
 // Wspólny raster dla edytora, galerii i atlasu.
 // Zachowaj tylko bieżącą teksturę, aby eksport puli nie przechowywał 256 kopii.
 let lastFace,lastTexture;
 function resolution(part,level){
  if(level<0)return part.steps||24;
  return (part.bone==='head'?[24,12,6]:[14,8,5])[level]
 }
 function sections(part,level){
  const rows=part.rings;
  if(level<0||rows.length<5)return rows;
  const step=rows.length>20?[2,4,7][level]:[1,2,3][level];
  return rows.filter((_,i)=>!(i%step)||i===rows.length-1||i===Math.floor(rows.length/2))
 }
 function drawBody(canvas,f,parts,yaw,pitch,scale,originY,perspective,center=134,level=-1){
  if(lastFace!==f){
   lastTexture=faceTexture(f);
   lastFace=f
  }
  const texture=lastTexture;
  const W=canvas.width,H=canvas.height,g=canvas.getContext('2d');
  const image=g.createImageData(W,H),pixels=image.data;
  const depth=new Float32Array(W*H).fill(-Infinity);
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  function vertex(part,ring,i){
   const [y,w,back,front,offset=0]=ring,t=i*2*Math.PI/resolution(part,level);
   const u=Math.sin(t),v=Math.cos(t),x=part.x+offset+u*w/2,z=(front+back+v*(front-back))/2;
   const d=z*cy-x*sy,h=y-center,D=d*cp+h*sp;
   const k=scale/(1-D*perspective);
   return {x:W/2+(x*cy+z*sy)*k,y:originY+(h*cp-d*sp)*k,d:D,
    light:.81+.19*(v*cy-u*sy)-.12*(u*cy+v*sy),u:x-part.x,v,h:y}
  }
  function triangle(a,b,c,rgb,detail){
   const dx=b.x-a.x,dy=b.y-a.y,ex=c.x-a.x,ey=c.y-a.y;
   const det=dx*ey-dy*ex;
   if(Math.abs(det)<.001)return;
   const left=Math.max(0,Math.ceil(Math.min(a.x,b.x,c.x))),right=Math.min(W-1,Math.max(a.x,b.x,c.x));
   const top=Math.max(0,Math.ceil(Math.min(a.y,b.y,c.y))),bottom=Math.min(H-1,Math.max(a.y,b.y,c.y));
   for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
    const j=((x-a.x)*ey-(y-a.y)*ex)/det,k=(dx*(y-a.y)-dy*(x-a.x))/det,i=1-j-k;
    if(i<-.00001||j<-.00001||k<-.00001)continue;
    const idx=y*W+x,d=i*a.d+j*b.d+k*c.d;
    if(d<=depth[idx])continue;
    const L=i*a.light+j*b.light+k*c.light;
    let col=rgb;
    if(detail){
     const h=i*a.h+j*b.h+k*c.h,u=i*a.u+j*b.u+k*c.u,v=i*a.v+j*b.v+k*c.v;
     if(detail==='face'){
      if(v>0&&Math.abs(h)<39){
       const n=4*(Math.floor(160+4*h)*320+Math.floor(160+4*u));
       col=(texture[n]<<16)|(texture[n+1]<<8)|texture[n+2]
      }
     }else if(detail==='hair'){
      const fringe=f.style===1?6*Math.sin(u*.12+1):f.style===4?-.24*u:0;
      const line=f.style===7?-20:1-26*v-6*(1-v*v)+fringe*Math.max(0,v);
      if(h>line)continue;
      if(h>line-1.1)col=0x25202a
     }else if(detail==='beard'){
      if(v<0||h<5+22*v*v)continue
     }else if(detail==='shoe'){
      if(!f.shoes&&v>.68&&h>310)col=0xf5ecd8
     }else if(f.top===3&&(Math.abs(h-78)<3||Math.abs(h-92)<3))col=0xf5ecd8;
     else if(detail==='torso'&&v>0){
      if(f.top===1&&Math.abs(Math.abs(u)-8)<1.3&&h<82)col=0xf5ecd8;
      if(f.top===2&&Math.abs(u)<2)col=0x25202a
     }
    }
    depth[idx]=d;
    pixels[idx*4]=(col>>16)*L;pixels[idx*4+1]=(col>>8&255)*L;
    pixels[idx*4+2]=(col&255)*L;pixels[idx*4+3]=255
   }
  }
  for(const p of parts){
   if(!p.rings)continue;
   const rgb=parseInt(p.c.slice(1),16);
   let prev;
   for(const ring of sections(p,level)){
    const row=Array.from({length:resolution(p,level)},(_,i)=>vertex(p,ring,i));
    if(prev)for(let i=0;i<row.length;i++){
     const j=(i+1)%row.length;
     triangle(prev[i],prev[j],row[i],rgb,p.detail);
     triangle(row[i],prev[j],row[j],rgb,p.detail)
    }
    if(!prev||ring===p.rings.at(-1))
     for(let i=1;i<row.length-1;i++)triangle(row[0],row[i],row[i+1],rgb);
    prev=row
   }
  }
  // Domknij pojedyncze prześwity na styku sąsiednich brył przed obrysem.
  for(let i=W;i<depth.length-W;i++){
   if(depth[i]!==-Infinity||Math.min(depth[i-1],depth[i+1],depth[i-W],depth[i+W])===-Infinity)continue;
   depth[i]=depth[i-1];
   pixels.copyWithin(i*4,i*4-4,i*4)
  }
  // Tusz tylko na obrysie i wyraźnych zmianach głębokości.
  const r=Math.max(1,Math.round(scale));
  for(let i=0;i<depth.length;i++){
   const z=depth[i];
   if(z===-Infinity)continue;
   if(Math.min(depth[i-r],depth[i+r],depth[i-r*W],depth[i+r*W])<z-10){
    pixels[i*4]=37;pixels[i*4+1]=32;pixels[i*4+2]=42
   }
  }
  g.putImageData(image,0,0)
 }
 function portrait(canvas,f,full=false){
  const parts=model(f,full);
  const scale=full?Math.min(canvas.width/160,canvas.height/420):canvas.width/128;
  drawBody(canvas,f,parts,0,0,scale,canvas.height/2,0,full?134:2)
 }
 function pool(seed,count=256){
  return Array.from({length:count},(_,i)=>generate(seed+'/'+i))
 }
 return {options,clothing,generate,model,portrait,pool,drawBody,features,resolution,sections}
})();
