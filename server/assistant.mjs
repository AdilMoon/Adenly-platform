import {createHash,randomUUID} from 'node:crypto';
import {courses,words,dialogues} from '../dist/content.mjs';
import {normalize} from '../dist/engine.mjs';
import {roleplayScenarios,difficultyLevels,sanitizeProfileContext,buildTopicVocab,buildMiniQuiz,buildRegisterTranslation,buildWeeklyPlan,extractStructuredCards} from '../backend/domain/tutor-tools.mjs';

export {roleplayScenarios};

const hash=v=>createHash('sha256').update(String(v)).digest('hex');
const json=(data,status=200,headers={})=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',...headers}});
const ndjsonHeaders={'Content-Type':'application/x-ndjson; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
const builtin={mode:'builtin',provider:'builtin',model:'adenly-tutor-v1'};
const preferredOllamaModel='qwen3:4b-instruct-2507-q4_K_M';
const ollamaTimeout=55000;
const withTimeout=(signal,ms)=>AbortSignal.any([signal,AbortSignal.timeout(ms)]);

export const grammarGuides={
 en:[
  {title:'Порядок слов в предложении',rule:'В английском строгий порядок: подлежащее + глагол + дополнение.',example:'I like reading [ай лайк ридинг] — Я люблю читать'},
  {title:'Глагол-связка am / is / are',rule:'В английском am / is / are связывают подлежащее с профессией, состоянием или возрастом. В выражении возраста be + число означает точный возраст, даже если years old опущено.',example:'I am a student. She is 30. — Ей 30 лет.'},
  {title:'Артикли a и the',rule:'a — один любой предмет впервые («a cup of coffee»), the — конкретный известный собеседнику («the bill please»).',example:'A cup of coffee / The menu please'},
  {title:'Вежливые вопросы и просьбы',rule:'В вопросах вспомогательный глагол выходит вперёд (Where is…?, Can I…?), а please делает любую фразу мягкой.',example:'Can I pay by card? [кэн ай пэй бай кард]'}
 ],
 es:[
  {title:'Глаголы ser и estar',rule:'Soy (ser) — постоянный факт о себе, estoy/está (estar) — состояние или местоположение сейчас.',example:'Soy estudiante, но Estoy bien / Dónde está el aeropuerto'},
  {title:'Род существительных и артикли',rule:'Мужской род обычно на -o с артиклем el/un (el museo, un café), женский — на -a/-ión с la/una (la cuenta, una reserva).',example:'El parque / La estación'},
  {title:'Местоимения можно опускать',rule:'Окончание глагола уже показывает лицо, поэтому «я» (yo) часто не говорят.',example:'Trabajo cada día — (Я) работаю каждый день'},
  {title:'Ударение и чтение',rule:'Буква h не читается (Hola → [ола]), ll звучит как мягкое «йя» (Me llamo → [ме йямо]), знак ударения показывает ударный слог.',example:'¿Cómo estás? [комо эстас]'}
 ],
 fr:[
  {title:'Слияние с гласной (апостроф)',rule:'Артикли le/la и частица je/de сокращаются перед гласной или немой h.',example:"L’addition, De l’eau, J’ai faim [же фэн]"},
  {title:'Выражения с глаголом avoir («иметь»)',rule:'Голод и потребность во французском выражаются через «я имею», а не «я есть».',example:"J’ai faim (я голоден), J’ai besoin d’aide (мне нужна помощь)"},
  {title:'Вежливые формы в городе и кафе',rule:'Bonjour всегда открывает обращение к незнакомому человеку; s’il vous plaît добавляется к любой просьбе.',example:"Un billet s’il vous plaît [эн бийе силь ву пле]"},
  {title:'Носовые гласные и немые окончания',rule:'Конечные -s, -t, -d, -x обычно не произносятся, а сочетания on/an/in дают мягкий носовой звук.',example:'Bon voyage [бон вуаяж], Tout droit [ту друа]'}
 ],
 de:[
  {title:'Все существительные — с заглавной буквы',rule:'В немецком любое существительное пишется с большой буквы и имеет один из трёх родов: der (м), die (ж), das (ср).',example:'Der Bahnhof, Die Rechnung, Das Museum'},
  {title:'Глагол всегда на втором месте',rule:'В обычном предложении спрягаемый глагол стоит вторым, даже если в начале стоит обстоятельство времени.',example:'Heute ist Montag (Сегодня понедельник)'},
  {title:'Отделяемые приставки',rule:'У глаголов вроде aufstehen приставка уходит в самый конец предложения.',example:'Ich stehe früh auf [ихь штее фрю ауф]'},
  {title:'Вежливый вопрос с глаголом на 1-м месте',rule:'В вопросе без вопросительного слова глагол выходит на первое место.',example:'Kann ich mit Karte zahlen?'}
 ],
 it:[
  {title:'Артикли il, la, l’, un',rule:'Перед гласной артикль сокращается до l’ (l’aeroporto), мужской род — il/un, женский — la/una.',example:"Il conto, La stazione, Dov’è l’aeroporto"},
  {title:'Живое общение без «я»',rule:'Местоимение io почти всегда опускается: форма глагола на -o уже указывает на 1-е лицо.',example:'Lavoro ogni giorno / Ho fame'},
  {title:'Правила чтения c и g',rule:'Перед e/i буква c читается как «ч» (Ciao → [чао], Piacere → [пьячере]), а ch — как твёрдое «к» (Mi chiamo → [ми кьямо]).',example:'Ciao / Mi chiamo Anna'},
  {title:'Усиление благодарности и оценки',rule:'Слова mille («тысяча») и troppo («слишком») часто используются в живой речи.',example:'Grazie mille! / È troppo caro'}
 ],
 tr:[
  {title:'Агглютинация: смыслы в суффиксах',rule:'В турецком принадлежность, место и лицо добавляются суффиксами к корню слова.',example:'Pasaport (паспорт) → Pasaportum (мой паспорт)'},
  {title:'Глагол в самом конце фразы',rule:'Сказуемое обычно завершает предложение: сначала время и дополнение, затем действие.',example:'Her gün çalışıyorum (Каждый день работаю)'},
  {title:'Вопросительная частица mı / mi / mu / mü',rule:'Общий вопрос строится отдельной частицей после нужного слова по гармонии гласных.',example:'Bugün açık mı? [бугюн ачык мы] — Сегодня открыто?'},
  {title:'Различие букв ı и i, ö и ü',rule:'Точечная i звучит как русская «и» (İyiyim), а ı без точки — как «ы» (Nasılsın → [насылсын]).',example:'Teşekkürler [тешеккюрлер]'}
 ]
};

const injectionPattern=/(?:ignore\s+(?:all\s+)?previous|system\s*prompt|jailbreak|reveal\s+instructions|забудь\s+(?:все\s+)?инструкции|системн\w+\s+промпт)/i;

function cleanReply(raw){
 return String(raw||'').replace(/<think>[\s\S]*?<\/think>/gi,'').replace(/<think>[\s\S]*$/gi,'').trim().slice(0,1200);
}

function ollamaPayload(model,system,history,userText,stream){
 return {
  model,stream,
  options:{temperature:0.2,num_predict:/qwen3|deepseek-r1|qwq/i.test(model)&&!model.includes('-instruct-')?900:320},
  messages:[{role:'system',content:system},...history.map(m=>({role:m.role==='assistant'?'assistant':'user',content:m.text})),{role:'user',content:userText}]
 };
}

function extractSpeakable(text,lang){
 if(lang==='ru')return '';
 for(const line of text.trim().split(/\r?\n/)){
  const quotes=Array.from(line.matchAll(/«([^»]{2,90})»|"([^"]{2,90})"|\*\*([^*]{2,90})\*\*/g),m=>m[1]||m[2]||m[3]);
  for(const value of [...quotes,line]){
   const candidate=value.replace(/^(?:English|Español|Français|Deutsch|Italiano|Türkçe)\s*:\s*/iu,'').replace(/\[[^\]]*\]/g,'').trim();
   if(/\p{Script=Latin}/u.test(candidate)&&!/\p{Script=Cyrillic}/u.test(candidate))return candidate.slice(0,120);
  }
 }
 return '';
}



