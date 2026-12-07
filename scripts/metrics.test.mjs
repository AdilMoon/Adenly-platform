import test from 'node:test';import assert from 'node:assert/strict';import http from 'node:http';
import {createRequestMetrics} from '../backend/middleware/request-metrics.mjs';
import {createDatabase} from '../server/database.mjs';
import {createAdenlyServer} from '../server/app.mjs';

test('Модуль телеметрии createRequestMetrics считает p50, p95 и 5xx ошибки без ПДн',async()=>{
 const metrics=createRequestMetrics({
  version:'1.4.0',
  getEngine:()=>'postgres',
  getAiProvider:async()=>({mode:'llm',provider:'ollama',model:'qwen3:4b'})
 });
 for(const ms of [10,20,30,40,100])metrics.record({isApi:true,status:200,durationMs:ms});
 metrics.record({isApi:false,status:200,durationMs:2});
 metrics.record({isApi:true,status:500,durationMs:5});
 const snap=await metrics.snapshot();
 assert.equal(snap.status,'ok');
 assert.equal(snap.version,'1.4.0');
 assert.equal(snap.engine,'postgres');
 assert.equal(snap.ai.model,'qwen3:4b');
 assert.equal(snap.requestsTotal,7);
 assert.equal(snap.apiRequests,6);
 assert.equal(snap.errors5xx,1);
 assert.equal(snap.p50Ms,20);
 assert.equal(snap.p95Ms,100);
 assert.ok(snap.memoryRssMb>0);
});

test('Маршрут GET /api/metrics возвращает статус сервера без персональных данных',async()=>{
 const prevDisable=process.env.ADENLY_DISABLE_OLLAMA;
 process.env.ADENLY_DISABLE_OLLAMA='1';
 const DB=createDatabase(),server=createAdenlyServer({DB,origin:'http://adenly.test'});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port;
 try{
  const hit=await new Promise((resolve,reject)=>{
   const req=http.request(base+'/api/daily-word?lang=en',{headers:{Host:'adenly.test'}},res=>{
    const c=[];res.on('data',d=>c.push(d));res.on('end',()=>resolve({status:res.statusCode}));
   });
   req.on('error',reject);req.end();
  });
  assert.equal(hit.status,200);

  const m=await new Promise((resolve,reject)=>{
   const req=http.request(base+'/api/metrics',{headers:{Host:'adenly.test'}},res=>{
    const c=[];res.on('data',d=>c.push(d));res.on('end',()=>resolve({status:res.statusCode,body:JSON.parse(Buffer.concat(c).toString('utf8'))}));
   });
   req.on('error',reject);req.end();
  });
  assert.equal(m.status,200);
  assert.equal(m.body.status,'ok');
  assert.equal(m.body.engine,'sqlite');
  assert.ok(m.body.apiRequests>=1);
  assert.equal(m.body.email,undefined);
 }finally{
  if(prevDisable===undefined)delete process.env.ADENLY_DISABLE_OLLAMA;else process.env.ADENLY_DISABLE_OLLAMA=prevDisable;
  await new Promise(resolve=>server.close(resolve));
  DB.close();
 }
});
