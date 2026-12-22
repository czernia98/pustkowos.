// Editor coordinates are the renderer's world metres. JSON contains overrides only.
// Public snapshots never share a storage key with an author's local draft.
async function loadPublishedMap(validate){
 const url=new URL('data/map-edits.json',location.href);
 const key='pustkow.published.v1:'+url.pathname;
 const controller=new AbortController();
 const timeout=setTimeout(()=>controller.abort(),5000);
 try{
   const response=await fetch(url,{cache:'no-cache',signal:controller.signal});
   if(!response.ok)throw Error('HTTP '+response.status);
   const doc=await response.json(),edits=validate(doc);
   try{localStorage.setItem(key,JSON.stringify(doc))}catch(e){console.warn('Brak kopii offline mapy',e)}
   return {edits,source:'Mapa opublikowana'}
 }catch(e){
   console.warn('Nie wczytano opublikowanej mapy',e);
   try{
     const raw=localStorage.getItem(key);
     if(raw)return {edits:validate(JSON.parse(raw)),source:'Ostatnia poprawna kopia mapy'}
   }catch(error){console.warn('Nie wczytano kopii mapy',error)}
   return {edits:{},source:'Mapa bazowa bez poprawek'}
 }finally{clearTimeout(timeout)}
}
const mapEditor=(()=>{
 const originals=new Map(),templates=new Map(),baseLengths=[],held=new Set();
 const names={bench:'Ławka',lamp:'Latarnia',tree:'Drzewo',bin:'Kosz',path:'Chodnik',window:'Okno',door:'Wejście',
   estateBin:'Kosz osiedlowy',hedge2:'Żywopłot 2 m',hedge1:'Żywopłot 1 m',
   shrubLow:'Krzew niski',shrubRound:'Krzew kulisty',shrubTall:'Krzew wysoki'};
 const garden={estateBin:[.56,.84,.56],hedge2:[2,1.2,.6],hedge1:[1,1.2,.6],
   shrubLow:[1.65,.72,1.26],shrubRound:[1.22,1.14,1.15],shrubTall:[1.26,1.68,1.04]};
 function gardenModel(o,B){
   const [w,h,d]=garden[o.type];
   if(o.type==='estateBin'){
     B(0,.034,0,.49,.068,.49,'777571');
     B(0,.416,0,w,.74,d,'aba69e',89);
     B(0,.793,0,.505,.042,.505,'aba69e',89);
     // A galvanized rolled lip surrounds the dark recessed liner.
     for(let i=0;i<24;i++){
       const angle=o.a+i*Math.PI/12;
       box(U(o.x-.206*Math.sin(angle)),.824,V(o.z+.206*Math.cos(angle)),.057,.032,.024,
           i%6===0?'a8b5c3':'c7d2db',angle/rad)
     }
     return
   }
   if(o.type.startsWith('hedge')){
     B(0,.085,0,w-.06,.17,d-.065,'294929',90);
     B(0,.665,0,w,1.07,d,'426625',90);
     return
   }
   const low=o.type==='shrubLow',tall=o.type==='shrubTall';
   const colors=low?['354d1d','547024','70892e','5a791f']:
     tall?['33492e','546c42','738654','526841']:['254d24','39642a','587c32','416c22'];
   const fork=tall?.39:low?.11:.14;
   B(0,fork*.5,0,.068,fork,.065,'624831',9);
   for(let j=0;j<5;j++){
     const a=j*2*Math.PI/5+o.a;
     box(U(o.x+.11*Math.cos(a)),fork+.066,V(o.z+.11*Math.sin(a)),.044,.34,.044,'71543a',a/rad,7)
   }
   // Overlapping leaf clusters form a spreading, round or upright crown.
   const base=tall?.42:low?.13:.11,span=h-base;
   B(0,base+span*.43,0,w*.78,span*.82,d*.78,colors[0],5,1);
   for(let i=0;i<14;i++){
     const a=i*2.39996,upper=i>=9,r=upper?.16:.302;
     const y=upper?.72:.39+.075*Math.sin(3.5*i);
     B(w*r*Math.cos(a),base+y*span,d*r*Math.sin(a),w*.39,span*(upper?.5:.61),d*.39,colors[1+i%3],5,1)
   }
 }
 const id=s=>document.getElementById('ed-'+s),clone=value=>structuredClone(value);
 const localKey='pustkow.map.v1',boot=window.psMap;
 const published=!boot&&['http:','https:'].includes(location.protocol);
 let source='',draftAtLoad=null;
 let edits={},saved='',revision=boot?.revision,active=false,selected=null,mode='pick',kind='bench',point=-1;
 let overlay,ctx,mouse,drag,stroke=[],photo,photoOrigin,photoWidth,photoAngle=0,dirty=false;
 const undo=[],redo=[],cam={};
 const X=x=>(x-470)*scale,Z=z=>(z-310)*scale,U=x=>x/scale+470,V=z=>z/scale+310;
 const height=(x,z)=>elevation(U(x),V(z));
 const api={each,group,setup,tick,open:toggle,get active(){return active},refresh:null};
 function group(type,build){
   const start=[batches[0].length,batches[1].length];
   build();
   const parts=start.map((n,i)=>batches[i].splice(n));
   const b=parts[0];if(!b.length)return;
   let x=b[0],z=b[2],a=b[9];
   if(type==='bench'){x-=.21*Math.sin(a);z+=.21*Math.cos(a)}
   const key=type+':'+[x,b[1],z].map(n=>n.toFixed(3)).join(',');
   const item={type,x,z,y:b[1],a,size:1,source:key};
   templates.set(key,parts);originals.set(key,item)
 }
 function current(key){return Object.hasOwn(edits,key)?edits[key]:originals.get(key)}
 function each(fn){
   for(const [key] of originals){const o=current(key);if(o)fn(o,key)}
   for(const [key,o] of Object.entries(edits))if(o&&!originals.has(key))fn(o,key)
 }
 function custom(o){
   const B=frame(U(o.x),V(o.z),o.a/rad),level=fixedLevel;
   fixedLevel=o.y;
   if(garden[o.type])gardenModel(o,B);
   if(o.type==='bench')benchParts(B,0,0);
   if(o.type==='lamp'){B(0,3,0,.13,6,.13,'47494a');B(.4,6,0,1.1,.16,.4,'626564');B(.68,5.9,0,.61,.09,.34,'fff1ce',92)}
   if(o.type==='bin'){B(0,.46,0,.5,.92,.5,'32614b');B(0,.95,0,.56,.11,.56,'233734');B(0,.76,-.255,.32,.13,.02,'162828')}
   if(o.type==='tree'){
     const s=o.size;B(0,3*s,0,.38*s,6*s,.38*s,'76543c',9);
     for(let j=0;j<6;j++)B(Math.cos(j*2.4)*s,(5.6+j*.61)*s,Math.sin(j*2.4)*s,4.6*s,4.2*s,4.5*s,j%2?'547237':'739145',5,1)
   }
   if(o.type==='window'){
     B(0,0,.055,1.86,1.56,.12,'f4f1de');B(0,0,.132,1.7,1.4,.046,'40505b',4);
     B(0,0,.162,.065,1.44,.05,'f5f2e7');B(0,-.78,.16,2,.07,.29,'d8d6ca')
   }
   if(o.type==='door'){
     B(0,1.15,.095,1.55,2.3,.19,'374e52',4);
     for(const j of [-.76,0,.76])B(j,1.15,.21,.068,2.32,.08,'bcc7be');
     B(0,2.49,.65,2.6,.15,1.55,'767571');B(.16,1.1,.27,.055,.47,.06,'e6dcb1')
   }
   fixedLevel=level
 }
 let ranges=[];
 api.facades=[];
 function rebuild(groundChanged=true){
   api.facades.length=0;
   for(let i=0;i<2;i++)batches[i].length=baseLengths[i];
   ranges=[];
   each((o,key)=>{
     if(o.type==='path')return;
     const start=batches[0].length,leaves=batches[1].length;
     if(!o.source)custom(o);
     else{
       const p=originals.get(o.source),angle=o.a-p.a,c=Math.cos(angle),s=Math.sin(angle);
       templates.get(o.source).forEach((data,i)=>{
         const list=batches[i];
         if(o===p){list.push(...data);return}
         for(let j=0;j<data.length;j+=11){
           const u=data[j]-p.x,v=data[j+2]-p.z;
           list.push(o.x+(u*c-v*s)*o.size,o.y+(data[j+1]-p.y)*o.size,o.z+(u*s+v*c)*o.size,
             data[j+3]*o.size,data[j+4]*o.size,data[j+5]*o.size,data[j+6],data[j+7],data[j+8],data[j+9]+angle,data[j+10])
         }
       })
     }
     if(o.type==='window')for(let j=start+10;j<batches[0].length;j+=11){
       if(batches[0][j]===4)batches[0][j]=91
     }
     if(o.type==='window'||o.type==='door')api.facades.push([start,batches[0].length,o.type]);
     ranges.push([key,start,batches[0].length,0]);
     if(o.type.startsWith('shrub'))ranges.push([key,leaves,batches[1].length,1])
   });
   if(groundChanged){
     paths.length=0;
     each(o=>{if(o.type==='path')paths.push([o.width/scale,...o.points.flatMap(([x,z])=>[U(x),V(z)])])});
     repaint()
   }
   api.refresh?.(groundChanged)
 }
 function repaint(){
   g.save();g.resetTransform();g.clearRect(0,0,4096,4096);g.restore();sportsSurfaces();
   for(const edge of [true,false])paths.forEach(r=>line(r,true,edge));
   roads.forEach(r=>line(r,false,true));
   aprons.forEach(p=>paintRect(...p,'#ff0000'));
   for(const r of [...roads,...aisles])line(r,false);
   for(const [x,z,w,d,a] of parking){
     paintRect(x,z,w,d,a,'#808000');
     const n=Math.round(w*planScale/7.5);
     for(let i=0;i<=n;i++){
       const p=(i/n-.5)*w;
       paintRect(x+p*Math.cos(a*rad),z+p*Math.sin(a*rad),.32,d-.4,a,'#0000ff')
     }
   }
 }
 function validate(doc){
   const valid=n=>Number.isFinite(n)&&Math.abs(n)<5000;
   if(doc?.version!==1||!doc.edits||Array.isArray(doc.edits)||typeof doc.edits!=='object')throw Error('Nieznany format mapy');
   for(const [key,o] of Object.entries(doc.edits)){
     if(!originals.has(key)&&!/^new:[a-z0-9-]+$/.test(key))throw Error('Nieznany obiekt '+key);
     if(o===null&&originals.has(key))continue;
     if(!o||!Object.hasOwn(names,o.type)||originals.has(key)&&originals.get(key).type!==o.type)throw Error('Nieprawidłowy typ');
     if(o.type==='path'){
       if(!Array.isArray(o.points)||o.points.length<2||!o.points.every(p=>Array.isArray(p)&&p.length===2&&p.every(valid))||!valid(o.width)||o.width<.2||o.width>20)throw Error('Nieprawidłowy chodnik')
     }else if(![o.x,o.y,o.z,o.a,o.size].every(valid)||o.size<.1||o.size>5||o.source&&(!templates.has(o.source)||originals.get(o.source).type!==o.type))throw Error('Nieprawidłowy model')
   }
   return doc.edits
 }
 async function setup(){
   baseLengths.push(batches[0].length,batches[1].length);
   const routes=[...paths,[4.4,...Array.from({length:65},(_,i)=>[481+39*Math.cos(i*Math.PI/32),335+39*Math.sin(i*Math.PI/32)]).flat()]];
   routes.forEach(([w,...p],i)=>{
     const points=[];for(let j=0;j<p.length;j+=2)points.push([X(p[j]),Z(p[j+1])]);
     originals.set('path:'+i,{type:'path',points,width:w*scale})
   });
   let error='';
   try{
     if(published){
       ({edits,source}=await loadPublishedMap(validate))
     }else{
       const doc=boot?boot.data:JSON.parse(localStorage.getItem(localKey)||'null');
       if(doc)edits=validate(doc)
     }
   }catch(e){error=e.message}
   saved=JSON.stringify(edits);
   rebuild(Object.keys(edits).some(k=>(edits[k]||originals.get(k))?.type==='path'));
   panel();if(error)message('Błąd wczytywania • '+error);
   window.addEventListener('keydown',keyDown,true);
   window.addEventListener('keyup',e=>held.delete(e.code),true);
   window.addEventListener('blur',()=>held.clear());
   window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}})
 }
 function message(text){id('status').textContent=text}
 function changed(){
   dirty=JSON.stringify(edits)!==saved;
   id('save').textContent=dirty?'Zapisz zmiany •':'Zapisz';
   id('undo').disabled=!undo.length;id('redo').disabled=!redo.length
 }
 function commit(key,o){
   if(!key)return;
   message('');
   const path=(current(key)||o)?.type==='path';
   undo.push(clone(edits));if(undo.length>80)undo.shift();redo.length=0;
   if(o===null&&!originals.has(key))delete edits[key];else edits[key]=o;
   selected=o?key:null;point=-1;rebuild(path);changed();properties()
 }
 function history(from,to){
   if(!from.length)return;
   message('');
   to.push(edits);edits=from.pop();cancel();rebuild();changed()
 }
 const newKey=()=>'new:'+(crypto.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2));
 let handle=null,linkedText='';
 async function connectFile(){
   try{
     const [file]=await window.showOpenFilePicker({types:[{description:'Mapa PS',accept:{'application/json':['.json']}}]});
     if(file.name!=='map-edits.json')throw Error('Wybierz map-edits.json z folderu PS');
     const text=await (await file.getFile()).text(),next=validate(JSON.parse(text));
     if(dirty&&!confirm('Wczytać plik z dysku? Ctrl+Z przywróci bieżące zmiany.'))return;
     undo.push(edits);redo.length=0;edits=next;handle=file;linkedText=text;saved=JSON.stringify(edits);
     cancel();rebuild();changed();id('save').nextElementSibling.textContent='PS / map-edits.json';
     if(!published)localStorage.setItem(localKey,text);
     message('Połączono plik • Ctrl+S zapisuje na dysku')
   }catch(e){if(e.name!=='AbortError')message(e.message)}
 }
 async function save(){
   if(stroke.length&&!finishPath())return;
   const data={version:1,edits},snapshot=JSON.stringify(edits);
   try{
     if(boot){
       const r=await fetch('data/map-edits.json',{method:'PUT',headers:{'Content-Type':'application/json','If-Match':revision},body:JSON.stringify(data,null,2)});
       if(!r.ok)throw Error(r.status===409?'Plik zmieniono na dysku. Wyeksportuj kopię.':'Błąd zapisu '+r.status);
       revision=await r.text()
     }else{
       if(handle){
         if(await (await handle.getFile()).text()!==linkedText)throw Error('Plik zmieniono na dysku. Wyeksportuj kopię.');
         const stream=await handle.createWritable(),text=JSON.stringify(data,null,2);
         await stream.write(text);await stream.close();linkedText=text
       }
       if(!published||!handle){
         const previous=localStorage.getItem(localKey);
         if(published&&previous&&previous!==draftAtLoad&&
           !confirm('Zastąpić wcześniejszy zapis w przeglądarce? Możesz najpierw wczytać go i wyeksportować w sekcji Pliki i podkład.'))return;
         const text=JSON.stringify(data);
         localStorage.setItem(localKey,text);
         draftAtLoad=text
       }
     }
     saved=snapshot;changed();message(boot||handle?'Zapisano w PS / map-edits.json':'Zapisano w tej przeglądarce')
   }catch(e){message(e.message)}
 }
 function exportFile(){
   const a=document.createElement('a');
   a.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,edits},null,2)],{type:'application/json'}));
   a.download='map-edits.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
 }
 async function importFile(file){
   if(!file)return;
   try{
     const next=validate(JSON.parse(await file.text()));
     undo.push(edits);redo.length=0;edits=next;cancel();rebuild();changed();message('Wczytano kopię • Ctrl+Z cofa import')
   }catch(e){message('Nie wczytano • '+e.message)}
 }
 function panel(){
   const root=document.createElement('section');root.id='map-editor';root.hidden=true;
   root.innerHTML=`<canvas id="ed-view"></canvas><div id="ed-panel">
    <header><small>PUSTKÓW OSIEDLE</small><strong>Edytor mapy</strong></header>
    <div class="ed-row"><button id="ed-pick">↖ Zaznacz</button><button id="ed-top">Widok z góry</button></div>
    <h3>Dodaj do mapy</h3><div id="ed-tools">${Object.entries(names).map(([k,v])=>'<button data-add="'+k+'">'+v+'</button>').join('')}</div>
    <div id="ed-props"></div><p id="ed-tip"></p>
    <div class="ed-row"><button id="ed-undo">↶ Cofnij</button><button id="ed-redo">↷ Ponów</button></div>
    <button id="ed-save">Zapisz</button><small>${boot?'PS / map-edits.json':'Zapis lokalny w przeglądarce'}</small>
    <button id="ed-link" hidden>Połącz map-edits.json</button>
    <small id="ed-source" hidden></small>
    <details><summary>Pliki i podkład</summary>
    <button id="ed-draft" hidden>Wczytaj zapis z przeglądarki</button>
    <button id="ed-export">Eksportuj JSON</button>
    <label>Wczytaj poprawki<input id="ed-import" type="file" accept=".json"></label>
    <label>Zdjęcie z góry<input id="ed-photo" type="file" accept="image/*"></label>
    <div id="ed-cal" hidden>Alt + przeciągnij zdjęcie
    <label>Krycie<input id="ed-alpha" type="range" min="0" max="100" value="50"></label>
    <label>Szerokość w m<input id="ed-size" type="number" min="1" max="4000"></label>
    <label>Obrót w °<input id="ed-angle" type="number" value="0" step=".1"></label>
    <button id="ed-clear">Usuń podkład</button></div></details>
    <button id="ed-close">Wróć do gry</button></div>
    <div id="ed-guide">PPM obrót · WASD lot · Q/E wysokość · Scroll zoom · Shift szybciej · Esc anuluj</div>
    <div id="ed-status" role="status"></div>`;
   document.body.append(root);overlay=id('view');ctx=overlay.getContext('2d');
   id('pick').onclick=cancel;id('top').onclick=topView;id('close').onclick=toggle;
   id('tools').onclick=e=>{if(e.target.dataset.add){cancel();kind=e.target.dataset.add;mode='place';properties()}};
   id('undo').onclick=()=>history(undo,redo);id('redo').onclick=()=>history(redo,undo);
   if(published){
     id('source').hidden=false;
     id('source').textContent='Przy starcie • '+source+' ('+Object.keys(edits).length+')';
     id('draft').hidden=false;
     id('draft').onclick=()=>{
       try{
         const raw=localStorage.getItem(localKey);
         if(!raw)return message('Brak zapisu w tej przeglądarce');
         const next=validate(JSON.parse(raw));
         if(!confirm('Wczytać lokalną wersję zamiast bieżącej? Ctrl+Z cofnie wczytanie.'))return;
         undo.push(edits);redo.length=0;edits=next;draftAtLoad=raw;
         cancel();rebuild();changed();message('Wczytano lokalny zapis • Ctrl+Z cofa wczytanie')
       }catch(e){message('Nie wczytano zapisu • '+e.message)}
     }
   }
   if(!boot&&window.showOpenFilePicker){
     id('link').hidden=false;
     id('link').onclick=connectFile
   }
   id('save').onclick=save;id('export').onclick=exportFile;
   id('import').onchange=e=>{importFile(e.target.files[0]);e.target.value=''};
   id('photo').onchange=e=>{
     const file=e.target.files[0];if(!file)return;
     const img=new Image();img.onload=()=>{
       URL.revokeObjectURL(img.src);photo=img;topView(true);photoOrigin=[cam.x,cam.z];
       id('size').value=photoWidth=Math.round(cam.h*1.25);id('cal').hidden=false
     };img.src=URL.createObjectURL(file);e.target.value=''
   };
   id('size').oninput=e=>photoWidth=clamp(+e.target.value,1,4000);
   id('angle').oninput=e=>photoAngle=+e.target.value*rad;
   id('clear').onclick=()=>{photo=null;id('cal').hidden=true};
   overlay.oncontextmenu=e=>e.preventDefault();
   overlay.onpointerdown=down;overlay.onpointermove=move;overlay.onpointerup=up;
   overlay.onpointercancel=()=>{drag=null};
   overlay.onwheel=e=>{e.preventDefault();cam.h=clamp(cam.h*Math.exp(clamp(e.deltaY*.0015,-.5,.5)),1,1600)};
   changed();properties()
 }
 function toggle(){
   if(pack.open||optionsPanelEl.open)return;
   active=!active;keys.clear();held.clear();lowerAim();fight.block=false;
   document.body.classList.toggle('editing',active);document.getElementById('map-editor').hidden=!active;
   if(document.pointerLockElement)document.exitPointerLock();
   if(active){
     if(!boot&&!handle)message(window.showOpenFilePicker?'Zapis w przeglądarce • Połącz map-edits.json, aby zapisywać na dysku':'Zapis w przeglądarce • Eksportuj JSON, aby przenieść poprawki');
     sound.pauseRide();
     Object.assign(cam,{x:X(x)-Math.sin(yaw)*6,z:Z(z)+Math.cos(yaw)*6,h:9,yaw,pitch:-.76});
     cancel()
   }else{
     cancel();if(dirty)notifyPlayer('Niezapisane zmiany · otwórz edytor w panelu dewelopera',4)
   }
 }
 function topView(force){
   if(cam.pitch===-Math.PI/2&&force!==true){cam.pitch=-.68;return}
   const q=groundAt([innerWidth/2,innerHeight/2]);
   if(q){cam.x=q[0];cam.z=q[2]}
   cam.pitch=-Math.PI/2;cam.yaw=0;cam.h=Math.max(15,cam.h)
 }
 function cancel(){
   mode='pick';selected=null;point=-1;drag=null;copy=null;stroke=[];mouse=null;properties()
 }
 function properties(){
   const o=current(selected),p=id('props');
   id('pick').classList.toggle('on',mode==='pick');
   for(const b of id('tools').children)b.classList.toggle('on',mode==='place'&&b.dataset.add===kind);
   p.innerHTML='';
   if(mode==='place'){
     id('tip').textContent=kind==='path'?'Klikaj kolejne punkty. Enter kończy chodnik.':facade(kind)?'Kliknij ścianę na wybranej wysokości.':'Kliknij teren, aby postawić obiekt. R obraca.';
     if(garden[kind]){
       const [w,h,d]=garden[kind];
       id('tip').textContent='Wymiary w cm • '+[w,h,d].map(n=>Math.round(n*100)).join(' × ')+' (szer. × wys. × gł.). Kliknij teren. R obraca.'
     }
     if(kind==='path'){p.innerHTML='<button id="ed-done">Zakończ chodnik ↵</button>';id('done').onclick=finishPath}
     return
   }
   if(!o){id('tip').textContent='Kliknij obiekt lub chodnik. Podleć blisko ściany, żeby wybrać okno albo wejście.';return}
   const path=o.type==='path',fac=facade(o.type);
   p.innerHTML='<h3>'+names[o.type]+'</h3>';
   function button(label,fn){
     const b=document.createElement('button');b.textContent=label;b.onclick=fn;p.append(b)
   }
   function number(label,field,value,min,max,step){
     const l=document.createElement('label');l.textContent=label;
     const input=document.createElement('input');Object.assign(input,{type:'number',min,max,step,value:+value.toFixed(2)});
     input.onchange=()=>{
       if(!input.value||!Number.isFinite(+input.value))return;
       const n=clamp(+input.value,min,max),q=clone(o);
       if(field==='a')q.a=n*rad;
       else if(field==='size'){q.y=height(q.x,q.z)+(q.y-height(q.x,q.z))*n/q.size;q.size=n}
       else q[field]=n;
       commit(selected,q)
     };
     l.append(input);p.append(l)
   }
   if(path){
     number('Szerokość (m)','width',o.width,.4,12,.1);
     if(point>=0&&o.points.length>2)button('Usuń punkt',removePoint);
     id('tip').textContent='Przeciągnij punkt. Kliknij odcinek, aby wstawić nowy punkt.'
   }else{
     if(!fac)number('Obrót (°)','a',o.a/rad,-360,360,5);
     if(o.type==='tree')number('Skala','size',o.size,.3,2,.1);
     if(!fac)button('Obróć o 15° · R',rotate);
     if(o.type.startsWith('hedge')){
       for(const side of [-1,1])button(side<0?'← Dostaw z lewej':'Dostaw z prawej →',()=>{
         const step=side*garden[o.type][0],x=o.x+step*Math.cos(o.a),z=o.z+step*Math.sin(o.a);
         if(!inside(U(x),V(z)))return message('Koniec mapy');
         commit(newKey(),{...o,x,z,y:height(x,z)})
       })
     }
     button('Duplikuj · Ctrl+D',duplicate);
     id('tip').textContent=fac?'Przeciągaj wzdłuż ściany. Delete usuwa cały zaznaczony element.':'Przeciągnij obiekt w nowe miejsce.'
   }
   button('Usuń obiekt · Delete',()=>commit(selected,null));
   if(originals.has(selected)&&edits[selected])button('Przywróć oryginał',()=>commit(selected,clone(originals.get(selected))))
 }
 const facade=t=>t==='window'||t==='door';
 let rotation=0,copy=null;
 function rotate(){
   if(mode==='place'){rotation=(rotation+15*rad)%(Math.PI*2);return}
   const o=current(selected);if(!o||facade(o.type)||o.type==='path')return;
   commit(selected,{...o,a:(o.a+15*rad)%(Math.PI*2)})
 }
 function duplicate(){
   const o=current(selected);if(!o||o.type==='path')return;
   cancel();kind=o.type;copy=facade(kind)?null:clone(o);rotation=o.a;mode='place';properties()
 }
 function removePoint(){
   const o=clone(current(selected));if(point<0||o?.points?.length<=2)return;
   o.points.splice(point,1);commit(selected,o)
 }
 function finishPath(){
   if(stroke.length<2){message('Wskaż przynajmniej dwa punkty');return false}
   mode='pick';commit(newKey(),{type:'path',points:stroke,width:1.8});stroke=[];return true
 }
 function keyDown(e){
   if(!active)return;
   e.stopImmediatePropagation();
   if(e.code==='Escape'){cancel();return}
   if(e.ctrlKey||e.metaKey){
     const fn={KeyZ:()=>history(undo,redo),KeyY:()=>history(redo,undo),KeyD:duplicate,KeyS:save}[e.code];
     if(fn){e.preventDefault();if(!e.repeat)fn()}return
   }
   if(e.target.tagName==='INPUT')return;
   held.add(e.code);if(e.repeat)return;
   if(e.code==='KeyR')rotate();
   if(e.code==='Enter'&&mode==='place'&&kind==='path')finishPath();
   if(e.code==='Delete'&&selected)commit(selected,null);
   if(e.code==='Backspace'&&stroke.length)stroke.pop()
 }
 function eye(){return [cam.x,cam.h+height(cam.x,cam.z),cam.z]}
 function ray([u,v]){
   const a=(u-innerWidth/2)/(.74*innerHeight),b=(innerHeight/2-v)/(.74*innerHeight);
   const s=Math.sin(cam.yaw),c=Math.cos(cam.yaw),h=Math.cos(cam.pitch)-b*Math.sin(cam.pitch);
   return [s*h+c*a,Math.sin(cam.pitch)+b*Math.cos(cam.pitch),-c*h+s*a]
 }
 function project([x,y,z]){
   const [u,h,v]=eye(),s=Math.sin(cam.yaw),c=Math.cos(cam.yaw),f=(x-u)*s-(z-v)*c;
   const d=f*Math.cos(cam.pitch)+(y-h)*Math.sin(cam.pitch);
   if(d<.19)return null;
   const k=.74*innerHeight/d;
   return [innerWidth/2+k*((x-u)*c+(z-v)*s),innerHeight/2-k*((y-h)*Math.cos(cam.pitch)-f*Math.sin(cam.pitch)),k]
 }
 function groundAt(pos){
   const [x,y,z]=eye(),[a,b,c]=ray(pos);
   if(b>=-.01)return null;
   let t=-cam.h/b;
   for(let i=0;i<5;i++)t=(height(x+t*a,z+t*c)-y)/b;
   if(t<0||t>4500)return null;
   return [x+t*a,y+t*b,z+t*c]
 }
 // Ray against the oriented cuboids used by the renderer. A wall hides objects behind it.
 function hit(pos,wall=false){
   const [x,y,z]=eye(),[u,v,w]=ray(pos);
   let best=Infinity,found=null;
   function scan(key,start,end,index=0){
     const b=batches[index];
     for(let i=start;i<end;i+=11){
       const dx=x-b[i],dy=y-b[i+1],dz=z-b[i+2];
       if(Math.abs(dy)>b[i+4]/2+Math.abs(v)*best)continue;
       if(wall&&(b[i+4]<2.2||Math.max(b[i+3],b[i+5])<2))continue;
       const s=Math.sin(b[i+9]),c=Math.cos(b[i+9]);
       const origin=[dx*c+dz*s,dy,dz*c-dx*s],dir=[u*c+w*s,v,w*c-u*s];
       let near=0,far=best,axis=-1;
       for(let j=0;j<3;j++){
         const r=b[i+3+j]/2+(key?.055:0),d=dir[j]||1e-10;
         const a=(-origin[j]-r)/d,h=(-origin[j]+r)/d;
         if(Math.min(a,h)>near){near=Math.min(a,h);axis=j}
         far=Math.min(far,Math.max(a,h));if(near>far)break
       }
       if(near>far||axis<0||near>=best)continue;
       best=near;
       const angle=b[i+9]-(axis===0?Math.PI/2:0)+(dir[axis]>0?Math.PI:0);
       found={key,x:x+u*near,y:y+v*near,z:z+w*near,a:angle,axis,i,d:near}
     }
   }
   scan(null,0,baseLengths[0]);
   if(!wall)for(const [key,start,end,index] of ranges)scan(key,start,end,index);
   return found
 }
 function pathAt([u,v]){
   let best=13,result=null;
   each((o,key)=>{
     if(o.type!=='path')return;
     let prev;
     o.points.forEach(([x,z],i)=>{
       const q=project([x,height(x,z),z]);
       if(prev&&q){
         const a=q[0]-prev[0],b=q[1]-prev[1];
         const t=clamp(((u-prev[0])*a+(v-prev[1])*b)/(a*a+b*b||1),0,1);
         const d=Math.hypot(u-prev[0]-t*a,v-prev[1]-t*b);
         if(d<best){best=d;result={key,i}}
       }
       prev=q
     })
   });
   return result
 }
 function down(e){
   overlay.setPointerCapture(e.pointerId);document.activeElement?.blur();
   const pos=mouse=[e.clientX,e.clientY];
   if(e.button===2){drag={look:true,pos};return}
   if(e.button!==0)return;
   const ground=groundAt(pos);
   if(photo&&e.altKey&&ground){drag={photo:true,ground,origin:photoOrigin};return}
   if(mode==='place'){
     if(facade(kind)){
       const wall=hit(pos,true);
       if(!wall||wall.axis===1)return message('Wskaż pionową ścianę');
       const {x,z,a}=wall;
       commit(newKey(),{type:kind,x,z,a,y:kind==='door'?height(x,z):wall.y,size:1})
     }else{
       if(!ground)return;
       const [x,y,z]=ground;
       if(!inside(U(x),V(z)))return message('Wybierz miejsce wewnątrz mapy');
       if(kind==='path'){stroke.push([x,z]);return}
       const o=copy?{...copy,x,y:y+copy.y-height(copy.x,copy.z),z,a:rotation}:{type:kind,x,y,z,a:rotation,size:1};
       commit(newKey(),o)
     }
     mode='pick';copy=null;properties();return
   }
   const o=current(selected);
   if(o?.type==='path'&&ground){
     const idx=o.points.findIndex(([x,z])=>{
       const p=project([x,height(x,z),z]);return p&&Math.hypot(p[0]-pos[0],p[1]-pos[1])<11
     });
     if(idx>=0){point=idx;drag={item:clone(o),pos,ground};properties();return}
     const path=pathAt(pos);
     if(path?.key===selected){
       const q=clone(o);q.points.splice(path.i,0,[ground[0],ground[2]]);
       commit(selected,q);point=path.i;properties();return
     }
   }
   const model=hit(pos);
   point=-1;
   if(model?.key&&(!ground||model.y>=height(model.x,model.z)-.3)){
     selected=model.key;drag={item:clone(current(selected)),pos,ground,model}
   }else selected=pathAt(pos)?.key||null;
   properties()
 }
 function move(e){
   mouse=[e.clientX,e.clientY];
   if(!drag)return;
   if(drag.look){
     cam.yaw+=(mouse[0]-drag.pos[0])*.004;
     cam.pitch=clamp(cam.pitch-(mouse[1]-drag.pos[1])*.004,-Math.PI/2,1.35);
     drag.pos=mouse;return
   }
   const q=groundAt(mouse);
   if(drag.photo){
     if(q)photoOrigin=[drag.origin[0]+drag.ground[0]-q[0],drag.origin[1]+drag.ground[2]-q[2]];
     return
   }
   const o=clone(drag.item);
   if(Math.hypot(mouse[0]-drag.pos[0],mouse[1]-drag.pos[1])<3)return;
   if(facade(o.type)){
     const m=drag.model,[a,b,c]=ray(mouse),[x,y,z]=eye(),s=Math.sin(m.a),co=Math.cos(m.a);
     const d=((m.z-z)*co-(m.x-x)*s)/(c*co-a*s);
     if(!Number.isFinite(d)||d<0||d>500)return;
     o.x+=x+d*a-m.x;o.z+=z+d*c-m.z;
     if(o.type==='window')o.y+=y+d*b-m.y
   }else if(!q||!drag.ground||!inside(U(q[0]),V(q[2])))return;
   else if(o.type==='path')o.points[point]=[q[0],q[2]];
   else{
     o.y-=height(o.x,o.z);o.x+=q[0]-drag.ground[0];o.z+=q[2]-drag.ground[2];o.y+=height(o.x,o.z)
   }
   drag.preview=o
 }
 function up(){if(drag?.preview)commit(selected,drag.preview);drag=null}
 function dot(p,r,color){
   ctx.fillStyle=color;ctx.beginPath();ctx.arc(p[0],p[1],r,0,Math.PI*2);ctx.fill()
 }
 function outline(points,focus,width){
   const pts=points.map(([x,z])=>project([x,height(x,z),z]));
   ctx.lineCap='round';ctx.lineJoin='round';
   for(let i=1;i<pts.length;i++){
     const a=pts[i-1],b=pts[i];if(!a||!b)continue;
     ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);
     ctx.strokeStyle=focus?'#ffcd5244':'#85e8e080';ctx.lineWidth=focus?Math.max(3,Math.min(160,width*a[2])):2;ctx.stroke();
     if(focus){ctx.strokeStyle='#ffce55';ctx.lineWidth=2;ctx.stroke()}
   }
   if(focus)pts.forEach((p,i)=>{if(p){dot(p,7,'#162a2c');dot(p,5,i===point?'#fff':'#ffce55')}})
 }
 function highlight(o){
   if(!o)return;
   if(o.type==='path'){outline(o.points,true,o.width);return}
   const [w,h,d]=garden[o.type]||({bench:[2,.99,.67],tree:[.6,6,.6],lamp:[.45,6,.45],bin:[.56,1,.56],window:[1.85,1.58,.32],door:[1.8,2.55,.65]})[o.type];
   let bottom=o.y;
   if(o.type==='window')bottom-=h/2;
   else if(o.source)bottom=height(o.x,o.z);
   const pts=[],c=Math.cos(o.a),s=Math.sin(o.a);
   for(let i=0;i<8;i++){
     const u=(i&1?.5:-.5)*w*o.size,v=(i&2?.5:-.5)*d*o.size;
     pts.push(project([o.x+u*c-v*s,bottom+(i&4?h*o.size:0),o.z+v*c+u*s]))
   }
   ctx.lineWidth=2;ctx.strokeStyle='#ffdc61';
   for(let i=0;i<8;i++)for(const j of [1,2,4])if(!(i&j)&&pts[i]&&pts[i+j]){
     ctx.beginPath();ctx.moveTo(...pts[i]);ctx.lineTo(...pts[i+j]);ctx.stroke()
   }
 }
 function tick(dt){
   const key=n=>Number(held.has('Key'+n)),speed=dt*(held.has('ShiftLeft')?3:1)*Math.max(5,cam.h*.85);
   const c=Math.cos(cam.yaw),s=Math.sin(cam.yaw),a=key('W')-key('S'),b=key('D')-key('A');
   cam.x+=speed*(a*s+b*c);cam.z+=speed*(-a*c+b*s);cam.h=clamp(cam.h+speed*(key('E')-key('Q')),1,1600);
   id('top').textContent=cam.pitch===-Math.PI/2?'Widok 3D':'Widok z góry';
   draw([cam.x,cam.h,cam.z],cam.yaw,cam.pitch);
   if(overlay.width!==innerWidth||overlay.height!==innerHeight){overlay.width=innerWidth;overlay.height=innerHeight}
   ctx.clearRect(0,0,innerWidth,innerHeight);
   if(photo&&cam.pitch===-Math.PI/2){
     const p=project([photoOrigin[0],height(cam.x,cam.z),photoOrigin[1]]);
     const w=photoWidth*p[2],h=w*photo.height/photo.width;
     ctx.save();ctx.translate(p[0],p[1]);ctx.rotate(photoAngle-cam.yaw);ctx.globalAlpha=id('alpha').value/100;
     ctx.drawImage(photo,-w/2,-h/2,w,h);ctx.restore()
   }
   const obj=drag?.preview||current(selected);
   if(mode==='place'&&kind==='path'||obj?.type==='path'){
     each((o,k)=>{if(o.type==='path'&&k!==selected)outline(o.points,false,o.width)})
   }
   highlight(obj);
   if(mode==='place'&&mouse){
     const q=groundAt(mouse);
     if(kind==='path')outline(q?[...stroke,[q[0],q[2]]]:stroke,true,1.8);
     else if(q&&!facade(kind))highlight({type:kind,x:q[0],y:q[1],z:q[2],a:rotation,size:copy?.size||1})
   }
 }
 return api
})();