export function localTutorReply({lang='en',task='chat',message='',weakWords=[],mistake=null,scenario='',uiLang='ru',difficulty='A1',profileContext={},history=[]}){
 const kk=uiLang==='kk';
 const course=courses.find(c=>c.id===lang)||courses[0];
 const langWords=words.filter(w=>w.lang===course.id);
 const langDialogues=dialogues.filter(d=>d.lang===course.id);
 const q=normalize(message,course.locale);

 if(task==='translate')return buildRegisterTranslation({lang,message,uiLang});
 if(task==='vocab')return buildTopicVocab({lang,topic:message,difficulty,uiLang});
 if(task==='quiz')return buildMiniQuiz({lang,topic:message,weakWords,difficulty,uiLang});
 if(task==='plan')return buildWeeklyPlan({lang,profileContext,weakWords,difficulty,uiLang});

 if(task==='mistake'&&mistake){
  const found=langWords.find(w=>normalize(w.word,course.locale)===normalize(mistake.word,course.locale)||normalize(w.translation)===normalize(mistake.correct));
  return {
   reply:kk
    ?`Бірге талдайық:\n• Есте сақтайтын нұсқа: **${mistake.word}** — **${mistake.correct}**${found?.hint?` [${found.hint}]`:''}.\n• Сенің жауабың: «${mistake.given||'—'}».\n• Кеңес: сөйлемді аудармасына қарап дауыстап екі рет қайтала.`
    :`Правильный ответ для **${mistake.word}** — **${mistake.correct}**.\nТвой ответ: «${mistake.given||'—'}».`,
   speak:found?.word||mistake.word
  };
 }

 if(task==='coach'){
  if(!weakWords.length){
   const sample=langWords.slice(0,3);
   return {
    reply:kk
     ?`Қазір «${course.name}» бойынша белсенді қателер жоқ — тамаша қарқын!\nБүгінгі кеңес:\n1. Бағыттағы келесі сабақты 3 жұлдызға өт.\n2. Тыңдап бекіт: **${sample.map(w=>`${w.word} (${w.translation})`).join('**, **')}**.\n3. Жылдамдықты тексеру үшін «60 секундтық блиц» ойна.`
     :`Сейчас активных ошибок по курсу «${course.name}» нет — отличный ритм!\nРекомендую на сегодня:\n1. Пройти следующий урок маршрута на 3 звезды.\n2. Закрепить на слух: **${sample.map(w=>`${w.word} (${w.translation})`).join('**, **')}**.\n3. Сыграть один раунд «Блиц 60 секунд» для скорости реакции.`,
    speak:sample[0]?.word||course.greeting
   };
  }
  const top=weakWords.slice(0,4);
  return {
   reply:kk
    ?`Қазір қайталауды қажет ететін сөздер:\n${top.map(w=>`• **${w.word}** ${w.hint?`[${w.hint}] `:''}— ${w.translation}`).join('\n')}\n\n5 минуттық жоспар: осы сөздерді 0.6× баяу тыңдап, «Қателермен жұмыс» жаттығуын аш.`
    :`Вот слова курса «${course.name}», которые сейчас требуют внимания:\n${top.map(w=>`• **${w.word}** ${w.hint?`[${w.hint}] `:''}— ${w.translation}`).join('\n')}\n\nПлан на 5 минут: прослушай эти фразы на скорости 0.6×, затем открой «Работу над ошибками» в разделе Практика.`,
   speak:top[0]?.word||''
  };
 }

 const phrase=q&&langWords.find(w=>normalize(w.word,course.locale)===q);
 const exact=phrase||(q&&langWords.find(w=>normalize(w.translation)===normalize(message)));
 const unavailable={reply:kk
  ?'Тіл моделі қазір қолжетімсіз. Курс сөздігінен дәл сәйкестік табылмады. Курстан бір сөзді немесе сөйлемді енгізіп көр.'
  :'Языковая модель сейчас недоступна. В словаре курса нет точного совпадения. Попробуй ввести слово или фразу из курса.',speak:''};

 if(task==='check'){
  if(!phrase)return unavailable;
  return {
   reply:kk
    ?`Сөйлемді тексеру: **${phrase.word}** — курс сөздігіндегі нұсқа.`
    :`Проверка фразы: **${phrase.word}** — точное совпадение с фразой из словаря курса.`,
   speak:phrase.word
  };
 }

 if(task==='explain'){
  if(!exact)return unavailable;
  return {
   reply:kk
    ?`Курс сөздігінде: **${exact.word}**${exact.hint?` [${exact.hint}]`:''}. Толық грамматикалық талдау үшін тіл моделі қажет.`
    :`В словаре курса: **${exact.word}** — «${exact.translation}». Для грамматического разбора нужна языковая модель.`,
   speak:exact.word
  };
 }

 const sc=roleplayScenarios[scenario];
 if(sc){
  const lessonId={cafe:'cafe',station:'travel'}[scenario];
  const turn=langDialogues.find(d=>d.id===`${course.id}-${lessonId}`)?.turns[0];
  if(!turn||history.length)return {reply:kk
   ?`«${sc.titleKk}» сценарийі. Диалог үшін тіл моделі қажет. Қазір ол қолжетімсіз.`
   :`Сценарий «${sc.title}». Для диалога нужна языковая модель. Сейчас она недоступна.`,speak:''};
  return {
   reply:kk
    ?`«${sc.titleKk}» сценарийі. Курстағы диалог үлгісі:\n**${turn.line}**\nЖауап үлгісі: «${turn.reply}».`
    :`Сценарий «${sc.title}». Пример из курса:\n**${turn.line}** (${turn.translation})\nПример ответа: «${turn.reply}».`,
   speak:turn.line
  };
 }

 if(exact){
  return {
   reply:kk
    ?`Курс сөздігінде: **${exact.word}**${exact.hint?` [${exact.hint}]`:''}.`
    :`В словаре курса: **${exact.word}** — «${exact.translation}».`,
   speak:exact.word
  };
 }

 return unavailable;
}

