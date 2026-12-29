// Local solar time in game minutes. Only simulation ticks advance the clock.
const daylight=(()=>{
 const $=id=>document.getElementById(id);
 let days=0,minutes=1100,duration=24,lastMinute=-1,lamps=[],shadowKey=-1;
 const lighting=new Float32Array(4),sun=new Float32Array(3),shadowSun=new Float32Array(3);
 const lights=new Float32Array(48),cars=new Float32Array(16),beacons=new Float32Array(12),fire=new Float32Array(4);
 const smooth=(a,b,n)=>{const k=Math.min(1,Math.max(0,(n-a)/(b-a)));return k*k*(3-2*k)};
 const timeText=m=>[Math.floor(m/60),Math.floor(m%60)].map(n=>String(n).padStart(2,'0')).join(':');
 const phases=[[0,'Noc'],[270,'Świt'],[330,'Poranek'],[540,'Dzień'],[1020,'Popołudnie'],[1100,'Zachód'],[1150,'Zmierzch'],[1210,'Noc']];
 function updateClock(){
   const m=Math.floor(minutes);
   if(m===lastMinute)return;
   lastMinute=m;
   const phase=phases.filter(p=>p[0]<=m).at(-1)[1];
   $('townHour').textContent=timeText(m);
   $('townPhase').textContent=phase;
   $('townClock').dataset.phase=m<270||m>=1210?'night':m<330||m>=1100?'gold':'day';
   $('setHour').value=m;$('showHour').textContent=timeText(m)
 }
 function tick(dt){
   if(duration){minutes+=dt*24/duration;if(minutes>=1440){minutes-=1440;days++}}
   updateClock()
 }
 function set(m){
   minutes=(m+1440)%1440;updateClock();
   if($('developerPanel').open)api.preview?.()
 }
 function jump(){
   set([305,720,1125,1320].find(v=>v>minutes+1)??305)
 }
 function setup(){
   try{
     const saved=Number(localStorage.getItem('ps.cycleMinutes')??24);
     if([0,6,12,24,48,96].includes(saved))duration=saved
   }catch{}
   $('cycleSpeed').value=duration;
   $('cycleSpeed').onchange=e=>{
     duration=Number(e.target.value);
     try{localStorage.setItem('ps.cycleMinutes',String(duration))}catch{}
   };
   $('setHour').oninput=e=>set(Number(e.target.value));
   for(const b of document.querySelectorAll('[data-hour]'))b.onclick=()=>set(Number(b.dataset.hour));
   updateClock()
 }
 function collect(){
   lamps=[];
   const b=batches[0];
   for(let i=0;i<b.length;i+=11){
     const t=b[i+10];
     if(t===92||t===93)lamps.push([b[i],b[i+1],b[i+2],t===92?10:4.5])
   }
 }
 function direction(m,out){
   const angle=(m/60-12)*Math.PI/12;
   const x=-Math.sin(angle),y=(Math.cos(angle)+.259)*.78,z=.47*Math.cos(angle)+.09;
   const len=Math.hypot(x,y,z);
   out.set([x/len,y/len,z/len])
 }
 function frame(eye,refreshShadows=false){
   const m=mapEditor.active?780:minutes;
   direction(m,sun);
   const day=smooth(-.21,.19,sun[1]),gold=1-smooth(.015,.39,Math.abs(sun[1]));
   const on=1-smooth(-.11,.055,sun[1]);
   lighting.set([day,gold,on,m/60]);
   const step=graphicsProfiles[preferences.graphics].shadowMinutes;
   const key=Math.round(m/step)*step;
   if(refreshShadows||key!==shadowKey){
     shadowKey=key;direction(key,shadowSun);
     if(shadowSun[1]<0)for(let i=0;i<3;i++)shadowSun[i]*=-1;
     shadowSun[1]=Math.max(.09,shadowSun[1]);
     api.shadows?.(shadowSun)
   }
   lights.fill(0);cars.fill(0);beacons.fill(0);fire.fill(0);
   const event=districtLife.event;
   if(event?.power&&!mapEditor.active)fire.set([(event.x-470)*scale,event.h+elevation(event.x,event.z),(event.z-310)*scale,event.power*(.94+.14*Math.sin(townTime*13)+.09*Math.sin(townTime*22))]);
   if(on>.001){
     const dist=p=>(eye[0]-p[0])**2+(eye[2]-p[2])**2;
     lamps.filter(p=>dist(p)<10000).sort((a,b)=>dist(a)-dist(b)).slice(0,12).forEach((p,i)=>{
       lights.set(p,i*4);lights[i*4+3]*=1-smooth(78,100,Math.sqrt(dist(p)))
     });
     const driving=[];
     for(const c of [...traffic,ambulance,districtLife.engine]){
       if(c.mode==='away'||c.mode==='idle'||c.mode==='parked')continue;
       const cx=(c.x-470)*scale,cz=(c.z-310)*scale,d=dist([cx,cz]);
       if(d>4900)continue;
       const a=Math.sin(c.dir),b=-Math.cos(c.dir),f=c===ambulance?3:c.model?c.model.length/2+.1:2.2;
       driving.push({d,row:[cx+a*f,cz+b*f,a,b]})
     }
     driving.sort((a,b)=>a.d-b.d).slice(0,4).forEach((p,i)=>cars.set(p.row,i*4))
   }
   for(const [i,c] of [patrol,ambulance,districtLife.engine].entries()){
     if(!(i?c.lights:c.alarm))continue;
     const pulse=.5+.5*Math.cos(townTime*(i?20.94:28.27));
     beacons.set([(c.x-470)*scale,elevation(c.x,c.z)+(i?2.8:1.75),(c.z-310)*scale,.18+.82*pulse*pulse],4*i)
   }
 }
 function bind(program,sky){
   const loc=k=>gl.getUniformLocation(program,k);
   gl.uniform4fv(loc('solar'),lighting);gl.uniform3fv(loc('sunDir'),sun);
   if(!sky){
     gl.uniform3fv(loc('shadowDir'),shadowSun);
     gl.uniform4fv(loc('fireSource'),fire);gl.uniform4fv(loc('lamps[0]'),lights);gl.uniform4fv(loc('headlamps[0]'),cars);gl.uniform4fv(loc('beacons[0]'),beacons)
   }
 }
 const api={tick,setup,collect,frame,bind,jump,reset(){duration=24;$('cycleSpeed').value=24;$('cycleSpeed').onchange({target:$('cycleSpeed')});set(1100)},
   get day(){return days},restore(day,hour){days=day;set(hour*60)},get night(){return lighting[2]},get hour(){return minutes/60}};
 return api
})();

