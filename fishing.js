// B394. u runs south along the frontage, d runs east into the shop.
const FISH_O=[-465.05,337.3],FISH_ANGLE=Math.atan2(9.4,1.9)/rad,FISH_DOOR=-3.48;
const FISH_R=[Math.cos(FISH_ANGLE*rad),Math.sin(FISH_ANGLE*rad)];
const fishRacks=[];
const fishTill={u:-3.29,d:4.96,price:1000};

const fishSeller={near:false,line:'',until:0};
function atFishingTill(){
 const [u,d]=fishingLocal(x,z);
 return health>0&&!fly&&!bike.mounted&&!drone.view&&Math.abs(u-fishTill.u)<1.17&&d>fishTill.d-2.65&&d<fishTill.d
}
function fishingMessage(line){
 fishSeller.line=line;
 fishSeller.until=townTime+4
}
function greetFishingSeller(){
 fishingMessage('Ekspedient: Uszanowanie, czego pan u mnie szuka?');
 const [x,z]=localMap(...fishingWorld(fishTill.u+.045,fishTill.d+.64));
 sound.shopVoice({x,z,id:0},33)
}
function updateFishingShop(){
 const near=atFishingTill();
 if(near&&!fishSeller.near&&townTime>=fishSeller.until)greetFishingSeller();
 fishSeller.near=near;
 if(fly||bike.mounted||drone.view||!health||!fishingFloor(x,z))return false;
 const info=near?'[1] Namiot '+fishTill.price+' zł   ·   [E] Kup':'Rybak · Kasa na wprost wejścia';
 const count=bag.filter(id=>id==='tent').length;
 showShopHud(near&&townTime<fishSeller.until?fishSeller.line:'',info,'Namiot × '+count);
 return true
}
function buyTent(){
 if(!atFishingTill())return;
 if(checkout.money<fishTill.price)return fishingMessage('Brakuje ci '+(fishTill.price-checkout.money)+' zł.');
 const slot=bag.findIndex((id,i)=>!id&&i!==meal?.slot);
 if(slot<0)return fishingMessage('Zrób najpierw miejsce w plecaku.');
 checkout.money-=fishTill.price;
 bag[slot]='tent';
 refreshBag();
 fishingMessage('Kupiono namiot · −'+fishTill.price+' zł')
}
function fishingWorld(u,d){
 const [c,s]=FISH_R;
 return [FISH_O[0]+u*c+d*s,FISH_O[1]+u*s-d*c]
}
function fishingLocal(X,Z){
 const [c,s]=FISH_R,e=(X-440)*scale-FISH_O[0],z=(Z-222)*scale-FISH_O[1];
 return [e*c+z*s,e*s-z*c]
}
function fishingFloor(X,Z){
 const [u,d]=fishingLocal(X,Z);
 if(d<0)return Math.abs(u-FISH_DOOR)<.86?Math.max(0,(d+1.3)*.76/1.3):0;
 return Math.abs(u)<4.8&&d<6.6?.76:0
}
const originalShopFloor=shopFloor;
shopFloor=(X,Z)=>Math.max(originalShopFloor(X,Z),fishingFloor(X,Z));

function fishingBlocked(X,Z,r,Y){
 const [u,d]=fishingLocal(X,Z),pad=r*scale;
 if(Y>6||Math.abs(u)>4.8+pad||d<-.15-pad||d>6.6+pad)return false;
 // Tree placement queries solid before bike.js loads.
 if((typeof bike!=='undefined'&&bike.mounted)||Y>2.95||Math.abs(u)>4.56-pad||d>6.36-pad)return true;
 if(d<.24+pad&&Math.abs(u-FISH_DOOR)>.7-pad)return true;
 return fishRacks.some(([a,b,w,l])=>Math.abs(u-a)<w/2+pad&&Math.abs(d-b)<l/2+pad)
}

