import http from 'node:http';import {readFile} from 'node:fs/promises';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {handleApi} from '../worker/api.mjs';import {createAuth} from './auth.mjs';import {createAssistant} from './assistant.mjs';import {createFeatures} from './features.mjs';
import {sanitizeRequestHeaders,securityHeaders} from '../backend/middleware/security-headers.mjs';
import {createRequestMetrics} from '../backend/middleware/request-metrics.mjs';
const root=path.resolve(fileURLToPath(new URL('../dist/',import.meta.url))),types={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.png':'image/png'};
export function createAdenlyServer({DB,origin,version='1.4.0'}){
 const auth=createAuth(DB,origin),assistant=createAssistant({origin,DB,getUser:r=>auth.user(r)}),features=createFeatures({DB,origin,auth}),expected=new URL(origin);if(expected.origin!==origin)throw Error('ADENLY_ORIGIN must be an origin without a path or trailing slash.');
 const metrics=createRequestMetrics({version,getEngine:()=>DB.sqlite?'sqlite':'postgres',getAiProvider:()=>assistant.detectProvider()});
 return http.createServer({requestTimeout:45000,headersTimeout:10000},async(req,res)=>{const started=performance.now();try{
  const url=new URL(req.url,origin);let response;
  if(url.pathname==='/healthz'&&['GET','HEAD'].includes(req.method)){
   const ready=await DB.ready();
   res.writeHead(ready?200:503,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?undefined:JSON.stringify({status:ready?'ok':'unavailable'}));return;
  }
  if(req.headers.host!==expected.host){res.writeHead(421);res.end('Unexpected host');return;}
  const headers=sanitizeRequestHeaders(req.headers);
  const client=new AbortController();
  res.once('close',()=>{if(!res.writableFinished)client.abort();});
  const request=new Request(url,{method:req.method,headers,signal:client.signal,...(!['GET','HEAD'].includes(req.method)?{body:req,duplex:'half'}:{})});
  const forwarded=expected.protocol==='https:'&&typeof req.headers['x-forwarded-for']==='string'?req.headers['x-forwarded-for'].split(',').at(-1)?.trim():'';
  const clientIp=forwarded||req.socket.remoteAddress||'unknown';
  if(url.pathname==='/api/metrics'&&['GET','HEAD'].includes(req.method))response=Response.json(await metrics.snapshot(),{status:200,headers:{'Cache-Control':'no-store'}});
  else if(url.pathname.startsWith('/api/auth/'))response=await auth.handle(request,clientIp);
  else if(url.pathname.startsWith('/api/assistant'))response=await assistant.handle(request,clientIp);
  else if(url.pathname.startsWith('/api/account/snapshots')||url.pathname==='/api/insights'||url.pathname==='/api/badge.svg'||url.pathname==='/api/daily-word'||url.pathname==='/api/vocabulary/export'||url.pathname==='/api/schedule.ics'||url.pathname==='/api/decks'||url.pathname.startsWith('/api/decks/'))response=await features.handle(request,clientIp);
  else if(url.pathname.startsWith('/api/')){
   const user=await auth.user(request);if(user){headers.set('oai-authenticated-user-id',user.id);headers.set('oai-authenticated-user-email',user.email);}
   response=await handleApi(new Request(request,{headers}),{DB});
   if(user&&(req.method==='POST'||req.method==='PUT')&&response.ok){await features.saveSnapshot(user.id,{note:req.method==='POST'?'Создание профиля':'Автосохранение облака'}).catch(()=>{});}
  }else if(!['GET','HEAD'].includes(req.method))response=new Response('Method not allowed',{status:405});
  else {
   let decoded;try{decoded=decodeURIComponent(url.pathname);}catch{response=new Response('Bad request',{status:400});}
   if(!response){
    const relative=decoded==='/'?'/index.html':decoded,file=path.resolve(root,'.'+relative);
    if(!file.startsWith(root+path.sep)||relative.startsWith('/server/')||relative.startsWith('/.openai/')||!types[path.extname(file)])response=new Response('Not found',{status:404});
    else {try{const ext=path.extname(file),cache=/\.(?:jpe?g|webp|png)$/.test(ext)?'public, max-age=86400':'no-store';response=new Response(await readFile(file),{headers:{'Content-Type':types[ext],'Cache-Control':cache}});}catch{response=new Response('Not found',{status:404});}}
   }
  }
  const outHeaders=securityHeaders(response.headers);
  metrics.record({isApi:url.pathname.startsWith('/api/')&&url.pathname!=='/api/metrics',status:response.status,durationMs:performance.now()-started});
  if(req.method!=='HEAD'&&response.body&&response.headers.get('content-type')?.startsWith('application/x-ndjson')){
   res.writeHead(response.status,outHeaders);
   for await(const chunk of response.body)res.write(chunk);
   res.end();return;
  }
  res.writeHead(response.status,outHeaders);res.end(req.method==='HEAD'?undefined:Buffer.from(await response.arrayBuffer()));
 }catch{metrics.record({isApi:req.url?.startsWith('/api/'),status:500,durationMs:performance.now()-started});if(!res.headersSent)res.writeHead(500,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end('{"error":"Временная ошибка сервера. Попробуй позже."}');}});
}