// Apply illumination before aerial perspective. Keep indoor lighting independent.
const districtActorLight=`
 float day=solar.x,amber=solar.y,night=solar.z;
 vec3 moonlight=base*vec3(.255,.335,.50)*(.66+.26*lit+.2*max(n.y,0.))+.012;
 vec3 evening=col*mix(vec3(1.),vec3(1.19,.76,.53),amber*tone);
 evening+=amber*(1.-tone)*vec3(.02,-.025,.035);
 col=mix(moonlight,evening,day);
 if(night>.001&&dist<120.){
   vec3 lightSum=vec3(0.);
   for(int i=0;i<12;i++){
     vec4 lamp=lamps[i];
     if(lamp.w<=.01)break;
     vec3 toLamp=lamp.xyz-P;
     float r2=dot(toLamp.xz,toLamp.xz)/(lamp.w*lamp.w);
     if(r2>=1.||toLamp.y<-.3)continue;
     float pool=(1.-r2)*(1.-r2)*smoothstep(-.3,1.3,toLamp.y);
     float facing=.2+.8*max(0.,dot(n,normalize(toLamp+vec3(0.,.001,0.))));
     lightSum+=vec3(1.48,.85,.32)*pool*facing;
   }
   for(int i=0;i<4;i++){
     vec4 car=headlamps[i];
     if(dot(car.zw,car.zw)<.5)break;
     vec2 offset=P.xz-car.xy;
     float along=dot(offset,car.zw);
     if(along<0.||along>18.)continue;
     float side=abs(dot(offset,vec2(car.w,-car.z)));
     float beam=(1.-smoothstep(.2,.52,abs(side-.65)/(along+1.)))*(1.-smoothstep(3.,18.,along));
     lightSum+=vec3(.94,.88,.66)*beam*max(n.y,0.);
   }
   col+=night*lightSum*(base+.055);
 }
 for(int i=0;i<3;i++){
   vec4 lamp=beacons[i];if(lamp.w==0.)continue;
   vec3 delta=lamp.xyz-P;float d2=dot(delta,delta);
   if(d2<120.)col+=vec3(.045,.31,1.)*lamp.w*(.28+night)*pow(1.-d2/120.,3.)*(.25+base.b);
 }
 if(fireSource.w>0.){
   vec3 delta=P-fireSource.xyz;
   float glow=max(0.,1.-length(delta)*.108);
   col+=vec3(1.,.34,.045)*glow*glow*fireSource.w*(.51+night);
 }
`;
const districtIllumination=districtActorLight+`
 if(T==96.)col=C;
 if(T==97.)col=mix(vec3(1.,.98,.49),C,smoothstep(-.5,.04,local.y))*(1.-.24*smoothstep(.22,.5,local.y));
 if(T==98.)col=mix(col,base,.29)+.056*wash;
 if(T==91.){
   float room=hash(floor(origin.xz*4.)+floor(origin.y*2.));
   float late=1.-smoothstep(1.,5.,min(solar.w,24.-solar.w));
   float insideLight=smoothstep(room,room+.065,night*(.66-.49*late));
   vec3 bulb=mix(vec3(1.,.61,.24),vec3(1.,.89,.61),hash(origin.xz));
   float curtain=.79+.16*cos((local.x+local.z)*21.+room*4.)+.06*local.y;
   col=mix(col,bulb*curtain,insideLight);
 }
 if(T==92.||T==93.)col=mix(col,vec3(1.,.88,.55),night);
 if(T==94.)col=mix(col,vec3(1.,.98,.82),night);
 if(T==95.)col=mix(col,vec3(1.,.075,.028),night);
 if(T==45.)col=vec3(.42,.91,1.);
 if(T>=20.&&T<36.)col+=night*base*.43;
 vec3 haze=mix(vec3(.085,.126,.214),vec3(.79,.855,.84),day);
 haze=mix(haze,vec3(.97,.515,.32),amber*.66);
`;
const districtSky=`
uniform vec4 solar;
uniform vec3 sunDir,viewForward,viewRight,viewUp;
uniform float lens,skyTime;
float starHash(vec2 p){vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float skyNoise(vec2 p){
 vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
 return mix(mix(starHash(a),starHash(a+vec2(1,0)),b.x),mix(starHash(a+vec2(0,1)),starHash(a+1.),b.x),b.y);
}
vec3 skyColor(vec3 ray){
 float h=max(ray.y,0.),d=solar.x,gold=solar.y;
 float towards=dot(ray,sunDir);
 vec3 horizon=mix(vec3(.09,.136,.235),vec3(.84,.9,.935),d);
 horizon=mix(horizon,mix(vec3(.65,.39,.56),vec3(1.,.55,.235),smoothstep(-.55,1.,towards)),gold);
 vec3 zenith=mix(vec3(.012,.023,.082),vec3(.21,.56,.886),d);
 zenith=mix(zenith,vec3(.155,.195,.437),gold*.88);
 vec3 sky=mix(horizon,zenith,pow(smoothstep(0.,.93,h),.52));
 vec2 stars=ray.xz/(1.+h)*205.;
 vec2 cell=floor(stars);
 float seed=starHash(cell);
 float r=length(fract(stars)-.2-.6*vec2(starHash(cell+7.),starHash(cell-9.)));
 float sparkle=(1.-smoothstep(.02,.16,r))*step(.967,seed)*(.74+.24*sin(seed*800.+skyTime*1.6));
 sky+=sparkle*vec3(.85,.91,1.)*(1.-d)*smoothstep(.03,.24,h);
 float sr=length(ray-sunDir),mr=length(ray+sunDir);
 vec3 warm=mix(vec3(1.,.96,.79),vec3(1.,.56,.21),gold);
 sky+=warm*(.32*exp(-sr*6.)+.55*exp(-sr*31.));
 sky=mix(sky,vec3(1.,.97,.78),1.-smoothstep(.029,.032,sr));
 sky+=vec3(.27,.38,.63)*exp(-mr*13.);
 sky=mix(sky,vec3(.86,.917,1.)*(.83+.18*skyNoise(ray.xz*130.)),1.-smoothstep(.034,.036,mr));
 vec2 w=ray.xz/(h+.125)*2.1+vec2(skyTime*.004,0.);
 float cloud=.56*skyNoise(w)+.27*skyNoise(w*2.35)+.12*skyNoise(w*5.2)+.05*skyNoise(w*12.);
 vec3 cloudColor=mix(vec3(.115,.155,.238),vec3(.965,.97,1.),d);
 cloudColor=mix(cloudColor,vec3(.98,.56,.38),gold*.86);
 return mix(sky,cloudColor*(.74+.32*cloud),smoothstep(.52,.75,cloud)*smoothstep(.01,.13,h)*.79);
}
`;