function fishingMural(){
 const sheet=document.createElement('canvas'),g=sheet.getContext('2d');
 sheet.width=sheet.height=1024;
 let seed=7;
 const next=()=>(seed=seed*16807%2147483647)/2147483647;
 const paint=g.createLinearGradient(0,0,0,512);
 paint.addColorStop(0,'#174637');paint.addColorStop(.6,'#21583c');paint.addColorStop(1,'#123729');
 g.fillStyle=paint;g.fillRect(0,0,1024,512);
 g.save();g.translate(512,256);
 for(const side of [-1,1]){
   g.save();g.scale(side,1);
   for(let j=0;j<3;j++){
     g.fillStyle=['#24844f','#dce3cc','#24844f'][j];
     g.beginPath();g.moveTo(0,70+j*25);g.lineTo(512,-206+j*71);
     g.lineTo(512,-153+j*71);g.lineTo(0,85+j*25);g.fill()
   }
   g.restore()
 }
 g.scale(.85,1);
 const shield=new Path2D('M-144 -216 H144 Q192 -216 192 -166 V-18 Q192 158 0 226 Q-192 158 -192 -18 V-166 Q-192 -216 -144 -216Z');
 g.fillStyle='#f3f1df';g.fill(shield);
 g.save();g.clip(shield);
 g.fillStyle='#16854b';
 for(let i=-3;i<=3;i+=2)g.fillRect(i*55-27.5,-220,55,460);
 g.textAlign='center';g.textBaseline='middle';
 function label(text,y,h,w){
   g.fillStyle='#f3f1df';g.fillRect(-w/2-9,y-h*.57,w+18,h*1.14);
   g.fillStyle='#101612';g.font='900 '+h+'px Arial, sans-serif';g.fillText(text,0,y+2,w)
 }
 label('1908',-169,55,144);
 label('DĘBICA',142,41,194);
 g.rotate(-.43);label('WISŁOKA',-9,83,379);
 g.restore();g.strokeStyle='#0b110e';g.lineWidth=13;g.stroke(shield);g.restore();
 for(let i=0;i<42000;i++){
   g.fillStyle=next()<.5?'#eee5c522':'#041e1929';
   g.fillRect(next()*1024,next()*510,.5+next()*2,.5+next()*2)
 }
 g.textAlign='center';g.textBaseline='middle';
 g.fillStyle='#12513e';g.fillRect(0,512,1024,256);
 g.fillStyle='#f5f2dc';g.fillRect(15,527,994,226);
 g.fillStyle='#111c17';g.font='900 222px "Segoe UI", sans-serif';g.fillText('Rybak',512,632,948);
 g.fillStyle='#a5211e';g.fillRect(0,768,1024,256);
 g.fillStyle='#fff9ed';g.font='italic 900 196px Arial, sans-serif';g.fillText('Kamatsu',512,902,962);
 return sheet
}

function fishing394(p){
 const [X,Z]=localMap(-461.75,336.65);
 fixedLevel=elevation(X,Z);
 roof(p,3.1+fixedLevel);
 area(X,Z,9.6/scale,6.8/scale,FISH_ANGLE);
 solid.push(fishingBlocked);
 const at=(u,d,angle=0)=>frame(...localMap(...fishingWorld(u,d)),FISH_ANGLE+angle);
 const front=at(0,0),B=(u,y,d,...args)=>front(u,y,-d,...args);
 const metal='343c3e',white='eeeadd',green='184936';
 B(0,.23,3.3,9.6,1.06,6.6,'d8cab6',10);
 B(0,3.04,3.3,9.6,.12,6.6,'faf9f2');
 B(-4.68,1.87,3.3,.24,2.22,6.6,'baa998',6);
 B(4.68,1.87,3.3,.24,2.22,6.6,green);
 B(0,1.87,6.48,9.12,2.22,.24,'7a332d');
 const door=FISH_DOOR;
 for(const [a,b] of [[-4.56,door-.74],[door+.74,4.56]])
   B((a+b)/2,1.87,.12,b-a,2.22,.24,'c7baa5',6);
 B(door,2.86,.12,1.48,.24,.24,'c7baa5');
 B(0,3.06,3.3,9.76,.1,6.76,'dbdcd2');
 mapEditor.group('door',()=>{
   for(const a of [-.74,.74])B(door+a,1.76,.1,.08,2,.34,white);
   B(door,2.74,.1,1.56,.08,.34,white);
   // Open leaf against the left side of the entrance.
   B(door-.75,1.73,.91,.06,1.94,1.34,white);
   B(door-.75,1.95,.91,.07,1.26,1.19,'507278',4);
   B(door-.68,1.7,1.46,.1,.04,.18,metal)
 });
 for(let i=0;i<8;i++){
   const h=(8-i)*.095;
   B(door,h/2,-(i+.5)*1.3/8,1.72,h,1.3/8,'a49e90')
 }
 B(door,2.89,-.095,1.88,.41,.09,green,79);
 mapEditor.group('window',()=>{
   B(3.41,1.79,-.06,1.86,1.54,.12,white);
   B(3.41,1.79,-.13,1.72,1.4,.045,'54767a',4);
   B(3.41,1.79,-.16,.06,1.4,.05,white);
   B(3.41,1,-.14,1.96,.07,.32,metal);
   for(let i=-4;i<=4;i++)B(3.41+i*.2,1.79,-.22,.035,1.52,.04,metal);
   for(const y of [1.18,1.79,2.4])B(3.41,y,-.21,1.84,.045,.045,metal)
 });
 at(4.81,3.3,-90)(0,1.52,0,6.6,2.98,.024,green,78);
 let seed=394;
 const next=()=>(seed=seed*16807%2147483647)/2147483647;
 for(const [d,h,r] of [[.85,.88,.57],[2.24,2.27,.48],[3.16,.62,.49],[4.57,1.79,.54],[5.72,1.04,.63]]){
   mapEditor.group(h>1.5?'tree':'shrubLow',()=>{
     const u=5.65+next()*.28;
     B(u,h*.42,d,.064,h,.064,'695438');
     for(let i=0;i<9;i++){
       const a=u+(next()-.5)*r,b=d+(next()-.5)*r*2,y=h*(.51+next()*.49);
       B(a,y*.5,b,.022,y,.022,'786541');
       for(let j=0;j<7;j++)
         B(a+next()*.34-.17,y+next()*.38-.19,b+next()*.4-.2,.14+next()*.2,.12+next()*.2,.22,
           ['649632','94b94d','537e30','adc85c'][j%4],90,1)
     }
   })
 }
 fishingInterior(B,at,next);
 fishingGarage(at);
 fixedLevel=null
}

