import http from 'node:http';import {readFile} from 'node:fs/promises';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {handleApi} from '../worker/api.mjs';import {createAuth} from './auth.mjs';
const root=path.resolve(fileURLToPath(new URL('../dist/',import.meta.url))),types={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml'};
export function createAdenlyServer({DB,origin}){
 const auth=createAuth(DB,origin),expected=new URL(origin);if(expected.origin!==origin)throw Error('ADENLY_ORIGIN must be an origin without a path or trailing slash.');
 return http.createServer({requestTimeout:15000,headersTimeout:10000},async(req,res)=>{try{
  const url=new URL(req.url,origin);let response;
  if(url.pathname==='/healthz'&&['GET','HEAD'].includes(req.method)){
   let ready=true;try{DB.sqlite.prepare('SELECT user_id FROM accounts LIMIT 0').all();DB.sqlite.prepare('SELECT id FROM auth_users LIMIT 0').all();}catch{ready=false;}
   res.writeHead(ready?200:503,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?undefined:JSON.stringify({status:ready?'ok':'unavailable'}));return;
  }
  if(req.headers.host!==expected.host){res.writeHead(421);res.end('Unexpected host');return;}
  const headers=new Headers();for(const [name,value] of Object.entries(req.headers))if(!name.startsWith('oai-')&&value!==undefined)headers.set(name,String(value));
  const request=new Request(url,{method:req.method,headers,...(!['GET','HEAD'].includes(req.method)?{body:req,duplex:'half'}:{})});
  if(url.pathname.startsWith('/api/auth/'))response=await auth.handle(request,req.socket.remoteAddress||'unknown');
  else if(url.pathname.startsWith('/api/')){
   const user=auth.user(request);if(user){headers.set('oai-authenticated-user-id',user.id);headers.set('oai-authenticated-user-email',user.email);}
   response=await handleApi(new Request(request,{headers}),{DB});
  }else if(!['GET','HEAD'].includes(req.method))response=new Response('Method not allowed',{status:405});
  else {
   const relative=decodeURIComponent(url.pathname)==='/'?'/index.html':decodeURIComponent(url.pathname),file=path.resolve(root,'.'+relative);
   if(!file.startsWith(root+path.sep)||relative.startsWith('/server/')||relative.startsWith('/.openai/')||!types[path.extname(file)])response=new Response('Not found',{status:404});
   else {try{response=new Response(await readFile(file),{headers:{'Content-Type':types[path.extname(file)],'Cache-Control':'no-cache'}});}catch{response=new Response('Not found',{status:404});}}
  }
  res.writeHead(response.status,{...Object.fromEntries(response.headers),'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','X-Frame-Options':'DENY','Content-Security-Policy':"frame-ancestors 'none'; form-action 'self'"});res.end(req.method==='HEAD'?undefined:Buffer.from(await response.arrayBuffer()));
 }catch{if(!res.headersSent)res.writeHead(500,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end('{"error":"Временная ошибка сервера. Попробуй позже."}');}});
}
