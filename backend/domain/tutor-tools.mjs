import {courses,words,createRng,shuffle} from '../../dist/content.mjs';
import {normalize} from '../../dist/engine.mjs';

export const roleplayScenarios={
 cafe:{title:'Кафе',titleKk:'Кафе',role:'официант в уютной кофейне',roleKk:'жайлы кофехана даяшысы',prompt:'заказ напитка и счёта',promptKk:'сусын мен шот сұрау',topic:'В кафе'},
 station:{title:'Вокзал',titleKk:'Вокзал',role:'кассир на железнодорожном вокзале',roleKk:'теміржол вокзалының кассирі',prompt:'покупка билета и выбор платформы',promptKk:'билет алу және платформаны табу',topic:'Путешествия'},
 intro:{title:'Знакомство',titleKk:'Танысу',role:'новый собеседник в языковом клубе',roleKk:'тіл клубындағы жаңа таныс',prompt:'знакомство, имя и откуда вы',promptKk:'танысу, есім және қайдан екеніңіз',topic:'Знакомство'},
 hotel:{title:'Отель',titleKk:'Қонақүй',role:'администратор на стойке регистрации отеля',roleKk:'қонақүй ресепшн әкімшісі',prompt:'бронь номера, паспорт и время выезда',promptKk:'бөлме броны, төлқұжат және шығу уақыты',topic:'Путешествия'},
 airport:{title:'Аэропорт',titleKk:'Әуежай',role:'сотрудник регистрации в аэропорту',roleKk:'әуежай тіркеу қызметкері',prompt:'посадочный талон, багаж и выход на посадку',promptKk:'отырғызу талоны, багаж және шығу гейті',topic:'Путешествия'},
 doctor:{title:'Врач',titleKk:'Дәрігер',role:'врач в поликлинике',roleKk:'емхана дәрігері',prompt:'самочувствие, помощь и простые симптомы',promptKk:'көңіл-күй, көмек және негізгі сұрақтар',topic:'Первые слова'},
 interview:{title:'Собеседование',titleKk:'Сұхбат',role:'HR-менеджер на дружеском собеседовании',roleKk:'HR-менеджер (жұмыс сұхбаты)',prompt:'опыт, работа каждый день и расписание',promptKk:'тәжірибе, күнделікті жұмыс және кесте',topic:'Мой день'},
 shop:{title:'Магазин',titleKk:'Дүкен',role:'продавец-консультант в магазине',roleKk:'дүкен кеңесшісі',prompt:'цена, оплата картой и часы работы',promptKk:'баға, картамен төлеу және жұмыс уақыты',topic:'Покупки и числа'}
};

export const difficultyLevels=new Set(['A1','A2','B1']);

const politeMarkers={
 en:{casual:'Maybe ',polite:', please'},
 es:{casual:'',polite:', por favor'},
 fr:{casual:'',polite:', s’il vous plaît'},
 de:{casual:'',polite:', bitte'},
 it:{casual:'',polite:', per favore'},
 tr:{casual:'',polite:', lütfen'}
};

const topicKeywords=[
 {keys:['кафе','кофе','еда','ресторан','cafe','дәмхана'],topic:'В кафе'},
 {keys:['вокзал','путешеств','билет','отель','аэропорт','airport','hotel','station','саяхат','әуежай','қонақүй'],topic:'Путешествия'},
 {keys:['город','музей','парк','дорог','city','қала'],topic:'В городе'},
 {keys:['знаком','привет','имя','intro','таныс'],topic:'Знакомство'},
 {keys:['день','работ','утро','собеседован','interview','күн','жұмыс','сұхбат'],topic:'Мой день'},
 {keys:['покуп','магазин','цена','числ','shop','дүкен','сатып'],topic:'Покупки и числа'},
 {keys:['врач','здоров','доктор','помощ','doctor','дәрігер'],topic:'Первые слова'}
];

export function sanitizeProfileContext(raw){
 const src=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};
 const num=(v,min,max,def)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Math.round(Number(v)))):def;
 return {
  level:num(src.level,1,99,1),
  xp:num(src.xp,0,1000000,0),
  streakDays:num(src.streakDays,0,3650,0),
  completedCount:num(src.completedCount,0,100,0),
  totalLessons:num(src.totalLessons,1,50,7),
  goalMinutes:num(src.goalMinutes,5,60,15)
 };
}

