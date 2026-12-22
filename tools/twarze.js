// Lokalny edytor. Wymaga faceGenerator i DOM z Twarze.html.
(()=>{
 const $=id=>document.getElementById(id), F=faceGenerator, key='pustkow.faces.v1';
 const controls={}, locks={}, randomSeed=()=>crypto.getRandomValues(new Uint32Array(1))[0].toString(36);
 let fixed=npcPopulation.fixed(npcProfiles);
 $('seed').value=npcProfiles.poolSeed;
 for(const [role,title] of Object.entries(npcPopulation.roles))$('role').add(new Option(title,role));
 $('role').onchange=()=>edit({...face,role:$('role').value});
 $('age').onchange=()=>edit({...face,age:Math.max(18,Math.min(85,Math.round(+$('age').value||face.age)))});
 $('lod').onchange=()=>rotate();
 let face,yaw=-22,pitch=-7,pool,full=true,parts;
 function status(msg){$('status').textContent=msg}
 function rotate(){
  const scale=full?Math.min(stage.clientHeight/475,stage.clientWidth/195):Math.min(2.4,stage.clientWidth/160);
  const outfit=$('outfit');
  const width=full?220:150,height=full?470:150,res=full?2:4;
  if(outfit.width!==width*res){
   outfit.width=width*res;outfit.height=height*res
  }
  outfit.style.width=width*scale+'px';outfit.style.height=height*scale+'px';
  F.drawBody(outfit,face,parts,yaw*Math.PI/180,pitch*Math.PI/180,res,outfit.height/2,scale/1050,full?134:0,+$('lod').value)
 }
 function draw(){
  parts=F.model(face,full);
  $('role').value=face.role;$('age').value=face.age;
  F.portrait($('mini'),face);
  for(const k in controls)controls[k](face[k]);
  rotate()
 }
 const stage=$('stage');
 function view(body){
  full=body;
  stage.classList.toggle('full',full);
  $('bodyTab').setAttribute('aria-pressed',String(full));
  $('faceTab').setAttribute('aria-pressed',String(!full));
  $('wardrobe').hidden=!full;$('traits').hidden=full;
  $('roll').textContent=full?'Losuj ubiór':'Losuj twarz';
  if(face)draw()
 }
 $('bodyTab').onclick=()=>view(true);
 $('faceTab').onclick=()=>view(false);
 view(true);
 stage.onpointerdown=e=>stage.setPointerCapture(e.pointerId);
 let pending=false;
 stage.onpointermove=e=>{
  if(!stage.hasPointerCapture(e.pointerId))return;
  yaw+=e.movementX*.6;pitch=Math.max(-36,Math.min(36,pitch-e.movementY*.4));
  if(!pending){
   pending=true;
   requestAnimationFrame(()=>{pending=false;rotate()})
  }
 };
 window.addEventListener('resize',rotate);
 for(const b of document.querySelectorAll('[data-angle]'))b.onclick=()=>{
  yaw=+b.dataset.angle;pitch=0;rotate()
 };
 function edit(next){
  face=next;draw();status('Zmiany robocze. Zapisz NPC przed zmianą postaci.')
 }
 for(const [k,[name,...values]] of Object.entries(F.options)){
  const row=document.createElement('div'),lock=document.createElement('input');
  row.className='trait';
  row.append(name);lock.type='checkbox';locks[k]=lock;
  lock.title='Zachowaj przy losowaniu — '+name;
  lock.setAttribute('aria-label',lock.title);
  if(values[0].startsWith('#')){
   const colors=document.createElement('div');
   values.forEach((v,i)=>{
    const b=document.createElement('button');
    b.className='swatch';b.style.background=v;b.title=name+' '+(i+1);
    b.onclick=()=>edit({...face,[k]:i});colors.append(b)
   });
   controls[k]=i=>Array.from(colors.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
   row.append(colors)
  }else{
   const sel=document.createElement('select');
   sel.setAttribute('aria-label',name);
   values.forEach(v=>sel.add(new Option(v)));
   sel.onchange=()=>edit({...face,[k]:sel.selectedIndex});
   controls[k]=i=>sel.selectedIndex=i;
   row.append(sel)
  }
  row.append(lock);
  $(k==='sex'?'gender':F.clothing.includes(k)?'wardrobe':'traits').append(row)
 }
 function randomize(all){
  const next=npcPopulation.local(randomSeed());
  next.role=face.role;
  if(!all||$('ageLock').checked)next.age=face.age;
  for(const k in locks){
   const keep=!all&&(k==='sex'||F.clothing.includes(k)!==full);
   if(keep||locks[k].checked)next[k]=face[k]
  }
  if(!next.sex&&(all||!full)&&!locks.beard.checked)next.beard=0;
  if(next.sex&&(all||full)&&!locks.bottom.checked&&next.bottom===2)next.bottom=0;
  edit(next)
 }
 $('roll').onclick=()=>randomize(false);
 $('all').onclick=()=>randomize(true);
 function select(id){
  $('list').replaceChildren(new Option('Nowa postać',''));
  for(const name of fixed.keys())$('list').add(new Option(name,name));
  $('list').value=id;$('identity').value=id;
  face=id?{...fixed.get(id)}:npcPopulation.local(randomSeed());
  draw();status(id?'Wczytano postać „'+id+'”.':'Wpisz ID, aby zachować twarz.')
 }
 $('list').onchange=()=>select($('list').value);
 function json(){return JSON.stringify({version:3,fixed:Object.fromEntries(fixed),poolSeed:$('seed').value},null,2)}
 function persist(){
  try{localStorage.setItem(key,json());status('Zapisano w przeglądarce. Eksport JSON tworzy kopię na dysku.')}
  catch{status('Zapis tylko w pamięci. Pobierz JSON przed zamknięciem.')}
 }
 $('save').onclick=()=>{
  const id=$('identity').value.trim();
  if(!npcPopulation.validId(id))return status('Podaj poprawne ID postaci.');
  if(face.role!=='walk'&&[...fixed].some(([name,f])=>name!==id&&f.role===face.role))
   return status('Ta rola jest zajęta. Wybierz jej zapis lub zmień rolę na przechodnia.');
  if(fixed.has(id)&&id!==$('list').value&&!confirm('Zastąpić postać „'+id+'”?'))return;
  fixed.set(id,{...face});select(id);persist()
 };
 function download(url,name){
  const a=document.createElement('a');a.href=url;a.download=name;a.click()
 }
 $('export').onclick=()=>{
  const url=URL.createObjectURL(new Blob([json()],{type:'application/json'}));
  download(url,'twarze.json');setTimeout(()=>URL.revokeObjectURL(url),5000);
  status('Eksport obejmuje zapisane postacie i ziarno puli.')
 };
 $('game').onclick=()=>{
  const url=URL.createObjectURL(new Blob(['const npcProfiles=',json(),';\n'],{type:'text/javascript'}));
  download(url,'npcProfiles.js');setTimeout(()=>URL.revokeObjectURL(url),5000);
  status('Wyeksportowano zapisane profile i ziarno puli do npcProfiles.js.')
 };
 function restore(raw){
  const data=JSON.parse(raw);
  fixed=npcPopulation.restore(data);$('seed').value=data.poolSeed
 }
 $('load').onclick=()=>$('file').click();
 $('file').onchange=async()=>{
  const file=$('file').files[0];$('file').value='';
  if(!file||!confirm('Zastąpić bieżącą kolekcję i ziarno puli danymi z pliku?'))return;
  try{restore(await file.text())}catch{return status('Nieprawidłowy plik kolekcji.')}
  start();persist()
 };
 function gallery(){
  pool=npcPopulation.pool($('seed').value);
  $('gallery').replaceChildren();
  pool.slice(0,10).forEach((f,i)=>{
   const b=document.createElement('button'),c=document.createElement('canvas');
   c.width=192;c.height=420;F.portrait(c,f,true);b.append(c);b.title='Edytuj postać '+(i+1);
   b.onclick=()=>{$('identity').value=$('list').value='';view(true);edit({...f});stage.scrollIntoView({block:'nearest'})};
   $('gallery').append(b)
  })
 }
 $('seed').oninput=gallery;
 $('seed').onchange=persist;
 $('refresh').onclick=()=>{$('seed').value=randomSeed();gallery();persist()};
 $('atlas').onclick=()=>{
  const atlas=document.createElement('canvas'),tile=document.createElement('canvas');
  atlas.width=atlas.height=2048;tile.width=tile.height=128;
  const g=atlas.getContext('2d');
  pool.forEach((f,i)=>{F.portrait(tile,f);g.drawImage(tile,i%16*128,Math.floor(i/16)*128)});
  download(atlas.toDataURL(),'atlas.png')
 };
 function start(){select(fixed.keys().next().value||'');gallery()}
 let failed=false;
 try{const raw=localStorage.getItem(key);if(raw)restore(raw)}catch{failed=true}
 start();
 if(failed)status('Nie udało się odczytać lokalnego zapisu. Użyj importu JSON.')
})();
