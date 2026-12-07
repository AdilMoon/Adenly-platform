import {randomUUID,randomBytes,createHash} from 'node:crypto';
import {cloudState} from '../dist/progress-data.mjs';
import {validateState,studyPool,streak,masteryStars} from '../dist/engine.mjs';
import {levelProgress} from '../dist/gamification.mjs';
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

export const curatedDecks=[
 {code:'ADN-ENIT',lang:'en',title:'IT и работа в команде',authorName:'Редакция Adenly',importsCount:12,words:[
  {word:'Code review',translation:'Проверка кода',hint:'коуд ревью',topic:'IT и команда'},
  {word:'Deploy to production',translation:'Выкатить в продакшен',hint:'деплой ту продакшн',topic:'IT и команда'},
  {word:'Fix a bug',translation:'Исправить ошибку',hint:'фикс э баг',topic:'IT и команда'},
  {word:'Daily standup',translation:'Короткая планёрка',hint:'дэйли стэндап',topic:'IT и команда'},
  {word:'Pull request',translation:'Запрос на слияние',hint:'пул рикуэст',topic:'IT и команда'}
 ]},
 {code:'ADN-ESFD',lang:'es',title:'Тапас и вечер в городе',authorName:'Редакция Adenly',importsCount:9,words:[
  {word:'Una mesa para dos',translation:'Столик на двоих',hint:'уна меса пара дос',topic:'Гастрономия'},
  {word:'Sin hielo por favor',translation:'Без льда, пожалуйста',hint:'син йело пор фавор',topic:'Гастрономия'},
  {word:'Pan con tomate',translation:'Хлеб с томатами',hint:'пан кон томате',topic:'Гастрономия'},
  {word:'Qué recomiendas',translation:'Что порекомендуешь',hint:'ке рекомьендас',topic:'Гастрономия'},
  {word:'Para llevar',translation:'С собой навынос',hint:'пара йевар',topic:'Гастрономия'}
 ]},
 {code:'ADN-FRCF',lang:'fr',title:'Булочная и утренний кофе',authorName:'Редакция Adenly',importsCount:8,words:[
  {word:'Un croissant chaud',translation:'Тёплый круассан',hint:'эн круассан шо',topic:'Булочная'},
  {word:'Une baguette tradition',translation:'Традиционный багет',hint:'юн багет традисьон',topic:'Булочная'},
  {word:'Sur place ou à emporter',translation:'В зале или с собой',hint:'сюр пляс у а ампорте',topic:'Булочная'},
  {word:'Un café crème',translation:'Кофе со сливками',hint:'эн кафе крем',topic:'Булочная'},
  {word:'Bonne journée',translation:'Хорошего дня',hint:'бон журне',topic:'Булочная'}
 ]},
 {code:'ADN-DETR',lang:'de',title:'Вокзал и пересадка',authorName:'Редакция Adenly',importsCount:7,words:[
  {word:'Welches Gleis',translation:'Какая платформа',hint:'вельхес глайс',topic:'Поезда'},
  {word:'Pünktlich',translation:'Вовремя, по расписанию',hint:'пюнктлихь',topic:'Поезда'},
  {word:'Umsteigen',translation:'Сделать пересадку',hint:'умштайген',topic:'Поезда'},
  {word:'Sitzplatz reservieren',translation:'Забронировать место',hint:'зитцплатц резервирен',topic:'Поезда'},
  {word:'Nächster Halt',translation:'Следующая остановка',hint:'нехстер хальт',topic:'Поезда'}
 ]},
 {code:'ADN-ITAR',lang:'it',title:'Прогулка и джелато',authorName:'Редакция Adenly',importsCount:10,words:[
  {word:'Un gelato piccolo',translation:'Маленькое мороженое',hint:'ун джелато пикколо',topic:'Город'},
  {word:'Che bella vista',translation:'Какой красивый вид',hint:'ке белла виста',topic:'Город'},
  {word:'Ingresso libero',translation:'Свободный вход',hint:'ингрессо либеро',topic:'Город'},
  {word:'Un bicchiere d’acqua',translation:'Стакан воды',hint:'ун биккьере даккуа',topic:'Город'},
  {word:'A più tardi',translation:'До скорого сегодня',hint:'а пью тарди',topic:'Город'}
 ]},
 {code:'ADN-TRBZ',lang:'tr',title:'Чайная и паром',authorName:'Редакция Adenly',importsCount:11,words:[
  {word:'Bir çay lütfen',translation:'Один чай, пожалуйста',hint:'бир чай лютфен',topic:'Стамбул'},
  {word:'Vapur iskelesi',translation:'Причал парома',hint:'вапур искелеси',topic:'Стамбул'},
  {word:'Taze simit',translation:'Свежий симит',hint:'тазе симит',topic:'Стамбул'},
  {word:'Ellerinize sağlık',translation:'Спасибо повару (золотые руки)',hint:'эллеринизе саалык',topic:'Стамбул'},
  {word:'Kolay gelsin',translation:'Лёгкой работы',hint:'колай гельсин',topic:'Стамбул'}
 ]}
];