// Galvanized garage against the north wall. Local +z faces the sidewalk.
function fishingGarage(at){
 const width=3.25,front=1.5,back=6.6,depth=back-front;
 const u=-4.8-width/2,d=(front+back)/2;
 const [x,z]=localMap(...fishingWorld(u,d));
 fixedLevel=elevation(x,z)+.05;

 const G=at(u,d),F=at(u,front),trim='393b3b',zinc='bec6c9';
 // The roof drops 5 cm per metre towards the rear (materials 13 and 14).
 G(-.08,-.08,.1,width+.34,.38,depth+.44,'a39f95');
 const D=garageShell(...localMap(...fishingWorld(u,front)),FISH_ANGLE*rad,width,depth,2.33,zinc);
 G(-.04,2.37,0,width+.14,.08,depth+.22,trim,14);
 for(let i=0;i<27;i++)
   G(-1.69+i*.127,2.42,0,.032,.028,depth+.22,'656969',14,1);
 F(0,2.39,.033,width,.125,.075,trim);
 D(0,1.22,.047,.052,2.22,.075,trim);
 for(const side of [-1,1]){
   F(side*(width/2-.022),1.22,.034,.044,2.22,.07,trim);
   D(side*.804,1.225,.028,1.545,2.19,.04,zinc,15);
   for(const y of [.42,1.18,2.04]){
     D(side*1.57,y,.082,.09,.055,.028,trim,0,1);
     D(side*1.595,y,.097,.03,.105,.03,'515557',0,1)
   }
   for(let i=0;i<8;i++){
     const a=side*(.107+i*.199);
     for(const y of [.19,1.14,2.26])D(a,y,.053,.013,.013,.012,'646969',0,1)
   }
 }
 D(.083,1.12,.068,.07,.17,.036,'585e60');
 D(.083,1.16,.11,.027,.028,.064,trim);
 D(.145,1.16,.15,.15,.025,.025,'dedfd9');
 D(.083,1.075,.09,.017,.031,.012,'222526',0,1)
}

