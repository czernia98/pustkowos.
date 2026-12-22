// Background loops: the jet pass, the ambient timer and the drone level (behind the systems/audio.js facade).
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
function droneSound(on){
  droneTarget=on?1:0;
  if(on&&droneAudio&&droneAudio.paused)droneAudio.play().catch(()=>{})
}
