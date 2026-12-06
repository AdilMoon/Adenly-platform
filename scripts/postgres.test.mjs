import test from 'node:test';import assert from 'node:assert/strict';import http from 'node:http';import os from 'node:os';import path from 'node:path';import {mkdtemp,rm} from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
import {toPostgresSql,createPostgresDatabase} from '../server/postgres.mjs';
import {findPostgresBinaries,ensureLocalPostgres} from '../server/local-pg.mjs';
import {createDatabase} from '../server/database.mjs';
import {createAdenlyServer} from '../server/app.mjs';
import {serverConfig} from '../server/config.mjs';
import {migrateSqliteToPostgres} from './sqlite-to-pg.mjs';
import {initialState,finishLesson} from '../dist/engine.mjs';
import {applyGameSession} from '../dist/gamification.mjs';

// Emulates node-postgres Pool/Client contract ($1..$N bindings, BIGINT string counts, 23505 unique errors, transactions) backed by an isolated SQLite engine.
function createFakePgPool(){
 const raw=new DatabaseSync(':memory:');raw.exec('PRAGMA foreign_keys=ON');
 let ended=false;
 function execute(sql,params=[]){
  if(ended)throw Error('Pool has ended');
  const trimmed=sql.trim();
  if(/^(BEGIN|COMMIT|ROLLBACK)$/i.test(trimmed)){raw.exec(trimmed);return {rows:[],rowCount:0};}
  if(/^CREATE\s+(TABLE|INDEX)/i.test(trimmed)&&trimmed.includes(';')){raw.exec(trimmed);return {rows:[],rowCount:0};}
  // Verify every placeholder arriving at Postgres is $1..$N (never un-translated ?).
  let checkInStr=false;
  for(let i=0;i<trimmed.length;i++){
   if(trimmed[i]==="'")checkInStr=!checkInStr;
   else if(!checkInStr&&trimmed[i]==='?')throw Error('Untranslated ? placeholder reached Postgres: '+trimmed);
  }
  const expandedArgs=[];
  const sqliteSql=trimmed
   .replace(/GREATEST\(([^,]+),([^)]+)\)/gi,'MAX($1,$2)')
   .replace(/\$(\d+)/g,(_,n)=>{const idx=Number(n)-1;if(idx<0||idx>=params.length)throw Error(`Missing PG param $${n}`);expandedArgs.push(params[idx]);return '?';});
  try{
   if(/^SELECT\b/i.test(sqliteSql)||/\bRETURNING\b/i.test(sqliteSql)){
    const rows=raw.prepare(sqliteSql).all(...expandedArgs).map(r=>{
     const copy={...r};
     // node-postgres returns COUNT(*) BIGINT as string.
     if(Object.hasOwn(copy,'n')&&typeof copy.n==='number')copy.n=String(copy.n);
     return copy;
    });
    return {rows,rowCount:rows.length};
   }
   const info=raw.prepare(sqliteSql).run(...expandedArgs);
   return {rows:[],rowCount:Number(info.changes??0)};
  }catch(e){
   if(/UNIQUE constraint failed/i.test(e.message))throw Object.assign(Error(e.message),{code:'23505'});
   throw e;
  }
 }
 return {
  async query(sql,params){return execute(sql,params);},
  async connect(){return {async query(sql,params){return execute(sql,params);},release(){}};},
  async end(){ended=true;raw.close();}
 };
}

test('Перевод SQL-плейсхолдеров в $1..$N сохраняет строковые литералы с вопросительными знаками',()=>{
 assert.equal(toPostgresSql("SELECT * FROM accounts WHERE user_id = ?1 AND state_json != 'How are you? ?2'"),"SELECT * FROM accounts WHERE user_id = $1 AND state_json != 'How are you? ?2'");
 assert.equal(toPostgresSql("INSERT INTO t VALUES (?,?,?)"),"INSERT INTO t VALUES ($1,$2,$3)");
 assert.equal(toPostgresSql("SELECT '?' AS q, '' AS e, id FROM t WHERE a=? AND b='' AND c=?"),"SELECT '?' AS q, '' AS e, id FROM t WHERE a=$1 AND b='' AND c=$2");
});

