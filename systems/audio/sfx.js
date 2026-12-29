// Sound effects: combat, vehicle, sirens, footstep, cat sounds and the dialogue (behind the systems/audio.js facade).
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
  speechRequest++;
  if(voice)voice.stop();
  let source=ac.createBufferSource();voice=source;speaker=p;source.buffer=clips[i];
  voicePan=pan(voices,0);source.volume=gain(voicePan,0);source.loud=loud;source.connect(source.volume);
  source.playbackRate.value=loud?1.11:.97+(p.id%4)*.022;
  syncMusic();listen();
  source.onended=()=>{if(source===voice){speaker=voice=null;syncMusic()}};
  source.start();nextVoice=ac.currentTime+source.buffer.duration+(answer ? .39 : 4.7)
}
function protestSfx(p,i){answer=null;speak(p,12+i,true)}
function converse(p,q){
  if(estateMemory.speaking||benchStories.speaking||!ac||voice||distance(p)>11.5||shopFloor(x,z)||townTime<checkout.until)return;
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

// Short animal calls share the cats' listener position and distance curve.
function animalSound(X,Z,range){
 if(!ac||ac.state!=='running')return;
 const d=distance({x:X,z:Z});
 if(d>=range)return;
 const a=bike.mounted?bike.dir+bike.look:yaw;
 const right=((X-x)*Math.cos(a)+(Z-z)*Math.sin(a))*scale;
 return gain(pan(ambient,right/Math.max(1,d)),(1-d/range)**1.4)
}
function bark(X,Z,count,flee){
 const dest=animalSound(X,Z,18);
 if(!dest)return;
 for(let i=0;i<count;i++){
   const t=ac.currentTime+i*(flee?.12:.15);
   hiss(dest,t,550,.07,.05,.58);
   tone(dest,t,190,130,.07,.05,'sawtooth')
 }
}
function yip(X,Z){
 const dest=animalSound(X,Z,10);
 if(dest)for(const delay of [0,.15])tone(dest,ac.currentTime+delay,1100,1500,.06,.03)
}
function animalCall(dest,from,to,duration,peak,vibrato){
 if(!dest)return;
 const osc=ac.createOscillator(),env=gain(dest,0),mod=ac.createOscillator(),t=ac.currentTime;
 osc.frequency.setValueAtTime(from,t);osc.frequency.linearRampToValueAtTime(to,t+duration);
 mod.frequency.value=vibrato?6:8;
 const volume=gain(env,1);
 mod.connect(gain(vibrato?osc.frequency:volume.gain,vibrato?7:.55));
 env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(peak,t+.04);
 env.gain.setValueAtTime(peak,t+duration*.6);env.gain.linearRampToValueAtTime(0,t+duration);
 osc.connect(volume);
 for(const node of [osc,mod]){node.start(t);node.stop(t+duration)}
}
function whimper(X,Z){animalCall(animalSound(X,Z,12),300,250,.4,.02,false)}
function coo(X,Z){animalCall(animalSound(X,Z,14),190,140,.45,.025,true)}
function flap(X,Z){
 const dest=animalSound(X,Z,18);
 if(dest)hiss(dest,ac.currentTime,520,.35,.04,.87)
}
