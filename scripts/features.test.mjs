import test from 'node:test';import assert from 'node:assert/strict';import http from 'node:http';
import {createDatabase} from '../server/database.mjs';
import {createAdenlyServer} from '../server/app.mjs';
import {deviceLabel} from '../server/auth.mjs';
import {computeInsights,formatVocabularyExport,renderProgressBadgeSvg,getDailyWord} from '../server/features.mjs';
import {initialState,finishLesson,recordAnswers,enrollWords,recordSession} from '../dist/engine.mjs';

test('Определение типа устройства по User-Agent и расчёт аналитики / экспорта словаря',()=>{
 assert.equal(deviceLabel('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36'),'Windows, Chrome');
 assert.equal(deviceLabel('Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) Version/18.1 Mobile/15E148 Safari/604.1'),'iOS, Safari');
 assert.equal(deviceLabel(''),'Веб-клиент');

 const now=Date.UTC(2026,11,7,10,0,0);
 let s=finishLesson(initialState(),'en-0',6,6,60,new Date(now)).state;
 s=recordAnswers(s,[{id:'en-0-0',correct:true},{id:'en-0-1',correct:false}]);
 s=enrollWords(s,[{id:'en-0-0',correct:true},{id:'en-0-1',correct:false}],now);
 s=recordSession(s,{mode:'lesson',total:6,correct:5,seconds:60},new Date(now));
 s.customWords=[{id:'custom-tea',word:'Earl Grey',translation:'Чай с бергамотом',hint:'ёрл грей',lang:'en',topic:'Кафе'}];

 const insights=computeInsights(s,now);
 assert.equal(insights.language,'en');
 assert.equal(insights.forecast.length,7);
 assert.equal(insights.activeMistakes,1);
 assert.equal(insights.recommendation.action,'recovery');
 assert.equal(insights.skills.find(k=>k.id==='lesson')?.accuracy,83);

 const csv=formatVocabularyExport(s,'en','csv',now);
 assert.ok(csv.startsWith('\uFEFF"Слово";"Перевод"'));
 assert.match(csv,/Earl Grey/);
 const tsv=formatVocabularyExport(s,'en','tsv',now);
 assert.match(tsv,/Earl Grey\tЧай с бергамотом\tёрл грей\tКафе/);

 const xssSvg=renderProgressBadgeSvg({...s,name:'<script>alert(1)</script>'});
 assert.ok(xssSvg.startsWith('<?xml'));
 assert.match(xssSvg,/&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
 assert.ok(!xssSvg.includes('<script>'));

 const dw1=getDailyWord('es','2026-12-07'),dw2=getDailyWord('es','2026-12-07');
 assert.equal(dw1.id,dw2.id);
 assert.deepEqual(dw1.options,dw2.options);
 assert.equal(dw1.options.length,4);
 assert.equal(new Set(dw1.options).size,4);
 assert.ok(dw1.options.includes(dw1.translation));

 const kkSvg=renderProgressBadgeSvg(s,'kk');
 assert.match(kkSvg,/Ағылшын тілі/);
 assert.match(kkSvg,/Жинақталған тәжірибе/);
});

test('Сессии по устройствам, аудит, облачные точки возврата, аналитика, экспорт и серверная память ИИ-чата',async()=>{
 const prevDisable=process.env.ADENLY_DISABLE_OLLAMA;
 process.env.ADENLY_DISABLE_OLLAMA='1';
 const DB=createDatabase(),server=createAdenlyServer({DB,origin:'http://adenly.test'});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port;
 const call=(route,{method='GET',body,cookie='',ua='Mozilla/5.0 (Windows NT 10.0) Chrome/131.0'}={})=>new Promise((resolve,reject)=>{
  const req=http.request(base+route,{method,headers:{Host:'adenly.test',Origin:'http://adenly.test','User-Agent':ua,...(body!==undefined?{'Content-Type':'application/json'}:{}),...(cookie?{Cookie:cookie}:{})}},res=>{
   const chunks=[];res.on('data',c=>chunks.push(c));
   res.on('end',()=>resolve(new Response(Buffer.concat(chunks),{status:res.statusCode,headers:Object.fromEntries(Object.entries(res.headers).map(([k,v])=>[k,Array.isArray(v)?v.join(', '):v]))})));
  });
  req.on('error',reject);req.end(body!==undefined?JSON.stringify(body):undefined);
 });
 const creds={email:'workspace@example.invalid',password:'Workspace-secure-pass-10'};
 try{
  // Guest insights via POST work without login
  const guestIns=await call('/api/insights',{method:'POST',body:{state:initialState()}});
  assert.equal(guestIns.status,200);
  assert.equal((await guestIns.json()).forecast.length,7);

  // Register on Device A (Windows, Chrome)
  const reg=await call('/api/auth/register',{method:'POST',body:creds,ua:'Mozilla/5.0 (Windows NT 10.0) Chrome/131.0'});
  assert.equal(reg.status,201);
  const cookieA=reg.headers.get('set-cookie').split(';')[0];

  // Login on Device B (iOS, Safari)
  const loginB=await call('/api/auth/login',{method:'POST',body:creds,ua:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1'});
  assert.equal(loginB.status,200);
  const cookieB=loginB.headers.get('set-cookie').split(';')[0];

  // List sessions & audit log
  const sessData=await (await call('/api/auth/sessions',{cookie:cookieA})).json();
  assert.equal(sessData.sessions.length,2);
  assert.equal(sessData.sessions[0].current,true);
  assert.equal(sessData.sessions[0].label,'Windows, Chrome');
  const otherSession=sessData.sessions.find(s=>!s.current);
  assert.equal(otherSession.label,'iOS, Safari');
  assert.ok(sessData.audit.some(a=>a.action==='Регистрация аккаунта'));
  assert.ok(sessData.audit.some(a=>a.action==='Вход в аккаунт'));

  // Cannot revoke current session via /sessions/revoke; revoking Device B invalidates cookieB
  assert.equal((await call('/api/auth/sessions/revoke',{method:'POST',body:{sessionId:sessData.sessions[0].id},cookie:cookieA})).status,400);
  const revB=await call('/api/auth/sessions/revoke',{method:'POST',body:{sessionId:otherSession.id},cookie:cookieA});
  assert.equal(revB.status,200);
  assert.equal((await revB.json()).sessions,1);
  assert.equal((await call('/api/account',{cookie:cookieB})).status,401);

  // Create cloud profile -> auto-snapshot #1 created
  const user=(await (await call('/api/account',{cookie:cookieA})).json()).user;
  const s1={...initialState(),name:'Амина',xp:100,onboarded:true};
  assert.equal((await call('/api/account',{method:'POST',body:{accountId:user.id,state:s1},cookie:cookieA})).status,201);

  // Update cloud profile to 250 XP and create a manual checkpoint
  const s2={...s1,xp:250};
  assert.equal((await call('/api/account',{method:'PUT',body:{accountId:user.id,baseRevision:1,state:s2},cookie:cookieA})).status,200);
  const manualSnap=await call('/api/account/snapshots',{method:'POST',body:{note:'До эксперимента'},cookie:cookieA});
  assert.equal(manualSnap.status,201);

  // Overwrite XP to 10, then restore from initial snapshot (#1, 100 XP)
  assert.equal((await call('/api/account',{method:'PUT',body:{accountId:user.id,baseRevision:2,state:{...s1,xp:10}},cookie:cookieA})).status,200);
  const snaps=(await (await call('/api/account/snapshots',{cookie:cookieA})).json()).snapshots;
  assert.equal(snaps.length,2);
  const firstSnap=snaps.find(x=>x.revision===1);
  const restored=await call('/api/account/snapshots/restore',{method:'POST',body:{snapshotId:firstSnap.id},cookie:cookieA});
  assert.equal(restored.status,200);
  const restoredJson=await restored.json();
  assert.equal(restoredJson.account.state.xp,100);
  assert.equal(restoredJson.account.revision,4);

  // Authenticated GET /api/insights and GET /api/vocabulary/export
  const cloudIns=await call('/api/insights',{cookie:cookieA});
  assert.equal(cloudIns.status,200);
  const expRes=await call('/api/vocabulary/export?lang=en&format=tsv',{cookie:cookieA});
  assert.equal(expRes.status,200);
  assert.match(expRes.headers.get('content-disposition'),/adenly-vocabulary-en\.tsv/);
  assert.match(await expRes.text(),/Hello\tПривет/);

  // Persistent AI tutor history per language
  const chatRes=await call('/api/assistant',{method:'POST',body:{lang:'en',task:'chat',message:'Hello'},cookie:cookieA});
  assert.equal(chatRes.status,200);
  assert.equal((await chatRes.json()).synced,true);
  const stEn=await (await call('/api/assistant/status?lang=en',{cookie:cookieA})).json();
  assert.equal(stEn.synced,true);
  assert.equal(stEn.history.length,2);
  assert.equal(stEn.history[0].text,'Hello');
  const stEs=await (await call('/api/assistant/status?lang=es',{cookie:cookieA})).json();
  assert.equal(stEs.history.length,0);
  assert.equal((await call('/api/assistant/history?lang=en',{method:'DELETE',cookie:cookieA})).status,200);
  assert.equal((await (await call('/api/assistant/status?lang=en',{cookie:cookieA})).json()).history.length,0);

  // Calendar .ics export and Shared Word Decks publish + import
  const icsRes=await call('/api/schedule.ics?lang=es&minutes=20&hour=18');
  assert.equal(icsRes.status,200);
  assert.match(icsRes.headers.get('content-type'),/text\/calendar/);
  const icsText=await icsRes.text();
  assert.match(icsText,/BEGIN:VCALENDAR/);
  assert.match(icsText,/DURATION:PT20M/);
  assert.match(icsText,/RRULE:FREQ=DAILY/);

  const curated=(await (await call('/api/decks?lang=en')).json()).decks;
  assert.ok(curated.some(d=>d.code==='ADN-ENIT'));

  const pubRes=await call('/api/decks',{method:'POST',cookie:cookieA,body:{lang:'en',title:'Лексика аэропорта',authorName:'Амина',words:[{word:'Boarding pass',translation:'Посадочный талон',hint:'бординг пас'}]}});
  assert.equal(pubRes.status,201);
  const pubDeck=(await pubRes.json()).deck;
  assert.match(pubDeck.code,/^ADN-[A-Z0-9]{4}$/);

  const impRes=await call(`/api/decks/${pubDeck.code}/import`,{method:'POST'});
  assert.equal(impRes.status,200);
  assert.equal((await impRes.json()).deck.importsCount,1);

  // Author ownership check & DELETE /api/decks/:code
  const listAsAuthor=(await (await call('/api/decks?lang=en',{cookie:cookieA})).json()).decks;
  assert.equal(listAsAuthor.find(d=>d.code===pubDeck.code)?.mine,true);
  const regOther=await call('/api/auth/register',{method:'POST',body:{email:'other@example.invalid',password:'Other-user-strong-12'}});
  assert.equal(regOther.status,201);
  const cookieOther=regOther.headers.get('set-cookie').split(';')[0];
  const listAsOther=(await (await call('/api/decks?lang=en',{cookie:cookieOther})).json()).decks;
  assert.equal(listAsOther.find(d=>d.code===pubDeck.code)?.mine,false);
  assert.equal((await call(`/api/decks/${pubDeck.code}`,{method:'DELETE',cookie:cookieOther})).status,403);
  assert.equal((await call(`/api/decks/${pubDeck.code}`,{method:'DELETE',cookie:cookieA})).status,200);
  assert.equal((await call(`/api/decks/${pubDeck.code}`)).status,404);

  // Progress badge SVG for cloud & guest
  const badgeCloud=await call('/api/badge.svg',{cookie:cookieA});
  assert.equal(badgeCloud.status,200);
  assert.match(badgeCloud.headers.get('content-type'),/image\/svg\+xml/);
  assert.match(await badgeCloud.text(),/100 XP/);
  const badgeGuest=await call('/api/badge.svg',{method:'POST',body:{state:{...initialState(),name:'Гость & Co',xp:55}}});
  assert.equal(badgeGuest.status,200);
  assert.match(await badgeGuest.text(),/Гость &amp; Co/);

  const dwRes=await call('/api/daily-word?lang=es&date=2026-12-07');
  assert.equal(dwRes.status,200);
  const dwJson=await dwRes.json();
  assert.equal(dwJson.lang,'es');
  assert.equal(dwJson.date,'2026-12-07');
  assert.equal(dwJson.options.length,4);
 }finally{
  if(prevDisable===undefined)delete process.env.ADENLY_DISABLE_OLLAMA;else process.env.ADENLY_DISABLE_OLLAMA=prevDisable;
  await new Promise(resolve=>server.close(resolve));
  DB.close();
 }
});
