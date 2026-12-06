import {initialGame,validateGame} from './gamification.mjs';
import {createRng,shuffle,buildBank} from './content.mjs';
export const storageKey='adenly.v1';
export const dayKey=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
export const normalize=(s,locale='ru')=>String(s??'').trim().toLocaleLowerCase(locale).normalize('NFC').replace(/[’‘]/g,"'").replace(/[.!?,;:]+$/g,'').replace(/\s+/g,' ');
export const grade=(answer,accepted,locale='ru')=>accepted.some(a=>normalize(a,locale)===normalize(answer,locale));
export const isActiveDay=a=>Boolean(a&&(a.minutes===undefined||a.minutes>0||a.lessons>0||a.xp>0));
export function initialState(){return {version:1,name:'Исследователь',language:'en',goal:15,completed:{},reviews:{},favorites:[],customWords:[],activity:{},xp:0,onboarded:false,preferences:{theme:'light',speechRate:.85},mistakes:{},sessions:[],game:initialGame()};}
export function validateState(s){
 if(!s||s.version!==1||typeof s.name!=='string'||s.name.length>60||!['en','es','fr','de','it','tr'].includes(s.language)||![5,10,15,20,30].includes(s.goal)||!Number.isFinite(s.xp)||s.xp<0)throw Error('Файл не похож на резервную копию Adenly.');
 for(const key of ['completed','reviews','activity'])if(!s[key]||typeof s[key]!=='object'||Array.isArray(s[key]))throw Error('Повреждены данные прогресса.');
 if(Object.values(s.completed).some(x=>!x||!Number.isFinite(x.score)||x.score<0||x.score>1||!Number.isFinite(Date.parse(x.at))))throw Error('Повреждены результаты уроков.');
 for(const key of ['favorites','customWords'])if(!Array.isArray(s[key]))throw Error('Повреждён словарь.');
 if(s.customWords.length>5000||s.customWords.some(w=>!w||typeof w.id!=='string'||!/^custom-[a-zA-Z0-9-]{1,80}$/.test(w.id)||typeof w.word!=='string'||typeof w.translation!=='string'||w.word.length>100||w.translation.length>150||w.hint!==undefined&&(typeof w.hint!=='string'||w.hint.length>80)||!['en','es','fr','de','it','tr'].includes(w.lang)))throw Error('Неверный формат слов.');
 if(new Set(s.customWords.map(w=>w.id)).size!==s.customWords.length)throw Error('Повторяются идентификаторы слов.');
 if(s.favorites.some(x=>typeof x!=='string')||Object.values(s.reviews).some(r=>!r||!Number.isFinite(r.interval)||r.interval<0||!Number.isFinite(r.due)))throw Error('Неверный формат повторений.');
 if(Object.values(s.activity).some(a=>!a||!Number.isFinite(a.xp)||!Number.isFinite(a.minutes)||!Number.isFinite(a.lessons)||a.xp<0||a.minutes<0||a.lessons<0))throw Error('Неверный формат активности.');
 const preferences=s.preferences??{theme:'light',speechRate:.85},mistakes=s.mistakes??{},sessions=s.sessions??[];
 if(!preferences||!['light','dark'].includes(preferences.theme)||![.65,.85,1].includes(preferences.speechRate))throw Error('Неверные настройки интерфейса.');
 if(!mistakes||typeof mistakes!=='object'||Array.isArray(mistakes)||Object.keys(mistakes).length>10000||Object.entries(mistakes).some(([id,m])=>!validWordId(id)||!m||!Number.isInteger(m.wrong)||m.wrong<0||!Number.isInteger(m.correct)||m.correct<0||typeof m.active!=='boolean'))throw Error('Неверный формат истории ответов.');
 if(!Array.isArray(sessions)||sessions.length>100||sessions.some(x=>!x||!Number.isFinite(Date.parse(x.at))||!['en','es','fr','de','it','tr'].includes(x.language)||!['lesson','listening','placement','recovery','daily','typing','pairs','dialogue','speaking','blitz','story'].includes(x.mode)||!Number.isInteger(x.total)||x.total<1||x.total>100||!Number.isInteger(x.correct)||x.correct<0||x.correct>x.total||!Number.isFinite(x.seconds)||x.seconds<0))throw Error('Неверный формат занятий.');
 return {...s,preferences,mistakes,sessions,game:validateGame(s.game,s.customWords)};
}
const validWordId=id=>/^(?:(?:en|es|fr|de|it|tr)-\d+-\d+|custom-[a-zA-Z0-9-]{1,80})$/.test(id);
export function recordAnswers(state,answers){
 const mistakes={...state.mistakes};
 for(const {id,correct} of answers){if(!validWordId(id)||typeof correct!=='boolean')throw Error('Неверный ответ.');const old=Object.hasOwn(mistakes,id)?mistakes[id]:{wrong:0,correct:0,active:false};mistakes[id]={wrong:old.wrong+Number(!correct),correct:old.correct+Number(correct),active:!correct};}
 return {...state,mistakes};
}
export function enrollWords(state,answers,now=Date.now()){
 const reviews={...state.reviews};
 for(const {id,correct} of answers){
  if(!validWordId(id))continue;
  if(!Object.hasOwn(reviews,id))reviews[id]=schedule(null,correct?'good':'again',now);
  else if(!correct)reviews[id]=schedule(reviews[id],'again',now);
 }
 return {...state,reviews};
}
export function studyPool(state,list,courseLessons=[]){
 const nextLesson=courseLessons.find(l=>!state.completed[l.id])||courseLessons[0];
 const unlockedTopics=new Set(courseLessons.filter(l=>state.completed[l.id]||l.id===nextLesson?.id).map(l=>l.id));
 return list.filter(w=>{
  if(w.lang!==state.language)return false;
  if(w.id.startsWith('custom-')||Object.hasOwn(state.reviews,w.id)||state.mistakes[w.id]?.active)return true;
  const lessonId=w.id.split('-').slice(0,2).join('-');
  return !courseLessons.length||unlockedTopics.has(lessonId);
 });
}
export function recordSession(state,{mode,total,correct,seconds},now=new Date()){
 const s={...state,sessions:[{at:now.toISOString(),language:state.language,mode,total,correct,seconds:Math.max(0,Math.round(seconds))},...(state.sessions||[])].slice(0,100)};
 return validateState(s);
}
export function practiceWords(state,list,mode='daily',now=Date.now()){
 const eligible=list.filter(w=>w.lang===state.language&&(mode!=='recovery'||state.mistakes[w.id]?.active));
 // The daily date rotates equal-priority words; mistakes and due reviews still lead.
 const seed=Number(dayKey(new Date(now)).replaceAll('-',''));
 const score=w=>(state.mistakes[w.id]?.active?1000:0)+(!state.reviews[w.id]||state.reviews[w.id].due<=now?100:0);
 return eligible.map((w,i)=>({w,index:(i+seed)%Math.max(1,eligible.length)})).sort((a,b)=>score(b.w)-score(a.w)||a.index-b.index).slice(0,8).map(x=>x.w);
}
export function practiceQuestions(selected,pool,mode,{seed=1,audio=true}={}){
 const rand=createRng(seed);
 return selected.map((w,i)=>{
  const others=shuffle([...new Map(pool.filter(x=>!grade(x.translation,[w.translation])).map(x=>[normalize(x.translation),x.translation])).values()],rand).slice(0,3);
  if(mode==='listening'){const kind=others.length<3||i%3===2?'dictation':'listen';return {word:w,kind,options:shuffle([w.translation,...others],rand),accepted:[kind==='dictation'?w.word:w.translation]};}
  const canBuild=mode!=='typing'&&mode!=='placement'&&w.word.trim().includes(' ')&&i%4===1&&pool.length>=4;
  if(canBuild){
   const otherPhrases=shuffle(pool.filter(x=>x.id!==w.id&&x.word!==w.word),rand).slice(0,3).map(x=>x.word);
   return {word:w,kind:'build',options:shuffle([w.word,...otherPhrases],rand),bank:buildBank(w,pool,rand),accepted:[w.word]};
  }
  const kind=mode==='typing'?(audio?'dictation':'input'):others.length<3||i%4===2?'input':audio&&mode!=='placement'&&i%4===3?'listen':'choice';
  return {word:w,kind,options:shuffle([w.translation,...others],rand),accepted:[mode==='typing'?w.word:w.translation]};
 });
}
export function buildPairsRound(state,list,seed=Date.now()){
 const rand=createRng(seed),prioritized=practiceWords(state,list,'daily',seed),candidates=[...prioritized,...shuffle(list.filter(w=>w.lang===state.language),rand)];
 const seenWords=new Set(),seenTrans=new Set(),pairs=[];
 for(const w of candidates){
  const kw=normalize(w.word,w.lang),kt=normalize(w.translation);
  if(seenWords.has(kw)||seenTrans.has(kt))continue;
  seenWords.add(kw);seenTrans.add(kt);pairs.push(w);
  if(pairs.length===6)break;
 }
 return {pairs,left:shuffle(pairs.map(w=>({id:w.id,text:w.word})),rand),right:shuffle(pairs.map(w=>({id:w.id,text:w.translation})),rand)};
}
const levenshtein=(a,b)=>{let prev=Array.from({length:b.length+1},(_,j)=>j);for(let i=1;i<=a.length;i++){const cur=[i];for(let j=1;j<=b.length;j++)cur[j]=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));prev=cur;}return prev[b.length];};
const speechTokens=(s,locale)=>normalize(s,locale).replace(/[.,!?;:¿¡«»"()]/g,' ').split(/\s+/).filter(Boolean);
// Word-level LCS with small spelling tolerance: recognisers often drop accents or one letter.
export function speechScore(heard,target,locale='en'){
 const h=speechTokens(heard,locale),t=speechTokens(target,locale),shown=String(target).trim().split(/\s+/);
 const same=(a,b)=>a===b||Math.max(a.length,b.length)>3&&levenshtein(a,b)/Math.max(a.length,b.length)<=.25;
 const dp=Array.from({length:t.length+1},()=>Array(h.length+1).fill(0));
 for(let i=t.length-1;i>=0;i--)for(let j=h.length-1;j>=0;j--)dp[i][j]=same(t[i],h[j])?dp[i+1][j+1]+1:Math.max(dp[i+1][j],dp[i][j+1]);
 const ok=Array(t.length).fill(false);let i=0,j=0;
 while(i<t.length&&j<h.length){if(same(t[i],h[j])){ok[i]=true;i++;j++;}else if(dp[i+1][j]>=dp[i][j+1])i++;else j++;}
 const score=t.length?dp[0][0]/t.length:0,display=shown.length===t.length?shown:t;
 return {score:Math.round(score*100)/100,passed:score>=.8,words:display.map((text,k)=>({text,ok:ok[k]}))};
}
export function schedule(previous,rating,now=Date.now()){
 const interval=rating==='again'?0:rating==='hard'?1:Math.min(90,Math.max(1,Math.round((previous?.interval||0)*2.5)||1));
 return {interval,due:now+(rating==='again'?60000:interval*86400000),count:(previous?.count||0)+1};
}
export function streak(activity,now=new Date(),frozenDays=[]){
 const frozen=new Set(frozenDays);
 let d=new Date(now.getFullYear(),now.getMonth(),now.getDate());let count=0;
 if(!isActiveDay(activity[dayKey(d)])&&!frozen.has(dayKey(d)))d.setDate(d.getDate()-1);
 while(isActiveDay(activity[dayKey(d)])||frozen.has(dayKey(d))){if(isActiveDay(activity[dayKey(d)]))count++;d.setDate(d.getDate()-1);}return count;
}
export const masteryStars=score=>!Number.isFinite(score)?0:score>=.999?3:score>=.8?2:1;
export function finishLesson(state,id,correct,total,seconds,now=new Date()){
 const s=structuredClone(state),first=!s.completed[id],earned=first?Math.round(60+40*correct/total):Math.round(15*correct/total);
 s.completed[id]={score:Math.max(s.completed[id]?.score||0,correct/total),at:now.toISOString()};s.xp+=earned;
 const key=dayKey(now),a=s.activity[key]||{xp:0,minutes:0,lessons:0};a.xp+=earned;a.minutes+=Math.max(1,Math.round(seconds/60));a.lessons++;s.activity[key]=a;return {state:s,earned};
}
