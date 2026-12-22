// Headless measurement harness for pustkowos.: stubs GL + DOM, loads all game
// scripts in index.html order inside one vm context, drives rAF with an
// absolute clock, and reports per-frame CPU time, draw call counts and batch sizes.
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.resolve(__dirname,'..');
const flags=new Set(process.argv.slice(2));
for(const flag of flags)if(!['--scan','--profile','--verify'].includes(flag)&&!/^--graphics=(low|medium|high)$/.test(flag))throw Error('Unknown option '+flag);
if(flags.has('--scan')&&flags.has('--verify'))throw Error('Choose --scan or --verify');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const srcs=[...html.matchAll(/<script src="([^"]+)"/g)].map(m=>m[1].split('?')[0]);
if(!srcs.length||srcs.at(-1)!=='main.js')throw Error('Check script order in index.html');

let rafCb=null,rafSeq=0;
let counters;
function resetCounters(){
  counters={drawCalls:0,triangles:0,instances:0,bufferBytes:0,subBytes:0}
}
resetCounters();
function countDraw(mode,first,vertices,instances=1){
  if(mode!==glStub.TRIANGLES)throw Error('Unexpected primitive '+mode);
  counters.drawCalls++;
  counters.triangles+=Math.floor(vertices/3)*instances;
  counters.instances+=instances
}
const log=(...a)=>console.log('[measure]',...a);

