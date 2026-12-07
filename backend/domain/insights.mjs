import {validateState,studyPool} from '../../dist/engine.mjs';
import {courses,lessons,words} from '../../dist/content.mjs';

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
