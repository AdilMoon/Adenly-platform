import test from 'node:test';import assert from 'node:assert/strict';import {mkdtemp,rm} from 'node:fs/promises';import os from 'node:os';import path from 'node:path';import http from 'node:http';
import {createDatabase} from '../server/database.mjs';import {createAuth} from '../server/auth.mjs';import {createAdenlyServer} from '../server/app.mjs';
import {initialState} from '../dist/engine.mjs';import {applyGameSession} from '../dist/gamification.mjs';
test('Проверка готовности Railway не раскрывает данные и обнаруживает отказ базы',async()=>{const DB=createDatabase(),server=createAdenlyServer({DB,origin:'https://adenly.test'});await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base='http://127.0.0.1:'+server.address().port;let closed=false;try{let r=await fetch(base+'/healthz');assert.equal(r.status,200);assert.deepEqual(await r.json(),{status:'ok'});assert.equal(r.headers.get('cache-control'),'no-store');assert.equal((await fetch(base+'/api/account')).status,421);DB.close();closed=true;r=await fetch(base+'/healthz');assert.equal(r.status,503);assert.deepEqual(await r.json(),{status:'unavailable'});}finally{await new Promise(resolve=>server.close(resolve));if(!closed)DB.close();}});
const origin='https://adenly.test',credentials={email:'student@example.invalid',password:'Study-together-42'};
const request=(route,body=credentials,cookie='',source=origin)=>new Request(origin+'/api/auth/'+route,{method:'POST',headers:{Origin:source,'Content-Type':'application/json',Cookie:cookie},body:JSON.stringify(body)});
test('Собственная регистрация, вход с двух устройств, хеши и отзыв сессии',async()=>{const DB=createDatabase();try{const auth=createAuth(DB,origin),r=await auth.handle(request('register'),'test');assert.equal(r.status,201);const cookie=r.headers.get('set-cookie');assert.match(cookie,/HttpOnly; SameSite=Lax/);assert.match(cookie,/Secure/);const user=auth.user(request('login',credentials,cookie));assert.equal(user.email,credentials.email);const stored=DB.sqlite.prepare('SELECT * FROM auth_users').get();assert.notEqual(stored.password_hash,credentials.password);assert.equal(stored.password_hash.length,128);assert.ok(!JSON.stringify(DB.sqlite.prepare('SELECT * FROM auth_sessions').get()).includes(cookie.split(';')[0].split('=')[1]));const second=await auth.handle(request('login'),'other-device');assert.equal(second.status,200);await auth.handle(request('logout',{},cookie),'test');assert.equal(auth.user(request('login',credentials,cookie)),null);assert.ok(auth.user(request('login',credentials,second.headers.get('set-cookie'))));}finally{DB.close();}});
test('Вход отклоняет неверный пароль, просроченную сессию и посторонний Origin',async()=>{const DB=createDatabase();try{const auth=createAuth(DB,origin);assert.equal((await auth.handle(request('register',credentials,'','https://evil.test'),'test')).status,403);assert.equal((await auth.handle(request('register',{...credentials,password:'short'}),'test')).status,400);const r=await auth.handle(request('register'),'test');assert.equal((await auth.handle(request('login',{...credentials,password:'incorrect-password'}),'test')).status,401);DB.sqlite.prepare('UPDATE auth_sessions SET expires_at=0').run();assert.equal(auth.user(request('login',{},r.headers.get('set-cookie'))),null);assert.equal((await auth.handle(request('register'),'test')).status,409);}finally{DB.close();}});
test('Подбор пароля ограничивается по аккаунту',async()=>{const DB=createDatabase();try{const auth=createAuth(DB,origin);for(let i=0;i<15;i++)assert.equal((await auth.handle(request('login'),'test')).status,401);assert.equal((await auth.handle(request('login'),'test')).status,429);}finally{DB.close();}});
test('Сессия и пароль продолжают работать после перезапуска базы',async()=>{const directory=await mkdtemp(path.join(os.tmpdir(),'adenly-test-')),file=path.join(directory,'state.sqlite');let DB=createDatabase(file);try{let auth=createAuth(DB,origin);const r=await auth.handle(request('register'),'test'),cookie=r.headers.get('set-cookie');DB.close();DB=createDatabase(file);auth=createAuth(DB,origin);assert.ok(auth.user(request('login',{},cookie)));assert.equal((await auth.handle(request('login'),'test')).status,200);}finally{DB.close();await rm(directory,{recursive:true,force:true});}});
test('HTTP сервер изолирует аккаунты и передаёт награды на второе устройство',async()=>{const DB=createDatabase(),server=createAdenlyServer({DB,origin:'http://adenly.test'});await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base='http://127.0.0.1:'+server.address().port;
 const call=(route,method='GET',body,cookie='',extra={})=>new Promise((resolve,reject)=>{const req=http.request(base+route,{method,headers:{Host:'adenly.test',Origin:'http://adenly.test','Content-Type':'application/json',Cookie:cookie,...extra}},res=>{const chunks=[];res.on('data',x=>chunks.push(x));res.on('end',()=>resolve(new Response(Buffer.concat(chunks),{status:res.statusCode,headers:Object.fromEntries(Object.entries(res.headers).map(([k,v])=>[k,Array.isArray(v)?v.join(', '):v]))})));});req.on('error',reject);req.end(body?JSON.stringify(body):undefined);});
 try{assert.match(await (await call('/')).text(),/Adenly/);assert.equal((await call('/app.mjs')).status,200);assert.equal((await call('/%E0%A4%A')).status,400);assert.match((await call('/')).headers.get('content-security-policy'),/script-src 'self'/);assert.equal((await call('/api/account','GET',null,'',{'oai-authenticated-user-id':'forged','oai-authenticated-user-email':'fake@example.invalid'})).status,401);let r=await call('/api/auth/register','POST',credentials);assert.equal(r.status,201);const a=r.headers.get('set-cookie').split(';')[0],user=(await (await call('/api/account','GET',null,a)).json()).user;const state=applyGameSession(initialState(),{mode:'daily',total:8,correct:6},'2026-12-04').state;r=await call('/api/account','POST',{accountId:user.id,state},a);assert.equal(r.status,201);r=await call('/api/auth/login','POST',credentials);const b=r.headers.get('set-cookie').split(';')[0];assert.deepEqual((await (await call('/api/account','GET',null,b)).json()).account.state.game,state.game);assert.equal((await call('/api/account','GET')).status,401);assert.equal((await call('/api/auth/register','POST',{...credentials,email:'other@example.invalid'})).status,201);assert.equal((await call('/server/auth.mjs')).status,404);assert.equal((await call('/api/account','GET',null,a,{Host:'evil.test'})).status,421);}finally{await new Promise(resolve=>server.close(resolve));DB.close();}});
