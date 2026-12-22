// WebGL2 NPC. init/pose/draw. Wymaga faceGenerator, programu i światła dzielnicy.
// Bufory wierzchołków są stałe. W klatce zmieniają się tylko macierze kości.
const npcRenderer=(()=>{
 const vertex=`#version 300 es
 layout(location=0) in vec3 pos;
 layout(location=1) in vec3 normal;
 layout(location=2) in vec3 color;
 layout(location=3) in vec3 coords;
 layout(location=4) in vec2 info;
 uniform mat4 bones[15];
 uniform vec3 eye,right,up,forward,shadowDir;
 uniform float aspect,aimZoom;
 out vec3 P,N,C,U,L;
 flat out int kind;
 void main(){
  mat4 m=bones[int(info.x)];
  P=(m*vec4(pos,1.)).xyz;
  N=normalize(mat3(m)*normal);
  U=coords;C=color;kind=int(info.y);
  vec3 sun=normalize(shadowDir),sx=normalize(cross(sun,vec3(0,1,0)));
  L=vec3(dot(P,sx),dot(P,cross(sx,sun)),-dot(P,sun))/215.;
  vec3 v=P-eye;float z=dot(v,forward);
  gl_Position=vec4(1.48*aimZoom*dot(v,right)/aspect,1.48*aimZoom*dot(v,up),1.00016*z-.36,z);
 }`;
 const fragment=`#version 300 es
 precision highp float;
 precision highp int;
 in vec3 P,N,C,U,L;
 flat in int kind;
 uniform highp sampler2DArray faces;
 uniform highp sampler2DShadow depth;
 uniform vec4 look,solar,lamps[12],headlamps[4],beacons[3],fireSource;
 uniform vec3 eye,sunDir;
 uniform bool indoors,worn;
 layout(location=0) out vec4 frag;
 layout(location=1) out vec4 surface;
 void main(){
  vec3 base=C,n=normalize(N);
  float u=U.x,h=U.y,v=U.z;
  if(kind==1&&v>0.){
   base=texture(faces,vec3(clamp(U.xy/80.+.5,.01,.99),look.x)).rgb;
  }else if(kind==2){
   float fringe=look.y==1.?6.*sin(u*.12+1.):look.y==4.?-.24*u:0.;
   float line=look.y==7.?-20.:1.-26.*v-6.*(1.-v*v)+fringe*max(0.,v);
   if(h>line)discard;
   if(h>line-1.1)base=vec3(.14,.125,.165);
  }else if(kind==3){
   if(v<0.||h<5.+22.*v*v)discard;
  }else if(kind==4||kind==5){
   if(look.z==3.&&(abs(h-78.)<3.||abs(h-92.)<3.))base=vec3(.96,.925,.845);
   if(kind==4&&v>0.){
    if(look.z==1.&&abs(abs(u)-8.)<1.3&&h<82.)base=vec3(.96,.925,.845);
    if(look.z==2.&&abs(u)<2.)base=vec3(.14,.125,.165);
   }
  }else if(kind==6&&look.w==0.&&v>.68&&h>310.)base=vec3(.96,.925,.845);
  if(worn&&kind>=4){
   // Weathered fabric in bone coordinates keeps the patches attached as arms move.
   float grain=sin(u*.52+h*.31)*sin(h*.64-v*1.7);
   float stain=sin(u*.17+h*.064+v)*sin(h*.18-v*3.1)+grain*.29;
   base=mix(base,vec3(dot(base,vec3(.3,.57,.13))),.43)*(.80+.12*grain);
   base=mix(base,vec3(.19,.132,.075),.61*smoothstep(.43,.88,stain));
   if(kind==4&&v>0.){
    vec2 seam=abs(vec2(u-16.,h-117.+u*.15));
    if(seam.x<8.&&seam.y<10.){
     base=vec3(.32,.259,.18);
     if((seam.x>6.6||seam.y>8.6)&&sin((u+h)*2.)>0.)base=vec3(.65,.56,.45);
    }
    if(abs(h-145.)<3.+grain)base*=.49;
   }
   if(kind==6&&h>308.)base=mix(base,vec3(.34,.26,.18),.56);
  }
  float dist=length(P-eye),sunDot=dot(n,sunDir);
  float lit=texture(depth,vec3(L.xy*.5+.5,L.z*.5+.4997));
  float tone=.19*smoothstep(-.23,-.16,sunDot)+lit*(.46*smoothstep(.01,.08,sunDot)+.35*smoothstep(.52,.59,sunDot));
  vec3 col=base*(.64+.4*tone+.07*n.y);
  ${districtActorLight}
  if(indoors)col=base*(.84+.12*n.y)+.045;
  vec3 haze=mix(mix(vec3(.085,.126,.214),vec3(.79,.855,.84),day),vec3(.97,.515,.32),amber*.66);
  frag=vec4(mix(col,haze,1.-exp(-.000012*dist*dist)),1.);
  surface=vec4(n*.5+.5,1.);
 }`;
 const kinds={face:1,hair:2,beard:3,torso:4,sleeve:5,shoe:6};
 // 0 głowa, 1 szyja, 2 tułów, 3 biodra, 4 spódnica, po 5 kości na stronę.
 const limb={arm:0,forearm:1,thigh:2,shin:3,foot:4};
 const root={head:0,neck:1,torso:2,hips:3,skirt:4};
 const circles=new Map();
 function circle(count){
  if(!circles.has(count))circles.set(count,Array.from({length:count},(_,i)=>{
   const a=i*2*Math.PI/count;
   return [Math.sin(a),Math.cos(a)]
  }));
  return circles.get(count)
 }
 const normalize=a=>{
  const length=Math.hypot(...a)||1;
  return a.map(x=>x/length)
 };
 function geometry(parts,level,vertices,indices,cursor){
  const first=cursor.index;
  for(const p of parts){
   const side=Math.sign(p.x);
   const bone=root[p.bone]??(5+(side>0?5:0)+limb[p.bone]);
   const count=faceGenerator.resolution(p,level);
   const angles=circle(count);
   const rows=faceGenerator.sections(p,level);
   const c=parseInt(p.c.slice(1),16);
   const start=cursor.vertex/14;
   rows.forEach(([y,w,b,d,offset=0],r)=>{
    const prev=rows[Math.max(0,r-1)],next=rows[Math.min(rows.length-1,r+1)];
    for(let i=0;i<count;i++){
     const [s,v]=angles[i];
     const x=offset+s*w/2,z=(b+d+v*(d-b))/2;
     const nx=s*Math.max(.1,d-b),nz=v*Math.max(.1,w);
     const dx=(next[1]-prev[1])*s/2+(next[4]||0)-(prev[4]||0);
     const dz=((1-v)*(next[2]-prev[2])+(1+v)*(next[3]-prev[3]))/2;
     const ny=-(nx*dx+nz*dz)/(next[0]-prev[0]);
     const length=Math.hypot(nx,ny,nz)||1;
     // Koniec nogawki i but obracają się względem środka własnej kończyny.
     vertices.set([x+(bone<5?p.x:0),y,z,nx/length,ny/length,nz/length,(c>>16)/255,(c>>8&255)/255,(c&255)/255,
      x,y,v,bone,kinds[p.detail]||(['shin','thigh','hips'].includes(p.bone)||p.bone==='forearm'&&rows[0][0]<150?7:0)],cursor.vertex);
     cursor.vertex+=14;
     if(r){
      const k=start+(r-1)*count+i,j=start+(r-1)*count+(i+1)%count;
      indices.set([k,j,k+count,j,j+count,k+count],cursor.index);
      cursor.index+=6
     }
    }
    if(!r||r===rows.length-1){
     const n=start+r*count;
     for(let i=1;i<count-1;i++){
      indices.set([n,n+i,n+i+1],cursor.index);
      cursor.index+=3
     }
    }
   })
  }
  return {offset:first*4,count:cursor.index-first}
 }
 function prepare(population){
  let vertexCount=0,indexCount=0;
  const shapes=population.map(p=>{
   const uniform=!!(p.officer||p.medic||p.job==='service');
   const parts=faceGenerator.model(p.appearance,true).filter(part=>!uniform||part.bone==='head');
   for(const part of parts)for(const level of [0,1,2]){
    const n=faceGenerator.resolution(part,level),rows=faceGenerator.sections(part,level).length;
    vertexCount+=n*rows;
    indexCount+=6*(n*rows-2)
   }
   return {parts,uniform}
  });
  const vertices=new Float32Array(vertexCount*14),indices=new Uint32Array(indexCount);
  const cursor={vertex:0,index:0};
  models=shapes.map(({parts,uniform})=>{
   const levels=[0,1,2].map(level=>geometry(parts,level,vertices,indices,cursor));
   return {levels,uniform,bones:new Float32Array(15*16)}
  });
  return {vertices,indices,models}
 }
 let shader,vao,loc,queue=[],models=[];
 function init(){
  shader=program(fragment,vertex);
  gl.useProgram(shader);
  loc=Object.fromEntries(['bones[0]','look','worn','indoors','eye','right','up','forward','aspect','aimZoom','faces'].map(k=>[k,gl.getUniformLocation(shader,k)]));
  gl.uniform1i(loc.faces,4);
  gl.uniform1i(gl.getUniformLocation(shader,'depth'),0);
  // TEXTURE_2D_ARRAY ma niezależne wiązanie od mapy ulic TEXTURE_2D.
  const target=gl.TEXTURE_2D_ARRAY;
  gl.activeTexture(gl.TEXTURE4);gl.bindTexture(target,gl.createTexture());
  gl.texStorage3D(target,8,gl.RGBA8,128,128,residents.length+1);
  gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(target,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(target,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  const tile=document.createElement('canvas');tile.width=tile.height=128;
  const g=tile.getContext('2d');
  // Jedyny dynamiczny kierowca garażu dostaje zawczasu ostatnie wolne miejsce.
  const spare={id:residents.length,job:'driver'};
  npcPopulation.assign(spare);
  const population=[...residents,spare],{vertices,indices}=prepare(population);
  for(const p of population){
   const f=p.appearance;
   g.save();g.fillStyle=faceGenerator.options.skin[f.skin+1];g.fillRect(0,0,128,128);
   g.translate(64,64);g.scale(1.6,1.6);faceGenerator.features(g,f);
   if(p.bench){
    g.fillStyle='#622e2c57';
    for(const j of [-1,1]){
     g.beginPath();g.ellipse(j*13,4,8,2.7,j*.13,0,Math.PI*2);g.fill()
    }
    g.fillStyle='#a32b2688';g.beginPath();g.ellipse(0,8,5.5,4,0,0,Math.PI*2);g.fill();
    g.fillStyle='#3b302a77';
    for(let i=0;i<92;i++){
     const a=i*2.4,r=14+(i%7)*1.6;
     g.fillRect(Math.cos(a)*r,11+Math.abs(Math.sin(a))*r*.7,1,1)
    }
   }
   g.restore();
   gl.texSubImage3D(target,0,0,0,p.id,128,128,1,gl.RGBA,gl.UNSIGNED_BYTE,tile);
  }
  gl.generateMipmap(target);
  gl.activeTexture(gl.TEXTURE0);
  vao=gl.createVertexArray();gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
  for(let i=0;i<5;i++){
   gl.enableVertexAttribArray(i);
   gl.vertexAttribPointer(i,i===4?2:3,gl.FLOAT,false,56,i*12)
  }
  gl.bindVertexArray(null)
 }
 function pose(p,eye,point,hip,lean,head,top){
  const model=models[p.id],bones=model.bones;
  const origin=point([0,0,0]),floor=worldH(origin[0],origin[2]);
  const distance=Math.hypot(eye[0]-origin[0],eye[1]-origin[1]-floor-1.5,eye[2]-origin[2]);
  model.range=model.levels[distance<12?0:distance<35?1:2];
  model.p=p;queue.push(model);
  // Macierz mapuje oś Y przekrojów na odcinek ruchomego szkieletu.
  function bone(id,a,b,y0,y1,width,depth=width){
   const axis=b.map((v,i)=>v-a[i]);
   const [f,h,r]=normalize(axis);
   const right=Math.hypot(f,h)<.01?[0,1,0]:normalize([0,0,1].map((v,i)=>v-r*[f,h,r][i]));
   const front=[right[1]*r-right[2]*h,right[2]*f-right[0]*r,right[0]*h-right[1]*f];
   const start=point(a);
   for(const [j,vector,k] of [[0,right,width],[1,axis,1/(y1-y0)],[2,front,depth]]){
    const end=point(a.map((v,i)=>v+vector[i]));
    for(let i=0;i<3;i++)bones[id*16+j*4+i]=(end[i]-start[i])*k
   }
   for(let i=0;i<3;i++)bones[id*16+12+i]=start[i]+(i===1?floor:0)-y0*bones[id*16+4+i];
   bones[id*16+15]=1
  }
  bone(0,[head,top,0],[head,top-.35,0],0,100,.0035,.00365);
  if(model.uniform)return null;
  bone(1,[head,top-.075,0],[lean,hip+.456,0],20,52,.0046);
  bone(2,[lean,hip+.485,0],[0,hip-.025,0],48,150,.00455,.0051);
  bone(3,[0,hip+.02,0],[0,hip-.185,0],144,190,.00465,.0043);
  const knees=[];
  return (j,shoulder,elbow,hand,knee,ankle)=>{
   const i=j<0?5:10;
   bone(i,shoulder,elbow,57,101,.0051,.0042);
   bone(i+1,elbow,hand,101,175,.00465,.0039);
   bone(i+2,[0,hip-.104,j*.093],knee,169,234,.0049,.00435);
   bone(i+3,knee,ankle,234,303,.0046);
   bone(i+4,ankle,[ankle[0],ankle[1]-.1,ankle[2]],303,329,.0042,.0049);
   knees.push(knee);
   if(j===1&&p.appearance.bottom===2){
    const end=knee.map((v,k)=>(v+knees[0][k])*.5);
    bone(4,[0,hip,0],end,149,239,.0051,.0049)
   }
  }
 }
 function draw(eye,c,s,a,b){
  if(!queue.length)return;
  gl.useProgram(shader);gl.bindVertexArray(vao);daylight.bind(shader,false);
  gl.uniform3fv(loc.eye,eye);gl.uniform3fv(loc.right,[c,0,s]);
  gl.uniform3fv(loc.forward,[s*a,b,-c*a]);gl.uniform3fv(loc.up,[-s*b,a,c*b]);
  gl.uniform1f(loc.aimZoom,throwing.zoom);gl.uniform1f(loc.aspect,canvas.width/canvas.height);
  for(const {p,bones,range} of queue){
   // Środek tułowia i zapas na wyciągnięte ręce, upadek i nosze.
   const x=bones[12]-eye[0],y=bones[13]-eye[1]-.65,z=bones[14]-eye[2];
   const forward=x*s*a+y*b-z*c*a;
   const halfHeight=Math.max(0,forward)/(1.48*throwing.zoom);
   if(forward< -3||Math.abs(x*c+z*s)>halfHeight*canvas.width/canvas.height+5||
      Math.abs(-x*s*b+y*a+z*c*b)>halfHeight+5)continue;
   const f=p.appearance;
   gl.uniformMatrix4fv(loc['bones[0]'],false,bones);
   gl.uniform4f(loc.look,p.id,f.style,f.top,f.shoes);
   gl.uniform1i(loc.worn,p.bench?1:0);
   gl.uniform1i(loc.indoors,shopFloor(p.x,p.z)>0||p.job==='cashier'||p.job==='fishingSeller'?1:0);
   gl.drawElements(gl.TRIANGLES,range.count,gl.UNSIGNED_INT,range.offset)
  }
  gl.bindVertexArray(null);queue.length=0
 }
 return {init,pose,draw,prepare}
})();
