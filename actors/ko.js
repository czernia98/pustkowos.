// K.O. corpse animation: the fall, the death camera and the sweatshirt back print (the hero mesh and the player camera live in actors/hero.js).
// K.O. corpse: the fall reuses the NPC down-curve (hip pivot, forward slide, drop);
// a bike death adds an arc as the rider slides off the frame to the side.
function corpseState(){
 const t=townTime-fight.ko;
 const q=clamp(t/.45,0,1),fall=q*q*(3-2*q);
 let X=fight.koX,Z=fight.koZ,dir=fight.koHdg,lift=0;
 if(fight.koBike){
   const d=.22+.55*fall;
   X+=d*fight.koSide*Math.cos(dir);
   Z+=d*fight.koSide*Math.sin(dir);
   lift=1.2*fall*(1-fall)
 }
 return{t,fall,X,Z,dir,lift}
}
function deathCamera(){
 hero.visible=true;
 const{t,fall,X,Z,dir,lift}=corpseState();
 let px=(X-470)*scale+Math.sin(dir)*.86*fall*scale,
     pz=(Z-310)*scale-Math.cos(dir)*.86*fall*scale,
     by=elevation(X,Z)+shopFloor(X,Z)+.18+lift;
 if(fight.koBike){
   px=.6*px+.4*(bike.x-470)*scale;
   pz=.6*pz+.4*(bike.z-310)*scale;
   by=.6*by+.4*(elevation(bike.x,bike.z)+.8)
 }
 const sh=t>.45?Math.max(0,1-(t-.45)/.5)*.05*Math.sin(t*73):0;
 const orbit=dir+2.35+t*.4+sh;
 const ex=px+Math.sin(orbit)*3.2,ez=pz-Math.cos(orbit)*3.2;
 draw([ex,by+1.3-elevation(ex/scale+470,ez/scale+310),ez],Math.atan2(px-ex,-(pz-ez)),Math.atan2(-1.3,3.2));
 statusText.textContent=fight.koBike?'K.O.  ·  Spadłeś ze składaka':'K.O.'
}
// Hand-painted lettering drawn onto a transparent texture for the sweatshirt.
function backPrint(){
 let canvas=document.createElement('canvas');canvas.width=768;canvas.height=420;
 let ctx=canvas.getContext('2d');ctx.fillStyle='#fff9eb';
 function brush(x,y,u,v,r,t){
   let a=Math.atan2(v-y,u-x),s=Math.sin(a),c=Math.cos(a);
   ctx.beginPath();ctx.moveTo(x-r*s,y+r*c);ctx.lineTo(u-t*s,v+t*c);
   ctx.lineTo(u+t*s,v-t*c);ctx.lineTo(x+r*s,y-r*c);ctx.closePath();ctx.fill()
 }
 const marks=[[76,68,47,249,8,17],[166,36,142,250,10,16],[22,178,192,103,10,14],
 [233,62,256,226,11,16],[251,229,306,117,13,9],[301,117,334,221,10,15],[328,224,398,27,13,5],
 [451,65,443,218,14,12],[427,55,520,89,13,14],[514,83,553,137,15,12],[551,133,440,230,14,8],
 [619,55,608,243,16,11],[597,49,691,68,14,13],[687,65,729,103,14,11],[728,102,596,166,12,7]];
 for(let [x,y,u,v,r,t] of marks){
   brush(x,y,u,v,r,t);brush(x+9,y-9,u+13,v+8,2,1);brush(x-10,y+6,u-15,v+13,3,1)
 }
 for(let x of [193,391,568]){ctx.beginPath();ctx.arc(x,215,14,0,Math.PI*2);ctx.fill()}
 ctx.beginPath();ctx.moveTo(119,315);ctx.quadraticCurveTo(365,213,675,282);
 ctx.quadraticCurveTo(358,246,123,340);ctx.fill();
 brush(289,314,553,268,1,7);
 for(let [x,y,v] of [[49,230,311],[146,315,395],[533,275,341],[610,225,279]])brush(x,y,x-3,v,3,1);
 return canvas
}