test('Конфигурация сервера выбирает PostgreSQL по DATABASE_URL и не требует Railway volume',()=>{
 const prodPg=serverConfig({NODE_ENV:'production',RAILWAY_PROJECT_ID:'proj',RAILWAY_PUBLIC_DOMAIN:'adenly.up.railway.app',DATABASE_URL:'postgresql://u:p@db.neon.tech:5432/adenly'});
 assert.equal(prodPg.engine,'postgres');
 assert.equal(prodPg.ssl,'require');
 assert.equal(prodPg.filename,null);
 const internalPg=serverConfig({NODE_ENV:'production',ADENLY_ORIGIN:'https://adenly.test',DATABASE_URL:'postgres://u:p@postgres:5432/adenly'});
 assert.equal(internalPg.ssl,'disable');
 assert.throws(()=>serverConfig({DATABASE_URL:'mysql://localhost/db'}),/postgres/);
 assert.throws(()=>serverConfig({DATABASE_URL:'not-a-url'}),/valid DATABASE_URL/);
});

test('PostgreSQL адаптер проводит миграции, регистрацию, синхронизацию, конфликт 409 и удаление аккаунта',async()=>{
 const pool=createFakePgPool(),DB=await createPostgresDatabase('postgresql://test@localhost:5432/adenly',{pool});
 const server=createAdenlyServer({DB,origin:'http://adenly.test'});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port;
 const call=(route,method='GET',body,cookie='')=>new Promise((resolve,reject)=>{const req=http.request(base+route,{method,headers:{Host:'adenly.test',Origin:'http://adenly.test','Content-Type':'application/json',Cookie:cookie}},res=>{const chunks=[];res.on('data',x=>chunks.push(x));res.on('end',()=>resolve(new Response(Buffer.concat(chunks),{status:res.statusCode,headers:Object.fromEntries(Object.entries(res.headers).map(([k,v])=>[k,Array.isArray(v)?v.join(', '):v]))})));});req.on('error',reject);req.end(body?JSON.stringify(body):undefined);});
 const creds={email:'pg-user@example.invalid',password:'Postgres-strong-pass-1'};
 try{
  assert.deepEqual(await (await call('/healthz')).json(),{status:'ok'});
  const reg=await call('/api/auth/register','POST',creds);
  assert.equal(reg.status,201);
  assert.equal((await call('/api/auth/register','POST',creds)).status,409);
  const cookieA=reg.headers.get('set-cookie').split(';')[0];
  const cfg=await (await call('/api/auth/config','GET',null,cookieA)).json();
  assert.equal(cfg.engine,'postgres');
  assert.equal(cfg.sessions,1);
  const user=(await (await call('/api/account','GET',null,cookieA)).json()).user;
  let state=finishLesson(initialState(),'en-0',6,6,60,new Date(2026,11,5)).state;
  state=applyGameSession(state,{mode:'lesson',total:6,correct:6},'2026-12-05').state;
  assert.equal((await call('/api/account','POST',{accountId:user.id,state},cookieA)).status,201);
  const loginB=await call('/api/auth/login','POST',creds);
  const cookieB=loginB.headers.get('set-cookie').split(';')[0];
  assert.equal((await (await call('/api/account','GET',null,cookieB)).json()).account.state.xp,120);
  const putOk=await call('/api/account','PUT',{accountId:user.id,baseRevision:1,state:{...state,xp:150}},cookieA);
  assert.equal(putOk.status,200);
  const putStale=await call('/api/account','PUT',{accountId:user.id,baseRevision:1,state:{...state,xp:999}},cookieB);
  assert.equal(putStale.status,409);
  const del=await call('/api/auth/delete','POST',{password:creds.password},cookieA);
  assert.equal(del.status,200);
  assert.equal((await call('/api/account','GET',null,cookieA)).status,401);
 }finally{
  await new Promise(resolve=>server.close(resolve));
  await DB.close();
 }
 assert.equal(await DB.ready(),false);
});

