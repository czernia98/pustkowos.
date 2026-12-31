// Resident dialogues: the protest yells, the street greetings and the passing conversations (the walking engine stays in actors/people.js).
const yells=['Ej! Patrz, jak jedziesz!','O rany! Zwolnij trochę!','Halo! To nie tor wyścigowy!','Uważaj, człowieku!','No pięknie! Kto ci dał ten rower?!'];
function protest(p){
 const line=yells[shoutIndex++%yells.length];
 caption.textContent=line;caption.hidden=false;captionUntil=townTime+3.1;
 sound.protest(p,(shoutIndex-1)%yells.length)
}
function freePedestrian(p){
 return !p.down&&!p.inCar&&!p.fighting&&!p.returning&&townTime-p.hit>4.6
}
function freeWalker(p){
 return p.job==='walk'&&freePedestrian(p)
}
function endConversation(p){
 if(!p.partner)return;
 p.partner.wait=0;p.partner.partner=null;p.partner=null;p.wait=0
}
function greetWalker(){
 const p=nearWalker();
 if(!p||p.busy||townTime<p.greetUntil)return;
 const lines=['Cześć! Wybierasz się na stadion?','Dzień dobry! Miłego spaceru!','Hej! Masz ochotę na mecz na Orliku?','Siema! Co tam na osiedlu?'];
 const plan=p.schedule;
 const reply=plan?.inside?'Jeszcze tylko kasa i wracam.':({work:'Lecę do pracy, zaraz zaczynam zmianę!',shop:'Idę do Żabki. Chcesz coś?',home:'Późno już, wracam do domu.',stroll:'Zakupy zrobione, jeszcze się przejdę.'})[plan?.goal];
 caption.textContent=reply?reply:p.met?'O, znowu ty! Do zobaczenia!':lines[p.id%lines.length];
 if(p.neighbour){
   const greetings=['Cześć, jestem Arman. Z Kazachstanu przyjechałem, a teraz mieszkam tuż obok.',
    'Idziesz do lasu? Po deszczu warto zajrzeć pod sosny.',
    'Miło cię znów widzieć! Właśnie wracam z marketu.'];
   p.visits=(p.visits||0)+1;
   caption.textContent=greetings[p.visits===1?0:1+p.visits%2]
 }
 const duration=p.neighbour?4:2.6;
 caption.hidden=false;captionUntil=townTime+duration;
 endConversation(p);
 estateMemory.met(p);p.met=true;p.greetUntil=townTime+duration;p.wait=duration;p.socialAt=townTime+16;
 p.dir=Math.atan2(x-p.x,p.z-z);
}
function meetWalker(p,other){
 if((!p.direction&&!p.route)||townTime<p.socialAt||p.partner||p.elder&&!other)return;
 const q=other||residents.find(q=>q!==p&&!q.partner&&(q.direction||q.route)&&!q.busy&&freeWalker(q)&&q.wait<=0&&townTime>=q.socialAt&&visibleFrom(p,q,2.4));
 if(!q)return;
 p.partner=q;q.partner=p;
 p.dir=Math.atan2(q.x-p.x,p.z-q.z);q.dir=p.dir+Math.PI;
 p.wait=q.wait=5.8;p.socialAt=q.socialAt=townTime+40;
 if(!estateMemory.share(p,q))sound.converse(p,q)
}

