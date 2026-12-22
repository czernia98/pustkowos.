// Isolated tests for public map loading. No browser or network.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const storage=new Map([['pustkow.map.v1','private draft']]);
const ctx=vm.createContext({
 URL,JSON,AbortController,location:{href:'https://example.test/pustkowos./index.html#edytor'},
 localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
 console:{warn(){}},setTimeout,clearTimeout
});
const source=read('tools/editor.js').split('const mapEditor=')[0];
const load=vm.runInContext(source+'\nloadPublishedMap',ctx);
const validate=doc=>{
 if(doc.version!==1||!doc.edits)throw Error('bad data');
 return doc.edits
};
const published='pustkow.published.v1:/pustkowos./data/map-edits.json';
async function test(){
 const doc=JSON.parse(read('data/map-edits.json'));
 ctx.fetch=async(url,options)=>{
  assert.equal(url.href,'https://example.test/pustkowos./data/map-edits.json');
  assert.equal(options.cache,'no-cache');
  return {ok:true,json:async()=>doc}
 };
 assert.deepEqual((await load(validate)).edits,doc.edits);
 assert.deepEqual(JSON.parse(storage.get(published)),doc);
 for(const fail of [
  async()=>{throw Error('offline')},
  async()=>({ok:false,status:404}),
  async()=>({ok:true,json:async()=>JSON.parse('{')}),
  async()=>({ok:true,json:async()=>({version:2,edits:{}})})
 ]){
  ctx.fetch=fail;
  assert.deepEqual((await load(validate)).edits,doc.edits);
  assert.deepEqual(JSON.parse(storage.get(published)),doc)
 }
 ctx.setTimeout=fn=>setTimeout(fn,1);
 ctx.fetch=(_,options)=>new Promise((resolve,reject)=>options.signal.addEventListener('abort',()=>reject(Error('timeout'))));
 assert.deepEqual((await load(validate)).edits,doc.edits);
 storage.set(published,'broken');
 assert.equal(Object.keys((await load(validate)).edits).length,0);
 ctx.localStorage={getItem(){throw Error('blocked')},setItem(){throw Error('blocked')}};
 assert.equal(Object.keys((await load(validate)).edits).length,0);
 ctx.fetch=async()=>({ok:true,json:async()=>doc});
 assert.deepEqual((await load(validate)).edits,doc.edits);
 assert.equal(storage.get('pustkow.map.v1'),'private draft');
 console.log('OK: revalidation, timeout, invalid data, offline fallback, storage isolation')
}
test().catch(error=>{console.error(error);process.exitCode=1});
