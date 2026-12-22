// Isolated collision regression test. No DOM, WebGL or game loop.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const scale=Number(read('world/map.js').match(/const scale=([\d.]+)/)[1]);
const scene=read('world/scene.js').split('// Rasterize horizontal surfaces')[0];
const {area,solid,clear,finish}=Function('scale','rad',scene+
  '\nreturn {area,solid,clear,finish(){buildingScene=false}}')(scale,Math.PI/180);
const district=Function(read('data/geodata.js')+'\nreturn district')();
// Exercise the two startup paths that failed with mixed script versions.
const garages=[];
Function('area','solid','scale','rad','garages',`
  const fixedLevel=0,frame=()=>()=>{};
  ${read('world/landmarks/garages304.js')}
  garageShell(0,0,0,3,5,2.4,'ffffff')
`)(area,solid,scale,Math.PI/180,garages);
assert(solid.hit(0,-1,.85,1.5));
garages[0].open=1;
assert(!solid.hit(0,-1,.85,1.5));
assert(solid.hit(3,-1,.85,1.5));
// Use the player's actual collision rules for flight, without the chase camera.
const flight=read('actors/drone.js');
const moveDrone=Function('solid','scale',`
  const inside=(x,z)=>x<50,trafficSolid=(x,z)=>x>=40;
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  ${read('main.js').match(/function valid\(.*$/m)[0]}
  ${flight.slice(flight.indexOf('function moveDrone('),flight.indexOf('function droneRide('))}
  return moveDrone
`)(solid,scale);
area(20,20,10,.1,0,6);
const quad={x:20,z:21.1,dir:0,v:9,strafe:2,alt:6,vUp:0};
moveDrone(quad,.05);
assert.equal(quad.z,21.1);
assert.equal(quad.v,0);
assert(quad.x>20);
assert.equal(quad.strafe,2);
Object.assign(quad,{v:9,alt:6.3,vUp:-3});
moveDrone(quad,.05);
assert(quad.z<21);
assert.equal(quad.alt,6.3);
assert.equal(quad.vUp,0);
Object.assign(quad,{x:39.9,alt:1.9,v:0});
moveDrone(quad,.05);
assert.equal(quad.x,39.9);
Object.assign(quad,{alt:3,strafe:2});
moveDrone(quad,.05);
assert(quad.x>40);
quad.x=49.9;
moveDrone(quad,.05);
assert.equal(quad.x,49.9);
const people=read('actors/people.js');
const walkers=Function('solid','scale',`
  ${read('render/faceGenerator.js')}
  ${read('data/npcProfiles.js')}
  ${read('actors/npcPopulation.js')}
  const residents=[],paths=[[1,100,100,200,100]],roads=[],parkedCars=[];
  const inside=()=>true,localMap=()=>[150,100],trafficSolid=()=>false;
  ${people.slice(people.indexOf('function resident('),people.indexOf('const cashier='))}
  populateStreets();
  return residents.length
`)(solid,scale);
assert.equal(walkers,10);
area(0,0,2,2,0);
assert(clear.hit(0,0));
assert(!solid.hit(0,0));
area(-10,-10,2,2,45,2);
assert(solid.hit(-10,-10,0,2.24));
assert(!solid.hit(-10,-10,0,2.25));
assert(solid.hit(-10,-3,4,1));
assert(solid.hit(-10,30,30,1));
const walls=[];
for(const {p,H} of district.structures){
  for(let i=0;i<p.length;i++){
    const [a,b]=p[i],[u,v]=p[(i+1)%p.length];
    const x=440+(a+u)/2/scale,z=222+(b+v)/2/scale;
    walls.push([x,z]);
    area(x,z,Math.hypot(u-a,v-b)/scale,1,Math.atan2(v-b,u-a)*180/Math.PI,H)
  }
}
finish();
const count=clear.length;
area(123,456,3,5,30);
assert.equal(clear.length,count);
let seed=731;
const random=()=> (seed=seed*16807%2147483647)/2147483647;
const queries=Array.from({length:20000},(_,i)=>{
  const [x,z]=walls[i%walls.length],r=[0,.13,.78,1,1.7,3,4,5][i%8];
  return [i%3?x+20*random()-10:Math.floor(x*scale/6)*6/scale,z+20*random()-10,r,random()*6]
});
for(const index of [solid,clear]){
  const expected=queries.map(q=>index.scan(...q));
  for(const method of ['scan','hit']){
    const start=performance.now();
    for(let i=0;i<queries.length;i++)assert.equal(index[method](...queries[i]),expected[i]);
    console.log(index===solid?'solid':'clear',method,queries.length,'queries',Math.round(performance.now()-start),'ms')
  }
}
