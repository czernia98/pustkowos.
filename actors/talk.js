// Resident dialogues: the protest yells, the street greetings and the passing conversations (the walking engine stays in actors/people.js).
const yells=['Ej! Patrz, jak jedziesz!','O rany! Zwolnij trochę!','Halo! To nie tor wyścigowy!','Uważaj, człowieku!','No pięknie! Kto ci dał ten rower?!'];
function protest(p){
 const line=yells[shoutIndex++%yells.length];
 caption.textContent=line;caption.hidden=false;captionUntil=townTime+3.1;
 sound.protest(p,(shoutIndex-1)%yells.length)
}
function freeWalker(p){
 return !p.down&&p.job==='walk'&&!p.inCar&&!p.fighting&&!p.returning&&townTime-p.hit>4.6
}
function endConversation(p){
 if(!p.partner)return;
 p.partner.wait=0;p.partner.partner=null;p.partner=null;p.wait=0
}
function greetWalker(){
 const p=nearWalker();
 if(!p||townTime<p.greetUntil)return;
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
 p.met=true;p.greetUntil=townTime+duration;p.wait=duration;p.socialAt=townTime+16;
 p.dir=Math.atan2(x-p.x,p.z-z);
}
function meetWalker(p){
 if(!p.direction||townTime<p.socialAt)return;
 const q=residents.find(q=>q!==p&&q.direction&&freeWalker(q)&&q.wait<=0&&townTime>=q.socialAt&&visibleFrom(p,q,2.4));
 if(!q)return;
 p.partner=q;q.partner=p;
 p.dir=Math.atan2(q.x-p.x,p.z-q.z);q.dir=p.dir+Math.PI;
 p.wait=q.wait=5.8;p.socialAt=q.socialAt=townTime+40;
 sound.converse(p,q)
}
