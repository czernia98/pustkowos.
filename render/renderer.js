const netBatch=[];
const gl=canvas.getContext('webgl2',{antialias:true}), batches=[[],[],[]], rad=Math.PI/180;
function box(x,y,z,w,h,d,c,a=0,t=0,s=0){
 let n=parseInt(c,16);y+=fixedLevel??elevation(x,z);
 (t===60||t===63?netBatch:batches[s]).push((x-470)*scale,y,(z-310)*scale,w,h,d,(n>>16)/255,(n>>8&255)/255,(n&255)/255,a*rad,t)
}
function program(f,vertexSource=vs){
 let p=gl.createProgram();
 for(let [type,src] of [[gl.VERTEX_SHADER,vertexSource],[gl.FRAGMENT_SHADER,f]]){
 let sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));gl.attachShader(p,sh)}
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p
}
function sectorBuffers(vertexBuffer){
 const vao=gl.createVertexArray(),buffer=gl.createBuffer();
 gl.bindVertexArray(vao);
 gl.bindBuffer(gl.ARRAY_BUFFER,vertexBuffer);
 for(let i=0;i<6;i++){
   gl.enableVertexAttribArray(i);
   if(i<2)gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,i*12);
   else gl.vertexAttribDivisor(i,1)
 }
 return {vao,buffer}
}
// Same projection as the vertex shader, expanded by each sector's bounding sphere.
function sectorView(eye,c,s,a,b){
 const ky=1/(1.48*throwing.zoom),kx=ky*canvas.width/canvas.height;
 const rx=Math.hypot(1,kx),ry=Math.hypot(1,ky);
 return cell=>{
   const x=cell.x-eye[0],y=-eye[1],z=cell.z-eye[2],r=cell.r;
   const f=x*s-z*c,depth=f*a+y*b;
   if(depth < -r)return false;
   const right=x*c+z*s,up=y*a-f*b,w=depth*kx+r*rx,h=depth*ky+r*ry;
   return right>=-w&&right<=w&&up>=-h&&up<=h
 }
}
// Full detail pass. Keep spatially adjacent sectors adjacent in GPU memory
// so the camera can skip whole ranges without streaming instances each frame.
function createSectorMesh(index,vertices,vertexCount){
 const {vao,buffer}=sectorBuffers(vertices);
 let cells,gates,gateSize;
 function rebuild(){
   const data=batches[index],grid=new Map(),packed=new Float32Array(data.length);
   // Moving doors stay outside the grid. Preserve each garage's contiguous span.
   gates=new Map();
   for(const g of garages){
     const parts=g.parts.filter(part=>part.batch===index);
     if(!parts.length)continue;
     // Static trim can be interleaved with door parts in syncGarageDoors.
     for(let i=parts[0].offset;i<=parts[parts.length-1].offset;i+=11)gates.set(i,0)
   }
   let end=0;
   function append(i){for(let j=0;j<11;j++)packed[end++]=data[i+j]}
   for(let i=0;i<data.length;i+=11){
     if(gates.has(i)){gates.set(i,end);append(i);continue}
     const x=Math.floor(data[i]/32)*32+16,z=Math.floor(data[i+2]/32)*32+16;
     const key=x+','+z;
     if(!grid.has(key))grid.set(key,{x,z,r:0,parts:[]});
     const cell=grid.get(key);
     // Include material-specific shears, foliage displacement and grass tips.
     const extent=Math.hypot(data[i+3],data[i+4],data[i+5]);
     const radius=index===2 ? 1.1*extent : data[i+10]===0 ? .5*extent : extent+.5;
     cell.r=Math.max(cell.r,Math.hypot(data[i]-x,data[i+1],data[i+2]-z)+radius);
     cell.parts.push(i)
   }
   gateSize=end;
   cells=Array.from(grid.values()).sort((a,b)=>a.z-b.z||a.x-b.x);
   for(const cell of cells){
     cell.start=end;
     for(const i of cell.parts)append(i);
     cell.end=end;cell.parts=null
   }
   gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
   gl.bufferData(gl.ARRAY_BUFFER,packed,gl.STATIC_DRAW)
 }
 function range(start,end){
   if(start===end)return;
   for(let i=2;i<6;i++)gl.vertexAttribPointer(i,i===5?2:3,gl.FLOAT,false,44,start*4+(i-2)*12);
   gl.drawArraysInstanced(gl.TRIANGLES,0,vertexCount,(end-start)/11)
 }
 return {
   invalidate(){cells=null},
   gate(start,data){
     if(!cells)return;
     gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
     gl.bufferSubData(gl.ARRAY_BUFFER,gates.get(start)*4,data)
   },
   draw(inView){
     if(!cells)rebuild();
     gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
     let start=0,end=gateSize;
     for(const cell of cells){
       if(!inView(cell))continue;
       // Drawing a small gap is cheaper than starting another draw call.
       if((cell.start-end)*vertexCount>11*3600){range(start,end);start=cell.start}
       end=cell.end
     }
     range(start,end)
   }
 }
}
// Keep the original instance offsets intact for editing and gates.
function createBuildingLOD(vertexBuffer){
 const {vao,buffer}=sectorBuffers(vertexBuffer);
 let cells,baseSize,shadowSize,visibleSize,visible,offsets,lastLimits;
 function rebuild(){
   const data=new Float32Array(batches[0]),grid=new Map(),base=[],shadow=[];
   offsets=new Int32Array(data.length/11);
   let cursor=0;
   function copy(target,i){
     for(let j=i;j<i+11;j++)target.push(data[j])
   }
   function keepUntil(end){
     for(;cursor<end;cursor+=11){
       offsets[cursor/11]=base.length;
       copy(base,cursor)
     }
   }
   for(const [start,end,type] of [...buildingSpans,...mapEditor.facades]){
     keepUntil(start);
     cursor=end;
     if(start===end)continue;
     for(let i=start;i<end;i+=11){
       // A window and its trim always change level together.
       const anchor=type==='structure'?i:start;
       const x=Math.floor(data[anchor]/24)*24+12,z=Math.floor(data[anchor+2]/24)*24+12;
       const key=x+','+z;
       if(!grid.has(key))grid.set(key,{x,z,r:0,levels:[[],[],[],[]],level:-1});
       const cell=grid.get(key),[full,simple,far,shell]=cell.levels;
       const w=data[i+3],h=data[i+4],d=data[i+5],material=data[i+10];
       cell.r=Math.max(cell.r,Math.hypot(data[i]-x,data[i+1],data[i+2]-z)+Math.hypot(w,h,d)/2);
       copy(full,i);
       if(type==='window'){
         if(material===91){copy(simple,i);copy(far,i)}
       }else{
         // Keep walls, slabs and balcony fronts, omit narrow bars and fittings.
         const broad=(w>=.5)+(h>=.5)+(d>=.5)>=2;
         if(material===6||broad||material===93)copy(simple,i);
         if(material===6||broad&&Math.max(w,h,d)>=2||material===4)copy(far,i);
         if(type==='structure'&&(material===6||broad&&Math.max(w,h,d)>=3))copy(shell,i);
         if(type==='structure'&&(material===6||broad&&Math.max(w,h,d)>=1.5))copy(shadow,i)
       }
     }
   }
   keepUntil(data.length);
   cells=Array.from(grid.values());
   for(const cell of cells)cell.levels=cell.levels.map(list=>new Float32Array(list));
   baseSize=base.length;shadowSize=shadow.length;
   visible=new Float32Array(data.length-baseSize);
   gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
   gl.bufferData(gl.ARRAY_BUFFER,(data.length+shadowSize)*4,gl.DYNAMIC_DRAW);
   gl.bufferSubData(gl.ARRAY_BUFFER,0,new Float32Array(base));
   gl.bufferSubData(gl.ARRAY_BUFFER,baseSize*4,new Float32Array(shadow))
 }
 function update(eye,inView,limits){
   let changed=false;
   for(const cell of cells){
     let level=4;
     if(inView(cell)){
       const distance=Math.hypot(cell.x-eye[0],eye[1],cell.z-eye[2])-cell.r;
       level=0;
       while(level<limits.length){
         const margin=lastLimits===limits&&cell.level===level?5+3*level:0;
         if(distance<limits[level]+margin)break;
         level++
       }
     }
     if(level!==cell.level){cell.level=level;changed=true}
   }
   lastLimits=limits;
   if(!changed)return;
   visibleSize=0;
   for(const cell of cells)if(cell.level<4){
     const parts=cell.levels[cell.level];
     visible.set(parts,visibleSize);visibleSize+=parts.length
   }
   if(visibleSize)gl.bufferSubData(gl.ARRAY_BUFFER,(baseSize+shadowSize)*4,visible,0,visibleSize)
 }
 function drawRange(start,size){
   if(!size)return;
   for(let i=2;i<6;i++)gl.vertexAttribPointer(i,i===5?2:3,gl.FLOAT,false,44,start*4+(i-2)*12);
   gl.drawArraysInstanced(gl.TRIANGLES,0,36,size/11)
 }
 return {
   invalidate(){cells=null},
   gate(start,data){
     if(!cells)return;
     gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
     gl.bufferSubData(gl.ARRAY_BUFFER,offsets[start/11]*4,data)
   },
   draw(view){
     if(!cells)rebuild();
     gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
     if(!view){drawRange(0,baseSize+shadowSize);return}
     update(...view);
     drawRange(0,baseSize);drawRange(baseSize+shadowSize,visibleSize)
   }
 }
}
// Keep the original eye for daylight preview and the world position for F2.
function sceneCamera(eye,y,p){
 const view={eye:[...eye],x:eye[0]/scale+470,z:eye[2]/scale+310,y,p};
 view.height=eye[1]+elevation(view.x,view.z);
 if(!mapEditor.active&&!fly)view.height+=churchGround(x,z)-elevation(x,z);
 return view
}
function init(){
 npcRenderer.init();
 const renderActors=createActorMesh();
 const renderHero=makeHero();
 const renderCars=estateCars.init();
 const renderDrone=createDroneMesh();
 const main=program(fs),light=program('#version 300 es\nprecision highp float;flat in float T;void main(){if(T==60.||T==63.)discard;}');
 batches.push([0,0,0,1,1,1,.4,.5,.3,0,1],[0,0,0,1,1,1,.34,.36,.39,0,0]);
 batches.push([-39.45,1.80,427.28,56,.012,25,0,.7,.92,-28*rad,58]);
 batches.push(netBatch);
 // Static triangle groups share the normal lighting and depth passes.
 const custom=[...churchSurfaces.entries()];
 batches.splice(7,0,...custom.map(([hex])=>[0,0,0,1,1,1,...hex.match(/../g).map(v=>parseInt(v,16)/255),0,0]));
 let refreshing=false,lod,boxVertices,lodActive=false;
 const buildingBuffers=[],sectors=[];
 let meshes=batches.map((instances,index)=>{
 const k=index>=7?0:index%3,dynamic=index===3||index===4;
 let instanceBuffer;
 let vertices=[],vao=gl.createVertexArray();gl.bindVertexArray(vao);
 function vertex(n,p=n){vertices.push(...p.map(x=>x*.5),...n)}
 if(custom[index-7])vertices=custom[index-7][1];else if(index===5||index===6)vertices=index===5?landVertices:roofVertices;else if(k===2){
   for(let i=0;i<9;i++){
     let a=i*2.4,c=Math.cos(a),s=Math.sin(a),l=.35+.055*i;
     for(let [r,t,y] of [[.18,-.088,0],[.18,.088,0],[l,0,1.05+.85*Math.sin(i+1)**2]])
       vertex([c*.6,.8,s*.6],[r*c-t*s,y,r*s+t*c])
   }
 }else for(let i=0;i<6;i++)for(let j=0;j<(k?10:1);j++)for(let [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
 if(k){let a=(i+u)*Math.PI/6,b=(j+v)*Math.PI/5;vertex([Math.sin(a)*Math.cos(b),Math.cos(a),Math.sin(a)*Math.sin(b)])}
 else{let n=[0,0,0],l=i%3;n[l]=i<3?1:-1;let p=n.slice();p[(l+1)%3]=2*u-1;p[(l+2)%3]=2*v-1;vertex(n,p)}}
 function buffer(data){instanceBuffer=gl.createBuffer();if(index===0&&data===vertices)boxVertices=instanceBuffer;gl.bindBuffer(gl.ARRAY_BUFFER,instanceBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW)}
 buffer(vertices);
 const vertexBuffer=instanceBuffer;
 for(let i=0;i<6;i++){if(i==2)buffer(instances);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i==5?2:3,gl.FLOAT,false,i<2?24:44,(i<2?i:i-2)*12);gl.vertexAttribDivisor(i,i<2?0:1)}
 if(index<3)sectors[index]=createSectorMesh(index,vertexBuffer,vertices.length/6);
 if(index<2)buildingBuffers[index]=instanceBuffer;
 return ()=>{
   if(!instances.length)return;
   gl.bindVertexArray(vao);
   if(dynamic||refreshing&&index<2){
     gl.bindBuffer(gl.ARRAY_BUFFER,instanceBuffer);
     gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(instances),gl.STREAM_DRAW)
   }
   gl.drawArraysInstanced(gl.TRIANGLES,0,vertices.length/6,instances.length/11)}
 });
 // One instance contains 11 floats. Update only the spans occupied by a moving gate.
 function syncGarageDoors(){
   for(const g of garages){
     if(g.open===(g.renderedOpen??0))continue;
     const swing=garageSwing(g),a=g.dir-Math.PI;
     const spans=[];
     for(const {batch,offset,u,v} of g.parts){
       const side=u<0?-1:1,hinge=side*(g.width/2-.08),angle=a-side*swing;
       const c=Math.cos(angle),s=Math.sin(angle),data=batches[batch];
       data[offset]=(g.x-470)*scale+hinge*Math.cos(a)+(u-hinge)*c-v*s;
       data[offset+2]=(g.z-310)*scale+hinge*Math.sin(a)+(u-hinge)*s+v*c;
       data[offset+9]=angle;
       spans[batch]??={start:offset};
       spans[batch].end=offset+11
     }
     spans.forEach(({start,end},batch)=>{
       gl.bindBuffer(gl.ARRAY_BUFFER,buildingBuffers[batch]);
       const data=new Float32Array(batches[batch].slice(start,end));
       gl.bufferSubData(gl.ARRAY_BUFFER,start*4,data);
       if(batch===0)lod?.gate(start,data);
       sectors[batch]?.gate(start,data)
     });
     g.renderedOpen=g.open
   }
 }
 const netDraw=meshes.pop();
 const waterDraw=meshes.pop();
 gl.enable(gl.DEPTH_TEST);
 const tex=gl.createTexture(),D=gl.TEXTURE_2D;
 let shadowSize;
 function resizeShadows(){
   shadowSize=graphicsProfiles[preferences.graphics].shadow;
   gl.activeTexture(gl.TEXTURE0);gl.bindTexture(D,tex);
   gl.texImage2D(D,0,gl.DEPTH_COMPONENT24,shadowSize,shadowSize,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null)
 }
 resizeShadows();
 for(let [key,val] of [['MIN_FILTER',gl.LINEAR],['MAG_FILTER',gl.LINEAR],['COMPARE_MODE',gl.COMPARE_REF_TO_TEXTURE],['WRAP_S',gl.CLAMP_TO_EDGE],['WRAP_T',gl.CLAMP_TO_EDGE]])gl.texParameteri(D,gl['TEXTURE_'+key],val);
 const shadowBuffer=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,shadowBuffer);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,D,tex,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 const outline=program(ink,quad),target=gl.createFramebuffer();
 const layers=['paint','normals','zmap'].map((name,i)=>{
   gl.useProgram(outline);gl.uniform1i(gl.getUniformLocation(outline,name),i+1);
   gl.activeTexture(gl.TEXTURE1+i);
   let layer=gl.createTexture();gl.bindTexture(D,layer);
   gl.texParameteri(D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
   gl.texParameteri(D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
   gl.texParameteri(D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
   gl.texParameteri(D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   return layer
 });
 gl.useProgram(main);
 for(let [unit,name,source] of [[4,'streets',ground],[5,'lettering',signs],[6,'graffiti',backPrint()],[7,'policeSheet',patrolDecals()],[8,'civicSheet',civicSigns()],[9,'nemoSheet',nemoLabels()],[10,'orlikAtlas',courtAtlas()],[11,'entranceAtlas',entranceSigns()],[12,'marketAtlas',marketArtwork()],[13,'chapelSheet',chapelPoster()],[14,'rescueSheet',rescueAtlas()],[15,'fishingSheet',fishingMural()]]){
   gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(D,gl.createTexture());
   gl.texImage2D(D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
   gl.texParameteri(D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
   gl.texParameteri(D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   gl.texParameteri(D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
   gl.generateMipmap(D);gl.uniform1i(gl.getUniformLocation(main,name),unit)
 }
 let lastSun=[-.5,1,.4];
 daylight.shadows=dir=>{
   lastSun=dir;
   gl.bindFramebuffer(gl.FRAMEBUFFER,shadowBuffer);gl.viewport(0,0,shadowSize,shadowSize);
   gl.useProgram(light);gl.enable(gl.DEPTH_TEST);
   gl.uniform1i(gl.getUniformLocation(light,'shadow'),1);
   gl.uniform3fv(gl.getUniformLocation(light,'shadowDir'),dir);
   gl.clear(gl.DEPTH_BUFFER_BIT);
   meshes.forEach((draw,i)=>{
     if(i===0&&lodActive&&!refreshing)lod.draw();
     else if(i!==3&&i!==4)draw()
   });
   renderCars(light);
   gl.bindFramebuffer(gl.FRAMEBUFFER,null)
 };
 daylight.collect();
 mapEditor.refresh=groundChanged=>{
   lod?.invalidate();
   for(const sector of sectors)sector.invalidate();
   lodActive=false;
   minimap.invalidate();
   if(groundChanged){
     gl.activeTexture(gl.TEXTURE4);
     gl.texImage2D(D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,ground);
     gl.generateMipmap(D)
   }
   daylight.collect();refreshing=true;daylight.shadows(lastSun);refreshing=false
 };
 let width=0,height=0;
 gl.clearColor(0,0,0,0);
 daylight.preview=()=>{const v=draw.view;if(v)draw([...v.eye],v.y,v.p)};
 return (eye,y,p,room=false)=>{
 if(!room){
 draw.view=sceneCamera(eye,y,p);
 projectHit(eye,y,p);
 eye[1]=draw.view.height;
 }
 syncGarageDoors();
 const profile=graphicsProfiles[preferences.graphics];
 const resized=shadowSize!==profile.shadow;
 if(resized)resizeShadows();
 const useLOD=!!profile.lod&&!mapEditor.active;
 const changed=lodActive!==useLOD;
 lodActive=useLOD;
 if(lodActive&&!lod)lod=createBuildingLOD(boxVertices);
 daylight.frame(eye,resized||changed);
 gl.bindFramebuffer(gl.FRAMEBUFFER,target);
 if(canvas.width!==width||canvas.height!==height){
   width=canvas.width;height=canvas.height;
   layers.forEach((layer,i)=>{
     gl.activeTexture(gl.TEXTURE1+i);gl.bindTexture(D,layer);
     gl.texImage2D(D,0,i===2?gl.DEPTH_COMPONENT24:gl.RGBA8,width,height,0,i===2?gl.DEPTH_COMPONENT:gl.RGBA,i===2?gl.UNSIGNED_INT:gl.UNSIGNED_BYTE,null);
     gl.framebufferTexture2D(gl.FRAMEBUFFER,i===2?gl.DEPTH_ATTACHMENT:gl.COLOR_ATTACHMENT0+i,D,layer,0)
   });
   gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);
   if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Nie udało się utworzyć bufora konturów')
 }
 gl.useProgram(main);gl.enable(gl.DEPTH_TEST);daylight.bind(main,false);
 let c=Math.cos(y),s=Math.sin(y),a=Math.cos(p),b=Math.sin(p);
 for(let [key,val] of Object.entries({eye,right:[c,0,s],forward:[s*a,b,-c*a],up:[-s*b,a,c*b]}))gl.uniform3fv(gl.getUniformLocation(main,key),val);
 gl.uniform1f(gl.getUniformLocation(main,'aimZoom'),throwing.zoom);
 gl.viewport(0,0,canvas.width,canvas.height);gl.uniform1f(gl.getUniformLocation(main,'aspect'),canvas.width/canvas.height);
 gl.uniform1i(gl.getUniformLocation(main,"bedroom"),room);
 if(!room)buildTraffic(eye);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 if(!room){
   const inView=sectorView(eye,c,s,a,b);
   meshes.forEach((draw,i)=>{
     if(i===0&&lodActive)lod.draw([eye,inView,profile.lod]);
     else if(i<3&&!mapEditor.active)sectors[i].draw(inView);
     else draw()
   });
   renderCars(main,eye)
 }
 gl.uniform1i(gl.getUniformLocation(main,'bicycle'),1);
 if(!room&&!mapEditor.active){renderActors(eye);renderDrone(eye)}
 gl.uniform1i(gl.getUniformLocation(main,'bicycle'),0);
 if(!room&&!mapEditor.active){
   npcRenderer.draw(eye,c,s,a,b);
   gl.useProgram(main)
 }
 gl.uniform1i(gl.getUniformLocation(main,'playerMesh'),1);
 if(!mapEditor.active)renderHero();
 gl.uniform1i(gl.getUniformLocation(main,'playerMesh'),0);
 gl.uniform1f(gl.getUniformLocation(main,'waterTime'),townTime);
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 if(!room){waterDraw();gl.depthMask(false);netDraw();gl.depthMask(true)}gl.disable(gl.BLEND);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.disable(gl.DEPTH_TEST);
 gl.useProgram(outline);daylight.bind(outline,true);
 gl.uniform1i(gl.getUniformLocation(outline,'outlineQuality'),profile.outline);
 gl.uniform3fv(gl.getUniformLocation(outline,'viewRight'),[c,0,s]);
 gl.uniform3fv(gl.getUniformLocation(outline,'viewUp'),[-s*b,a,c*b]);
 gl.uniform3fv(gl.getUniformLocation(outline,'viewForward'),[s*a,b,-c*a]);
 gl.uniform1f(gl.getUniformLocation(outline,'lens'),.74*throwing.zoom);
 gl.uniform1f(gl.getUniformLocation(outline,'skyTime'),townTime);
 if(mapEditor.active||opening.active)sporeLight.fill(0);else projectMushrooms(eye,y,p);
 gl.uniform4fv(gl.getUniformLocation(outline,'spores[0]'),sporeLight);
 if(mapEditor.active||opening.active)batonLight.fill(0);else projectBatons(eye,y,p);
 gl.uniform4fv(gl.getUniformLocation(outline,'sporesB[0]'),batonLight);
 gl.uniform1f(gl.getUniformLocation(outline,'visionAge'),mapEditor.active?31:townTime-visionStart);
 gl.bindVertexArray(null);gl.drawArrays(gl.TRIANGLES,0,3);
 if(!opening.active)minimap.render(y)
 }
}
