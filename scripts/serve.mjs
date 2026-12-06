import http from 'node:http';import {readFile} from 'node:fs/promises';import path from 'node:path';
import {handleApi} from '../worker/api.mjs';import {localDatabase} from './local-db.mjs';
const root=path.resolve('dist'),port=Number(process.env.PORT||4173),testUser=process.env.ADENLY_TEST_USER;
if(testUser&&!process.env.ADENLY_TEST_DB)throw Error('Set ADENLY_TEST_DB to an explicit local test database path.');
const DB=testUser?localDatabase(process.env.ADENLY_TEST_DB):null;
const types={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.png':'image/png'};
http.createServer(async(req,res)=>{try{
 const url=new URL(req.url,`http://127.0.0.1:${port}`);
 if(url.pathname.startsWith('/api/')){
  const headers=new Headers();for(const [name,value] of Object.entries(req.headers))if(!name.startsWith('oai-')&&value!==undefined)headers.set(name,String(value));
  // Local identity fixtures never enter the hosted Worker bundle.
  if(testUser){headers.set('oai-authenticated-user-id',testUser);headers.set('oai-authenticated-user-email',testUser+'@example.invalid');}
  const request=new Request(url,{method:req.method,headers,...(!['GET','HEAD'].includes(req.method)?{body:req,duplex:'half'}:{})});
  const response=await handleApi(request,{DB,LOCAL_TEST_MODE:Boolean(testUser)});res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));return;
 }
 let relative=decodeURIComponent(url.pathname);if(relative==='/')relative='/index.html';const file=path.resolve(root,'.'+relative);
 if(!file.startsWith(root+path.sep)||relative.startsWith('/server/')||relative.startsWith('/.openai/')){res.writeHead(403);res.end();return;}
 const body=await readFile(file);res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});res.end(body);
}catch{res.writeHead(404);res.end('Not found');}}).listen(port,'127.0.0.1',()=>console.log(`Adenly Local: http://127.0.0.1:${port}${testUser?' (TEST IDENTITY, LOCAL SQLITE)':''}`));