function ctx2d(canvas){
  const noops={};
  const base={
    canvas,fillStyle:'',strokeStyle:'',lineWidth:1,lineJoin:'',lineCap:'',font:'',
    textAlign:'',textBaseline:'',shadowBlur:0,globalAlpha:1,globalCompositeOperation:'',
    lineDashOffset:0,miterLimit:10,
    createLinearGradient:()=>({addColorStop(){},addStop(){}}),createRadialGradient:()=>({addColorStop(){},addStop(){}}),
    measureText:t=>({width:String(t).length*7.7}),
    getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(Math.max(4,(w|0)*(h|0)*4))}),
  };
  return new Proxy(base,{
    get(t,k){
      if(k in t)return t[k];
      if(typeof k!=='string')return undefined;
      return noops[k]??=(...a)=>{}
    }
  })
}
const glStub=(()=>{
  const noops={};
  const enums={
    ARRAY_BUFFER:0x8892,BLEND:0x0BE2,CLAMP_TO_EDGE:0x812F,COLOR_ATTACHMENT0:0x8CE0,COLOR_ATTACHMENT1:0x8CE1,
    COLOR_BUFFER_BIT:0x4000,COMPARE_REF_TO_TEXTURE:0x884E,COMPILE_STATUS:0x8B81,DEPTH_ATTACHMENT:0x0D00,
    DEPTH_BUFFER_BIT:0x0100,DEPTH_COMPONENT:0x1902,DEPTH_COMPONENT24:0x81A6,DEPTH_TEST:0x0B71,
    DYNAMIC_DRAW:0x8898,FLOAT:0x1406,FRAGMENT_SHADER:0x8B30,FRAMEBUFFER:0x8D40,FRAMEBUFFER_COMPLETE:0x8CD5,
    LINEAR:0x2601,LINEAR_MIPMAP_LINEAR:0x2603,LINK_STATUS:0x8B8C,NEAREST:0x2600,NONE:0,
    ONE_MINUS_SRC_ALPHA:0x0205,RGBA:0x1908,RGBA8:0x8058,SRC_ALPHA:0x0302,STATIC_DRAW:0x8890,
    STREAM_DRAW:0x88E0,TEXTURE0:0x8000,TEXTURE1:0x8001,TEXTURE4:0x8004,TEXTURE_2D:0x0DE1,
    TEXTURE_MAG_FILTER:0x2800,TEXTURE_MIN_FILTER:0x2801,TEXTURE_WRAP_S:0x2802,TEXTURE_WRAP_T:0x2803,
    TRIANGLES:4,UNSIGNED_BYTE:0x1401,UNSIGNED_INT:0x1405,VERTEX_SHADER:0x8B31
  };
  return new Proxy({...enums,
    getShaderParameter:()=>true,
    getProgramParameter:()=>true,
    getShaderInfoLog:()=>'',getProgramInfoLog:()=>'',
    getParameter:()=>4096,
    getError:()=>0,
    getUniformLocation:()=>({}),
    getExtension:()=>null,
    checkFramebufferStatus:()=>0x8CD5,
    createShader:()=>({}),createProgram:()=>({}),createBuffer:()=>({}),
    createVertexArray:()=>({}),createTexture:()=>({}),createFramebuffer:()=>({}),
    createRenderbuffer:()=>({}),
    bufferData:(t,data)=>{counters.bufferBytes+=data?.byteLength||0},
    bufferSubData:(t,off,data,start,length)=>{counters.subBytes+=length?length*data.BYTES_PER_ELEMENT:data.byteLength},
    drawArrays:countDraw,drawArraysInstanced:countDraw,
    drawElements:(mode,count)=>countDraw(mode,0,count),
  },{
    get(t,k){
      if(k in t)return t[k];
      if(typeof k!=='string')return undefined;
      return noops[k]??=(...a)=>{}
    }
  })
})();
const elements=new Map();
function makeEl(id){
  const el={
    id,style:{},dataset:{},children:[],
    classList:{add(){},remove(){},toggle(){},replace(){},contains:()=>false},
    textContent:'',innerHTML:'',value:'',
    width:0,height:0,clientWidth:1920,clientHeight:1080,offsetWidth:1920,offsetHeight:1080,
    open:false,hidden:false,checked:false,disabled:false,title:'',src:'',alt:'',
    onpointerdown:null,onpointermove:null,onpointerup:null,oncontextmenu:null,onwheel:null,
    onkeydown:null,onkeyup:null,oninput:null,onchange:null,onclick:null,
    addEventListener(){},removeEventListener(){},
    appendChild(c){el.children.push(c);return c},
    append(...c){el.children.push(...c)},
    removeChild(c){return c},remove(){},
    setAttribute(){},getAttribute:()=>null,
    querySelectorAll:()=>[],querySelector:()=>null,
    getBoundingClientRect:()=>({left:0,top:0,width:1920,height:1080,right:1920,bottom:1080,x:0,y:0}),
    focus(){},blur(){},click(){},
    show(){el.open=true},close(){el.open=false},showModal(){el.open=true},
    toggle(){el.open=!el.open},
    contains:()=>false,closest:()=>null,scrollIntoView(){},
    requestPointerLock(){},releasePointerLock(){},
    toDataURL:()=>'',
    getContext:type=>type==='webgl2'?glStub:ctx2d(el),
  };
  return el
}
function getEl(id){
  let el=elements.get(id);
  if(!el){el=makeEl(id);elements.set(id,el)}
  return el
}
const store={};
const graphics=process.argv.find(arg=>arg.startsWith('--graphics='))?.split('=')[1];
if(graphics){
  if(!['low','medium','high'].includes(graphics))throw Error('Use --graphics=low|medium|high');
  store['pustkow.options.v1']=JSON.stringify({graphics})
}
const localStorage={
  getItem:k=>Object.prototype.hasOwnProperty.call(store,k)?store[k]:null,
  setItem:(k,v)=>{store[k]=String(v)},
  removeItem:k=>{delete store[k]}
};
const doc={
  hidden:false,pointerLockElement:null,
  body:makeEl('body'),
  getElementById:getEl,
  createElement:t=>makeEl('created-'+t),
  createTextNode:t=>({textContent:t}),
  createRange:()=>({setStart(){},setEnd(){},getBoundingClientRect:()=>({left:0,top:0,width:0,height:0})}),
  addEventListener(){},removeEventListener(){},
  querySelector:()=>null,querySelectorAll:()=>[],
  exitPointerLock(){},execCommand:()=>true,
};
const AudioStub=function(src){
  return {src,volume:0,muted:false,loop:false,preload:'',currentTime:0,duration:0,
    onerror:null,onended:null,onplay:null,
    play:()=>Promise.resolve(),pause(){},load(){},
    addEventListener(){},removeEventListener(){}}
};
const ImageStub=function(){
  return {src:'',width:0,height:0,onload:null,onerror:null,addEventListener(){},removeEventListener(){}}
}
class Path2D{constructor(){}};
const ctx={
  console:{log:log,info:log,warn:log,error:log,debug:log},
  document:doc,localStorage,
  performance:require('perf_hooks').performance,
  requestAnimationFrame:cb=>{rafCb=cb;return ++rafSeq},
  cancelAnimationFrame(){},
  addEventListener(){},removeEventListener(){},dispatchEvent(){return true},
  location:{hash:''},
  matchMedia:()=>({matches:false}),
  innerWidth:1920,innerHeight:1080,devicePixelRatio:1,
  setTimeout,clearTimeout,setInterval,clearInterval,
  structuredClone,atob,btoa,
  Image:ImageStub,Audio:AudioStub,Path2D,
  fetch:()=>Promise.reject(new Error('no fetch in harness')),
  Promise,JSON,Number,Boolean,Array,Object,String,Set,Map,Float32Array,Uint8ClampedArray,Uint8Array,Int32Array,Proxy,Reflect,Symbol,Error,TypeError,RangeError,
  isNaN,isFinite,parseInt,parseFloat,encodeURIComponent,decodeURIComponent,
};
ctx.window=ctx;ctx.globalThis=ctx;
ctx.canvas=getEl('canvas');ctx.statusText=getEl('statusText');
vm.createContext(ctx);

const run=code=>vm.runInContext(code,ctx);
// Same random choices, frame times and input for every independent run.
run('let benchSeed=731; Math.random=()=> (benchSeed=benchSeed*16807%2147483647)/2147483647');
let checked=0;
function configureIndex(index){
  if(flags.has('--scan'))index.hit=index.scan;
  if(flags.has('--verify')){
    const hit=index.hit;
    index.hit=(...args)=>{
      const result=hit(...args);
      if(result!==index.scan(...args))throw Error('Collision mismatch at '+args);
      checked++;
      return result
    }
  }
}
ctx.configureIndex=configureIndex;

