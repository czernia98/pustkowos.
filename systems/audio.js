// Native audio keeps local MP3 playback working on file:// URLs.
const sound=(()=>{
 const burp=new window.Audio("assets/burp.mp3");
 burp.preload="auto";
 const droneAudio=new window.Audio("assets/drone.mp3");
 droneAudio.preload="auto";droneAudio.loop=true;
 droneAudio.onerror=()=>{droneAudio=null};
 let ac,master,music,fx,noise,roll,chain,voice,voicePan,speaker,ambient,voices;
 let nextCricket=0,nextBird=0,nextJet=0,nextVoice=0,nextChain=0,foot=0,side=1,braking=false,wasUp=false;
 let dialogTurn=0,answer=null,droneTarget=0,droneLevel=0;
 const clips=[],hud=document.getElementById('audioHud');
 function gain(dest,value){
   let g=ac.createGain();g.gain.value=value;g.connect(dest);return g
 }
 function pan(dest,pos){
   let p=ac.createStereoPanner();p.pan.value=clamp(pos,-1,1);p.connect(dest);return p
 }
 function fade(node,value,time=.045){node.gain.setTargetAtTime(value,ac.currentTime,time)}
 function tone(dest,t,f,to,dur,v,type='sine',attack=.004){
   let osc=ac.createOscillator(),env=gain(dest,0);osc.type=type;
   osc.frequency.setValueAtTime(f,t);osc.frequency.exponentialRampToValueAtTime(to,t+dur*.78);
   env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(v,t+attack);
   env.gain.exponentialRampToValueAtTime(.00005,t+dur);
   osc.connect(env);osc.start(t);osc.stop(t+dur+.01)
 }
 function filtered(dest,f,q){
   let src=ac.createBufferSource(),filter=ac.createBiquadFilter();filter.type='bandpass';
   filter.frequency.value=f;filter.Q.value=q;src.buffer=noise;src.loop=true;
   src.connect(filter);filter.connect(dest);return {src,filter}
 }
 function hiss(dest,t,f,d,v,q=.8){
   let env=gain(dest,0),{src}=filtered(env,f,q);
   env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(v,t+.004);
   env.gain.exponentialRampToValueAtTime(.00005,t+d);
   src.start(t,Math.random());src.stop(t+d+.01)
 }
 function begin(){
   if(!ac){
     const Context=window.AudioContext||window.webkitAudioContext;if(!Context)return;
     ac=new Context();const limiter=ac.createDynamicsCompressor();limiter.connect(ac.destination);
     master=gain(limiter,preferences.muted?0:preferences.master/100);
     fx=gain(master,preferences.effects/100);voices=gain(master,preferences.voices/100);ambient=gain(master,preferences.ambient/100);
     noise=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);
     let data=noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
     roll=gain(fx,0);chain=filtered(roll,560,.68);chain.src.start();
     nextJet=ac.currentTime+8;nextVoice=ac.currentTime+2;nextBird=ac.currentTime+.45;
     music=new window.Audio('assets/music background.mp3');music.loop=true;
     music.onerror=()=>{music=null;hud.textContent='Muzyka niedostępna · efekty włączone'};
     // Spread voice decoding across tasks so input and drawing can continue.
     function decodeNext(i){
       if(typeof voiceClips==='undefined'||i>=voiceClips.length||disabled)return;
       try{
         const bytes=Uint8Array.from(atob(voiceClips[i]),c=>c.charCodeAt(0));
         ac.decodeAudioData(bytes.buffer).then(b=>clips[i]=b).catch(()=>{})
       }finally{setTimeout(()=>decodeNext(i+1),16)}
     }
     setTimeout(()=>decodeNext(0),16);
     timer();timerId=setInterval(safe(timer),35)
   }
   if(ac.state==='suspended'&&!document.hidden)ac.resume().catch(()=>{});
   show()
 }
 function show(){
   burp.volume=preferences.master*preferences.effects/10000;
   burp.muted=preferences.muted;
   if(droneAudio)droneAudio.volume=preferences.muted?0:preferences.master*preferences.effects/10000*droneLevel;
   syncMusic();
   hud.textContent=preferences.muted?'V · Włącz dźwięk':'V · Dźwięk '+preferences.master+'%　N · Muzyka '+preferences.music+'%'
 }
 function apply(){
   if(master){
     fade(master,preferences.muted?0:preferences.master/100);
     fade(fx,preferences.effects/100);fade(voices,preferences.voices/100);fade(ambient,preferences.ambient/100)
   }
   show()
 }
 function controls(code){
   if(code==='KeyV')preferences.muted=!preferences.muted;
   else if(code==='KeyN')preferences.music=[16,32,56,100].find(n=>n>preferences.music)??0;
   else return;
   saveOptions()
 }
 function syncMusic(){
   if(!music)return;
   music.volume=preferences.master*preferences.music/10000*(speaker&&preferences.voices>0 ? .42 : 1);
   music.muted=preferences.muted;
   if(document.hidden||!preferences.music)music.pause();
   else if(music.paused)music.play().catch(()=>{});
 }
 function preview(k){
   if(!ac||preferences.muted)return;
   const now=ac.currentTime;
   if(k==='voices'&&preferences.voices)speak({x,z,id:1},23,true);
   if(k==='effects'){hiss(fx,now,1350,.13,.2);tone(fx,now,145,54,.15,.25)}
   if(k==='ambient')tone(ambient,now,2100,2990,.22,.043,'sine',.032)
 }
 function jet(t){
   let stereo=pan(ambient,-.96),engine=gain(stereo,0),{src,filter}=filtered(engine,340,.63);
   stereo.pan.setValueAtTime(-.96,t);stereo.pan.linearRampToValueAtTime(.98,t+16);
   for(let [d,v] of [[0,0],[4,.042],[7,.215],[8,.29],[10,.117],[16,0]])engine.gain.linearRampToValueAtTime(v,t+d);
   filter.frequency.setValueAtTime(210,t);filter.frequency.linearRampToValueAtTime(790,t+7.7);filter.frequency.linearRampToValueAtTime(190,t+16);
   src.start(t);src.stop(t+16);
   for(let f of [95,99,191,385,764]){
     let o=ac.createOscillator();o.connect(gain(engine,f<200?.126:.043));
     o.frequency.setValueAtTime(f*1.23,t);o.frequency.linearRampToValueAtTime(f*1.14,t+6);
     o.frequency.exponentialRampToValueAtTime(f*.86,t+9);o.frequency.linearRampToValueAtTime(f*.79,t+16);
     o.start(t);o.stop(t+16)
   }
 }
 function timer(){
   if(document.hidden||ac.state!=='running')return;
   const now=ac.currentTime;
   if(droneAudio){
    if(Math.abs(droneTarget-droneLevel)>.01){
     droneLevel+=(droneTarget-droneLevel)*.18;
     droneAudio.volume=preferences.muted?0:preferences.master*preferences.effects/10000*droneLevel
    }
    if(droneTarget>0&&droneAudio.paused)droneAudio.play().catch(()=>{});
    else if(droneTarget===0&&droneLevel<.02){droneAudio.pause();droneLevel=0}
   }
   if(daylight.night>.05&&now>=nextCricket){
     const insect=pan(ambient,Math.random()*1.8-.9),f=3600+Math.random()*780;
     const gain=.016*daylight.night*(shopFloor(x,z)>0?.12:1);
     const count=3+Math.floor(Math.random()*3);
     for(let i=0;i<count;i++){
       const t=now+i*.104;
       tone(insect,t,f,f*1.03,.047,gain,'sine',.009);
       tone(insect,t+.046,f*1.02,f,.036,gain*.64,'sine',.007)
     }
     nextCricket=now+.78+Math.random()*1.65
   }
   if(now>=nextBird&&daylight.night<.55){
     const p=pan(ambient,Math.random()*1.8-.9),f=1900+Math.random()*1450;
     for(let i=0;i<3+Math.random()*2;i++){
       let t=now+i*.182;let start=f*(1+.07*i);
       tone(p,t,start,start*1.38,.128,.035,'sine',.027);tone(p,t+.077,start*1.31,start*.95,.091,.022)
     }
     nextBird=now+2.7+Math.random()*5
   }
   if(now>=nextJet){jet(now);nextJet=now+65+Math.random()*70}
 }
 function distance(p){return Math.hypot((p.x-x)*scale,(p.z-z)*scale,y-1.6)}
 const catSounds=new Set();
 function positionCatSound(source){
   const d=distance(source),a=bike.mounted?bike.dir+bike.look:yaw;
   const right=((source.x-x)*Math.cos(a)+(source.z-z)*Math.sin(a))*scale;
   source.stereo.pan.setTargetAtTime(clamp(right/Math.max(1,d),-1,1),ac.currentTime,.025);
   fade(source.volume,clamp(1-d/16,0,1)**1.4,.025)
 }
 function catSound(X,Z,dur){
   if(!ac||ac.state!=='running'||distance({x:X,z:Z})>=16)return;
   const stereo=pan(ambient,0),volume=gain(stereo,0),source={x:X,z:Z,stereo,volume};
   positionCatSound(source);catSounds.add(source);
   const osc=ac.createOscillator(),env=gain(volume,0),t=ac.currentTime;
   osc.connect(env);osc.onended=()=>catSounds.delete(source);
   osc.start(t);osc.stop(t+dur);
   return {osc,env,t}
 }
 function meow(X,Z,loud=false){
   const stretch=loud?1.7:1,dur=.4*stretch,voice=catSound(X,Z,dur);
   if(!voice)return;
   const {osc,env,t}=voice,jitter=.9+Math.random()*.2,peak=loud?.075:.05;
   osc.frequency.setValueAtTime(380*jitter,t);
   osc.frequency.linearRampToValueAtTime(720*jitter,t+.12*stretch);
   osc.frequency.linearRampToValueAtTime(460*jitter,t+dur);
   env.gain.setValueAtTime(0,t);
   env.gain.linearRampToValueAtTime(peak,t+.035);
   env.gain.setValueAtTime(peak,t+.2*stretch);
   env.gain.linearRampToValueAtTime(0,t+dur)
 }
 function purr(X,Z,dur){
   const voice=catSound(X,Z,dur);
   if(!voice)return;
   const {osc,env,t}=voice,mod=ac.createOscillator(),depth=gain(env.gain,0);
   osc.frequency.value=150;mod.frequency.value=25;mod.connect(depth);
   for(const node of [env,depth]){
     node.gain.setValueAtTime(0,t);
     node.gain.linearRampToValueAtTime(.015,t+.12);
     node.gain.setValueAtTime(.015,t+dur-.18);
     node.gain.linearRampToValueAtTime(0,t+dur)
   }
   mod.start(t);mod.stop(t+dur)
 }
 function listen(){
   if(!speaker)return;
   let a=bike.mounted?bike.dir+bike.look:yaw,dx=(speaker.x-x)*scale,dz=(speaker.z-z)*scale;
   voicePan.pan.setTargetAtTime((dx*Math.cos(a)+dz*Math.sin(a))/Math.max(1,distance(speaker)),ac.currentTime,.08);
   fade(voice.volume,voice.loud?.96:.81*clamp(1-distance(speaker)/14,0,1)**1.4,.065)
 }
 function speak(p,i,loud=false){
   if(!ac||!clips[i])return;
   if(voice)voice.stop();
   let source=ac.createBufferSource();voice=source;speaker=p;source.buffer=clips[i];
   voicePan=pan(voices,0);source.volume=gain(voicePan,0);source.loud=loud;source.connect(source.volume);
   source.playbackRate.value=loud?1.11:.97+(p.id%4)*.022;
   syncMusic();listen();
   source.onended=()=>{if(source===voice){speaker=voice=null;syncMusic()}};
   source.start();nextVoice=ac.currentTime+source.buffer.duration+(answer ? .39 : 4.7)
 }
 function protest(p,i){answer=null;speak(p,12+i,true)}
 function converse(p,q){
   if(!ac||voice||distance(p)>11.5||shopFloor(x,z)||townTime<checkout.until)return;
   const id=dialogTurn++%2?3:0;
   if(!clips[id]||!clips[id+1])return;
   answer={p:q,id:id+1};
   speak(p,id)
 }
 function chat(){
   if(shopFloor(x,z)>0||townTime<checkout.until)return;
   if(!answer||voice||ac.currentTime<nextVoice)return;
   const {p,id}=answer;answer=null;
   if(p.partner&&distance(p)<13&&townTime-p.hit>5)speak(p,id)
 }
 let fireWail=0,fireNoise=0,nextWail=0,nextAmbulance=0;
 function update(dt,metres){
   if(!ac||ac.state!=='running')return;
   const now=ac.currentTime,speed=bike.mounted?Math.max(bike.speed,bike.rev):0;
   const engine=districtLife.engine,event=districtLife.event;
   if(engine.alarm&&now>=fireWail){
     const d=distance(engine),a=bike.mounted?bike.dir+bike.look:yaw;
     const dest=pan(fx,((engine.x-x)*Math.cos(a)+(engine.z-z)*Math.sin(a))*scale/Math.max(1,d));
     for(const [delay,hz] of [[0,440],[.41,587]]){
       tone(dest,now+delay,hz,hz,.48,.23/(1+d*.065),'sawtooth',.025);
       tone(dest,now+delay,hz*1.01,hz,.43,.09/(1+d*.065),'triangle',.015)
     }
     fireWail=now+.82
   }
   if(event?.power&&now>=fireNoise){
     const volume=clamp(1-distance(event)/46,0,1)*.19;
     hiss(fx,now,340,.45,volume*event.power);
     hiss(fx,now,900+Math.random()*1800,.065,volume*event.power*.44);
     if(engine.mode==='deploy')hiss(fx,now,3200,.49,volume*.52);
     fireNoise=now+.08+Math.random()*.09
   }
   if(ambulance.alarm&&now>=nextAmbulance){
     const d=distance(ambulance),a=bike.mounted?bike.dir+bike.look:yaw;
     const dest=pan(fx,((ambulance.x-x)*Math.cos(a)+(ambulance.z-z)*Math.sin(a))*scale/Math.max(1,d));
     const vol=.17/(1+d*.055),f=ambulance.mode==='arrive'?640:560;
     for(const [delay,hz] of [[0,f],[.33,f*1.335]]){
       tone(dest,now+delay,hz,hz*.995,.39,vol,'triangle',.022);
       tone(dest,now+delay,2*hz,1.99*hz,.36,vol*.19,'sine',.02)
     }
     nextAmbulance=now+.66
   }
   if(patrol.alarm&&now>=nextWail){
     const d=distance(patrol),a=bike.mounted?bike.dir+bike.look:yaw;
     const dest=pan(fx,((patrol.x-x)*Math.cos(a)+(patrol.z-z)*Math.sin(a))*scale/Math.max(1,d));
     const vol=.145/(1+d*.065),low=patrol.mode==='respond'?530:620;
     tone(dest,now,low,1130,.39,vol,'triangle',.13);
     tone(dest,now+.165,1130,low,.41,vol,'triangle',.115);
     nextWail=now+.34
   }
   fade(roll,speed*.012);chain.filter.frequency.setTargetAtTime(305+78*speed,now,.08);
   if(speed>.35&&now>nextChain){
     let pedal=keys.has('KeyW');nextChain=now+(.21/(speed+.8))*(pedal?2:1);
     hiss(fx,now,pedal?1380:3600,.029,pedal?.074:.105);tone(fx,now,1020,790,.026,.023)
   }
   if(bike.rev<=0&&speed>1.3&&keys.has('KeyS')){
     if(!braking){hiss(fx,now,1780,.48,.145);tone(fx,now,1180,705,.32,.045)}
     braking=true
   }else braking=false;
   if(wasUp&&bike.angle<.04&&bike.mounted){tone(fx,now,143,54,.22,.33);hiss(fx,now,740,.11,.21)}
   wasUp=bike.angle>=.04;
   if(!bike.mounted&&!fly&&metres>.0001){
     foot-=metres;
     if(foot<=0){
       let running=metres/Math.max(.001,dt)>4;
       foot=running?1.65:1.13;side*=-1;
       let surface=g.getImageData(Math.floor((x+1200)*atlasScale),Math.floor((z+700)*atlasScale),1,1).data;
       let grass=surface[3]<100,stone=surface[1]>100,stereo=pan(fx,side*.13);
       tone(stereo,now,(grass?95:154)+Math.random()*18,51,.135,running?.29:.21);
       hiss(stereo,now,grass?3400:stone?1700:960,grass?.23:.109,.17);
       hiss(stereo,now+.059,grass?5200:2100,.12,grass?.108:.059)
     }
   }else foot=0;
   for(const source of catSounds)positionCatSound(source);
   listen();chat()
 }
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden){burp.pause();if(droneAudio)droneAudio.pause()}
   if(!ac||disabled)return;
   syncMusic();if(document.hidden)ac.suspend();else{ac.resume().catch(()=>{});if(droneTarget>0&&droneAudio)droneAudio.play().catch(()=>{})}
 });
 function combat(kind){
   if(!ac)return;
   const t=ac.currentTime;
   if(kind==='heal'){tone(fx,t,460,620,.17,.12);tone(fx,t+.09,710,930,.24,.1);return}
   if(kind==='swing'){hiss(fx,t,930,.19,.24);return}
   if(kind==='jump'){tone(fx,t,310,560,.2,.13);hiss(fx,t,1500,.15,.15);return}
   if(kind==='land'){tone(fx,t,130,48,.17,.32);hiss(fx,t,850,.1,.19);return}
   if(kind==='crunch'){
     hiss(fx,t,1750,.094,.36,1.2);
     for(let i=0;i<8;i++){
       const at=t+.014*i+Math.random()*.013;
       hiss(fx,at,1800+Math.random()*3900,.018+Math.random()*.042,.21/(1+i*.16),1.6)
     }
     tone(fx,t+.014,295,91,.098,.12,'triangle');
     hiss(fx,t+.14,650,.11,.14,1.7);return
   }
   if(kind==='gulp'){
     hiss(fx,t,795,.24,.31,1.8);
     tone(fx,t,308,113,.145,.22,'sine',.032);
     tone(fx,t+.087,139,337,.158,.17,'sine',.023);
     for(let i=0;i<4;i++)tone(fx,t+.045*i,430+Math.random()*180,890,.066,.059);
     return
   }
   if(kind==='burp'){
     if(!document.hidden&&!burp.muted&&burp.volume>0){
       burp.currentTime=0;
       burp.play().catch(err=>console.warn('burp.mp3',err))
     }
     return
   }
   if(kind==='glass'){
     hiss(fx,t,4900,.21,.65);tone(fx,t,980,460,.1,.22,'triangle');
     for(let i=0;i<24;i++){
       const delay=Math.random()**2*.47,f=1300+Math.random()*6500;
       tone(fx,t+delay,f,f*.985,.09+Math.random()*.32,.079/(1+delay*9));
       if(i%4===0)hiss(fx,t+delay,3100+Math.random()*2600,.091,.18)
     }
     return
   }
   if(kind==='drink'){hiss(fx,t,2300,.07,.22);tone(fx,t,880,620,.14,.13);hiss(fx,t+.2,1100,.3,.08);return}
   if(kind==='baton'){tone(fx,t,112,36,.27,.55);hiss(fx,t,740,.12,.36,1.5);return}
   tone(fx,t,kind==='block'?270:138,47,.23,.49);
   hiss(fx,t,kind==='block'?1800:530,.18,.38)
 }
 let disabled=false,timerId;
 function safe(fn){
   return (...args)=>{
     if(disabled)return;
     try{return fn(...args)}
     catch(error){
       disabled=true;clearInterval(timerId);
       burp.pause();music?.pause();droneAudio?.pause();droneTarget=0;ac?.close?.().catch(()=>{});
       hud.textContent='Dźwięk niedostępny · gra działa bez dźwięku';
       console.error('Audio',error)
     }
   }
 }
 show();
 function vehicle(car,horn){
   if(!ac||ac.state!=='running')return;
   const d=distance(car),vol=clamp(1-d/(horn?40:23),0,1)**2;
   if(vol<.01)return;
   const a=bike.mounted?bike.dir+bike.look:yaw;
   const dest=pan(fx,((car.x-x)*Math.cos(a)+(car.z-z)*Math.sin(a))*scale/Math.max(1,d));
   const t=ac.currentTime;
   if(horn){
     for(const f of [394,493]){
       tone(dest,t,f,f*.99,.69,.19*vol,'sawtooth',.025);
       tone(dest,t+.35,f,f,.38,.115*vol,'square',.02)
     }
   }else{
     const f=49+car.speed*4;
     tone(dest,t,f,f+2,.65,.065*vol,'triangle',.11);
     hiss(dest,t,340+car.speed*36,.33,.045*vol)
   }
 }
 function droneSound(on){
   droneTarget=on?1:0;
   if(on&&droneAudio&&droneAudio.paused)droneAudio.play().catch(()=>{})
 }
 return {meow:safe(meow),purr:safe(purr),converse:safe(converse),vehicle:safe(vehicle),apply:safe(apply),preview:safe(preview),pauseRide:safe(()=>{if(roll)fade(roll,0)}),begin:safe(begin),controls:safe(controls),update:safe(update),protest:safe(protest),combat:safe(combat),shopVoice:safe((p,i)=>{answer=null;speak(p,i)}),pilotVoice:safe((p,i)=>{answer=null;speak(p,i)}),drone:safe(droneSound)}
})();