function fishingInterior(B,at,next){
 const steel='30393d',silver='b7c1bc',wood='ac7950';
 const colors=['254438','293034','ca4e2c','45627b','e9b23e','d9d4b8','608141'];
 const product=()=>colors[Math.floor(next()*colors.length)];
 function rack(u,d,width,side){
   const S=at(u,d,side?-90:0);
   fishRacks.push([u,d,side?.54:width,side?width:.54]);
   for(const a of [-1,0,1])for(const b of [-1,1])
     S(a*(width/2-.025),1.79,b*.24,.045,2.06,.045,steel);
   for(let j=0;j<5;j++){
     const y=.86+j*.395,count=Math.floor(width/(j===4?.48:.31)),w=width/count;
     S(0,y,0,width,.04,.54,steel);
     for(let i=0;i<count;i++){
       const a=(i+.5)*w-width/2,h=j===4?.34:.17+next()*.17;
       S(a,y+.02+h/2,0,w-.035,h,.41,j===0?colors[i%2]:product(),0,1);
       S(a,y+.02+h*.63,.21,w*.58,.07,.015,'e6dfc7',0,1);
       S(a,y+.02+h,0,w-.02,.026,.44,j===4?wood:steel,0,1)
     }
   }
 }
 rack(-4.28,3.36,3.14,true);
 fishingCounter(at);
 rack(-1.07,6.06,2.95,false);
 fishingTent(B);
 B(-3.31,2.63,6.19,1.08,.36,.32,'f2f1e7');
 B(-3.31,2.54,6.02,.96,.08,.02,steel);
 B(-3.31,2.54,6,.94,.018,.02,silver);

 // Rod stands with cork grips, reels and contrasting tip wraps.
 for(const [u,d,l] of [[-1.27,2.05,1.54],[.66,2.05,1.54]]){
   fishRacks.push([u,d,.57,l]);
   B(u,.86,d,.57,.2,l,steel);
   for(const a of [-1,1]){
     B(u,1.39,d+a*(l/2-.03),.06,1.13,.06,steel);
     B(u+a*.16,1.89,d,.055,.065,l,steel)
   }
   for(let i=0;i<Math.floor(l/.19);i++){
     const a=u+(i%2?.13:-.13),b=d-l/2+.12+i*.19,h=1.48+next()*.45;
     B(a,.96+h/2,b,.024,h,.024,steel);
     B(a,1.17,b,.048,.42,.048,'bf9661',0,1);
     B(a,.87+h,b,.029,.11,.029,product(),0,1);
     B(a-.053,1.42,b,.1,.095,.075,silver,0,1)
   }
 }
 function carton(u,d,y,w,l,h,open){
   B(u,y+h/2,d,w,h,l,'bb8a55');
   if(open){
     B(u,y+h,d,w-.045,.012,l-.045,'593d27');
     for(let i=-1;i<=1;i++)B(u+i*w*.26,y+h+.025,d,w*.22,.08,l*.65,product())
   }else B(u,y+h,d,.064,.012,l,'dec297');
   B(u,y+h*.54,d-l/2,w*.4,h*.3,.012,'ede1c4',0,1)
 }
 // Keep the entire cross-aisle clear between the displays and the back wall.
 for(const [u,d,w,l,n] of [[-1.6,.68,1.03,.72,2],[-.61,.69,.79,.78,1],
   [.55,.7,.86,.75,3],[1.35,.69,.63,.61,1]]){
   fishRacks.push([u,d,w,l]);
   for(let i=0;i<n;i++)carton(u,d,.76+i*.36,w-i*.09,l-i*.07,.36,i===n-1&&n!==2)
 }

 // Pegboard facing north. Hooks carry blister packs and spool assemblies.
 at(4.49,3.26,-90)(0,2.21,0,5.72,1.25,.1,'f6f5ee',83);
 fishRacks.push([4.2,3.26,.68,5.72]);
 for(const y of [.82,1.49])B(4.2,y,3.26,.68,.064,5.72,wood);
 for(let i=0;i<=4;i++)B(4.2,1.15,.42+i*1.42,.68,.66,.04,wood);
 for(let i=0;i<8;i++)carton(4.2,.77+i*.71,.86,.56,.61,.41+next()*.17,i%3===0);
 for(let i=0;i<23;i++)for(let j=0;j<4;j++){
   const d=.6+i*.24,y=1.75+j*.3;
   B(4.35,y+.106,d,.19,.015,.015,steel,0,1);
   if((i+j)%3===0){
     const size=.105+next()*.066;
     B(4.32,y,d,.067,size,size,steel,0,1);
     B(4.26,y,d,.064,size*.72,size*.72,silver,0,1);
     B(4.29,y-.04,d+.082,.025,.13,.024,steel,0,1)
   }else{
     B(4.35,y,d,.02,.236,.163,'cddfe1',0,1);
     B(4.33,y+.078,d,.022,.065,.163,product(),0,1);
     B(4.32,y-.028,d,.05,.101,.084,steel,0,1)
   }
 }
 const K=at(3.13,1.42,32);
 fishRacks.push([3.13,1.42,1.12,.93]);
 K(0,.82,0,1,.12,.43,steel);
 K(0,1.66,0,.96,1.7,.08,'24282b');
 K(0,2.37,.06,1.02,.26,.055,'a5211e',80);
 for(let j=0;j<4;j++){
   K(0,1+j*.31,.11,.95,.035,.23,silver);
   for(let i=-2;i<=2;i++)K(i*.176,1.12+j*.31,.105,.148,.207,.121,product(),0,1)
 }
 B(0,2.95,3.24,8.98,.036,.047,silver);
 for(const u of [-3.16,-.87,1.29,3.52]){
   B(u,2.94,3.3,.032,.04,6.14,silver);
   for(const d of [1.71,4.84]){
     B(u,2.91,d,.32,.067,1.58,'d4d7d3');
     for(const a of [-.082,.082])B(u+a,2.86,d,.056,.053,1.5,'faffff',11)
   }
 }
}