function findTopicMatches(lang,topic=''){
 const pool=words.filter(w=>w.lang===lang);
 const q=String(topic||'').trim().toLowerCase();
 if(!q)return pool.slice(0,6);
 const direct=pool.filter(w=>w.topic.toLowerCase().includes(q)||w.translation.toLowerCase().includes(q)||w.word.toLowerCase().includes(q));
 if(direct.length>=4)return direct.slice(0,6);
 const mapped=topicKeywords.find(entry=>entry.keys.some(k=>q.includes(k)))?.topic;
 const byTopic=mapped?pool.filter(w=>w.topic===mapped):[];
 const seen=new Set();
 const combined=[...direct,...byTopic,...pool].filter(w=>{if(seen.has(w.id))return false;seen.add(w.id);return true;});
 return combined.slice(0,6);
}

export function buildTopicVocab({lang,topic='',difficulty='A1',uiLang='ru'}){
 const course=courses.find(c=>c.id===lang)||courses[0];
 const items=findTopicMatches(course.id,topic);
 const label=topic.trim()||(items[0]?.topic||'Базовая лексика');
 const cards=items.map(w=>({word:w.word,translation:w.translation,hint:w.hint||'',topic:w.topic}));
 const lines=cards.map(c=>`• **${c.word}** [${c.hint}] — ${c.translation}`).join('\n');
 const header=uiLang==='kk'
  ?`«${label}» тақырыбы бойынша негізгі сөздер (${course.name}, ${difficulty}):`
  :`Подборка фраз по теме «${label}» (${course.name}, ${difficulty}):`;
 const tip=uiLang==='kk'
  ?'Қажет сөзді «+ Сөздікке» батырмасымен жеке жинағыңа қос.'
  :'Добавь нужные фразы в свой словарь кнопкой «+ В словарь» ниже.';
 return {reply:`${header}\n${lines}\n\n${tip}`,speak:cards.slice(0,3).map(c=>c.word).join('. '),cards};
}

export function buildMiniQuiz({lang,topic='',weakWords=[],difficulty='A1',uiLang='ru'}){
 const course=courses.find(c=>c.id===lang)||courses[0];
 const pool=words.filter(w=>w.lang===course.id);
 const topicPool=topic.trim()?findTopicMatches(course.id,topic):pool;
 const seen=new Set();
 const targets=[...weakWords,...topicPool,...pool].filter(w=>{if(!w||seen.has(w.id))return false;seen.add(w.id);return true;}).slice(0,3);
 const rand=createRng(targets.reduce((acc,w,i)=>acc+w.word.length*(i+1),17));
 const quiz=targets.map((w,idx)=>{
  const distractorSeen=new Set([w.translation.toLowerCase()]);
  const distractors=shuffle(pool,rand).filter(x=>{
   const k=x.translation.toLowerCase();
   if(x.id===w.id||distractorSeen.has(k))return false;
   distractorSeen.add(k);
   return true;
  }).slice(0,3).map(x=>x.translation);
  const options=shuffle([w.translation,...distractors],rand);
  const prompt=uiLang==='kk'
   ?`${idx+1}. «${w.word}» фразасының аудармасы қандай?`
   :`${idx+1}. Что означает «${w.word}»?`;
  const explanation=uiLang==='kk'
   ?`«${w.word}» [${w.hint}] → «${w.translation}» (${w.topic}).`
   :`«${w.word}» [${w.hint}] переводится как «${w.translation}» (тема: ${w.topic}).`;
  return {id:w.id||`q-${idx}`,prompt,word:w.word,hint:w.hint||'',options,answer:w.translation,explanation};
 });
 const intro=uiLang==='kk'
  ?`${course.name} тілінен ${quiz.length} сұрақтық шағын тест (${difficulty}) дайын — төмендегі нұсқаны таңда:`
  :`Мини-тест из ${quiz.length} вопросов по языку ${course.name} (${difficulty}) — выбирай ответы прямо в карточках ниже:`;
 return {reply:intro,speak:quiz[0]?.word||course.greeting,quiz};
}

