// Opening sequence. t=0..13 exterior, room clock 0..61, exit shot 0..7.
const opening=(()=>{
 const layer=document.getElementById('cinema'),start=document.getElementById('filmStart'),skip=document.getElementById('filmSkip');
 const paint=document.getElementById('titlePaint'),shade=document.getElementById('filmShade');
 const ctx=paint.getContext('2d'),song=new Audio('assets/intro.mp3'),line=new Audio('assets/matka intro.mp3');
 // RMS of matka intro.mp3 at 25 Hz, companded for small mouth movements. Works under file://.
 const lips='002067217aef93ecabfc98999dffffefd87734accdfeda7975421000000000000367665422100000000046778bddfe88a69a828b80778876245344430000000aefffe56cfedfeeff6974566466533225564100000000478988ffd1abb908b406cdcbcaaa947cffa96daaa6b9ba9889985000008c60dffa930ee17cec8217dd86300005ffefbb7dc97ca5a83a8467bff2ffefd438da7eeefff87400000039dffffefffb5ecbabda4775332100000576532ff524aec8dea5867fffff57734686533797354430000058fedbdfb8deb813ffc46fffadb5c629437996644320000000025665422100000000000006beffeff976fdbcedc9498a5776dfbcc6dfb1378996300003de646effca44d7561acaaea9ffd67a76c96cc5057ffc378ff9665affcb61154300002afffc8666400005dffbcfff6446531000000';
 const smooth=u=>(u=clamp(u,0,1),u*u*(3-2*u)),mix=(a,b,u)=>a+(b-a)*u;
 const [cx,cz,w,d,angle]=buildings.find(([X,Z])=>X===717&&Z===397);
 const dir=angle*rad,c=Math.cos(dir),s=Math.sin(dir),step=w*scale/Math.round(w*scale/3.05);
 const groundY=elevation(cx,cz),origin=(2.5*step-w*scale/2);
 // Rightmost entrance on the stairwell side. Distances positive out from the facade.
 function site(u,h,v){
   const depth=d*scale/2+v;
   return [(cx-470)*scale+(origin+u)*c+depth*s,h+groundY,(cz-310)*scale+(origin+u)*s-depth*c]
 }
 function stand(distance,offset=0){
   const p=site(offset,0,distance);
   return [470+p[0]/scale,310+p[2]/scale]
 }
 let mute=preferences.muted,door=null;
 const toggle=document.getElementById('filmSound');
 function mixFilm(){
   toggle.textContent=mute?'Włącz dźwięk':'Wycisz';
   if(bus)bus.gain.value=level('effects');
   if(startedLine)line.volume=level('voices')
 }
 let landing=5.45,lateral=0,active=false,running=false,room=null,clock=0,stamp=0,startedLine=false,voiceLost=false,stall=0,spoken=0;
 let audio,bus,buffer,smoke;
 // Menu lettering is drawn locally so the same artwork works offline and on Pages.
 const menu=document.getElementById('gameMenu'),dev=document.getElementById('devStart');
 const views=[...menu.querySelectorAll('.estateView')];
 const still=matchMedia('(prefers-reduced-motion: reduce)');
 const panoramas=[
   [[78,34,25],[-31,10,57]],
   [[-58,48,110],[12,7,14]],
   [[131,35,-24],[54,8,35]]
 ];
 let shotIndex=0,frameIndex=0,nextView=0;
 function panorama(now){
   const resize=views[frameIndex].width!==canvas.width||views[frameIndex].height!==canvas.height;
   if(nextView&&!resize&&(now<nextView||still.matches))return;
   if(nextView&&!resize)shotIndex=(shotIndex+1)%panoramas.length;
   hero.visible=false;
   const [eye,look]=panoramas[shotIndex];
   camera([...eye],look);
   const previous=views[frameIndex],frame=views[frameIndex=1-frameIndex];
   frame.width=canvas.width;frame.height=canvas.height;
   frame.getContext('2d').drawImage(canvas,0,0);
   previous.className='estateView'+(nextView&&!resize?' previous':'');
   frame.className='estateView current';
   nextView=now+14500
 }
 function clearMenu(){
   layer.classList.remove('choosing');
   for(const v of views){v.width=v.height=1}
 }
 function artwork(){
   const g=document.getElementById('estateTag').getContext('2d');
   let seed=414;
   const rand=()=>((seed=seed*16807%2147483647)/2147483647);
   const gold='#ffcb21',white='#fff9ec',black='#110f19';
   function spots(p,x,y,w,h,n,col){
     p.save();p.fillStyle=col;
     for(let i=0;i<n;i++){
       const a=rand()*Math.PI*2,r=rand();
       p.globalAlpha=.35+rand()*.65;p.beginPath();
       p.arc(x+w*r*Math.cos(a),y+h*r*Math.sin(a),.6+rand()**5*8,0,Math.PI*2);p.fill()
     }
     p.restore()
   }
   for(const [x,y] of [[207,338],[1290,475],[579,665],[1160,258]]){
     spots(g,x,y,191,148,520,black);spots(g,x,y,177,142,88,gold)
   }
   const glyphs={
     P:'M-7 6L68 0 84 15 73 60 34 71 30 115 1 124 6 25ZM36 26L34 47 49 42 54 24Z',
     U:'M0 5L32 0 30 88 47 80 54 6 83 2 72 102 25 122 1 105Z',
     S:'M85 2L76 32 35 28 34 42 78 57 74 99 0 123 5 88 46 81 47 73 2 59 9 15Z',
     T:'M-5 7L89 0 78 29 54 30 46 120 13 126 23 32 0 37Z',
     K:'M2 5L34 1 31 45 63 -1 94 0 53 60 85 113 48 124 29 79 25 115 -1 121Z',
     O:'M9 17L65 0 86 18 74 99 22 122 0 103ZM37 34L31 87 46 82 54 27Z',
     W:'M-5 5L24 0 25 67 43 23 61 19 64 68 80 -2 110 -8 74 114 44 123 41 80 23 115 0 122Z',
     I:'M7 6L39 0 28 116 0 123Z',
     E:'M6 4L82 0 73 29 36 31 35 47 67 42 57 68 31 72 29 88 77 78 65 108 -1 123Z',
     D:'M0 0L63 4 85 28 74 92 0 123 7 22ZM36 31L31 82 48 73 53 37Z',
     L:'M7 4L40 0 31 86 85 71 74 108 0 122Z'
   };
   const rows=[['PUSTKOW',162,142,2.01,2.36,white],['OSIEDLE',322,434,1.89,2.02,gold]];
   for(const [word,x,y,sx,sy,color] of rows){
     const paths=[];let offset=0;
     for(const letter of word){
       const path=new Path2D(glyphs[letter]);
       if(letter==='O'&&color===white)path.addPath(new Path2D('M27 0L57 -35 91 -31 49 -6Z'));
       paths.push([path,offset,rand()*8,rand()*.11-.055]);
       offset+=letter==='I'?46:letter==='L'||letter==='E'?80:91
     }
     for(const [dy,width,fill,edge] of [[30,16,black,black],[0,13,black,black],[0,4,color,black]]){
       g.save();g.translate(x,y+dy);g.transform(sx,0,-.32,sy,0,0);
       for(const [path,u,v,a] of paths){
         g.save();g.translate(u,v);g.rotate(a);g.lineJoin='round';g.lineWidth=width;g.strokeStyle=edge;g.fillStyle=fill;
         g.stroke(path);g.fill(path,'evenodd');g.restore()
       }
       g.restore()
     }
   }
   // Crown, paint runs, and the long finishing stroke.
   g.lineJoin='round';g.lineWidth=19;g.strokeStyle=black;g.fillStyle=gold;
   for(const path of ['M128 128L77 34 161 77 180 9 213 73 307 34 254 118Z','M142 795Q633 674 1478 692L1214 716 1293 735Q642 719 172 816L359 761Z']){
     const p=new Path2D(path);g.stroke(p);g.fill(p)
   }
   for(let i=0;i<32;i++){
     let x=370+rand()*790,y=704+(.0001*(x-1000)**2),h=rand()**3*109+22;
     g.fillRect(x,y,3+rand()*4,h);g.beginPath();g.arc(x+2,y+h,4,0,Math.PI*2);g.fill()
   }
   for(const b of [start,dev]){
     const p=b.querySelector('canvas').getContext('2d'),color=b===start?gold:black;
     p.fillStyle=color;
     p.fill(new Path2D('M62 17L823 14 787 48 846 39 794 144 37 154 52 128 16 132Z'));
     for(let i=0;i<270;i++){
       const y=9+rand()*149,x=67-y*.23+rand()*48;
       p.globalAlpha=.36+.64*rand();p.fillRect(x,y,635+rand()*112,rand()*7)
     }
     spots(p,75,84,66,79,115,color);spots(p,774,94,83,77,115,color);
     p.globalCompositeOperation='destination-out';
     for(let i=0;i<1100;i++){
       const y=rand()*176;
       p.globalAlpha=rand()*(y<29||y>142?.96:.32);
       p.fillRect(rand()*858,y,rand()**6*17+1,rand()*3)
     }
   }
 }
 function setup(){
   active=true;mixFilm();toggle.onclick=()=>{mute=!mute;mixFilm();toggle.blur()};
   outer:for(const u of [0,.9,-.9,1.8,-1.8])for(let v=5.45;v>1;v-=.22){
     if(valid(...stand(v,u),1.72)){landing=v;lateral=u;break outer}
   }
   artwork();start.onclick=play;dev.onclick=skip.onclick=finish;
   window.addEventListener('keydown',key,true);
   document.addEventListener('visibilitychange',visibility)
 }
 function key(e){
   if(!active||e.ctrlKey||e.altKey||e.metaKey)return;
   if(e.code==='Tab')return;
   e.stopImmediatePropagation();e.preventDefault();
   if(e.repeat)return;
   if(running&&e.code==='Escape')return finish();
   if(['Enter','Space'].includes(e.code)){
     const focused=document.activeElement;
     if(layer.contains(focused)&&focused.matches('button'))focused.click();
     else if(!running)play()
   }
 }
 function visibility(){
   stamp=performance.now();
   if(!running)return;
   if(document.hidden){song.pause();line.pause();audio?.suspend().catch(()=>{})}
   else{
     audio?.resume().catch(()=>{});if(clock<74)song.play().catch(()=>{});
     if(startedLine&&!line.ended&&clock<69)line.play().catch(()=>voiceLost=true)
   }
 }
 function level(k){return mute?0:preferences.master*preferences[k]/10000}
 function play(){
   if(running)return;
   running=true;start.blur();clearMenu();stamp=performance.now();
   song.volume=level('music');song.play().catch(()=>{});
   line.volume=0;line.play().catch(()=>{});line.pause();
   try{
     audio=new AudioContext();bus=audio.createGain();bus.gain.value=level('effects');bus.connect(audio.destination);
     buffer=audio.createBuffer(1,audio.sampleRate,audio.sampleRate);
     const samples=buffer.getChannelData(0);
     for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
   }catch{audio=null}
 }
 // Percussion, filtered spray and two short voiced coughs.
 function effect(freq,end,duration,volume,noisy=false,delay=0){
   if(!audio||!buffer)return;
   const now=audio.currentTime+delay,env=audio.createGain(),src=noisy?audio.createBufferSource():audio.createOscillator();
   let filter=src;
   if(noisy){
     src.buffer=buffer;filter=audio.createBiquadFilter();filter.type='bandpass';filter.Q.value=1.5;src.connect(filter)
   }else src.type=freq>120?'triangle':'sine';
   filter.frequency.setValueAtTime(freq,now);filter.frequency.exponentialRampToValueAtTime(end,now+duration);
   filter.connect(env);env.connect(bus);
   env.gain.setValueAtTime(0,now);env.gain.linearRampToValueAtTime(volume,now+.012);
   env.gain.linearRampToValueAtTime(volume*.69,now+duration*.47);
   env.gain.exponentialRampToValueAtTime(.0001,now+duration);
   src.start(now);src.stop(now+duration)
 }
 const slam=()=>{effect(104,33,.52,.73);effect(680,112,.32,.69,true);effect(2500,541,.12,.43,true,.042)};
 const slide=()=>effect(642,184,.65,.23,true);
 const pop=()=>{effect(1400,322,.096,.32);effect(3762,2183,.38,.26,true)};
 const cough=()=>{effect(1380,470,.36,.83,true);effect(245,94,.31,.26,false,.034);effect(424,218,.35,.13,false,.049)};
 const events=[
   ...[.64,.96,1.26,1.66,2.04,2.44,2.82].map(t=>[t,()=>effect(5200,3100,.52,.23,true)]),
   [15.14,slam],[19.1,()=>effect(870,452,.06,.09)],[23,slide],[26.12,pop],
   [27.48,()=>effect(355,118,.34,.19)],[29.34,()=>effect(761,269,.12,.12)],
   [30.26,slide],[33.66,slide],[37.11,pop],[38.8,()=>effect(1790,816,.93,.13,true)],
   [40.91,()=>effect(818,372,.92,.19,true)],[41.58,cough],[42.41,cough],[43.07,slam],[69.53,slide]
 ];
 for(const t of [.45,.95,2.58,3.04,3.51,4,7.36,7.97,8.48,9,57.96,58.49,59.02,59.55,60.08,60.61,63,63.51,64.02,64.53])
   events.push([13+t,()=>effect(99,43,.16,.13)]);
 // Original hand-lettered tag. A second canvas keeps paint flecks fixed during the reveal.
 function title(){
   const ink=document.createElement('canvas');ink.width=1300;ink.height=470;
   const g=ink.getContext('2d');
   const letters={
     P:'M9 115L18 9Q105 -9 76 41Q63 62 12 69',U:'M13 4Q-9 177 68 87L83 9',
     S:'M85 13Q44 -9 10 39L73 68Q78 96 2 110',T:'M-4 17L96 4M47 13L35 115',
     K:'M18 6L5 116M80 1L11 62L74 109',O:'M53 7C-1 0 -18 131 42 110C82 104 108 2 47 7',
     W:'M8 8L10 112L47 50L59 109L98 8',I:'M22 9L11 110',E:'M82 6L18 14L3 109L76 93M9 62L60 53',
     D:'M1 12Q166 -5 9 115L20 14',L:'M20 3L6 108L77 98'
   };
   let seed=739;
   const random=()=>((seed=seed*16807%2147483647)/2147483647);
   g.strokeStyle=g.fillStyle='#fff';g.lineJoin='bevel';g.lineCap='square';
   for(const [text,x,y,scale] of [['PUSTKOW',132,42,1.59],['OSIEDLE',309,244,1.32]]){
     g.save();g.translate(x,y);g.transform(scale,0,-.19,scale,0,0);
     for(const ch of text){
       g.save();g.translate(0,random()*10);g.rotate(random()*.14-.07);
       const path=new Path2D(letters[ch]);g.lineWidth=19;g.stroke(path);
       if(ch==='O'&&y===42){g.lineWidth=10;g.stroke(new Path2D('M46 -8L70 -27'))}
       for(let i=0;i<150;i++){
         const a=random()*110-12,b=random()*145-14;
         if(i<2&&g.isPointInStroke(path,a,b))g.fillRect(a,b,1.6,70);
         g.globalAlpha=random()*.68;g.fillRect(a,b,random()*2.2,random()*2.5)
       }
       g.restore();g.translate(ch==='I'?49:96,0)
     }
     g.restore()
   }
   g.fill(new Path2D('M80 430Q553 345 1180 406L660 400L236 443Z'));
   for(let i=0;i<22;i++){let x=380+random()*605;g.fillRect(x,393,random()*3,random()*61)}
   return ink
 }
 let tag;
 function logo(t){
   paint.style.opacity=String(1-smooth((t-6.1)/5.7));
   if(t>3.7&&paint.dataset.done)return;
   if(t>3.7)paint.dataset.done=1;
   tag??=title();ctx.clearRect(0,0,1300,470);
   for(const [y,h,begin] of [[0,236,.56],[236,234,1.8]]){
     const n=1300*smooth((t-begin)/1.62);if(n>0)ctx.drawImage(tag,0,y,n,h,0,y,n,h)
   }
 }
 function camera(eye,target,indoor=false){
   const [dx,dy,dz]=target.map((v,i)=>v-eye[i]);
   if(!indoor)eye[1]-=elevation(470+eye[0]/scale,310+eye[2]/scale);
   draw(eye,Math.atan2(dx,-dz),Math.atan2(dy,Math.hypot(dx,dz)),indoor)
 }
 function flyIn(t){
   hero.visible=false;
   const u=smooth((t-3.1)/10),r=1-u;
   const windowX=step+.391;
   const eye=site(windowX+39*r*r,7.68+59*r**1.26,.417+72*r);
   camera(eye,site(windowX+12*r,7.68-3*r,0))
 }
 function plume(t){
   if(t<27.68||t>30){if(smoke)smoke.style.display='none';return}
   if(!smoke){
     smoke=document.createElement('canvas');smoke.width=960;smoke.height=540;
     smoke.style.cssText='position:absolute;inset:0;width:100%;height:100%;background:none;pointer-events:none';
     layer.insertBefore(smoke,shade)
   }
   const g=smoke.getContext('2d');g.clearRect(0,0,960,540);
   const ratio=innerHeight/innerWidth;
   for(let i=0;i<46;i++){
     const a=t-27.68-i*.025;if(a<0)break;
     const radius=10+a*(55+i%5*7);
     g.save();g.translate(480+ratio*(33+174*a+Math.sin(i*12)*a*103),260-87*a+Math.cos(i*3)*a*54);
     g.scale(ratio*16/9,1);const puff=g.createRadialGradient(0,0,0,0,0,radius);
     puff.addColorStop(0,'#e5e3dc');puff.addColorStop(1,'#e5e3dc00');g.fillStyle=puff;
     g.globalAlpha=.21*(1-smooth(a/2.1))*(1-smooth((t-29.38)/.62));
     g.fillRect(-radius,-radius,radius*2,radius*2);g.restore()
   }
 }
 // Animate the glazed leaves over the regular facade only during the last shot.
 function entrance(t,tri){
   const swing=1.48*(smooth((t-.8)/.84)-smooth((t-2.95)/1.21));
   if(!swing)return;
   function quad(fn,u,h,w,H,color,offset){
     const points=[[u,h],[u+w,h],[u+w,h+H],[u,h+H]].map(([a,b])=>({p:fn(a,b,offset),v:0}));
     tri(points[0],points[1],points[2],color);tri(points[0],points[2],points[3],color)
   }
   quad(site,-.806,0,1.612,2.32,0x15141a,.44);
   for(const j of [-1,1]){
     const leaf=(a,b,v)=>site(j*(.79-a*Math.cos(swing)),b,.454+a*Math.sin(swing)+v);
     quad(leaf,0,0,.79,2.3,0x33474a,0);
     quad(leaf,.056,.55,.68,1.67,0x62707f,.008);
     quad(leaf,.66,.931,.036,.424,0xb6b9b0,.014)
   }
 }
 function walkOut(t){
   door=tri=>entrance(t,tri);
   const run=smooth((t-1.42)/3.45),arc=smooth((t-2.85)/4.15);
   const v=mix(.14,landing,run),u=lateral*run;
   [x,z]=stand(v,u);hero.heading=yaw=dir;hero.visible=t>=1.42;
   hero.walk=Math.sin(Math.PI*run)**.5;hero.phase=v*4.7;
   const distance=3.25+10*(1-smooth(t/2.63)),a=Math.PI*arc;
   let eye=site(u+distance*Math.sin(a),1.565+1.21*(1-smooth(t/2.7)),v+distance*Math.cos(a));
   const target=site(u,1.12,v);
   // Match the exact over-the-shoulder boom used in playerCamera.
   const tilt=pitch-.07,k=smooth((t-5.3)/1.7);
   const back=site(u,1.08-3.25*Math.sin(tilt),v-3.25*Math.cos(tilt));
   back[1]+=elevation(470+back[0]/scale,310+back[2]/scale)-groundY;
   target[1]=mix(target[1],back[1]+3.25*Math.sin(tilt),k);
   camera(eye.map((v,i)=>mix(v,back[i],k)),target)
 }
 function finish(){
   if(!active)return;
   if(!running)clearMenu();
   active=running=false;door=room=null;layer.hidden=true;keys.clear();tag=null;
   window.removeEventListener('keydown',key,true);document.removeEventListener('visibilitychange',visibility);
   song.pause();line.pause();audio?.close().catch(()=>{});audio=buffer=bus=null;
   mother.pose.speech=mother.pose.turn=0;
   [x,z]=stand(landing,lateral);y=1.72;hero.heading=yaw=dir;hero.walk=0;hero.third=true;pitch=-.32;
   sound.begin();playerCamera(.016,0,0);firstQuest.start()
 }
 function tick(now){
   if(document.hidden)return;
   if(!running)return panorama(now);
   const dt=Math.max(0,(now-stamp)/1000);stamp=now;
   const old=clock;clock+=dt;
   if(clock>=44&&!startedLine){
     startedLine=true;line.volume=level('voices');line.currentTime=0;
     line.play().catch(()=>voiceLost=true)
   }
   if(startedLine&&!voiceLost&&old<69){
     if(line.ended)clock=69;
     else{
       stall=line.currentTime===spoken?stall+dt:0;spoken=line.currentTime;
       if(stall>2||line.error){voiceLost=true;line.pause()}
       else clock=44+Math.min(24.999,spoken)
     }
   }
   const t=clock-13;
   if(clock>=81){finish();return}
   for(const [time,fn] of events)if(time>old&&time<=clock)fn();
   song.volume=level('music')*(1-.7*smooth((t-5.36)/.85))*(1-smooth((t-56)/5));
   if(t>=61&&!song.paused)song.pause();
   shade.style.opacity=String(Math.max(1-smooth((clock-3.31)/2.23),1-smooth(Math.abs(t)/.44),1-smooth(Math.abs(t-61)/.49)));
   logo(clock);
   if(clock<3.12)return;
   if(t<0){flyIn(clock);return}
   if(t>=61){room=null;walkOut(t-61);return}
   const i=(t-31)*25,n=Math.floor(i),speech=i<0||i>=lips.length?0:mix(parseInt(lips[n],16),parseInt(lips[n+1]||'0',16),i-n)/15;
   room=bedroom.pose(t,speech);plume(t);camera(room.eye,room.target,true)
 }
 return {setup,tick,stand,dir,get door(){return door},get active(){return active},get room(){return room}}
})();

