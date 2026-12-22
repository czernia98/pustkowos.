const optionsPanelEl=document.getElementById('optionsPanel');
const graphicsProfiles={
 low:{scale:.70,shadow:1024,shadowMinutes:18,outline:0,lod:[25,75,180]},
 medium:{scale:.85,shadow:2048,shadowMinutes:12,outline:1,lod:[50,130]},
 high:{scale:1,shadow:4096,shadowMinutes:6,outline:2}
};
const graphicsSelect=document.getElementById('graphicsQuality');
const optionDefaults={master:77,music:32,voices:100,effects:100,ambient:100,mouse:100,muted:false,graphics:'high',fps:true};
const preferences={...optionDefaults},saveKey='pustkow.options.v1';
try{
 const saved=JSON.parse(localStorage.getItem(saveKey));
 for(const k in preferences){
   const v=saved?.[k];
   if(k==='graphics'){
     if(typeof v==='string'&&Object.hasOwn(graphicsProfiles,v))preferences.graphics=v;
     continue
   }
   if(typeof optionDefaults[k]==='boolean'?typeof v==='boolean':Number.isInteger(v)&&v>=(k==='mouse'?20:0)&&v<=(k==='mouse'?200:100))preferences[k]=v
 }
}catch{}
const sliders=[['master','Głośność główna'],['music','Muzyka w tle'],['voices','Rozmowy i okrzyki NPC'],['effects','Kroki, pojazdy, syreny i walka'],['ambient','Ptaki, świerszcze i samoloty'],['mouse','Czułość myszy']];
document.getElementById('mixControls').innerHTML=sliders.map(([k,label])=>
 '<label class="mixRow">'+label+'<output id="out-'+k+'"></output><input type="range" id="mix-'+k+'" min="'+(k==='mouse'?20:0)+'" max="'+(k==='mouse'?200:100)+'" step="1"></label>').join('');
function showOptions(){
 graphicsSelect.value=preferences.graphics;
 document.getElementById('showFps').checked=preferences.fps;
 document.getElementById('fpsCounter').hidden=!preferences.fps;
 for(const [k] of sliders){
   document.getElementById('mix-'+k).value=preferences[k];
   document.getElementById('out-'+k).textContent=preferences[k]+'%'
 }
 document.getElementById('muteAll').checked=preferences.muted
}
function saveOptions(){
 try{localStorage.setItem(saveKey,JSON.stringify(preferences))}
 catch{document.getElementById('saveNote').textContent='Zapis lokalny jest niedostępny. Zmiany obowiązują do przeładowania gry.'}
 showOptions();sound.apply()
}
for(const [k] of sliders){
 const input=document.getElementById('mix-'+k);
 input.oninput=()=>{preferences[k]=Number(input.value);saveOptions()};
 input.onchange=()=>sound.preview(k)
}
document.getElementById('muteAll').onchange=e=>{preferences.muted=e.target.checked;saveOptions()};
document.getElementById('showFps').onchange=e=>{preferences.fps=e.target.checked;saveOptions()};
graphicsSelect.onchange=()=>{preferences.graphics=graphicsSelect.value;saveOptions()};
document.getElementById('optionsReset').onclick=()=>{Object.assign(preferences,optionDefaults);saveOptions()};
function toggleOptions(){
 if(optionsPanelEl.open){optionsPanelEl.close();return}
 lowerAim();keys.clear();fight.block=false;
 if(document.pointerLockElement)document.exitPointerLock();
 sound.begin();sound.pauseRide();showOptions();optionsPanelEl.showModal()
}
document.getElementById('optionsButton').onclick=toggleOptions;
document.getElementById('optionsClose').onclick=toggleOptions;
document.getElementById('optionsResume').onclick=toggleOptions;
optionsPanelEl.onclose=()=>{resizeGameCanvas();keys.clear();document.getElementById('optionsButton').blur()};
showOptions()