// A-frame display tent, with a dark mesh entrance and contrasting fly seams.
function fishingTent(B){
 const u=2.84,d=5.23,w=1.86,l=2.04;
 fishRacks.push([u,d,w,l]);
 B(u,.825,d,w,.13,l,'283538');
 B(u,1.55,d,w,1.32,l,'728345',16);
 for(const offset of [-.98,0,.98])
   B(u,1.55,d+offset,w+.032,1.35,.052,'35472f',16);
 B(u,2.22,d,.06,.045,l+.08,'e49b40');
 B(u,1.49,d-l/2-.012,1.43,1.21,.025,'e7a74f',16);
 B(u,1.45,d-l/2-.028,1.27,1.13,.018,'233232',16);
 B(u,1.44,d-l/2-.042,.023,1.1,.015,'abb5a2');
 B(u,1.22,d-l/2-.058,.034,.09,.02,'f1a94d');
 for(const side of [-1,1])for(const end of [-1,1])
   B(u+side*.88,.87,d+end*.98,.09,.19,.09,'e49b40')
}

// Local +z points towards the customer.
function fishingCounter(at){
 const {u,d}=fishTill,C=at(u,d);
 fishRacks.push([u,d+.54,1.4,1.74]);
 C(0,1.23,0,1.33,.94,.59,'795037');
 C(0,1.25,.3,1.22,.7,.02,'345145');
 C(0,1.73,0,1.4,.07,.66,'c49664');
 // Packed tent with straps and a carry handle.
 C(-.32,1.86,.11,.61,.19,.26,'64734a');
 for(const a of [-.5,-.14])C(a,1.86,.11,.046,.2,.27,'28312a');
 C(-.32,1.99,.11,.23,.04,.04,'28312a');
 for(const a of [-.42,-.22])C(a,1.965,.11,.03,.05,.04,'28312a');
 C(.47,1.82,.05,.32,.11,.31,'373d40');
 C(.47,1.92,.14,.27,.11,.09,'232a2d');
 C(.47,1.92,.19,.21,.057,.01,'8fcaaa');

 const man=at(u+.045,d+.64);
 const skin='d6a17e',grey='dedbd1',vest='46553b',shirt='8d4636',dark='302d29';
 man(0,1.97,0,.46,.61,.29,vest);
 man(0,1.97,.15,.043,.6,.018,shirt);
 man(0,2.28,.02,.15,.15,.15,skin);
 man(0,2.436,.048,.244,.29,.238,skin);
 man(0,2.48,-.063,.255,.19,.062,grey);
 for(const side of [-1,1]){
   man(side*.112,1.2,0,.19,.88,.22,'373b40');
   man(side*.255,2.08,0,.12,.33,.23,shirt);
   man(side*.255,1.94,.18,.12,.13,.35,shirt);
   man(side*.255,1.893,.414,.106,.1,.15,skin);
   man(side*.125,2.493,.03,.029,.15,.201,grey);
   man(side*.131,2.411,.05,.04,.074,.05,skin);
   man(side*.061,2.478,.173,.082,.017,.014,grey);
   man(side*.057,2.443,.17,.022,.021,.01,dark);
   for(const y of [2.414,2.467])man(side*.06,y,.185,.092,.008,.009,dark);
   for(const a of [.018,.102])man(side*a,2.44,.185,.008,.053,.009,dark);
   man(side*.102,2.44,.123,.009,.009,.125,dark)
 }
 man(0,2.45,.185,.039,.009,.009,dark);
 man(0,2.409,.187,.041,.055,.045,'c78b6a');
 man(0,2.364,.177,.142,.036,.03,grey);
 man(0,2.338,.169,.073,.009,.012,'82493a')
}
