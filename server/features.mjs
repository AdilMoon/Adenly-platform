import {randomUUID} from 'node:crypto';
import {cloudState} from '../dist/progress-data.mjs';
import {validateState,studyPool} from '../dist/engine.mjs';
import {courses,lessons,words} from '../dist/content.mjs';

const json=(data,status=200,headers={})=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',...headers}});

export function computeInsights(rawState,now=Date.now()){
 const s=validateState(rawState),lang=s.language;
 const courseLessons=lessons.filter(l=>l.lang===lang),langWords=[...words,...s.customWords].filter(w=>w.lang===lang);
 const pool=studyPool(s,langWords,courseLessons);
 const dayMs=86400000,startOfToday=new Date(now);startOfToday.setHours(0,0,0,0);const baseTs=startOfToday.getTime();
 const forecast=Array.from({length:7},(_,offset)=>{
  const dayStart=baseTs+offset*dayMs,dayEnd=dayStart+dayMs;
  const due=langWords.filter(w=>{
   const r=s.reviews[w.id];if(!r)return false;
   return offset===0?r.due<dayEnd:(r.due>=dayStart&&r.due<dayEnd);
  }).length;
  const d=new Date(dayStart);
  const label=offset===0?'Сегодня':offset===1?'Завтра':d.toLocaleDateString('ru-RU',{weekday:'short',day:'numeric'});
  return {offset,label,due};
 });
 const newAvailable=pool.filter(w=>!s.reviews[w.id]).length;
 const groups=[
  ['lesson','Уроки',['lesson']],
  ['listening','Аудирование и диктант',['listening','typing']],
  ['speaking','Спикинг-студия',['speaking']],
  ['dialogue','Диалоги и чтение',['dialogue','story']],
  ['blitz','Блиц и пары',['blitz','pairs']],
  ['daily','Микс и ошибки',['daily','recovery']]
 ];
 const langSessions=s.sessions.filter(x=>x.language===lang);
 const skills=groups.map(([id,title,modes])=>{
  const list=langSessions.filter(x=>modes.includes(x.mode));
  const total=list.reduce((n,x)=>n+x.total,0),correct=list.reduce((n,x)=>n+x.correct,0);
  return {id,title,sessions:list.length,total,correct,accuracy:total?Math.round(correct/total*100):null};
 });
 const byTopic=new Map();
 for(const w of langWords){
  const topic=w.topic||'Мои слова',activeMistake=Boolean(s.mistakes[w.id]?.active),shortInterval=Boolean(s.reviews[w.id]&&s.reviews[w.id].interval<=1);
  if(!activeMistake&&!shortInterval)continue;
  const cur=byTopic.get(topic)||{topic,mistakes:0,dueSoon:0};
  if(activeMistake)cur.mistakes++;if(shortInterval)cur.dueSoon++;
  byTopic.set(topic,cur);
 }
 const weakTopics=[...byTopic.values()].sort((a,b)=>(b.mistakes*3+b.dueSoon)-(a.mistakes*3+a.dueSoon)).slice(0,3);
 const activeMistakes=langWords.filter(w=>s.mistakes[w.id]?.active).length;
 const dueNow=forecast[0].due+newAvailable;
 const nextLesson=courseLessons.find(l=>!s.completed[l.id]);
 const recommendation=activeMistakes>0
  ?{title:'Закрыть активные ошибки',detail:`Слов с недавними ошибками: ${activeMistakes}. Короткая сессия уберёт пробелы.`,action:'recovery'}
  :forecast[0].due>=4
  ?{title:'Поддержать интервальную память',detail:`Подошёл срок повторения для ${forecast[0].due} карточек.`,action:'flash'}
  :nextLesson
  ?{title:`Пройти тему «${nextLesson.title}»`,detail:`Следующий шаг курса «${courses.find(c=>c.id===lang)?.name}».`,action:'learn'}
  :{title:'Закрепить скорость в Блице',detail:'Все базовые темы пройдены — проверь реакцию за 60 секунд.',action:'blitz'};
 return {language:lang,forecast,newAvailable,dueNow,activeMistakes,skills,weakTopics,recommendation};
}

