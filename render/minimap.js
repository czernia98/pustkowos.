// Cached map in the same east/south coordinate system as the street simulation.
const minimap=(()=>{
 const surface=document.getElementById('radar'),ctx=surface.getContext('2d');
 const atlas=document.createElement('canvas'),pen=atlas.getContext('2d');
 const xs=boundary.map(p=>p[0]),zs=boundary.map(p=>p[1]);
 const left=Math.floor(Math.min(...xs))-8,top=Math.floor(Math.min(...zs))-8;
 atlas.width=Math.ceil(Math.max(...xs))-left+8;
 atlas.height=Math.ceil(Math.max(...zs))-top+8;
 const tau=2*Math.PI,ink='#101e23',paper='#fffdf1';
 let dirty=true,range=104,last=-1;
 function outline(points,fill,stroke,width=1){
   pen.beginPath();
   for(const [x,z] of points)pen.lineTo(x,z);
   pen.closePath();pen.fillStyle=fill;pen.fill();
   if(stroke){pen.strokeStyle=stroke;pen.lineWidth=width;pen.stroke()}
 }
 function rect([x,z,w,d,a],fill,stroke){
   pen.save();pen.translate(x,z);pen.rotate(a*rad);
   pen.fillStyle=fill;pen.fillRect(-w/2,-d/2,w,d);
   if(stroke){pen.strokeStyle=stroke;pen.lineWidth=1.65;pen.strokeRect(-w/2,-d/2,w,d)}
   pen.restore()
 }
 function lines(list,color,extra){
   pen.strokeStyle=color;
   for(const [w,...points] of list){
     pen.beginPath();pen.lineWidth=w+extra;
     for(let i=0;i<points.length;i+=2)pen.lineTo(points[i],points[i+1]);
     pen.stroke()
   }
 }
 function rebuild(){
   pen.clearRect(0,0,atlas.width,atlas.height);
   pen.save();pen.translate(-left,-top);pen.lineJoin=pen.lineCap='round';
   outline(boundary,'#a4bf89','#f0dfab',5);pen.clip();
   const land={wood:'#54896b',pitch:'#62a37e',stadium:'#c79b75',parking:'#b5b4a1',playground:'#dcc492',swimming_pool:'#5ab9ca'};
   for(const [type,points] of district.greens){
     if(land[type])outline(points.map(p=>localMap(...p)),land[type])
   }
   pen.fillStyle='#38785950';
   mapEditor.each(o=>{
     if(o.type!=='tree')return;
     pen.beginPath();pen.arc(470+o.x/scale,310+o.z/scale,6*o.size,0,tau);pen.fill()
   });
   lines(paths,'#e1ddbc',.65);
   for(const pad of parking)rect(pad,'#b5b4a1');
   const streets=[...roads,...aisles];
   lines(streets,'#535e54',3.3);
   for(const apron of aprons)rect(apron,'#fff4d8');
   lines(streets,'#fff4d8',0);
   for(const {p,kind} of district.structures){
     const u=p.map(v=>v[0]),v=p.map(v=>v[1]);
     const e=(Math.min(...u)+Math.max(...u))/2,s=(Math.min(...v)+Math.max(...v))/2;
     if(e>-106&&e<140&&s>-68&&s<138&&['m','h'].includes(kind))continue;
     outline(p.map(q=>localMap(...q)),'#86877d','#474f48',1.65)
   }
   for(const b of buildings)rect(b,b[8]==='market'||b[8]==='zabka'?'#dca368':'#83857c','#414c47');
   rect([...localMap(-26.25,466),56/scale,25/scale,-28],'#67c7db','#f5f2d5');
   pen.restore();dirty=false
 }
 const shops=buildings.filter(b=>['market','zabka'].includes(b[8])).map(([x,z])=>({x,z}));
 const [fishX,fishZ]=localMap(...fishingWorld(0,3.3));
 shops.push({x:fishX,z:fishZ});
 const icons={
   drone:new Path2D('M-3 -3L3 3 M-3 3L3 -3 M-2 -4a2 2 0 1 1 -4 0a2 2 0 1 1 4 0 M6 -4a2 2 0 1 1 -4 0a2 2 0 1 1 4 0 M-2 4a2 2 0 1 1 -4 0a2 2 0 1 1 4 0 M6 4a2 2 0 1 1 -4 0a2 2 0 1 1 4 0'),
   shop:new Path2D('M-6 -2H6L4 5H-4Z M-3 -2L-1 -5 M3 -2L1 -5 M-1 1V2 M1 1V2'),
   bike:new Path2D('M-1 2A3 3 0 1 1 -7 2A3 3 0 1 1 -1 2 M7 2A3 3 0 1 1 1 2A3 3 0 1 1 7 2 M-4 2L-2 -3L0 2H-4 M0 2L3 -3L4 2 M-3 -3H3L2 -5H4'),
   cross:new Path2D('M-5 0H5 M0 -5V5'),
   alert:new Path2D('M0 -5V1 M0 4V4.4'),
   arrow:new Path2D('M0 -11 L8 8 L0 5 L-8 8 Z')
 };
 function dot(x,y,r,fill,border,width=2){
   ctx.beginPath();ctx.arc(x,y,r,0,tau);
   if(fill){ctx.fillStyle=fill;ctx.fill()}
   if(border){ctx.lineWidth=width;ctx.strokeStyle=border;ctx.stroke()}
 }
 function markers(badge){
   shops.forEach(p=>badge(p,'shop','#22734f'));
   badge(pilot,'drone','#7043a0');
   if(!bike.mounted)badge(bike,'bike','#176784');
   if(ambulance.lights)badge(ambulance,'cross','#c23e34');
   if(patrol.alarm)badge(patrol,'alert','#245bb2');
   if(districtLife.event)badge(districtLife.event,'alert','#dc4b23',true);
 }
 function render(angle){
   if(mapEditor.active)return;
   if(dirty)rebuild();
   const dt=Math.max(0,townTime-last);last=townTime;
   const player=drone.view?drone:bike.mounted?bike:{x,z};
   const zoom=drone.view?Math.max(145,drone.alt*1.6):bike.mounted?135:fly?clamp(y*1.2,104,660):104;
   range+=(zoom-range)*(1-Math.exp(-dt*5));
   const k=scale*90/range,c=Math.cos(angle),s=Math.sin(angle);
   ctx.setTransform(2,0,0,2,200,200);ctx.clearRect(-100,-100,200,200);
   ctx.lineJoin=ctx.lineCap='round';
   dot(0,0,95,ink,'#ecf0d9',1.5);
   ctx.save();dot(0,0,90,'#3f635b');ctx.clip();
   ctx.save();ctx.rotate(-angle);ctx.scale(k,k);
   ctx.drawImage(atlas,left-player.x,top-player.z);ctx.restore();
   if(daylight.night>.01){
     ctx.fillStyle='rgba(12,33,61,'+daylight.night*.22+')';ctx.fillRect(-91,-91,182,182)
   }
   // Markers stay upright while the street layer turns beneath them.
   function badge(p,type,color,pinned=false){
     const dx=(p.x-player.x)*k,dz=(p.z-player.z)*k,d=Math.hypot(dx,dz);
     if(!pinned&&(d>84||d<15))return;
     const r=pinned?clamp(d,19,76):Math.min(79,d);
     const u=d?(dx*c+dz*s)*r/d:0,v=d?(dz*c-dx*s)*r/d:-r;
     ctx.save();ctx.translate(u,v);
     if(pinned)dot(0,0,12+2*Math.sin(townTime*5),null,'#fbedd1',1.6);
     dot(0,0,9,color,ink,2);
     ctx.strokeStyle=paper;ctx.lineWidth=type==='cross'?3.4:type==='alert'?2.9:1.55;
     ctx.stroke(icons[type]);ctx.restore()
   }
   markers(badge);
   ctx.restore();
   ctx.save();ctx.rotate((drone.view?drone.dir:bike.mounted?bike.dir:fly?angle:hero.heading)-angle);
   ctx.lineWidth=3.1;ctx.strokeStyle=ink;ctx.stroke(icons.arrow);ctx.fillStyle=paper;ctx.fill(icons.arrow);ctx.restore();
   const nx=-s*89,nz=-c*89;
   dot(nx,nz,10,ink,'#eee8cd',1.2);
   ctx.font='bold 13px Segoe UI, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.fillStyle=paper;ctx.fillText('N',nx,nz)
 }
 const panel=document.getElementById('townMap'),view=document.getElementById('mapView');
 const map=view.getContext('2d');
 let zoom=1,panX=0,panY=0,restoreLock=false;
 function drawMap(){
   if(!panel.open)return;
   if(dirty)rebuild();
   const w=view.clientWidth,h=view.clientHeight,dpr=Math.min(devicePixelRatio,2);
   if(view.width!==Math.round(w*dpr))view.width=Math.round(w*dpr);
   if(view.height!==Math.round(h*dpr))view.height=Math.round(h*dpr);
   map.setTransform(dpr,0,0,dpr,0,0);map.clearRect(0,0,w,h);
   const k=zoom*Math.min(w/atlas.width,h/atlas.height);
   const dw=k*atlas.width,dh=k*atlas.height;
   const limitX=Math.max(0,(dw-w)/2),limitY=Math.max(0,(dh-h)/2);
   panX=clamp(panX,-limitX,limitX);panY=clamp(panY,-limitY,limitY);
   map.save();map.translate((w-dw)/2+panX,(h-dh)/2+panY);
   map.drawImage(atlas,0,0,dw,dh);
   map.lineJoin=map.lineCap='round';
   function mark(p,type,color){
     map.save();map.translate((p.x-left)*k,(p.z-top)*k);
     map.beginPath();map.arc(0,0,type==='arrow'?15:10,0,tau);
     map.fillStyle=color;map.fill();map.strokeStyle=paper;map.lineWidth=2;map.stroke();
     if(type==='arrow'){
       map.rotate(bike.mounted?bike.dir:fly?yaw:hero.heading);
       map.fillStyle=paper;map.fill(icons.arrow)
     }else map.stroke(icons[type]);
     map.restore()
   }
   markers(mark);
   mark(bike.mounted?bike:{x,z},'arrow','#126bb0');
   map.restore();
   map.fillStyle=ink;map.beginPath();map.arc(w-27,27,17,0,tau);map.fill();
   map.fillStyle=paper;map.font='bold 14px Segoe UI, sans-serif';map.textAlign='center';
   map.fillText('N',w-27,32)
 }
 view.onwheel=e=>{
   e.preventDefault();
   const next=clamp(zoom*Math.exp(-e.deltaY*.0015),1,6),ratio=next/zoom;
   panX=panX*ratio+(e.offsetX-view.clientWidth/2)*(1-ratio);
   panY=panY*ratio+(e.offsetY-view.clientHeight/2)*(1-ratio);
   zoom=next;drawMap()
 };
 view.onpointerdown=e=>{if(e.button===0)view.setPointerCapture(e.pointerId)};
 view.onpointermove=e=>{
   if(!view.hasPointerCapture(e.pointerId))return;
   panX+=e.movementX;panY+=e.movementY;drawMap()
 };
 window.addEventListener('resize',drawMap);
 function toggleMap(){
   if(panel.open){
     panel.close();
     if(restoreLock)canvas.requestPointerLock()?.catch(()=>{});
     return
   }
   keys.clear();lowerAim();fight.block=false;
   restoreLock=document.pointerLockElement===canvas;
   if(restoreLock)document.exitPointerLock();
   zoom=1;panX=panY=0;
   panel.showModal();drawMap()
 }
 document.getElementById('closeMap').onclick=toggleMap;
 return {render,toggleMap,get open(){return panel.open},invalidate(){dirty=true}}
})();
