// Native audio keeps local MP3 playback working on file:// URLs. The facade for systems/audio/music.js and systems/audio/sfx.js.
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
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){burp.pause();if(droneAudio)droneAudio.pause()}
  if(!ac||disabled)return;
  syncMusic();if(document.hidden)ac.suspend();else{ac.resume().catch(()=>{});if(droneTarget>0&&droneAudio)droneAudio.play().catch(()=>{})}
});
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
// Decode only the spoken fragments. Join them before playback so the
// spatial voice channel follows a single speaker throughout a sentence.
let speechRequest=0;
const memoryBuffers=new Map();
async function decodeMemoryClip(id,sex){
 const bytes=Uint8Array.from(atob(memoryVoices.audio[id][sex]),c=>c.charCodeAt(0));
 return ac.decodeAudioData(bytes.buffer)
}
function memoryVoice(p,ids){
 if(!ac)return;
 const token=++speechRequest,sex=p.appearance?.sex?1:0;
 answer=null;
 Promise.all(ids.map(id=>{
   const key=id+sex;
   if(!memoryBuffers.has(key)){
     // A broken fragment only drops this line. Retry on the next request.
     memoryBuffers.set(key,decodeMemoryClip(id,sex).catch(error=>{
       memoryBuffers.delete(key);
       throw error
     }))
   }
   return memoryBuffers.get(key)
 })).then(safe(parts=>{
   if(token!==speechRequest)return;
   const samples=parts.map(b=>{
     const data=b.getChannelData(0);
     let end=data.length;
     while(end>1&&Math.abs(data[end-1])<.002)end--;
     return data.subarray(0,end+Math.round(.09*ac.sampleRate))
   });
   const line=ac.createBuffer(1,samples.reduce((n,a)=>n+a.length,0),ac.sampleRate);
   let offset=0;
   for(const a of samples){line.copyToChannel(a,0,offset);offset+=a.length}
   clips.memory=line;speak(p,'memory')
 }),error=>console.error('Audio',error))
}
const sound={get memoryPlaying(){return !!voice&&voice.buffer===clips.memory},memory:safe(memoryVoice),bark:safe(bark),yip:safe(yip),whimper:safe(whimper),coo:safe(coo),flap:safe(flap),
 meow:safe(meow),purr:safe(purr),converse:safe(converse),vehicle:safe(vehicle),apply:safe(apply),preview:safe(preview),pauseRide:safe(()=>{if(roll)fade(roll,0)}),begin:safe(begin),controls:safe(controls),update:safe(update),protest:safe(protestSfx),combat:safe(combat),shopVoice:safe((p,i)=>{answer=null;speak(p,i)}),pilotVoice:safe((p,i)=>{answer=null;speak(p,i)}),drone:safe(droneSound)}