export function formatVocabularyExport(rawState,lang='en',format='tsv',now=Date.now()){
 const s=validateState(rawState),useLang=courses.some(c=>c.id===lang)?lang:s.language;
 const list=[...words,...s.customWords].filter(w=>w.lang===useLang);
 const sep=format==='csv'?';':'\t';
 const cell=v=>{
  const clean=String(v??'').replace(/[\r\n\t]+/g,' ').trim();
  return format==='csv'?`"${clean.replace(/"/g,'""')}"`:clean;
 };
 const header=['Слово','Перевод','Произношение','Тема','Статус SRS','Интервал (дн.)'].map(cell).join(sep);
 const rows=list.map(w=>{
  const r=s.reviews[w.id],status=s.mistakes[w.id]?.active?'Ошибка':!r?'Новое':r.due<=now?'Пора повторить':'На интервале';
  return [w.word,w.translation,w.hint||'',w.topic||'Мои слова',status,r?String(r.interval):'0'].map(cell).join(sep);
 });
 return (format==='csv'?'\uFEFF':'')+[header,...rows].join('\n')+'\n';
}

export function createFeatures({DB,origin,auth}){
 async function readSmallJson(request,max=260000){
  if(!request.headers.get('content-type')?.startsWith('application/json'))return {error:json({error:'Нужен JSON.'},415)};
  try{
   let size=0;const chunks=[];
   for await(const part of request.body){size+=part.length;if(size>max)return {error:json({error:'Слишком большой запрос.'},413)};chunks.push(part);}
   return {body:JSON.parse(Buffer.concat(chunks).toString('utf8'))};
  }catch{return {error:json({error:'Не удалось прочитать JSON.'},400)};}
 }

 async function saveSnapshot(userId,{note='Автосохранение облака',force=false}={}){
  if(!DB?.get||!userId)return null;
  const row=await DB.get('SELECT state_json,revision,updated_at FROM accounts WHERE user_id=?',userId);
  if(!row)return null;
  if(!force){
   const latest=await DB.get('SELECT revision,created_at FROM account_snapshots WHERE user_id=? ORDER BY created_at DESC LIMIT 1',userId);
   if(latest&&(Number(latest.revision)===Number(row.revision)||Date.now()-Date.parse(latest.created_at)<300000))return null;
  }
  const state=cloudState(JSON.parse(row.state_json)),id=randomUUID(),createdAt=new Date().toISOString();
  const cleanNote=String(note||'Точка возврата').replace(/\p{Cc}/gu,' ').trim().slice(0,80)||'Точка возврата';
  const lessonsCount=Object.keys(state.completed||{}).length;
  await DB.run('INSERT INTO account_snapshots (id,user_id,revision,xp,lessons_count,language,note,state_json,created_at) VALUES (?,?,?,?,?,?,?,?,?)',id,userId,Number(row.revision),state.xp,lessonsCount,state.language,cleanNote,row.state_json,createdAt);
  await DB.run('DELETE FROM account_snapshots WHERE user_id=? AND id NOT IN (SELECT id FROM account_snapshots WHERE user_id=? ORDER BY created_at DESC LIMIT 10)',userId,userId);
  return {id,revision:Number(row.revision),xp:state.xp,lessonsCount,language:state.language,note:cleanNote,createdAt};
 }

 async function handle(request){
  const url=new URL(request.url);
  if(url.pathname==='/api/account/snapshots'){
   const current=await auth.user(request);if(!current)return json({error:'Войди в аккаунт.'},401);
   if(request.method==='GET'){
    const rows=await DB.all('SELECT id,revision,xp,lessons_count,language,note,created_at FROM account_snapshots WHERE user_id=? ORDER BY created_at DESC LIMIT 10',current.id);
    return json({snapshots:rows.map(r=>({id:r.id,revision:Number(r.revision),xp:Number(r.xp),lessonsCount:Number(r.lessons_count),language:r.language,note:r.note,createdAt:r.created_at}))});
   }
   if(request.method==='POST'){
    if(request.headers.get('origin')!==origin)return json({error:'Недопустимый источник запроса.'},403);
    const parsed=await readSmallJson(request,4096);if(parsed.error)return parsed.error;
    const snap=await saveSnapshot(current.id,{note:parsed.body?.note||'Ручная точка возврата',force:true});
    if(!snap)return json({error:'Сначала создай облачный профиль.'},404);
    await auth.recordAudit?.(current.id,'Создана точка возврата',`Версия #${snap.revision}, ${snap.xp} XP`);
    return json({snapshot:snap},201);
   }
   return json({error:'Метод не поддерживается.'},405);
  }
  if(url.pathname==='/api/account/snapshots/restore'){
   if(request.method!=='POST')return json({error:'Нужен POST.'},405);
   if(request.headers.get('origin')!==origin)return json({error:'Недопустимый источник запроса.'},403);
   const current=await auth.user(request);if(!current)return json({error:'Войди в аккаунт.'},401);
   const parsed=await readSmallJson(request,4096);if(parsed.error)return parsed.error;
   const snapshotId=typeof parsed.body?.snapshotId==='string'?parsed.body.snapshotId.trim():'';
   if(!/^[a-f0-9-]{36}$/i.test(snapshotId))return json({error:'Некорректный идентификатор снимка.'},400);
   const snap=await DB.get('SELECT * FROM account_snapshots WHERE id=? AND user_id=?',snapshotId,current.id);
   if(!snap)return json({error:'Точка возврата не найдена.'},404);
   const validState=cloudState(JSON.parse(snap.state_json)),serialized=JSON.stringify(validState),now=new Date().toISOString();
   const updated=await DB.transaction(async tx=>{
    await tx.run('UPDATE accounts SET state_json=?,revision=revision+1,updated_at=? WHERE user_id=?',serialized,now,current.id);
    return tx.get('SELECT * FROM accounts WHERE user_id=?',current.id);
   });
   if(!updated)return json({error:'Профиль не найден.'},404);
   await auth.recordAudit?.(current.id,'Восстановлена точка возврата',`Из снимка #${snap.revision} (${snap.xp} XP)`);
   return json({ok:true,account:{state:validState,revision:Number(updated.revision),createdAt:updated.created_at,updatedAt:updated.updated_at}});
  }
  if(url.pathname==='/api/insights'){
   if(request.method==='GET'){
    const current=await auth.user(request);if(!current)return json({error:'Войди в аккаунт или передай локальный прогресс.'},401);
    const row=await DB.get('SELECT state_json FROM accounts WHERE user_id=?',current.id);
    if(!row)return json({error:'Профиль ещё не создан.'},404);
    return json(computeInsights(JSON.parse(row.state_json)));
   }
   if(request.method==='POST'){
    if(request.headers.get('origin')!==origin)return json({error:'Недопустимый источник запроса.'},403);
    const parsed=await readSmallJson(request,MAX_INSIGHTS_BYTES);if(parsed.error)return parsed.error;
    try{return json(computeInsights(parsed.body?.state));}catch(e){return json({error:e.message||'Некорректные данные прогресса.'},400);}
   }
   return json({error:'Метод не поддерживается.'},405);
  }
  if(url.pathname==='/api/vocabulary/export'&&request.method==='GET'){
   const current=await auth.user(request);if(!current)return json({error:'Войди в аккаунт для серверного экспорта.'},401);
   const row=await DB.get('SELECT state_json FROM accounts WHERE user_id=?',current.id);
   if(!row)return json({error:'Профиль не найден.'},404);
   const state=JSON.parse(row.state_json),lang=courses.some(c=>c.id===url.searchParams.get('lang'))?url.searchParams.get('lang'):state.language;
   const format=url.searchParams.get('format')==='csv'?'csv':'tsv';
   const content=formatVocabularyExport(state,lang,format);
   return new Response(content,{status:200,headers:{
    'Content-Type':format==='csv'?'text/csv; charset=utf-8':'text/tab-separated-values; charset=utf-8',
    'Content-Disposition':`attachment; filename="adenly-vocabulary-${lang}.${format}"`,
    'Cache-Control':'private, no-store',
    'X-Content-Type-Options':'nosniff'
   }});
  }
  return null;
 }

 return {handle,saveSnapshot};
}
const MAX_INSIGHTS_BYTES=1_600_000;