export function getDailyWord(lang='en',dateStr=''){
 const useLang=courses.some(c=>c.id===lang)?lang:'en';
 const date=/^\d{4}-\d{2}-\d{2}$/.test(String(dateStr))?String(dateStr):new Date().toISOString().slice(0,10);
 const langWords=words.filter(w=>w.lang===useLang);
 let s=createHash('sha256').update(`${date}:${useLang}`).digest().readUInt32BE(0);
 const nextInt=n=>{s=(s*1664525+1013904223)>>>0;return s%n;};
 const pick=langWords[nextInt(langWords.length)];
 const others=[...new Map(langWords.filter(w=>w.translation!==pick.translation).map(w=>[w.translation.toLowerCase(),w.translation])).values()];
 for(let i=others.length-1;i>0;i--){const j=nextInt(i+1);[others[i],others[j]]=[others[j],others[i]];}
 const options=[pick.translation,...others.slice(0,3)];
 for(let i=options.length-1;i>0;i--){const j=nextInt(i+1);[options[i],options[j]]=[options[j],options[i]];}
 const lessonTitle=lessons.find(l=>l.id===pick.id.split('-').slice(0,2).join('-'))?.title||'';
 return {date,lang:useLang,id:pick.id,word:pick.word,translation:pick.translation,hint:pick.hint||'',topic:pick.topic||'',lessonTitle,options};
}

export function buildStudyIcs({lang='en',minutes=15,hour=19}={}){
 const c=courses.find(x=>x.id===lang)||courses[0];
 const dur=Math.min(60,Math.max(5,Number(minutes)||15)),hr=Math.min(23,Math.max(5,Number(hour)||19));
 const d=new Date(),pad=n=>String(n).padStart(2,'0');
 const stamp=`${d.getUTCFullYear()}${pad(d.getUTCMonth()+1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`;
 const startLocal=`${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}T${pad(hr)}0000`;
 return [
  'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Adenly//Language Workbench//RU','CALSCALE:GREGORIAN',
  'BEGIN:VEVENT',`UID:adenly-${c.id}-${dur}@adenly.local`,`DTSTAMP:${stamp}`,
  `DTSTART:${startLocal}`,`DURATION:PT${dur}M`,'RRULE:FREQ=DAILY',
  `SUMMARY:Adenly: ${c.name} (${dur} мин)`,
  `DESCRIPTION:Ежедневная практика языка (${c.name}): один урок\\, интервальные карточки или чтение в контексте.`,
  'END:VEVENT','END:VCALENDAR',''
 ].join('\r\n');
}

function makeDeckCode(){
 const alphabet='23456789ABCDEFGHJKLMNPQRSTUVWXYZ',bytes=randomBytes(4);
 return 'ADN-'+Array.from(bytes,b=>alphabet[b%alphabet.length]).join('');
}