// Seated residents share one voice channel. Native WAV also works on file://.
const benchStories=(()=>{
 const lines=[
  [
    "Płaza",
    "Kierowniku… dwa złote? Tylko nie dawaj mi tej samej monety.",
    "Dzięki. O, znowu ta rysa. Widzisz?",
    "Na rancie wydrapałem igłą swoje imię. Wczoraj wydałem tę monetę w Żabce.",
    "Dziś rano miałem ją w kieszeni. A kasjerka pokazała mi swoją. Też z moim imieniem.",
    "Sztuczna inteligencja kopiuje całe osiedle. Tylko powiedz mi… który z nas to prawdziwy Płaza?",
    "Słyszysz ten samolot? Liczę, ile razy leci. Zawsze po nim szczeka pies.",
    "Dzisiaj psa zabrali do weterynarza. Samolot przeleciał. I wiesz, co szczeknęło?",
    "Latarnia. Ta za twoimi plecami. Dwa razy. A potem poprosiła, żebym nikomu nie mówił."
  ],
  [
    "Kajko",
    "Poratujesz dwójką? Muszę zadzwonić do siebie, zanim odbiorę.",
    "Dzięki, młody. Ty też już to kiedyś zrobiłeś.",
    "Dzwonię na stary numer. A tam ja. Mówię do siebie, żebym nie patrzył w okno.",
    "Spojrzałem. Na drugim piętrze siedzę ja, na tej ławce. Tylko że u niego już świta.",
    "To nie jest odbicie. To podgląd jutra. Ta maszyna ćwiczy nas, zanim nas puści.",
    "Jak zamykasz mapę, to dla ciebie mija sekunda. Dla mnie czasem cała zima.",
    "Pod ławką robię kreskę za każdy dzień. Schyl się. Zobacz, ile ich jest.",
    "Teraz już nie tnę. Wczoraj drewno powiedziało moim głosem… brak miejsca na zapis."
  ],
  [
    "Kiepek",
    "Szefie, masz dwa złote? Ja ci powiem, gdzie się kończy świat.",
    "Dzięki. Schowaj portfel, bo ona liczy.",
    "Za stadionem szedłem prosto przez las. Godzinę. Aż zobaczyłem plecy jakiegoś chłopa.",
    "To była moja kurtka. Ta sama dziura na łokciu. Jak stanąłem, on też stanął.",
    "Krzyknąłem do niego. Odpowiedział mi napis nad głową. Nawet literówkę zrobił tak jak ja.",
    "Ta sztuczna inteligencja spytała mnie we śnie, czy dobrze udaję człowieka.",
    "Powiedziałem, że się boję. A ona na to… znakomicie. Proszę powtórzyć, tym razem ciszej.",
    "Od trzech nocy się budzę, a na szybie jest napisane… próba czterysta ósma."
  ]
];
 const men=[];
 let speaker=null,clip=null,current=-1,queue=[],subtitle='',deadline=0,paused=false;
 const free=p=>!p.down&&!p.fighting&&!p.returning&&!p.inCar&&townTime-p.hit>4.6;
 const range=p=>Math.hypot(p.x-x,p.z-z)*scale;
 function setup(){
   if(men.length)return;
   const seats=[];
   mapEditor.each(o=>{if(o.type==='bench')seats.push({x:o.x/scale+470,z:o.z/scale+310,dir:o.a})});
   for(const [i,[X,Z]] of [[420,412],[290,252],[520,355]].entries()){
     const dist=b=>Math.hypot(b.x-X,b.z-Z);
     const b=seats.sort((a,b)=>dist(a)-dist(b)).find(b=>
       !solid.hit(b.x,b.z,0,1.4)&&!solid.hit(b.x+Math.sin(b.dir)*1.6/scale,b.z-Math.cos(b.dir)*1.6/scale,1,1.4));
     if(!b)continue;
     seats.splice(seats.indexOf(b),1);
     const p=resident(b.x,b.z,b.dir,'beer',[0x544e34,0x443d48,0x55403a][i]);
     p.bench={id:i,name:lines[i][0],story:0,ask:0,paid:false};
     Object.assign(p.appearance,{sex:1,age:[62,54,67][i],shape:[1,2,0][i],skin:2,
       style:[7,3,6][i],cap:5,hair:[5,1,5][i],beard:[3,2,1][i],eyes:1,iris:4,
       brows:[2,3,0][i],marks:3,mouth:3,nose:2,glasses:i===2?2:0,
       top:[2,1,3][i],accent:[8,5,2][i],bottom:i===1?3:0,fabric:[1,3,2][i],shoes:2,leather:i===0?1:0});
     p.skin=0xdc996d;
     men.push(p)
   }
 }
 function near(){
   if(fly||bike.mounted||drone.view||!health||meal||holdingBottle()||shopFloor(x,z))return;
   return men.find(p=>free(p)&&facing(p)>.48&&visibleFrom(p,{x,z},3.5))
 }
 function stop(){
   if(clip)clip.pause();
   if(speaker)speaker.telling=false;
   if(caption.textContent===subtitle){caption.hidden=true;captionUntil=0}
   clip=speaker=null;queue=[];paused=false
 }
 function volume(){
   clip.volume=preferences.muted?0:clamp((10-range(speaker))/6,0,1)*preferences.master*preferences.voices/10000
 }
 function next(){
   if(!queue.length)return stop();
   const n=queue.shift(),{id,name}=speaker.bench;
   current=n;
   subtitle=name+': '+lines[id][n+1];
   caption.innerHTML='<b>'+name+':</b> '+lines[id][n+1];caption.hidden=false;
   clip=new Audio('assets/bench/'+id+'-'+n+'.wav');
   volume();
   deadline=townTime+Math.max(5,subtitle.length*.088);
   captionUntil=deadline;
   clip.play().catch(()=>{})
 }
 function say(p,sequence){
   stop();speaker=p;p.telling=true;p.bench.ask=townTime+90;queue=sequence;
   next()
 }
 function talk(){
   const p=near();if(!p)return false;
   if(speaker===p&&(current>=2||queue.some(n=>n>=2)))return true;
   const n=2+3*(p.bench.story++%2);
   if(speaker===p&&current===1)queue.push(n,n+1,n+2);
   else say(p,[n,n+1,n+2]);
   return true
 }
 function tip(){
   const p=near();if(!p||p.bench.paid)return;
   if(checkout.money<2)return notifyPlayer('Brakuje drobnych');
   checkout.money-=2;p.bench.paid=true;refreshBag();notifyPlayer('−2 zł · Portfel '+checkout.money+' zł');
   if(speaker===p&&current>=2)queue.push(1);else say(p,[1])
 }
 function tick(){
   if(!speaker){
     if(!health||fly||drone.view||bike.mounted||townTime<captionUntil||voice)return;
     const p=men.find(p=>free(p)&&!p.bench.paid&&p.bench.ask<townTime&&visibleFrom(p,{x,z},5));
     if(p)say(p,[0]);
     return
   }
   if(!free(speaker)||range(speaker)>10||!health||fly||drone.view)return stop();
   volume();
   if(clip.ended||((clip.error||clip.paused)&&townTime>deadline))next();
   else if(caption.textContent===subtitle)captionUntil=townTime+.3
 }
 function pause(value){
   if(!clip||paused===value||clip.ended)return;
   paused=value;
   if(value)clip.pause();else clip.play().catch(()=>{})
 }
 document.addEventListener('visibilitychange',()=>pause(document.hidden||pack.open||minimap.open||developerPanel.open||optionsPanelEl.open||mapEditor.active));
 function hint(p){
   const listening=speaker===p&&(current>=2||queue.some(n=>n>=2));
   return p.bench.name+(listening?' · Opowiada…':' · T opowieść')+(p.bench.paid?'':' · B daj 2 zł')
 }
 return {setup,near,talk,tip,tick,pause,hint,get speaking(){return !!speaker}}
})();
