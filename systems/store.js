// Coordinates in metres relative to the main door: u right, d into the shop.
const storeBlock=buildings.find(b=>b[8]==='zabka');
const shopAngle=storeBlock[4]*rad-Math.PI,sc=Math.cos(shopAngle),ss=Math.sin(shopAngle);
function shopWorld(u,d){
 const f=d-storeBlock[3]*scale/2,r=u-11.8;
 return [storeBlock[0]+(f*ss+r*sc)/scale,storeBlock[1]+(r*ss-f*sc)/scale]
}
function shopLocal(X,Z){
 const dx=(X-storeBlock[0])*scale,dz=(Z-storeBlock[1])*scale;
 return [dx*sc+dz*ss+11.8,dx*ss-dz*sc+storeBlock[3]*scale/2]
}
function shopFloor(X,Z){
 const [u,d]=shopLocal(X,Z);
 if(d<0)return Math.abs(u)<1.02?Math.max(0,Math.min(.76,(d+2.56)*.59)):0;
 return u>-4.48&&u<4.8&&d<10?.76:0
}
const racks=[[2.65,3.54,1.04,4.5],[-1.85,4.86,1.04,3.95],[.61,6.94,1.02,2.38]];
function storeBlocked(X,Z,r,Y){
 const [u,d]=shopLocal(X,Z),pad=r*scale;
 if(Y>16.3||u< -4.48-pad||u>28.08+pad||d< -pad||d>14.96+pad)return false;
 if(Y>3.64||bike.mounted||u< -3.64+pad||u>4.06-pad||d>9.23-pad)return true;
 if(d<.17+pad&&Math.abs(u)>.96-pad)return true;
 if(u>2.42-pad&&d<5.85+pad)return true;
 return racks.some(([a,b,w,l])=>Math.abs(u-a)<w/2+pad&&Math.abs(d-b)<l/2+pad)
}
function buildStore(S,sign){
 const white='f5f2e7',steel='414950',lime='78b934',wood='c59a70';
 const B=(u,y,d,w,h,l,c,t=0,k=0)=>S(u-11.8,y+.76,-d,w,h,l,c,t,k);
 // Keep the lit finishes inside the shell. The exposed gable extends below grade.
 B(.16,-.06,5.04,8.94,.12,9.92,'d8cab6',10);
 B(.16,3.1,5.04,8.94,.11,9.92,white,10);
 S(-16.20,1.46,-5,.16,4.92,10,'e5e4ce',6);
 B(-4.30,1.56,5.065,.04,3.12,9.87,white);
 B(4.7,1.58,5.065,.2,3.16,9.87,white);
 for(let side of [-1,1]){
   let w=side<0?3.36:3.84;
   S(-11.8+side*(.96+w/2),1.96,-.065,w,3.92,.13,'a1b679',6);
   B(side*.95,1.1,0,.085,2.2,.24,steel);
   B(side*.96,1.42,-.19,.06,.24,.14,'e8e5d7')
 }
 S(-11.8,3.44,0,1.94,.96,.2,'a1b679');
 B(0,.01,.86,1.85,.02,1.26,'46504a');
 B(0,2.45,.16,1.52,.25,.09,'229451');
 for(let u of [-3.1,-.38,2.88])for(let d of [1.84,5.05,8.29]){
   B(u,2.975,d,.18,.1,2.68,'fffbea',11)
 }
 for(let d of [2.26,4.82]){
   B(2.48,2.83,d,.023,.55,.023,steel);
   B(2.48,2.54,d,.42,.27,.42,white,0,1);
   B(2.48,2.455,d,.36,.065,.36,'fffbe1',11,1)
 }
 const colors=['c73c29','f4ba34','317aba','f4efe2','599245','753970','a34125','6fc9d0'];
 function shelves(u,d,length,rows,axis,drinks){
   const part=(x,h,z,w,t,l,c)=>axis?B(u+z,h,d+x,l,t,w,c):B(u+x,h,d+z,w,t,l,c);
   const count=Math.floor(length/.193);
   part(0,.095,0,length,.19,.68,steel);
   for(let j=0;j<rows;j++){
     let y=.21+j*.322;
     part(0,y,0,length,.045,.68,'a3a8a2');
     for(let i=0;i<count;i++){
       let x=(i+.5-count/2)*length/count,color=colors[(Math.floor(i/3)+j*3)%8];
       let height=.18+.019*((j+Math.floor(i/3))%4);
       part(x,y+.025+height/2,0,.148,height,.42,color);
       if(drinks)part(x,y+height+.05,0,.085,.057,.16,white);
       if(i%3===0)part(x,y,axis?Math.sign(-u)*.35:-.35,.146,.048,.025,'fbe498')
     }
   }
 }
 shelves(-3.98,5.01,8.92,7,true,true);
 shelves(4.29,5.01,8.9,7,true,false);
 shelves(.15,9.61,8.3,7,false,true);
 shelves(-1.85,4.86,3.93,5,true,false);
 shelves(.61,6.94,2.38,5,true,true);
 for(let u of [-3.97,4.29])B(u,2.67,5,.71,.64,9.34,lime);
 B(.15,2.41,9.54,8.36,.23,.78,wood);
 sign(13,'spragniony?      chłodne napoje       nabiał',-11.65,3.49,-9.21,8.32,.48,lime,'ffffff');
 sign(14,'promocje',-13.65,2.82,-2.83,1.38,.36,'c8342b','ffffff');
 sign(15,'przekąski',-11.19,2.82,-5.71,1.44,.36,lime,'ffffff');
 for(let [u,d] of [[-1.85,2.83],[.61,5.71]])for(let j of [-.49,.49])B(u+j,2.63,d,.015,.85,.015,steel);
 B(2.65,.5,3.54,1.04,1,4.5,wood);
 B(2.65,1.018,3.54,1.13,.08,4.56,steel);
 B(2.65,.57,1.28,1.02,.68,.045,'19934e');
 B(2.61,1.25,3.14,.11,.44,.12,steel);
 B(2.58,1.51,3.14,.12,.43,.65,'262a31');
 B(2.51,1.51,3.14,.04,.34,.57,'61bbb3',11);
 B(2.22,1.12,3.73,.28,.13,.21,'242729');
 B(2.22,1.19,3.73,.2,.018,.14,'80de92',11);
 for(let k=0;k<4;k++){
   B(2.07,.21+k*.19,3.44,.25,.048,3.98,steel);
   for(let i=0;i<20;i++)B(2.06,.298+k*.19,1.6+i*.194,.25,.125,.169,colors[(i+k)%8])
 }
 for(let i=0;i<5;i++)B(2.27,1.08+i*.039,2,.19,.038,.39,'ebba38');
 for(let d of [4.1,4.33,4.56]){
   B(2.45,1.18,d,.12,.24,.12,'764626');B(2.45,1.34,d,.054,.1,.054,'875531');
   B(2.45,1.19,d,.13,.09,.13,'f2c550')
 }
}
const checkout={money:1020,beer:0,wafer:0,energy:0,until:0,prompt:'',visits:0,near:false};
const shopHud=document.getElementById('shopHud');
function shopSay(person,index,line){
 checkout.until=townTime+3.1;checkout.prompt=(person.job==='cashier'?'Kasjerka: ':'Klient: ')+line;
 sound.shopVoice(person,index)
}
function atTill(){
 let [u,d]=shopLocal(x,z);
 return !cashier.down&&!fly&&!bike.mounted&&u>.15&&u<2.1&&d>1.92&&d<4.64
}
function purchase(code){
 if(!atTill())return;
 const item={Digit1:['beer',5,'Pięć złotych za piwo. Dziękuję!'],Digit2:['wafer',2,'Prince Polo za dwa złote. Proszę bardzo!'],KeyX:['energy',3,'Energetyk za trzy złote. Proszę bardzo!']}[code];
 if(!item)return;
 if(checkout.money<item[1]){checkout.prompt='Brak środków';checkout.until=townTime+2;return}
 const free=bag.findIndex((id,i)=>!id&&(!meal?.beer||i!==meal.slot));
 if(free<0){checkout.prompt='Brak miejsca w plecaku';checkout.until=townTime+2;return}
 estateMemory.purchase(code);
 checkout.money-=item[1];bag[free]=item[0];refreshBag();
 shopSay(cashier,item[0]==='beer'?25:item[0]==='wafer'?27:21,item[2])
}
function showShopHud(prompt,info,inventory){
 shopHud.hidden=false;
 shopHud.textContent=(prompt?prompt+'\n':'')+info+'\nPortfel '+checkout.money+' zł   ·   '+inventory
}
function updateStore(){
 if(updateFishingShop())return;
 const [u,d]=shopLocal(x,z),near=atTill(),show=!fly&&u>-4.5&&u<4.8&&d>=-3.6&&d<10;
 shopHud.hidden=!show;
 if(near&&!checkout.near){
   checkout.usual=estateMemory.visit();
   let i=checkout.visits++%3;
   if(!checkout.usual)shopSay(cashier,[23,17,19][i],['Dzień dobry! Co podać?','Czy ma pan aplikację do zeskanowania?','Może jeszcze Prince Polo? Dzisiaj jest w promocji!'][i])
 }
 checkout.near=near;
 if(!show)return;
 let info=near?'[1] Piwo 5 zł   ·   [X] Energetyk 3 zł   ·   [2] Prince Polo 2 zł':bike.mounted?'Zsiądź z roweru przed wejściem':'Kasa po prawej stronie wejścia';
 if(near&&checkout.usual)info+='   ·   [E] Jak zwykle ('+({Digit1:'piwo',KeyX:'energetyk',Digit2:'Prince Polo'})[checkout.usual]+')';
 showShopHud(townTime<checkout.until?checkout.prompt:'',info,'Piwo × '+checkout.beer+'   ·   Energetyk × '+checkout.energy+'   ·   Prince Polo × '+checkout.wafer)
}
function shopPerson(u,d,dir,job,color){
 resident(...shopWorld(u,d),dir,job,color);
 return residents[residents.length-1]
}
function setupShop(){
 const lady=shopPerson(3.54,3.36,shopAngle-Math.PI/2,'cashier',0x138044);
 lady.hair=0x663821;
 // Two staggered visits. Walk in from the pavement, browse, pay and leave.
 for(let j of [-1,1]){
   const p=shopPerson(j*9,-3.69,shopAngle,'customer',j<0?0x923e37:0x344976);
   p.route=[[j*9,-3.69],[0,-3.69],[0,1.56],[-.25,4.76],[1.24,4.76],[1.24,3.36],[0,1.54],[0,-3.69],[j*9,-3.69]].map(a=>shopWorld(...a));
   p.wait=j<0?1:26;p.sales=0
 }
 return lady
}
function customerStop(p){
 if(p.next===3){p.dir=shopAngle-Math.PI/2;p.wait=2.2}
 if(p.next===5){
   p.dir=shopAngle+Math.PI/2;p.wait=10.4;p.service=townTime;p.reply=0;
   p.offer=(p.sales++ +p.id)%2
 }
 if(p.next===8){p.wait=11;p.next=0}
}
function serveCustomer(p){
 if(cashier.down||p.service==null||p.wait<=0)return;
 const elapsed=townTime-p.service;
 if(elapsed<[0,3.7,7.3][p.reply]||p.reply>=3)return;
 const n=p.reply++;
 if(atTill()||Math.hypot(p.x-x,p.z-z)*scale>10||fly||townTime<checkout.until)return;
 if(n===0)shopSay(cashier,p.offer?19:17,p.offer?'Może jeszcze Prince Polo? Dzisiaj jest w promocji!':'Czy ma pan aplikację do zeskanowania?');
 if(n===1)shopSay(p,p.offer?20:18,p.offer?'Poproszę jeden batonik.':'Tak, już pokazuję kod.');
 if(n===2)shopSay(cashier,21,'Dziękuję za zakupy. Miłego dnia!')
}
const store={tick(){updateStore()}};