const xmlEsc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export function renderProgressBadgeSvg(rawState,uiLang='ru'){
 const kk=uiLang==='kk';
 const s=validateState(rawState),c=courses.find(x=>x.id===s.language)||courses[0];
 const ls=lessons.filter(l=>l.lang===c.id),done=ls.filter(l=>s.completed[l.id]).length,total=ls.length;
 const stars=ls.reduce((n,l)=>n+masteryStars(s.completed[l.id]?.score),0);
 const lvl=levelProgress(s.xp),days=streak(s.activity,new Date(),s.game?.frozenDays),reviewed=Object.keys(s.reviews).length;
 const pct=total?Math.round(done/total*100):0,barW=Math.round(640*(total?done/total:0));
 const kkCourse={en:'Ағылшын тілі',es:'Испан тілі',fr:'Француз тілі',de:'Неміс тілі',it:'Итальян тілі',tr:'Түрік тілі'};
 const name=xmlEsc(s.name.trim()||(kk?'Зерттеуші':'Исследователь')),courseName=xmlEsc(`${kk?kkCourse[c.id]||c.name:c.name} (${c.native})`),rank=xmlEsc(lvl.rank);
 return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="720" height="360" viewBox="0 0 720 360" role="img" aria-label="${kk?'Прогресс карточкасы':'Карточка прогресса'} ${name}: ${courseName}, ${lvl.level}">
  <rect width="720" height="360" rx="24" fill="#251f42"/>
  <rect x="1" y="1" width="718" height="358" rx="23" fill="none" stroke="#483f72" stroke-width="2"/>
  <rect x="40" y="34" width="32" height="34" rx="9" fill="#635bff"/>
  <text x="56" y="59" text-anchor="middle" fill="#fbfaff" font-family="Segoe UI, Arial, sans-serif" font-size="22" font-weight="700">a</text>
  <text x="84" y="59" fill="#fbfaff" font-family="Segoe UI, Arial, sans-serif" font-size="22" font-weight="700">adenly</text>
  <rect x="520" y="36" width="160" height="30" rx="15" fill="#362e5c"/>
  <text x="600" y="56" text-anchor="middle" fill="#f5a78a" font-family="Segoe UI, Arial, sans-serif" font-size="13" font-weight="700">${xmlEsc(c.flag)} · ${kk?`Деңгей ${lvl.level}`:`Уровень ${lvl.level}`}</text>
  <text x="40" y="114" fill="#fbfaff" font-family="Segoe UI, Arial, sans-serif" font-size="28" font-weight="700">${name}</text>
  <text x="40" y="142" fill="#d0cae8" font-family="Segoe UI, Arial, sans-serif" font-size="16">${courseName} — ${rank}</text>
  <text x="40" y="182" fill="#d0cae8" font-family="Segoe UI, Arial, sans-serif" font-size="14">${kk?`Курс бағыты: ${done} / ${total} сабақ (${pct}%), жұлдыздар ${stars} / ${total*3}`:`Маршрут курса: ${done} из ${total} уроков (${pct}%), звёзд ${stars} / ${total*3}`}</text>
  <rect x="40" y="194" width="640" height="10" rx="5" fill="#3a3261"/>
  ${barW>0?`<rect x="40" y="194" width="${Math.max(10,barW)}" height="10" rx="5" fill="#f5a78a"/>`:''}
  <line x1="40" y1="228" x2="680" y2="228" stroke="#42396a" stroke-width="1"/>
  <text x="40" y="266" fill="#fbfaff" font-family="Segoe UI, Arial, sans-serif" font-size="26" font-weight="700">${s.xp} XP</text>
  <text x="40" y="288" fill="#c0b8dd" font-family="Segoe UI, Arial, sans-serif" font-size="13">${kk?'Жинақталған тәжірибе':'Накоплено опыта'}</text>
  <text x="208" y="266" fill="#fbfaff" font-family="Segoe UI, Arial, sans-serif" font-size="26" font-weight="700">${days} ${kk?'күн':'дн.'}</text>
  <text x="208" y="288" fill="#c0b8dd" font-family="Segoe UI, Arial, sans-serif" font-size="13">${kk?'Ағымдағы серия':'Текущая серия'}</text>
  <text x="376" y="266" fill="#fbfaff" font-family="Segoe UI, Arial, sans-serif" font-size="26" font-weight="700">${reviewed}</text>
  <text x="376" y="288" fill="#c0b8dd" font-family="Segoe UI, Arial, sans-serif" font-size="13">${kk?'Жадтағы сөздер':'Слов в памяти'}</text>
  <text x="544" y="266" fill="#fbfaff" font-family="Segoe UI, Arial, sans-serif" font-size="26" font-weight="700">${stars} ★</text>
  <text x="544" y="288" fill="#c0b8dd" font-family="Segoe UI, Arial, sans-serif" font-size="13">${kk?'Сабақ жұлдыздары':'Звёзд уроков'}</text>
  <text x="40" y="330" fill="#a89fcb" font-family="Segoe UI, Arial, sans-serif" font-size="12">${kk?'Adenly жеке оқу бағыты · CEFR емтиханы емес':'Личный учебный маршрут Adenly · не является экзаменом CEFR'}</text>
</svg>`;
}

export function createFeatures({DB,origin,auth}){
 const deckBuckets=new Map();
 function allowDeckPublish(ip){
  const now=Date.now(),key=createHash('sha256').update(String(ip)).digest('hex'),cur=deckBuckets.get(key);
  for(const [k,v] of deckBuckets)if(v.until<=now)deckBuckets.delete(k);
  if(cur&&cur.count>=15)return false;
  deckBuckets.set(key,{count:(cur?.count||0)+1,until:cur?.until||(now+900000)});
  return true;
 }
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

 async function handle(request,clientIp='unknown'){
  const url=new URL(request.url);
  if(url.pathname==='/api/schedule.ics'&&request.method==='GET'){
   const lang=url.searchParams.get('lang')||'en',minutes=url.searchParams.get('minutes')||'15',hour=url.searchParams.get('hour')||'19';
   return new Response(buildStudyIcs({lang,minutes,hour}),{status:200,headers:{
    'Content-Type':'text/calendar; charset=utf-8',
    'Content-Disposition':'attachment; filename="adenly-study-schedule.ics"',
    'Cache-Control':'no-store',
    'X-Content-Type-Options':'nosniff'
   }});
  }
  if(url.pathname==='/api/decks'||url.pathname.startsWith('/api/decks/')){
   if(url.pathname==='/api/decks'&&request.method==='GET'){
    const current=await auth.user(request);
    const lang=courses.some(c=>c.id===url.searchParams.get('lang'))?url.searchParams.get('lang'):null;
    const dbRows=DB?.all?(lang?await DB.all('SELECT code,user_id,lang,title,author_name,words_json,imports_count,created_at FROM shared_decks WHERE lang=? ORDER BY imports_count DESC,created_at DESC LIMIT 20',lang):await DB.all('SELECT code,user_id,lang,title,author_name,words_json,imports_count,created_at FROM shared_decks ORDER BY imports_count DESC,created_at DESC LIMIT 24')):[];
    const fromDb=dbRows.map(r=>({code:r.code,lang:r.lang,title:r.title,authorName:r.author_name,words:JSON.parse(r.words_json),importsCount:Number(r.imports_count||0),mine:Boolean(current&&r.user_id&&r.user_id===current.id),createdAt:r.created_at}));
    const seen=new Set(fromDb.map(d=>d.code));
    const builtin=curatedDecks.filter(d=>(!lang||d.lang===lang)&&!seen.has(d.code));
    return json({decks:[...fromDb,...builtin]});
   }
   if(url.pathname==='/api/decks'&&request.method==='POST'){
    if(request.headers.get('origin')!==origin)return json({error:'Недопустимый источник запроса.'},403);
    if(!allowDeckPublish(clientIp))return json({error:'Слишком много публикаций. Попробуй позже.'},429);
    const parsed=await readSmallJson(request,32768);if(parsed.error)return parsed.error;
    const b=parsed.body||{},lang=courses.some(c=>c.id===b.lang)?b.lang:'en';
    const title=String(b.title||'').replace(/\p{Cc}/gu,' ').trim().slice(0,60);
    const authorName=String(b.authorName||'Участник Adenly').replace(/\p{Cc}/gu,' ').trim().slice(0,40)||'Участник Adenly';
    if(title.length<2)return json({error:'Укажи название подборки (от 2 символов).'},400);
    const rawWords=Array.isArray(b.words)?b.words.slice(0,60):[];
    const cleanWords=rawWords.map(w=>({
     word:String(w?.word||'').replace(/\p{Cc}/gu,' ').trim().slice(0,100),
     translation:String(w?.translation||'').replace(/\p{Cc}/gu,' ').trim().slice(0,150),
     ...(w?.hint?{hint:String(w.hint).replace(/\p{Cc}/gu,' ').trim().slice(0,80)}:{}),
     topic:String(w?.topic||title).replace(/\p{Cc}/gu,' ').trim().slice(0,60)||title
    })).filter(w=>w.word&&w.translation);
    if(!cleanWords.length)return json({error:'Добавь хотя бы одно слово с переводом.'},400);
    const current=await auth.user(request);
    let code=makeDeckCode();
    for(let attempt=0;attempt<5;attempt++){
     const exists=await DB.get('SELECT code FROM shared_decks WHERE code=?',code);
     if(!exists&&!curatedDecks.some(d=>d.code===code))break;
     code=makeDeckCode();
    }
    const createdAt=new Date().toISOString();
    await DB.run('INSERT INTO shared_decks (code,user_id,lang,title,author_name,words_json,imports_count,created_at) VALUES (?,?,?,?,?,?,0,?)',code,current?.id||null,lang,title,authorName,JSON.stringify(cleanWords),createdAt);
    return json({deck:{code,lang,title,authorName,words:cleanWords,importsCount:0,mine:Boolean(current),createdAt}},201);
   }
   const sub=url.pathname.slice('/api/decks/'.length).split('/');
   const code=decodeURIComponent(sub[0]||'').trim().toUpperCase();
   if(!/^ADN-[A-Z0-9]{4,8}$/.test(code))return json({error:'Неверный код подборки (формат ADN-XXXX).'},400);
   if(sub.length===1&&request.method==='GET'){
    const row=await DB.get('SELECT code,lang,title,author_name,words_json,imports_count,created_at FROM shared_decks WHERE code=?',code);
    if(row)return json({deck:{code:row.code,lang:row.lang,title:row.title,authorName:row.author_name,words:JSON.parse(row.words_json),importsCount:Number(row.imports_count||0),createdAt:row.created_at}});
    const builtin=curatedDecks.find(d=>d.code===code);
    return builtin?json({deck:builtin}):json({error:'Подборка с таким кодом не найдена.'},404);
   }
   if(sub.length===1&&request.method==='DELETE'){
    if(request.headers.get('origin')!==origin)return json({error:'Недопустимый источник запроса.'},403);
    const current=await auth.user(request);if(!current)return json({error:'Войди в аккаунт.'},401);
    const row=await DB.get('SELECT code,user_id,title FROM shared_decks WHERE code=?',code);
    if(!row)return json({error:'Подборка не найдена.'},404);
    if(!row.user_id||row.user_id!==current.id)return json({error:'Удалить подборку может только её автор.'},403);
    await DB.run('DELETE FROM shared_decks WHERE code=? AND user_id=?',code,current.id);
    await auth.recordAudit?.(current.id,'Удалена подборка слов',`${row.code}: ${row.title}`);
    return json({ok:true,code});
   }
   if(sub.length===2&&sub[1]==='import'&&request.method==='POST'){
    if(request.headers.get('origin')!==origin)return json({error:'Недопустимый источник запроса.'},403);
    const row=await DB.get('SELECT code,lang,title,author_name,words_json,imports_count,created_at FROM shared_decks WHERE code=?',code);
    if(row){
     await DB.run('UPDATE shared_decks SET imports_count=imports_count+1 WHERE code=?',code);
     return json({deck:{code:row.code,lang:row.lang,title:row.title,authorName:row.author_name,words:JSON.parse(row.words_json),importsCount:Number(row.imports_count||0)+1,createdAt:row.created_at}});
    }
    const builtin=curatedDecks.find(d=>d.code===code);
    return builtin?json({deck:builtin}):json({error:'Подборка с таким кодом не найдена.'},404);
   }
   return json({error:'Метод не поддерживается.'},405);
  }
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
  if(url.pathname==='/api/daily-word'&&request.method==='GET'){
   return json(getDailyWord(url.searchParams.get('lang')||'en',url.searchParams.get('date')||''));
  }
  if(url.pathname==='/api/badge.svg'){
   let rawState,uiLang=url.searchParams.get('uiLang')==='kk'?'kk':'ru';
   if(request.method==='GET'){
    const current=await auth.user(request);if(!current)return json({error:'Войди в аккаунт или передай локальный прогресс.'},401);
    const row=await DB.get('SELECT state_json FROM accounts WHERE user_id=?',current.id);
    if(!row)return json({error:'Профиль ещё не создан.'},404);
    rawState=JSON.parse(row.state_json);
   }else if(request.method==='POST'){
    if(request.headers.get('origin')!==origin)return json({error:'Недопустимый источник запроса.'},403);
    const parsed=await readSmallJson(request,MAX_INSIGHTS_BYTES);if(parsed.error)return parsed.error;
    rawState=parsed.body?.state;
    if(parsed.body?.uiLang==='kk')uiLang='kk';
   }else return json({error:'Метод не поддерживается.'},405);
   try{
    return new Response(renderProgressBadgeSvg(rawState,uiLang),{status:200,headers:{
     'Content-Type':'image/svg+xml; charset=utf-8',
     'Content-Disposition':'inline; filename="adenly-progress.svg"',
     'Cache-Control':'private, no-store',
     'X-Content-Type-Options':'nosniff'
    }});
   }catch(e){return json({error:e.message||'Некорректные данные прогресса.'},400);}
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