test('Смена пароля, завершение чужих сессий, лимит сессий и полное удаление аккаунта',async()=>{
 const DB=createDatabase(),auth=createAuth(DB,origin);
 try{
  const reg=await auth.handle(request('register'),'ip-1'),cookieA=reg.headers.get('set-cookie').split(';')[0];
  DB.sqlite.prepare('INSERT INTO accounts VALUES (?,?,?,?,?)').run(auth.user(request('login',{},cookieA)).id,'{"xp":90}',1,'2026-12-04','2026-12-04');
  const cookies=[cookieA];
  for(let i=0;i<22;i++)cookies.push((await auth.handle(request('login'),'ip-1')).headers.get('set-cookie').split(';')[0]);
  assert.equal((await (await auth.handle(new Request(origin+'/api/auth/config',{headers:{Cookie:cookies.at(-1)}}),'ip-1')).json()).sessions,20);
  assert.equal(auth.user(request('login',{},cookieA)),null);
  const current=cookies.at(-1),other=cookies.at(-2);
  assert.ok(auth.user(request('login',{},other)));
  assert.equal((await auth.handle(request('password',{currentPassword:'wrong-password',newPassword:'Brand-new-pass-99'},current),'ip-1')).status,401);
  const changed=await auth.handle(request('password',{currentPassword:credentials.password,newPassword:'Brand-new-pass-99'},current),'ip-1');
  assert.equal(changed.status,200);
  assert.equal(auth.user(request('login',{},other)),null);
  assert.ok(auth.user(request('login',{},current)));
  assert.equal((await auth.handle(request('login',credentials),'ip-1')).status,401);
  const device2=(await auth.handle(request('login',{email:credentials.email,password:'Brand-new-pass-99'}),'ip-2')).headers.get('set-cookie').split(';')[0];
  const revoked=await (await auth.handle(request('sessions/revoke-others',{},current),'ip-1')).json();
  assert.equal(revoked.revoked,1);
  assert.equal(auth.user(request('login',{},device2)),null);
  assert.equal((await auth.handle(request('delete',{password:'wrong-password'},current),'ip-1')).status,401);
  const deleted=await auth.handle(request('delete',{password:'Brand-new-pass-99'},current),'ip-1');
  assert.equal(deleted.status,200);
  assert.equal(DB.sqlite.prepare('SELECT COUNT(*) AS n FROM auth_users').get().n,0);
  assert.equal(DB.sqlite.prepare('SELECT COUNT(*) AS n FROM auth_sessions').get().n,0);
  assert.equal(DB.sqlite.prepare('SELECT COUNT(*) AS n FROM accounts').get().n,0);
 }finally{DB.close();}
});
test('За HTTPS reverse proxy блокировка одного IP в X-Forwarded-For не блокирует остальных пользователей',async()=>{
 const DB=createDatabase(),server=createAdenlyServer({DB,origin:'https://adenly.test'});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port;
 const post=(body,xff)=>new Promise((resolve,reject)=>{const req=http.request(base+'/api/auth/login',{method:'POST',headers:{Host:'adenly.test',Origin:'https://adenly.test','Content-Type':'application/json','X-Forwarded-For':xff}},res=>{res.resume();res.on('end',()=>resolve(res.statusCode));});req.on('error',reject);req.end(JSON.stringify(body));});
 try{
  for(let i=0;i<60;i++)await post({email:`bot-${i}@example.invalid`,password:'Wrong-password-123'},'198.51.100.99, 203.0.113.10');
  assert.equal(await post({email:'victim@example.invalid',password:'Wrong-password-123'},'203.0.113.10'),429);
  assert.equal(await post({email:'student@example.invalid',password:'Wrong-password-123'},'203.0.113.25'),401);
 }finally{await new Promise(resolve=>server.close(resolve));DB.close();}
});