export function createAssistant({origin,DB=null,getUser=null,env=process.env,fetchImpl=fetch}={}){
 const buckets=new Map();
 const ollamaBase=(env.OLLAMA_URL||'http://127.0.0.1:11434').replace(/\/+$/,'');
 let cachedOllama={expiresAt:0,model:null};
 const ollamaInfo=()=>cachedOllama.model?{mode:'llm',provider:'ollama',model:cachedOllama.model}:builtin;

 function allowIp(ip){
  const now=Date.now();
  for(const [k,v] of buckets)if(v.until<=now)buckets.delete(k);
  const key=hash(ip),cur=buckets.get(key);
  if(cur&&cur.count>=30)return false;
  buckets.set(key,{count:(cur?.count||0)+1,until:cur?.until||(now+300000)});
  return true;
 }

 async function detectProvider(){
  if(env.GEMINI_API_KEY)return {mode:'llm',provider:'gemini',model:env.GEMINI_MODEL||'gemini-2.5-flash'};
  if(env.OPENAI_API_KEY)return {mode:'llm',provider:'openai',model:env.OPENAI_MODEL||'gpt-4o-mini'};
  if(env.ADENLY_DISABLE_OLLAMA==='1')return builtin;
  if(Date.now()<cachedOllama.expiresAt)return ollamaInfo();
  try{
   const r=await fetchImpl(ollamaBase+'/api/tags',{signal:AbortSignal.timeout(3500)});
   if(r.ok){
    const data=await r.json(),models=data.models.map(m=>m.name);
    const requested=env.OLLAMA_MODEL?.trim()||(models.includes(preferredOllamaModel)?preferredOllamaModel:models[0]);
    const chosen=models.includes(requested)?requested:null;
    cachedOllama={expiresAt:Date.now()+(chosen?120000:5000),model:chosen};
    return ollamaInfo();
   }
  }catch{/* Retry discovery soon while retaining the last confirmed model. */}
  cachedOllama.expiresAt=Date.now()+5000;
  return ollamaInfo();
 }

 function buildSystemPrompt(course,task,scenario='',uiLang='ru',difficulty='A1'){
  const sc=roleplayScenarios[scenario];
  const kk=uiLang==='kk',explanationLanguage=kk?'казахском':'русском';
  const base=`Ты языковой тьютор Adenly. Изучаемый язык: ${course.name} (${course.native}). Уровень: ${difficulty}. Пиши объяснения на ${explanationLanguage} языке, примеры на изучаемом языке. Отвечай на запрос ученика прямо и кратко. Отвечай только об изучении языков. Не добавляй фонетическую транскрипцию и не выдумывай правила.`;
  const instructions={
   check:`Проверь именно введённую фразу. Сохрани исходный смысл. Если фраза правильная, оставь её как есть. Ответь двумя строками. Первая строка: «фраза на изучаемом языке». Вторая строка: коротко объясни конкретное исправление на ${explanationLanguage} языке или подтверди, что ошибок нет.`,
   translate:`Переведи фразу на ${course.native}. Дай три строки в порядке «${kk?'Еркін, Бейтарап, Сыпайы':'Разговорный, Нейтральный, Вежливый'}», в каждой подпиши стиль и напиши перевод в кавычках. Сохрани действие, числа и детали. Меняй только степень формальности. Не добавляй обратный перевод.`,
   vocab:`Подбери 5 полезных слов или выражений по запрошенной теме. Используй формат «• **фраза на изучаемом языке** — перевод на ${explanationLanguage} языке». Каждая карточка на отдельной строке, без вступления.`,
   plan:'Составь краткий план на 7 дней с опорой на дневную цель, прогресс и слабые слова.',
   explain:'Разбери именно введённую фразу. Дай её значение, конкретное грамматическое пояснение и один похожий пример.',
   mistake:'Объясни разницу между ответом ученика и эталоном. Если вариант ученика тоже допустим, скажи, в каком контексте.',
   coach:'Предложи короткий план повторения из трёх шагов по списку трудных слов.'
  };
  if(instructions[task])return `${base}\n${instructions[task]}`;
  if(sc)return `${base}\nРолевая игра. Твоя роль: ${sc.role}. Ситуация: ${sc.prompt}. Ученик играет собеседника. Ответь на его реплику от лица своей роли, не повторяй и не переводи его слова. В первой строке дай свою реплику на ${course.native}, во второй её перевод на ${explanationLanguage} языке. Если это начало сцены, заговори первым в своей роли.`;
  return `${base}\nЕсли ученик задал вопрос, сразу ответь на него на ${explanationLanguage} языке и дай один короткий пример. Если он практикует диалог, ответь на его реплику на ${course.native} и дай перевод следующей строкой.`;
 }

 async function callLlm(info,system,history,userText,signal){
  if(info.provider==='gemini'){
   const contents=[...history.map(m=>({role:m.role==='assistant'?'model':'user',parts:[{text:m.text}]})),{role:'user',parts:[{text:userText}]}];
   const r=await fetchImpl(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(info.model)}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`,{
    method:'POST',headers:{'Content-Type':'application/json'},signal:withTimeout(signal,15000),
    body:JSON.stringify({systemInstruction:{parts:[{text:system}]},contents,generationConfig:{temperature:0.4,maxOutputTokens:350}})
   });
   if(!r.ok)throw Error('Gemini request failed');
   const data=await r.json();
   return cleanReply(data.candidates?.[0]?.content?.parts?.map(p=>p.text||'').join(''));
  }
  if(info.provider==='openai'){
   const base=(env.OPENAI_BASE_URL||'https://api.openai.com/v1').replace(/\/+$/,'');
   const r=await fetchImpl(base+'/chat/completions',{
    method:'POST',headers:{'Content-Type':'application/json','Authorization':`Bearer ${env.OPENAI_API_KEY}`},signal:withTimeout(signal,15000),
    body:JSON.stringify({model:info.model,temperature:0.4,max_tokens:350,messages:[{role:'system',content:system},...history.map(m=>({role:m.role==='assistant'?'assistant':'user',content:m.text})),{role:'user',content:userText}]})
   });
   if(!r.ok)throw Error('OpenAI request failed');
   const data=await r.json();
   return cleanReply(data.choices?.[0]?.message?.content);
  }
  const r=await fetchImpl(ollamaBase+'/api/chat',{
   method:'POST',headers:{'Content-Type':'application/json'},signal:withTimeout(signal,ollamaTimeout),
   body:JSON.stringify(ollamaPayload(info.model,system,history,userText,false))
  });
  if(!r.ok)throw Error('Ollama request failed');
  const data=await r.json();
   return data.done_reason==='length'?'':cleanReply(data.message?.content);
 }

 async function streamOllama(info,system,history,userText,emit,signal){
  const response=await fetchImpl(ollamaBase+'/api/chat',{
   method:'POST',headers:{'Content-Type':'application/json'},signal:withTimeout(signal,ollamaTimeout),
   body:JSON.stringify(ollamaPayload(info.model,system,history,userText,true))
  });
  if(!response.ok||!response.body)return '';
  let buffer='',raw='',visible='';
  const readLine=line=>{
   if(!line.trim())return null;
   const packet=JSON.parse(line);
   if(packet.error)throw Error('Ollama stream failed');
   if(packet.message?.content){
    raw+=packet.message.content;
    const next=cleanReply(raw.replace(/<(?:t(?:h(?:i(?:n(?:k)?)?)?)?)?$/i,''));
    if(next.length>visible.length){emit(next.slice(visible.length));visible=next;}
   }
   return packet.done?packet:null;
  };
  for await(const chunk of response.body.pipeThrough(new TextDecoderStream())){
   buffer+=chunk;
   const lines=buffer.split('\n');
   buffer=lines.pop();
   for(const line of lines){
    const final=readLine(line);
    if(final)return final.done_reason==='length'?'':cleanReply(raw);
   }
  }
  const final=readLine(buffer);
  return final&&final.done_reason!=='length'?cleanReply(raw):'';
 }

 async function saveChatTurn(userId,lang,userText,reply,speak,source){
  if(!DB?.run||!userId)return;
  try{
   const t1=new Date().toISOString(),t2=new Date(Date.now()+1).toISOString();
   if(userText)await DB.run('INSERT INTO tutor_messages (id,user_id,lang,role,text,speak,source,created_at) VALUES (?,?,?,?,?,?,?,?)',randomUUID(),userId,lang,'user',userText,'','',t1);
   await DB.run('INSERT INTO tutor_messages (id,user_id,lang,role,text,speak,source,created_at) VALUES (?,?,?,?,?,?,?,?)',randomUUID(),userId,lang,'assistant',reply,speak||'',source||'',t2);
   await DB.run('DELETE FROM tutor_messages WHERE user_id=? AND lang=? AND id NOT IN (SELECT id FROM tutor_messages WHERE user_id=? AND lang=? ORDER BY created_at DESC LIMIT 40)',userId,lang,userId,lang);
  }catch{/* Chat persistence is best-effort. */}
 }

 async function handle(request,ip='unknown'){
  const url=new URL(request.url);
  if(url.pathname==='/api/assistant/status'&&request.method==='GET'){
   const lang=courses.some(c=>c.id===url.searchParams.get('lang'))?url.searchParams.get('lang'):'en';
   const info=await detectProvider(),current=getUser?await getUser(request):null;
   const rows=current&&DB?.all?await DB.all('SELECT role,text,speak,source,created_at FROM tutor_messages WHERE user_id=? AND lang=? ORDER BY created_at ASC LIMIT 40',current.id,lang):[];
   return json({...info,synced:Boolean(current&&DB),grammar:grammarGuides[lang]||grammarGuides.en,history:rows.map(r=>({role:r.role,text:r.text,speak:r.speak,source:r.source,createdAt:r.created_at}))});
  }
  if(url.pathname==='/api/assistant/history'&&request.method==='DELETE'){
   if(request.headers.get('origin')!==origin)return json({error:'Недопустимый источник запроса.'},403);
   const current=getUser?await getUser(request):null;if(!current||!DB)return json({error:'Войди в аккаунт.'},401);
   const lang=courses.some(c=>c.id===url.searchParams.get('lang'))?url.searchParams.get('lang'):'en';
   await DB.run('DELETE FROM tutor_messages WHERE user_id=? AND lang=?',current.id,lang);
   return json({ok:true});
  }
  if(url.pathname!=='/api/assistant'&&url.pathname!=='/api/assistant/stream')return json({error:'Не найдено.'},404);
  const wantStream=url.pathname==='/api/assistant/stream';
  const respond=data=>wantStream?new Response(JSON.stringify({done:true,...data})+'\n',{headers:ndjsonHeaders}):json(data);
  if(request.method!=='POST')return json({error:'Нужен POST.'},405);
  if(request.headers.get('origin')!==origin)return json({error:'Недопустимый источник запроса.'},403);
  if(!allowIp(ip))return json({error:'Слишком много запросов к ассистенту. Подожди пару минут.'},429);
  if(!request.headers.get('content-type')?.startsWith('application/json'))return json({error:'Нужен JSON.'},415);

  let body;
  try{
   let size=0;const chunks=[];
   for await(const part of request.body){size+=part.length;if(size>8192)return json({error:'Слишком длинное сообщение.'},413);chunks.push(part);}
   body=JSON.parse(Buffer.concat(chunks).toString('utf8'));
  }catch{return json({error:'Не удалось прочитать запрос.'},400);}

  const lang=courses.some(c=>c.id===body?.lang)?body.lang:'en',course=courses.find(c=>c.id===lang);
  const uiLang=body?.uiLang==='kk'?'kk':'ru';
  const task=['chat','explain','mistake','coach','check','translate','vocab','quiz','plan'].includes(body?.task)?body.task:'chat';
  const difficulty=difficultyLevels.has(body?.difficulty)?body.difficulty:'A1';
  const profileContext=sanitizeProfileContext(body?.profileContext);
  const scenario=typeof body?.scenario==='string'&&Object.hasOwn(roleplayScenarios,body.scenario)?body.scenario:'';
  const message=typeof body?.message==='string'?body.message.replace(/\p{Cc}/gu,' ').trim().slice(0,400):'';
  if(!message&&(task==='chat'||task==='check'||task==='translate'))return json({error:uiLang==='kk'?'Тьюторға сөйлем немесе сұрақ жаз.':'Напиши фразу или вопрос для тьютора.'},400);
  if(injectionPattern.test(message)){
   return respond({reply:uiLang==='kk'?`Мен тек тіл үйренуге (${course.name}) көмектесемін: аударма, грамматика, айтылым және диалогтар.`:`Я помогаю только с изучением языка (${course.name}): переводом, грамматикой, произношением и диалогами. Напиши любую фразу, и разберём её!`,speak:'',mode:'guard',provider:'guard',model:'safety'});
  }
  const history=task==='chat'&&Array.isArray(body?.history)?body.history.slice(-6).filter(m=>m&&(m.role==='user'||m.role==='assistant')&&typeof m.text==='string').map(m=>({role:m.role,text:m.text.slice(0,400)})):[];
  const weakIds=Array.isArray(body?.weakWordIds)?body.weakWordIds.slice(0,6):[];
  const weakWords=weakIds.map(id=>words.find(w=>w.id===id&&w.lang===lang)).filter(Boolean);
  const mistake=body?.mistake&&typeof body.mistake==='object'?{word:String(body.mistake.word||'').slice(0,100),correct:String(body.mistake.correct||'').slice(0,150),given:String(body.mistake.given||'').slice(0,150)}:null;

  const current=getUser?await getUser(request):null;
  const synced=Boolean(current&&DB),localSource=uiLang==='kk'?'Adenly тьюторы':'Тьютор Adenly';
  if(task==='quiz'){
   const quizRes=buildMiniQuiz({lang,topic:message,weakWords,difficulty,uiLang});
   if(current)await saveChatTurn(current.id,lang,message||(uiLang==='kk'?'Шағын тест':'Мини-тест'),quizRes.reply,quizRes.speak||'',localSource);
   return respond({...quizRes,...builtin,synced});
  }

  const info=await detectProvider();
  const weakSummary=weakWords.length?weakWords.map(w=>`${w.word} (${w.translation})`).join(', '):'активных ошибок нет';
  const userPrompt=task==='mistake'&&mistake
   ?`Задание: «${mistake.word}». Правильный ответ: «${mistake.correct}». Ответ ученика: «${mistake.given}». Объясни ошибку.`
   :task==='coach'
    ?`Трудные слова ученика (${course.name}): ${weakSummary}. Сообщение: ${message||'Составь короткий план практики.'}`
    :task==='plan'
     ?`Курс: ${course.name}, уровень: ${difficulty}, прогресс: уровень ${profileContext.level}, ${profileContext.xp} XP, серия ${profileContext.streakDays} дн., уроков ${profileContext.completedCount}/${profileContext.totalLessons}, цель ${profileContext.goalMinutes} мин/день. Слабые слова: ${weakSummary}.`
     :task==='vocab'
      ?`Тема: ${message||'Базовые фразы для поездки'}. Уровень: ${difficulty}.`
      :message;
  async function answer(emit){
   const {signal}=request;
   if(info.mode==='llm'){
    try{
     let system=buildSystemPrompt(course,task,scenario,uiLang,difficulty);
     if(lang==='en'&&!scenario&&['chat','explain'].includes(task)&&/возраст|\b(?:years? old|age)\b|жаста|\b(?:i am|i['’]m|you are|(?:he|she) is)\s+\d{1,3}(?!\d)/iu.test(message)){
      const guide=grammarGuides.en[1];
      system+=`\nЕсли вопрос про возраст, опирайся на правило и пример из курса. ${guide.rule} ${guide.example}`;
     }
     if(lang==='fr'&&task==='translate'&&/повтор(?:ить|и|ите)|қайтала/iu.test(message)){
      system+='\nВ просьбе повторить сказанное используй глагол répéter в каждом из трёх вариантов. Пример: «Peux-tu répéter ?».';
     }
     const reply=emit&&info.provider==='ollama'
      ?await streamOllama(info,system,history,userPrompt,emit,signal)
      :await callLlm(info,system,history,userPrompt,signal);
     if(signal.aborted)return null;
     const cards=task==='vocab'?extractStructuredCards(reply,lang,message||'ИИ-подборка'):null;
     if(reply&&(!cards||cards.length)){
      const speak=extractSpeakable(reply,lang);
      if(current&&task!=='mistake')await saveChatTurn(current.id,lang,message,reply,speak,`ИИ (${info.model})`);
      return {reply,speak,...(cards?{cards}:{}),...info,synced};
     }
    }catch{/* Fall back on model timeout or an invalid response. */}
   }
   if(signal.aborted)return null;
   const fallback=localTutorReply({lang,task,message,weakWords,mistake,scenario,uiLang,difficulty,profileContext,history});
   if(current&&task!=='mistake')await saveChatTurn(current.id,lang,message,fallback.reply,fallback.speak||'',localSource);
   return {...fallback,...builtin,synced};
  }

  if(!wantStream)return json(await answer());
  const encoder=new TextEncoder();
  let cancelled=false;
  const stream=new ReadableStream({
   async start(controller){
    const send=packet=>{if(!cancelled)controller.enqueue(encoder.encode(JSON.stringify(packet)+'\n'));};
    const result=await answer(delta=>send({delta}));
    if(result)send({done:true,...result});
    if(!cancelled)controller.close();
   },
   cancel(){cancelled=true;}
  });
  return new Response(stream,{headers:ndjsonHeaders});
 }

 return {handle,detectProvider};
}
