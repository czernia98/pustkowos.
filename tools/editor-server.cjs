// Local launcher. Only the map overrides file is writable through this endpoint.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {createHash}=require('node:crypto'),{spawn}=require('node:child_process');
const port=Number(process.env.PS_EDITOR_PORT||8090),host='127.0.0.1:'+port,origin='http://'+host;
const root=path.join(__dirname,'..'),file=path.join(root,'data','map-edits.json'),hash=s=>createHash('sha256').update(s).digest('hex');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.mp3':'audio/mpeg','.png':'image/png'};
// Wgłębna ścieżka względna z podkatalogami; per-segmentowy regex, zakaz `..`/ukrytych,
// normalizacja + check włączenia w docroot (korzeń repo) przed path.join.
const safe=n=>{
 if(!n)return null;
 const seg=n.split('/');
 if(seg.some(s=>!s||s.startsWith('.')||!/^[\w .-]+$/.test(s)))return null;
 const rel=path.normalize(seg.join('/'));
 return rel.startsWith('..')||path.isAbsolute(rel)?null:rel
};
const server=http.createServer(async(req,res)=>{
 function send(code,body='',type='text/plain'){
   res.writeHead(code,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY'});
   res.end(body)
 }
 try{
   if(req.headers.host!==host)return send(403);
   const name=safe(decodeURIComponent(req.url.split('?')[0].slice(1))||'index.html');
   if(req.method==='PUT'&&name==='data/map-edits.json'){
     if(req.headers.origin!==origin||req.headers['content-type']!=='application/json')return send(403);
     let data='';req.setEncoding('utf8');
     for await(const chunk of req){data+=chunk;if(data.length>4000000)return send(413)}
     const doc=JSON.parse(data);
     if(doc?.version!==1||!doc.edits||typeof doc.edits!=='object'||Array.isArray(doc.edits))return send(400);
     const old=fs.readFileSync(file,'utf8');
     if(req.headers['if-match']!==hash(old))return send(409);
     const tmp=file+'.'+process.pid+'.tmp';
     fs.writeFileSync(tmp,data,{flag:'wx'});fs.renameSync(tmp,file);
     return send(200,hash(data))
   }
   if(req.method!=='GET'||!name||!Object.hasOwn(types,path.extname(name)))return send(404);
   const src=path.join(root,name);
   if(!src.startsWith(root+path.sep))return send(404);
   if(!fs.existsSync(src)||!fs.lstatSync(src).isFile())return send(404);
   if(name==='index.html'){
     const raw=fs.readFileSync(file,'utf8');
     const data=JSON.stringify({data:JSON.parse(raw),revision:hash(raw)}).replace(/</g,'\\u003c');
     return send(200,fs.readFileSync(src,'utf8').replace('<!--MAPDATA-->',()=>'<script>window.psMap='+data+'</script>'),'text/html')
   }
   return send(200,fs.readFileSync(src),types[path.extname(name)])
 }catch(e){console.error(e.message);send(500,'Sprawdz map-edits.json i uprawnienia folderu PS.')}
});
server.on('error',e=>{console.error(e.code==='EADDRINUSE'?'Port zajety. Zamknij poprzednie okno edytora.':e.message);process.exitCode=1});
server.listen(port,'127.0.0.1',()=>{
 console.log('Pustkow Osiedle   '+origin+'   F2 - edytor   Ctrl+S - zapis   Ctrl+C - koniec');
 if(process.argv.includes('--open'))spawn('explorer.exe',[origin+'/#edytor'],{windowsHide:true,stdio:'ignore'}).unref()
});