export function buildRegisterTranslation({lang,message='',difficulty='A1',uiLang='ru'}){
 const course=courses.find(c=>c.id===lang)||courses[0];
 const pool=words.filter(w=>w.lang===course.id);
 const q=normalize(message,'ru');
 const hit=pool.find(w=>normalize(w.translation,'ru')===q||normalize(w.word,course.locale)===q||normalize(w.translation,'ru').includes(q)||normalize(w.word,course.locale).includes(q));
 const target=hit?hit.word:message.trim();
 const hint=hit?` [${hit.hint}]`:'';
 const meaning=hit?hit.translation:message.trim();
 const mk=politeMarkers[course.id]||politeMarkers.en;
 const casual=`${mk.casual}${target}`.trim();
 const polite=target.toLowerCase().includes(mk.polite.replace(/^,\s*/,''))?target:`${target}${mk.polite}`;
 const reply=uiLang==='kk'
  ?`«${meaning}» фразасының 3 стилі (${course.name}, ${difficulty}):\n1) Достық / еркін: «${casual}»${hint}\n2) Бейтарап: «${target}»\n3) Сыпайы: «${polite}»`
  :`Разбор в 3 регистрах (${course.name}, ${difficulty}) для «${meaning}»:\n1) Разговорный: «${casual}»${hint}\n2) Нейтральный: «${target}»\n3) Вежливый: «${polite}»`;
 return {reply,speak:polite};
}

export function buildWeeklyPlan({lang,profileContext={},weakWords=[],difficulty='A1',uiLang='ru'}){
 const course=courses.find(c=>c.id===lang)||courses[0];
 const p=sanitizeProfileContext(profileContext);
 const nextUnit=course.units[Math.min(p.completedCount,course.units.length-1)]?.[0]||course.units[0][0];
 const reviewUnit=course.units[Math.max(0,p.completedCount-1)]?.[0]||nextUnit;
 const focusWords=weakWords.length?weakWords.slice(0,3).map(w=>`«${w.word}»`).join(', '):(uiLang==='kk'?'күнделікті негізгі сөздер':'ключевые фразы урока');
 const reply=uiLang==='kk'
  ?`7 күндік жеке жоспар (${course.name} · ${difficulty} · күніне ${p.goalMinutes} мин · Деңгей ${p.level}, серия ${p.streakDays} күн):\n• Дс–Сс: «${nextUnit}» тақырыбын өту және 6 карта қайталау\n• Бс–Жм: қиын сөздерге (${focusWords}) «Қателер» режимі + диктант\n• Сб–Жс: 8 рөлдік диалогтың бірін («Кафе» не «Сапар») ойнап шығу`
  :`Личный план на 7 дней (${course.name} · ${difficulty} · ${p.goalMinutes} мин/день · Уровень ${p.level}, серия ${p.streakDays} дн.):\n• Пн–Вт: пройти модуль «${nextUnit}» и повторить «${reviewUnit}»\n• Ср–Чт: закрыть слабые слова (${focusWords}) через диктант и мини-тесты\n• Пт–Вс: живой диалог по ролям («Кафе» или «Вокзал») и чтение истории`;
 return {reply,speak:course.greeting};
}

export function extractStructuredCards(replyText,lang,defaultTopic='ИИ-подборка'){
 const cards=[];
 const seen=new Set();
 for(const line of String(replyText||'').split(/\r?\n/)){
  const m=line.match(/^\s*(?:[-*•]|\d+\.)?\s*\*\*([^*]{2,90})\*\*(?:\s*\[([^\]]{1,70})\])?\s*[—–\-:]\s*(.{2,140})$/);
  if(!m)continue;
  const word=m[1].trim().slice(0,100);
  const hint=(m[2]||'').trim().slice(0,80);
  const translation=m[3].trim().replace(/\.$/,'').slice(0,150);
  const key=word.toLowerCase();
  if(!word||!translation||seen.has(key))continue;
  seen.add(key);
  cards.push({word,translation,hint,topic:defaultTopic});
  if(cards.length>=6)break;
 }
 if(!cards.length&&lang){
  const q=[...String(replyText||'').matchAll(/«([^»]{2,80})»\s*\(([^)]{2,100})\)/g)];
  for(const m of q){
   const word=m[1].trim().slice(0,100),translation=m[2].trim().slice(0,150);
   if(!seen.has(word.toLowerCase())){seen.add(word.toLowerCase());cards.push({word,translation,hint:'',topic:defaultTopic});}
   if(cards.length>=4)break;
  }
 }
 return cards;
}
