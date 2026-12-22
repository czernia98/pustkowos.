// B305 market hall: frontage, roof sections, roof canopy, and its mural sheet.
// B305. The street frontage follows vertices 14–16 of the cadastral outline.
function market305(p){
 const angle=-Math.atan(.25)/rad,c=Math.cos(angle*rad),s=Math.sin(angle*rad);
 const point=(u,v)=>localMap(-288.5+c*u-s*v,320.35+s*u+c*v);
 const B=frame(...point(0,0),angle),metal='514542',red='bf3030',silver='a3a5a1';
 const barrier=(u,v,w,d,h)=>area(...point(u,v),w/scale,d/scale,angle,h);
 fixedLevel=elevation(...point(0,0));
 roof(p,fixedLevel+3.46);
 p.forEach(([x,z],i)=>{
   const [X,Z]=p[(i+1)%p.length],L=Math.hypot(X-x,Z-z),a=Math.atan2(Z-z,X-x)/rad;
   const mid=localMap((x+X)/2,(z+Z)/2);
   frame(...mid,a)(0,1.27,0,L+.08,4.52,.23,'c4b8a2',6);
   area(...mid,L/scale,.27/scale,a,3.54)
 });
 // Separate pitched sections, with raised centre, gutters and ridge caps.
 for(const [l,r,lift] of [[-20.8,-1.7,0],[-1.7,14.9,.26],[14.9,20.8,0]]){
   const u=(l+r)/2,w=r-l;
   for(const j of [-1,1]){
     const v=-7.65+j*4.1;
     B(u,4.62+lift,v,w,.19,8.2,'ad523e',j===1?67:68);
     B(u,3.38+lift,-7.65+j*8.15,w,.14,.15,metal);
     for(const k of [l+.09,r-.09])B(k,3.92+lift,v,.17,1.34,8.18,'c5b9a2',j===1?69:70)
   }
   B(u,5.82+lift,-7.65,w,.21,.23,'a94932');
   B(u,3.36+lift/2,-.01,w,.32+lift,.31,'775041')
 }
 for(let i=0;i<13;i++)for(let row=0;row<(i<6?2:1);row++){
   const v=-6.66+row*1.65;
   B(-17.7+1.12*i,3.79-.28*v,v,1.1,.07,1.62,'243444',71)
 }
 for(let [u,v,w] of [[1,-5.7,1.09],[4.12,-4.88,.59],[12,-6.8,.33],[-10,-9,.45]]){
   B(u,5.17,v,w,2.4,.88,'9f4734',6);B(u,6.39,v,w+.15,.1,1.02,'5a3830');
   for(let j of [-1,0,1])B(u+j*w*.29,6.17,v+.45,w*.17,.19,.04,'402f2b')
 }
 B(-3,3,.177,34,.34,.09,red);B(9.96,1.43,.157,9.7,3.42,.07,'cf853e',6);
 B(-.2,.26,.192,40.5,.58,.09,'918984');
 for(const u of [-4.3,5.12,15.2,-19.8])B(u,1.56,.27,.12,3.68,.13,metal);
 for(const u of [-10.2,-6.28,-2.36,1.56]){
   B(u,2.7,.21,2.86,.8,.14,metal);B(u,2.7,.29,2.71,.66,.05,'172331');
   B(u,2.7,.33,.06,.66,.04,silver);B(u,2.29,.31,3,.069,.29,metal);
   B(u+1.72,2.22,.25,.16,.22,.13,'f2dfbe')
 }
 B(-3.92,.98,.26,17.1,.07,.07,metal);
 B(-15.9,1.46,.21,6.65,3.16,.19,red);
 for(let i=0;i<6;i++){
   const u=-18.37+i*.99;
   B(u,1.29,.34,.99,2.76,.11,metal);B(u,1.3,.41,.902,2.57,.05,'324858',4);
   B(u,2.38,.46,.91,.095,.03,metal);
   B(u,.29,.46,.91,.18,.03,metal);
   B(u,1.05,.45,.91,.047,.03,'d9d4c8');
   if(i===2||i===3)B(u+(i===2?.37:-.37),1.25,.48,.04,.48,.065,silver)
 }
 for(let i=0;i<2;i++){
   let u=7.61+3.63*i;
   B(u,1.9,.24,2.77,2.16,.1,metal);B(u,1.9,.307,2.6,2,.05,'ffffff',72+i);
   B(u,1.9,.35,.058,2.12,.04,silver)
 }
 B(9.42,1.55,.23,.81,1.8,.08,red);B(9.42,1.6,.29,.68,1.17,.06,'e6c382');
 B(17.37,1.19,.174,3.45,2.75,.12,'85898a');
 for(let i=0;i<12;i++)B(17.37,.37+i*.19,.25,3.44,.025,.04,'565b5c');
 fixedLevel=null;
 // Cart shelter on the apron.
 fixedLevel=elevation(...point(-16.9,5.1));
 barrier(-16.9,5.1,2.7,4.1,2.35);
 for(let j of [-1,1]){
   for(let k of [-1,1])B(-16.9+j*1.33,1.05,5.1+k*2.03,.065,2.53,.066,silver);
   B(-16.9+j*1.33,.75,5.1,.06,.06,4.1,silver)
 }
 B(-16.9,2.33,5.1,2.96,.093,4.47,'dad3bd');
 for(let x of [-17.47,-16.39])for(let i=0;i<8;i++){
   const v=3.59+i*.42;
   B(x,.55,v,.65,.035,.74,'889194');
   for(let j of [-1,1]){
     B(x+j*.31,.89,v,.034,.04,.74,silver);
     B(x+j*.31,.72,v,.028,.33,.033,metal);
     for(let k of [-.22,0,.22])B(x+k,.72,v+j*.36,.02,.35,.02,'919997')
   }
   for(let y of [.56,.74,.87])B(x,y,v+.36,.66,.021,.027,silver);
   B(x,.94,v+.35,.71,.065,.075,red);
   for(let j of [-1,1]){
     B(x+j*.29,.54,v+.25,.032,.8,.04,silver);B(x+j*.29,.14,v+.25,.073,.19,.19,'32343a',0,1);
     B(x+j*.29,.5,v,.04,.038,.76,silver)
   }
 }
 fixedLevel=elevation(...point(11,3.45));
 barrier(11,3.45,1.86,4.4,1.56);
 B(11,.63,3.45,1.85,.72,4.4,'c3c6c6');B(11,1.19,3.78,1.72,.59,3.49,'253643',4);
 B(11,1.51,3.78,1.76,.08,3.51,'c3c6c6');
 for(let j of [-1,1]){
   for(let z of [2.05,4.85]){
     B(11+j*.88,.33,z,.24,.68,.68,'27272b',0,1);
     B(11+j*.99,.33,z,.04,.39,.39,silver,0,1)
   }
   for(let z of [2.06,3.65,4.88,5.48])B(11+j*.86,1.18,z,.071,.6,.095,silver);
   B(11+j*.73,.96,5.66,.25,.53,.04,'ae2024')
 }
 B(11,.64,5.67,.61,.15,.035,'f9f8ef');
 fixedLevel=null;
 for(const [u,v,w,d] of [[20.4,2.55,.08,5.1],[18.07,5.1,4.66,.08],[15.74,4.25,.08,1.7]]){
   B(u,.9,v,w,1.82,d,'7c8585',63);B(u,1.79,v,w,.05,d,silver);
   barrier(u,v,w,d,1.85);
   for(let j of [-1,1])B(u+j*w/2,.83,v+j*d/2,.09,2.04,.09,silver)
 }
}
function marketArtwork(){
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=1024;
 const g=canvas.getContext('2d');
 let seed=305;
 const next=()=> (seed=seed*16807%2147483647)/2147483647;
 g.fillStyle='#45281b';g.fillRect(0,0,768,1024);
 for(let i=0;i<140;i++){
   let x=next()*768,y=next()*512,r=32+next()*48;
   const shade=g.createRadialGradient(x-.32*r,y-.38*r,2,x,y,r);
   shade.addColorStop(0,'#ffe8ac');shade.addColorStop(.24,['#bcdf44','#f7401e','#feb631','#6bae31'][Math.floor(x/192)]);shade.addColorStop(1,'#52250e');
   g.fillStyle=shade;g.beginPath();g.arc(x,y,r,0,7);g.fill();
   g.fillStyle='#40652a';g.beginPath();g.ellipse(x,y-r*.61,20,8,-.4,0,7);g.fill()
 }
 for(let i=0;i<12;i++){
   g.save();g.translate((i%4)*198+93,600+Math.floor(i/4)*176);g.rotate(-.64);
   const shade=g.createLinearGradient(0,-83,0,83);
   shade.addColorStop(0,'#743012');shade.addColorStop(.4,'#e6a14a');shade.addColorStop(1,'#743416');
   g.fillStyle=shade;g.beginPath();g.ellipse(0,0,131,82,0,0,7);g.fill();
   g.fillStyle='#f9cc89';for(let j of [-63,0,63]){g.beginPath();g.ellipse(j,0,11,52,-.41,0,7);g.fill()}g.restore()
 }
 return canvas
}