test('Миграция SQLite -> PostgreSQL переносит пользователей, сессии и прогресс без потерь',async()=>{
 const sqliteDb=createDatabase(),pool=createFakePgPool(),pgDb=await createPostgresDatabase('postgresql://test@localhost:5432/adenly',{pool});
 try{
  const serverA=createAdenlyServer({DB:sqliteDb,origin:'http://adenly.test'});
  await new Promise(resolve=>serverA.listen(0,'127.0.0.1',resolve));
  const portA=serverA.address().port;
  const creds={email:'migrate@example.invalid',password:'Migrate-to-postgres-99'};
  const postA=(route,body,cookie='')=>fetch(`http://127.0.0.1:${portA}${route}`,{method:'POST',headers:{Host:'adenly.test',Origin:'http://adenly.test','Content-Type':'application/json',Cookie:cookie},body:JSON.stringify(body)});
  // Register on SQLite via direct auth + API
  const rReg=await new Promise((resolve,reject)=>{const req=http.request(`http://127.0.0.1:${portA}/api/auth/register`,{method:'POST',headers:{Host:'adenly.test',Origin:'http://adenly.test','Content-Type':'application/json'}},res=>{const c=[];res.on('data',x=>c.push(x));res.on('end',()=>resolve({status:res.statusCode,cookie:res.headers['set-cookie'][0].split(';')[0]}));});req.on('error',reject);req.end(JSON.stringify(creds));});
  assert.equal(rReg.status,201);
  const userId=sqliteDb.sqlite.prepare('SELECT id FROM auth_users WHERE email=?').get(creds.email).id;
  await new Promise((resolve,reject)=>{const req=http.request(`http://127.0.0.1:${portA}/api/account`,{method:'POST',headers:{Host:'adenly.test',Origin:'http://adenly.test','Content-Type':'application/json',Cookie:rReg.cookie}},res=>{res.resume();res.on('end',()=>resolve(res.statusCode));});req.on('error',reject);req.end(JSON.stringify({accountId:userId,state:{...initialState(),name:'Тимур',xp:240}}));});
  void postA;
  await new Promise(resolve=>serverA.close(resolve));

  const summary=await migrateSqliteToPostgres(sqliteDb,pgDb);
  assert.deepEqual(summary,{users:1,accounts:1,sessions:1});
  const migratedAccount=await pgDb.get('SELECT state_json,revision FROM accounts WHERE user_id = ?1',userId);
  assert.equal(JSON.parse(migratedAccount.state_json).xp,240);
  assert.equal(JSON.parse(migratedAccount.state_json).name,'Тимур');
 }finally{
  sqliteDb.close();
  await pgDb.close();
 }
});

test('Реальный сервер PostgreSQL 17 проходит миграции, пул pg, регистрацию и синхронизацию по TCP',{skip:!findPostgresBinaries()},async()=>{
 const tempRoot=await mkdtemp(path.join(os.tmpdir(),'adenly-real-pg-'));
 const port=15400+Math.floor(Math.random()*500);
 let cluster=null,DB=null;
 try{
  cluster=await ensureLocalPostgres({dataDir:path.join(tempRoot,'pgdata'),port,dbName:'adenly_test'});
  assert.ok(cluster?.url);
  DB=await createPostgresDatabase(cluster.url,{ssl:'disable',max:4});
  assert.equal(await DB.ready(),true);
  const server=createAdenlyServer({DB,origin:'http://adenly.test'});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port;
  const call=(route,method='GET',body,cookie='')=>new Promise((resolve,reject)=>{const req=http.request(base+route,{method,headers:{Host:'adenly.test',Origin:'http://adenly.test','Content-Type':'application/json',Cookie:cookie}},res=>{const chunks=[];res.on('data',x=>chunks.push(x));res.on('end',()=>resolve(new Response(Buffer.concat(chunks),{status:res.statusCode,headers:Object.fromEntries(Object.entries(res.headers).map(([k,v])=>[k,Array.isArray(v)?v.join(', '):v]))})));});req.on('error',reject);req.end(body?JSON.stringify(body):undefined);});
  try{
   const creds={email:'realpg@example.invalid',password:'Real-postgres-17-pass'};
   const reg=await call('/api/auth/register','POST',creds);
   assert.equal(reg.status,201);
   const cookie=reg.headers.get('set-cookie').split(';')[0];
   const cfg=await (await call('/api/auth/config','GET',null,cookie)).json();
   assert.equal(cfg.engine,'postgres');
   assert.equal(cfg.sessions,1);
   const user=(await (await call('/api/account','GET',null,cookie)).json()).user;
   const saved=await call('/api/account','POST',{accountId:user.id,state:{...initialState(),name:'Карина',xp:320}},cookie);
   assert.equal(saved.status,201);
   const fetched=await (await call('/api/account','GET',null,cookie)).json();
   assert.equal(fetched.account.state.xp,320);
   assert.equal(fetched.account.revision,1);
  }finally{await new Promise(resolve=>server.close(resolve));}
 }finally{
  if(DB)await DB.close();
  cluster?.stop();
  await rm(tempRoot,{recursive:true,force:true});
 }
});