// Subtract measured child calls, including draw() nested in playerCamera().
let costs={},childMs=0;
function timed(name,fn){
  return function(...args){
    const previous=childMs,start=performance.now();
    childMs=0;
    try{return fn.apply(this,args)}
    finally{
      const elapsed=performance.now()-start;
      const stat=costs[name]??={self:0,total:0,calls:0};
      stat.self+=elapsed-childMs;
      stat.total+=elapsed;
      stat.calls++;
      childMs=previous+elapsed
    }
  }
}
function profileRenderer(){
  ctx.timed=timed;
  // Wrap init before startGame creates the renderer.
  run('const benchInit=init; init=()=>timed("draw",benchInit())');
}
function profileGame(){
  for(const name of ['playerCamera','valid','buildTraffic','districtLife.tick','traffic.tick',
    'people.tick','cat.tick','ambulance.tick','daylight.frame','minimap.render']){
    run(name+'=timed("'+name+'",'+name+')')
  }
}
function stats(values){
  const sorted=values.slice().sort((a,b)=>a-b),n=values.length;
  const at=p=>sorted[Math.ceil(p*n)-1];
  return {avg:+(values.reduce((a,b)=>a+b,0)/n).toFixed(3),p50:at(.5),p95:at(.95),max:at(1)}
}
function scenario(label,jumps){
  for(let i=0;i<jumps;i++)run('daylight.jump()');
  const start=run('[x,z,daylight.hour]'),frames=[];
  costs={};
  const before=process.memoryUsage().heapUsed;
  const readIterations=flags.has('--profile')?run('()=>benchIterations'):null;
  let previous=readIterations?.();
  for(let i=0;i<300;i++){
    const cb=rafCb;
    if(!cb)throw Error('Missing animation callback');
    rafCb=null;
    resetCounters();
    simT+=1000/60;
    const t=performance.now();
    cb(simT);
    counters.cpuMs=+(performance.now()-t).toFixed(3);
    counters.uploadBytes=counters.bufferBytes+counters.subBytes;
    if(readIterations){
      const iterations=readIterations();
      counters.pathIterations=iterations-previous;
      previous=iterations
    }
    frames.push(counters)
  }
  const heapDelta=process.memoryUsage().heapUsed-before;
  const end=run('[x,z,daylight.hour]');
  if(readIterations){
    const active=frames.filter(f=>f.pathIterations);
    if(active.length)log('CPU ms during A*',active.length,'frames',stats(active.map(f=>f.cpuMs)))
  }
  const displacement=Math.hypot(end[0]-start[0],end[1]-start[1])*run('scale');
  log(label,{frames:frames.length,startHour:start[2],endHour:end[2],displacementM:+displacement.toFixed(2),heapDelta});
  console.table(Object.fromEntries(Object.keys(frames[0]).map(k=>[k,stats(frames.map(f=>f[k]))])));
  if(flags.has('--profile'))console.table(Object.entries(costs).map(([name,s])=>({
    name,selfMs:+(s.self/frames.length).toFixed(3),inclusiveMs:+(s.total/frames.length).toFixed(3),
    callsPerFrame:+(s.calls/frames.length).toFixed(2)
  })).sort((a,b)=>b.selfMs-a.selfMs))
}
let simT;
async function main(){
  log('CPU only, stub GL/Canvas2D, 1920x1080',process.version,[...flags]);
  const t0=performance.now();
  for(const s of srcs){
    let source=fs.readFileSync(path.join(root,s),'utf8');
    // Only the VM copy is instrumented. Include queries during construction.
    if(s==='world/scene.js'&&(flags.has('--scan')||flags.has('--verify'))){
      const marker='let buildingScene=true;';
      if(!source.includes(marker))throw Error('Check scene initialization');
      source=source.replace(marker,marker+' configureIndex(solid); configureIndex(clear);')
    }
    if(s==='actors/districtLife.js'&&flags.has('--profile')){
      const marker='if(n&&n%65===0)yield;';
      if(!source.includes(marker))throw Error('Check path generator');
      source='let benchIterations=0;\n'+source.replace(marker,marker+' benchIterations++;')
    }
    // Benchmark starts on the map, without waiting for input in the intro menu.
    if(s==='main.js')run('opening.setup=()=>{}');
    if(s==='main.js'&&flags.has('--profile'))profileRenderer();
    const t=performance.now();
    vm.runInContext(source,ctx,{filename:s});
    if(s==='main.js')await run('gameReady');
    const ms=performance.now()-t;
    if(s==='main.js'&&flags.has('--profile'))profileGame();
    if(ms>25)log(s,Math.round(ms),'ms')
  }
  log('load+build ms',Math.round(performance.now()-t0),run('({solid:solid.length,clear:clear.length,residents:residents.length,traffic:traffic.length})'));
  simT=run('last');
  run('keys.add("KeyW")');
  scenario('evening (cold)',0);
  scenario('night',2);
  scenario('noon',2);
  if(flags.has('--verify'))log('Matched collision queries',checked)
}
main()