// Opening quest. Camera coordinates are relative to the terrain under the eye.
const firstQuest=(()=>{
 const panel=ui('quest'),label=ui('questText'),marker=ui('questMarker'),sub=ui('questLine');
 const lines=['[śmiech]','Co, w końcu matka się ciebie pozbyła?','Gdzie ty teraz będziesz mieszkać i kto ci pieniądze da na chlanie?','Zacznij lepiej zbierać butelki i kup sobie namiot!','[śmiech]'];
 const searched=new Set(),bins=[];
 let man,stage=0,target,near=false,scene=null;
 function setup(){
   // Existing bench to the right when facing the entrance from the pavement.
   const [u,v]=opening.stand(2.42,-1.16);
   let seat=null,best=4;
   mapEditor.each(o=>{
     if(o.type!=='bench')return;
     const d=Math.hypot(o.x-(u-470)*scale,o.z-(v-310)*scale);
     if(d<best){best=d;seat=o}
   });
   man=seat?resident(470+seat.x/scale,310+seat.z/scale,seat.a,'sit',0x59674a):resident(u,v,opening.dir,'stand',0x59674a);
   Object.assign(man.appearance,{age:68,sex:1,style:6,hair:5,beard:1,glasses:1,marks:3,top:2,accent:8,bottom:0,fabric:2,shoes:1});
   man.noKO=true;
   mapEditor.each(o=>{if(o.type==='estateBin'||o.type==='bin')bins.push({x:o.x/scale+470,z:o.z/scale+310})})
 }
 const distance=o=>Math.hypot(o.x-x,o.z-z)*scale;
 function start(){
   stage=1;panel.hidden=false;update()
 }
 function update(){
   if(!stage)return;
   marker.hidden=true;
   if(meal?.search){
     near=false;
     label.textContent='Przeszukiwanie kosza…  '+Math.min(100,Math.floor(meal.elapsed*100/meal.duration))+'%';
     return
   }
   if(stage===4){if(townTime>target)panel.hidden=true;return}
   target=stage===1?man:stage===2?bins.filter(b=>!searched.has(b)).sort((a,b)=>distance(a)-distance(b))[0]:cashier;
   if(!target)return;
   const d=distance(target);
   near=!fly&&!bike.mounted&&!drone.view&&health&&!meal&&!hero.air&&(stage===3?atTill():d<(stage===1?3:2)&&visibleFrom(target,{x,z},3.1));
   const a=Math.atan2(target.x-x,z-target.z)-yaw;
   const arrow='↑↗→↘↓↙←↖'[(Math.round(a*4/Math.PI)%8+8)%8];
   label.textContent=(stage===1?'Porozmawiaj z sąsiadem':stage===2?'Sprawdź, jak działa system butelkowy w Żabce. Przeszukaj parę koszy, może coś znajdziesz.  '+searched.size+'/3':'Oddaj butelki przy kasie Żabki')+'\n'+(near?hint():arrow+'  '+Math.ceil(d)+' m');
   const v=draw.view;if(!v||d>35||stage===3)return;
   const dx=(target.x-v.x)*scale,dz=(target.z-v.z)*scale,h=elevation(target.x,target.z)+(stage===1?1.7:1.15)-v.height;
   const f=dx*Math.sin(v.y)-dz*Math.cos(v.y),depth=f*Math.cos(v.p)+h*Math.sin(v.p);
   if(depth<.4)return;
   marker.style.left=innerWidth*.5+innerHeight*.74*(dx*Math.cos(v.y)+dz*Math.sin(v.y))/depth+'px';
   marker.style.top=innerHeight*(.5-.74*(h*Math.cos(v.p)-f*Math.sin(v.p))/depth)+'px';
   marker.hidden=false
 }
 function collect(bin){
   const empty=searched.size===1;
   if(!empty&&storeBottle()<0){notifyPlayer('Brak miejsca w plecaku');return}
   searched.add(bin);
   notifyPlayer(empty?'Pusty kosz':'Pusta butelka  ·  Razem '+bottleCount);
   if(searched.size>=Math.min(3,bins.length))stage=3;
   update()
 }
 function hint(){return meal?.search?'Przeszukiwanie kosza…':near?['','E · Porozmawiaj z sąsiadem','E · Przeszukaj kosz','E · Oddaj butelki'][stage]:''}
 function use(code){
   if(!near||!target||!stage||stage===4||code!=='KeyE'&&!(stage===1&&code==='KeyT'))return false;
   if(stage===2){
     if(meal||fight.pending||neighbours.carrying)return true;
     if(!bottleCount&&!bag.includes(null)){notifyPlayer('Zwolnij miejsce w plecaku');return true}
     const d=distance(target);
     if(d<.1){notifyPlayer('Cofnij się od kosza');return true}
     target.stopX=target.x+(x-target.x)*.71/d;
     target.stopZ=target.z+(z-target.z)*.71/d;
     lowerAim();throwing.slot=-1;fight.block=false;fight.guard=0;refreshBag();
     meal={search:target,elapsed:0,stamp:performance.now(),start:townTime,duration:6,fromX:x,fromZ:z};
     near=false;return true
   }
   if(stage===3){
     const found=bottleCount;
     if(!found){searched.clear();stage=2;update();notifyPlayer('Brak butelek. Przeszukaj kosze ponownie');return true}
     checkout.money+=found;takeBottles(found);stage=4;near=false;target=townTime+3;
     label.textContent='Oddano butelki  ·  +'+found+' zł';return true
   }
   const v=draw.view;if(!v)return false;
   keys.clear();fight.block=fight.pending=false;fight.guard=0;lowerAim();
   const clip=new Audio('assets/sasiad.mp3');
   clip.volume=preferences.muted?0:preferences.master*preferences.voices/10000;
   scene={v,clip,t:0,out:0,started:false,back:hero.visible};
   panel.hidden=marker.hidden=helpBar.hidden=true;

   hero.heading=yaw;hero.walk=0;
   return true
 }
 function tick(dt){
   const q=scene,{clip,v}=q;
   if(document.hidden){clip.pause();return}
   q.t+=dt;
   if(q.t>=.85&&!q.started){q.started=true;if(clip.src)clip.play().catch(()=>q.failed=true)}
   if(q.started&&!q.out){
     if(clip.src&&clip.paused&&!clip.ended&&!clip.error&&!q.failed)clip.play().catch(()=>q.failed=true);
     const silent=q.failed||clip.error;
     const elapsed=silent?q.t-.85:clip.currentTime;
     sub.hidden=false;sub.textContent=lines[elapsed<.88?0:elapsed<3.733?1:elapsed<7.84?2:elapsed<11.04?3:4];
     man.greetUntil=townTime+1;man.storyTime=q.t;man.laugh=elapsed<.88||elapsed>=11.04;
     if(clip.ended||(silent&&elapsed>=11.76)||q.t>35){q.out=q.t;sub.hidden=true;clip.pause();man.greetUntil=0;man.storyTime=0;man.laugh=false}
   }
   const u=clamp(q.out?1-(q.t-q.out)/.9:q.t/.85,0,1),k=u*u*(3-2*u);
   const mix=(a,b)=>a+(b-a)*k;
   const dx=(man.x-x)*scale,dz=(man.z-z)*scale,d=Math.hypot(dx,dz);
   const a=Math.atan2(dx,-dz)-v.y;
   const eye=[mix(v.eye[0],(x-470)*scale),mix(v.eye[1],1.72),mix(v.eye[2],(z-310)*scale)];
   hero.visible=q.back&&k<.65;
   draw(eye,v.y+k*Math.atan2(Math.sin(a),Math.cos(a)),mix(v.p,Math.atan2(1.19+elevation(man.x,man.z)-elevation(x,z)-1.72,d)));
   if(q.out&&u===0){
     scene=null;stage=bins.length?2:3;keys.clear();panel.hidden=helpBar.hidden=false;
     notifyPlayer('✓ Porozmawiaj z sąsiadem');update()
   }
 }
 return {setup,start,use,update,hint,tick,collect,get active(){return !!scene}}
})();
