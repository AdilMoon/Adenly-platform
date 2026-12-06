import {lessons,words} from './content.mjs';

export const missionDefinitions=[
 {id:'lesson',title:'Продвинь маршрут',description:'Заверши один урок',target:1,action:'learn'},
 {id:'answers',title:'Проверь себя',description:'Ответь на 8 вопросов',target:8,action:'daily'},
 {id:'cards',title:'Закрепи слова',description:'Повтори 6 разных карточек',target:6,action:'flash'}
];
export const initialGame=()=>({days:{},achievements:{}});
const isRecord=x=>x&&typeof x==='object'&&!Array.isArray(x);
const validDay=d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
const count=n=>Number.isInteger(n)&&n>=0&&n<=1e6;
const achievementIds=['first','words','perfect','stars','rhythm','week','lessons','course','explorer','polyglot','dialogues','listener','speaker','blitz','reader','answers'];
export function validateGame(raw,customWords=[]){
 if(raw===undefined)return initialGame();
 if(!isRecord(raw)||!isRecord(raw.days)||!isRecord(raw.achievements)||Object.keys(raw.days).length>4000)throw Error('Неверный формат игровых достижений.');
 if(raw.freezes!==undefined&&(!Number.isInteger(raw.freezes)||raw.freezes<0||raw.freezes>2))throw Error('Неверный запас заморозки серии.');
 if(raw.bestBlitz!==undefined&&(!Number.isInteger(raw.bestBlitz)||raw.bestBlitz<0||raw.bestBlitz>300))throw Error('Неверный рекорд блица.');
 if(raw.frozenDays!==undefined&&(!Array.isArray(raw.frozenDays)||raw.frozenDays.length>4000||raw.frozenDays.some(d=>!validDay(d))||new Set(raw.frozenDays).size!==raw.frozenDays.length))throw Error('Неверные даты заморозки серии.');
 const known=new Set([...words.map(w=>w.id),...customWords.map(w=>w.id)]),days={};
 for(const [key,d] of Object.entries(raw.days)){
  if(!validDay(key)||!isRecord(d)||![d.answers,d.correct,d.practiceXp].every(count)||d.correct>d.answers||d.practiceXp>120||!Array.isArray(d.words)||d.words.length>10000||d.words.some(id=>!known.has(id))||new Set(d.words).size!==d.words.length||!Array.isArray(d.claimed)||new Set(d.claimed).size!==d.claimed.length||d.claimed.some(id=>!missionDefinitions.some(m=>m.id===id)))throw Error('Повреждены задания на день.');
  days[key]={answers:d.answers,correct:d.correct,practiceXp:d.practiceXp,words:[...d.words],claimed:[...d.claimed]};
 }
 if(Object.entries(raw.achievements).some(([id,date])=>!achievementIds.includes(id)||!validDay(date)))throw Error('Повреждена коллекция достижений.');
 return {days,achievements:{...raw.achievements},...(raw.freezes?{freezes:raw.freezes}:{}),...(raw.bestBlitz?{bestBlitz:raw.bestBlitz}:{}),...(raw.frozenDays?.length?{frozenDays:[...raw.frozenDays]}:{})};
}
const emptyDay=()=>({answers:0,correct:0,practiceXp:0,words:[],claimed:[]});
export function levelProgress(xp){
 const level=1+Math.floor((Math.sqrt(9+4*xp/25)-3)/2),start=25*(level-1)*(level+2),next=25*level*(level+3);
 const rank=level>=15?'Хранитель языков':level>=12?'Полиглот в пути':level>=10?'Мастер диалога':level>=8?'Путешественник':level>=6?'Голос маршрута':level>=5?'Собеседник':level>=3?'Искатель слов':'Первый шаг';
 return {level,rank,start,next,current:xp-start,required:next-start,remaining:next-xp,percent:Math.round((xp-start)/(next-start)*100)};
}
export function dailyMissions(state,key){
 const d=state.game?.days[key]||emptyDay(),values={lesson:state.activity[key]?.lessons||0,answers:d.answers,cards:d.words.length};
 return missionDefinitions.map(m=>({...m,value:Math.min(m.target,values[m.id]),complete:values[m.id]>=m.target,claimed:d.claimed.includes(m.id),reward:20}));
}
export function longestStreak(activity,frozenDays=[]){
 const active=d=>validDay(d)&&((activity[d]?.minutes||0)>0||(activity[d]?.lessons||0)>0||(activity[d]?.xp||0)>0);
 const frozen=new Set((frozenDays||[]).filter(validDay)),allDates=[...new Set([...Object.keys(activity).filter(active),...frozen])].sort();
 let best=0,run=0,previous=-Infinity;
 for(const date of allDates){const n=Date.parse(date)/86400000;run=n===previous+1?run+(active(date)?1:0):(active(date)?1:0);best=Math.max(best,run);previous=n;}return best;
}
export function applyStreakFreeze(state,now=new Date()){
 const freezes=state.game?.freezes||0;if(freezes<1)return state;
 const fmt=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
 const y=new Date(now.getFullYear(),now.getMonth(),now.getDate()-1),p=new Date(now.getFullYear(),now.getMonth(),now.getDate()-2);
 const yKey=fmt(y),pKey=fmt(p),frozen=new Set(state.game?.frozenDays||[]);
 const hasAct=k=>Boolean(state.activity[k]&&((state.activity[k].minutes||0)>0||(state.activity[k].lessons||0)>0||(state.activity[k].xp||0)>0));
 if(hasAct(yKey)||frozen.has(yKey)||!hasAct(pKey))return state;
 const s=structuredClone(state);s.game=validateGame(s.game,s.customWords);
 const nextFreezes=(s.game.freezes||0)-1;if(nextFreezes>0)s.game.freezes=nextFreezes;else delete s.game.freezes;
 s.game.frozenDays=[...(s.game.frozenDays||[]),yKey].sort();
 return s;
}
export function weekProgress(activity,key){
 const today=new Date(key+'T12:00:00Z'),offset=(today.getUTCDay()+6)%7,monday=Date.parse(key)-offset*86400000;
 const days=Array.from({length:7},(_,i)=>{const date=new Date(monday+i*86400000).toISOString().slice(0,10),a=activity[date];return {date,active:Boolean(a&&(a.minutes>0||a.lessons>0||a.xp>0)),today:date===key};});
 return {days,active:days.filter(d=>d.active).length,target:3};
}
const starsOf=score=>!Number.isFinite(score)?0:score>=.999?3:score>=.8?2:1;
export function achievementsFor(state){
 const completed=Object.keys(state.completed),reviewed=Object.keys(state.reviews).length,best=longestStreak(state.activity,state.game?.frozenDays),correct=Object.values(state.game?.days||{}).reduce((sum,d)=>sum+d.correct,0);
 const coursesCount=new Set(completed.map(id=>lessons.find(l=>l.id===id)?.lang).filter(Boolean)).size,finished=new Set(lessons.map(l=>l.lang));
 const full=[...finished].filter(lang=>lessons.filter(l=>l.lang===lang).every(l=>state.completed[l.id])).length;
 const perfect=Object.values(state.completed).some(x=>x.score===1)||state.sessions.some(x=>x.total>=6&&x.correct===x.total);
 const totalStars=Object.values(state.completed).reduce((n,x)=>n+starsOf(x?.score),0);
 const sessions=state.sessions||[],dialogueCount=sessions.filter(x=>x.mode==='dialogue').length,listenCount=sessions.filter(x=>x.mode==='listening').length,speakCount=sessions.filter(x=>x.mode==='speaking').length,storyCount=sessions.filter(x=>x.mode==='story').length;
 const bestBlitz=Math.max(state.game?.bestBlitz||0,...sessions.filter(x=>x.mode==='blitz').map(x=>x.correct));
 return [
  ['first','Первый разговор','Заверши первый урок',completed.length,1,'уроков','learn','book'],
  ['words','Слова с тобой','Повтори 10 разных слов',reviewed,10,'слов','flash','cards'],
  ['perfect','Точно в цель','Заверши 6 или больше вопросов без ошибок',Number(perfect),1,'занятий','daily','star'],
  ['stars','Мастерство маршрута','Собери 9 звёзд в уроках',totalStars,9,'звёзд','learn','trophy'],
  ['rhythm','Поймай ритм','Занимайся 3 дня подряд',best,3,'дней подряд','daily','flame'],
  ['week','Неделя с языком','Занимайся 7 дней подряд',best,7,'дней подряд','daily','flame'],
  ['lessons','Шаг за шагом','Пройди 5 разных уроков',completed.length,5,'уроков','learn','book'],
  ['course','Первый маршрут','Заверши один вводный курс целиком',full,1,'курсов','learn','trophy'],
  ['explorer','Новые горизонты','Пройди хотя бы один урок на 2 языках',coursesCount,2,'языков','courses','globe'],
  ['polyglot','Гражданин мира','Начни изучение 4 разных языков',coursesCount,4,'языков','courses','globe'],
  ['dialogues','Живой собеседник','Заверши 3 ситуативных диалога',dialogueCount,3,'диалогов','dialogue','chat'],
  ['listener','Чуткий слух','Пройди 3 тренировки аудирования',listenCount,3,'тренировок','listening','headphones'],
  ['speaker','Свободный голос','Заверши 3 практики в Спикинг-студии',speakCount,3,'практик','speaking','mic'],
  ['blitz','Молниеносный ответ','Дай 10 верных ответов за минуту в Блице',bestBlitz,10,'ответов','blitz','bolt'],
  ['reader','Чтение в контексте','Прочитай 3 истории с проверкой смысла',storyCount,3,'историй','story','book'],
  ['answers','Сотня ответов','Дай 100 верных ответов',correct,100,'верных ответов','daily','star']
 ].map(([id,title,description,value,target,unit,action,icon])=>({id,title,description,value:Math.min(target,value),target,unit,action,icon,unlocked:!!state.game?.achievements[id]||value>=target,date:state.game?.achievements[id]||null}));
}
export function applyGameSession(state,{mode,total=0,correct=0,reviewIds=[],maxCombo=0},key){
 if(!validDay(key)||!['lesson','daily','recovery','typing','listening','placement','flash','pairs','dialogue','speaking','blitz','story'].includes(mode)||!count(total)||!count(correct)||correct>total||!count(maxCombo))throw Error('Неверный результат занятия.');
 const s=structuredClone(state);s.game=validateGame(s.game,s.customWords);const d=s.game.days[key]||emptyDay();s.game.days[key]=d;
 const known=new Set([...words,...s.customWords].map(w=>w.id));if(!Array.isArray(reviewIds)||reviewIds.some(id=>!known.has(id)))throw Error('Неизвестная карточка.');
 const oldWords=d.words.length;d.words=[...new Set([...d.words,...reviewIds])];
 d.answers+=total;d.correct+=correct;
 let newBestBlitz=false;
 if(mode==='blitz'&&correct>(s.game.bestBlitz||0)){s.game.bestBlitz=correct;newBestBlitz=true;}
 const comboBonus=maxCombo>=6?10:maxCombo>=4?5:0;
 // Personal rewards only: a daily cap limits XP from restarting the same practice.
 const rawPractice=mode==='lesson'?comboBonus:mode==='placement'?0:mode==='flash'?Math.max(0,Math.min(24,d.words.length)-Math.min(24,oldWords)):correct*3+comboBonus;
 const practice=mode==='flash'?rawPractice:Math.max(0,Math.min(rawPractice,120-d.practiceXp));
 if(mode!=='flash')d.practiceXp+=practice;
 const missions=dailyMissions(s,key).filter(m=>m.complete&&!m.claimed);d.claimed.push(...missions.map(m=>m.id));
 let freezeEarned=false;
 if(missions.length>0&&d.claimed.length===missionDefinitions.length&&(s.game.freezes||0)<2){s.game.freezes=(s.game.freezes||0)+1;freezeEarned=true;}
 const earned=practice+missions.reduce((sum,m)=>sum+m.reward,0);s.xp+=earned;
 const a=s.activity[key]||{xp:0,minutes:0,lessons:0};a.xp+=earned;s.activity[key]=a;
 for(const badge of achievementsFor(s))if(badge.unlocked&&!s.game.achievements[badge.id])s.game.achievements[badge.id]=key;
 return {state:s,earned,practice,comboBonus:Math.min(comboBonus,practice),missions,freezeEarned,newBestBlitz};
}
