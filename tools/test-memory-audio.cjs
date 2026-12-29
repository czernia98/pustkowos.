// Run the dialogue and audio facade together, substituting only browser APIs and world state.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {setImmediate:flush}=require('node:timers/promises');
const caption={},played=[],errors=[];
let attempts=0;
const failure=new Error('Temporary decode error');
const node=()=>({connect(){},gain:{setTargetAtTime(){}},pan:{setTargetAtTime(){}}});
class AudioContext{
 sampleRate=8000;
 currentTime=0;
 createDynamicsCompressor=node;
 createGain=node;
 createStereoPanner=node;
 createBiquadFilter(){return {...node(),frequency:{},Q:{}}}
 createBuffer(channels,length){
   const data=new Float32Array(length);
   return {getChannelData:()=>data,copyToChannel:(a,c,start)=>data.set(a,start)}
 }
 createBufferSource(){
   return {...node(),playbackRate:{},start(){if(!this.loop)played.push(this.buffer.getChannelData(0)[0])},stop(){}}
 }
 async decodeAudioData(){
   if(++attempts===1)throw failure;
   const buffer=this.createBuffer(1,8);
   buffer.getChannelData(0)[0]=.5;
   return buffer
 }
}
const env=vm.createContext({
 window:{Audio:class{pause(){}},AudioContext},document:{getElementById:()=>({}),addEventListener(){}},
 console:{error:(...args)=>errors.push(args),warn:console.warn},atob,setTimeout(){},setInterval(){},clearInterval(){},
 preferences:{music:0,master:100,effects:100,voices:100,ambient:100},
 x:0,y:1.6,z:0,yaw:0,scale:1,bike:{},townTime:1,caption,captionUntil:0,
 shopWorld:()=>[0,0],localMap:()=>[0,0],clamp:(v,a,b)=>Math.max(a,Math.min(v,b))
});
for(const file of ['systems/audio/music.js','systems/audio/sfx.js','systems/audio.js','data/memoryVoices.js','systems/estateMemory.js']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),env,{filename:file})
}
async function retry(){
 const {sound,estateMemory,lines}=vm.runInContext('({sound,estateMemory,lines:memoryVoices.lines})',env);
 const resident={id:1,x:1,z:0,appearance:{sex:1}};
 sound.begin();
 estateMemory.say([[resident,'bike1']]);
 await flush();
 assert.equal(caption.hidden,false);
 assert.equal(caption.textContent,lines.bike1);
 assert.deepEqual(played,[]);
 assert.equal(attempts,1);
 env.townTime=env.captionUntil+1;
 estateMemory.say([[resident,'bike1']]);
 await flush();
 assert.deepEqual(played,[.5]);
 assert.equal(attempts,2);
 assert.deepEqual(errors,[['Audio',failure]]);
 console.log('Memory voice retry OK')
}
retry().catch(error=>{console.error(error);process.exitCode=1});
