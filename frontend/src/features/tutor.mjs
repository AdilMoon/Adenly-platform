import {getUiLang} from '../core/i18n.mjs';

const replyTimeout=60000;

const modes=[
 ['chat','Диалог'],
 ['check','Проверить фразу'],
 ['translate','Перевод (3 стиля)'],
 ['vocab','Словарь по теме']
];

const scenarios=[
 ['cafe','Кафе','Начнём диалог в кафе'],
 ['station','Вокзал','Начнём диалог на вокзале'],
 ['intro','Знакомство','Давай познакомимся'],
 ['hotel','Отель','Заселение в отель'],
 ['airport','Аэропорт','Регистрация на рейс в аэропорту'],
 ['doctor','Врач','Приём у врача и самочувствие'],
 ['interview','Собеседование','Дружеское собеседование о работе'],
 ['shop','Магазин','Покупки и оплата картой в магазине']
];

export function createTutorView({esc,heading,audioIcon,micIcon}){
 const tutor={byLang:{},busy:false,controller:null,mode:'checking',provider:'builtin',model:'',synced:false,nextTask:'chat',difficulty:'A1',grammar:{},loaded:{}};
 const chats=new Map();
 const messagesOf=lang=>(tutor.byLang[lang]||(tutor.byLang[lang]=[]));
 const formatTutor=s=>esc(s).replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/^•\s+/gm,'').replace(/\n/g,'<br>');

 async function ensureStatus(lang,onReady,force=false){
  if(!force&&tutor.loaded[lang])return;
  tutor.loaded[lang]=true;
  try{
   const r=await fetch(`/api/assistant/status?lang=${encodeURIComponent(lang)}&uiLang=${getUiLang()}`,{cache:'no-store',credentials:'same-origin'});
   if(r.ok){
    const d=await r.json();
    tutor.mode=d.mode;tutor.provider=d.provider;tutor.model=d.model;tutor.synced=Boolean(d.synced);
    tutor.grammar[lang]=d.grammar||[];
    if(Array.isArray(d.history)&&d.history.length&&!messagesOf(lang).length)tutor.byLang[lang]=d.history;
    onReady();
   }
  }catch{tutor.mode='builtin';tutor.grammar[lang]=[];}
 }

 async function ask(message,task,{lang,weakWordIds,profileContext={},scenario='',onUpdate}){
  if(tutor.busy)return;
  const text=String(message||'').trim();
  if(!text&&['chat','check','translate'].includes(task))return;
  const list=messagesOf(lang);
  if(task==='chat'&&(scenario||!chats.has(lang)))chats.set(lang,{scenario,history:[]});
  if(scenario)tutor.nextTask='chat';
  const chat=task==='chat'?chats.get(lang):null;
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(new DOMException('Тьютор не успел ответить. Попробуй ещё раз.','TimeoutError')),replyTimeout);
  tutor.controller=ctrl;tutor.busy=true;
  if(text)list.push({role:'user',text});
  const liveMsg={role:'assistant',text:'',speak:'',source:'Ассистент печатает…',streaming:true};
  list.push(liveMsg);
  onUpdate(true);
  try{
   const r=await fetch('/api/assistant/stream',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({lang,uiLang:getUiLang(),task,difficulty:tutor.difficulty,profileContext,scenario:chat?.scenario,message:text,history:chat?.history,weakWordIds}),signal:ctrl.signal});
   if(!r.ok||!r.body){
    const errData=await r.json().catch(()=>({}));
    throw Error(errData.error||'Не удалось получить ответ тьютора.');
   }
   const dec=new TextDecoder();let buf='',finished=false;
   for await(const chunk of r.body){
    buf+=dec.decode(chunk,{stream:true});
    const lines=buf.split('\n');buf=lines.pop()||'';
    for(const line of lines){
     if(!line.trim())continue;
     let pkt;try{pkt=JSON.parse(line);}catch{continue;}
     if(pkt.delta){
      liveMsg.text+=pkt.delta;
      const node=document.getElementById('tutor-live-stream');
      if(node){node.innerHTML=formatTutor(liveMsg.text);const log=document.getElementById('tutor-log');if(log)log.scrollTop=log.scrollHeight;}
     }
     if(pkt.done){
      finished=true;
      if(pkt.synced!==undefined)tutor.synced=Boolean(pkt.synced);
      if(pkt.mode==='llm'){tutor.mode=pkt.mode;tutor.provider=pkt.provider;tutor.model=pkt.model;}
      liveMsg.text=pkt.reply||liveMsg.text;liveMsg.speak=pkt.speak||'';liveMsg.source=pkt.mode==='llm'?`ИИ (${pkt.model})`:'Тьютор Adenly';
      if(Array.isArray(pkt.cards)&&pkt.cards.length)liveMsg.cards=pkt.cards;
      if(Array.isArray(pkt.quiz)&&pkt.quiz.length){liveMsg.quiz=pkt.quiz;liveMsg.answers={};}
      if(chat&&pkt.mode==='llm')chat.history=[...chat.history,{role:'user',text},{role:'assistant',text:liveMsg.text}].slice(-6);
      delete liveMsg.streaming;
     }
    }
   }
   if(!finished)throw Error('Ответ тьютора прервался. Попробуй ещё раз.');
  }catch(e){
   delete liveMsg.streaming;
   if(e.name==='AbortError'){
    liveMsg.source='Остановлено';
    if(!liveMsg.text)liveMsg.text='Генерация остановлена.';
   }else{
    liveMsg.source='Система';
    liveMsg.text=e.message||'Сервер тьютора временно недоступен.';
   }
  }finally{
   clearTimeout(timer);
   if(tutor.controller===ctrl){
    tutor.controller=null;tutor.busy=false;
    if(list.length>24)tutor.byLang[lang]=list.slice(-24);
    onUpdate(true);
   }
  }
 }

 async function explainMistake({lang,q,answer,box}){
  box.className='ai-inline-note';box.textContent='Разбираем ошибку…';
  try{
   const targetLang=q.kind==='dictation'||q.kind==='build';
   const r=await fetch('/api/assistant',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({lang,uiLang:getUiLang(),task:'mistake',message:q.word.word,mistake:{word:targetLang?q.word.translation:q.word.word,correct:q.accepted[0],given:answer}}),signal:AbortSignal.timeout(replyTimeout)});
   const d=await r.json();box.innerHTML=formatTutor(d.reply||'Повтори правильный вариант вслух.');
  }catch{box.textContent=`Запомни пару: ${q.word.word}: ${q.word.translation}.`;}
 }

 function stop(){tutor.controller?.abort();}

 async function clear(lang,onReady){
  tutor.controller?.abort();tutor.controller=null;tutor.busy=false;
  chats.delete(lang);
  tutor.byLang[lang]=[];
  if(tutor.synced){
   try{await fetch(`/api/assistant/history?lang=${encodeURIComponent(lang)}`,{method:'DELETE',credentials:'same-origin'});}catch{/* Ignore offline clear error. */}
  }
  onReady();
 }

 function answerQuiz(lang,msgIdx,qIdx,optionOrIdx){
  const msg=messagesOf(lang)[msgIdx];
  const q=msg?.quiz?.[qIdx];
  if(!q)return null;
  const option=typeof optionOrIdx==='number'?q.options[optionOrIdx]:optionOrIdx;
  if(option===undefined)return null;
  msg.answers=msg.answers||{};
  if(Object.hasOwn(msg.answers,qIdx))return null;
  msg.answers[qIdx]=option;
  return {correct:option===q.answer,word:q.word};
 }

 function getCards(lang,msgIdx){
  return messagesOf(lang)[msgIdx]?.cards||[];
 }

 function exportMarkdown(course){
  const list=messagesOf(course.id);
  if(!list.length)return false;
  const lines=[`# Adenly AI Tutor Studio — ${course.name} (${tutor.difficulty})`,''];
  for(const m of list){
   lines.push(m.role==='user'?`## Вы\n${m.text}`:`## ${m.source||'Тьютор Adenly'}\n${m.text}`);
   if(m.cards?.length){lines.push('',...m.cards.map(c=>`- **${c.word}** [${c.hint}] — ${c.translation}`));}
   lines.push('');
  }
  const a=document.createElement('a'),url=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/markdown;charset=utf-8'}));
  a.href=url;a.download=`adenly-tutor-${course.id}.md`;a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
  return true;
 }

 function renderCardsBlock(cards,msgIdx){
  if(!cards?.length)return '';
  const rows=cards.map((c,ci)=>`<div class="tutor-card-row"><div><strong>${esc(c.word)}</strong> ${c.hint?`<small>[${esc(c.hint)}]</small>`:''}<div class="subtext">${esc(c.translation)}</div></div><div class="tutor-card-actions"><button type="button" class="text-button" data-tutor-speak="${esc(c.word)}" data-tutor-rate="0.85">Послушать</button><button type="button" class="btn secondary" data-tutor-add-word="${msgIdx}:${ci}">+ В словарь</button></div></div>`).join('');
  return `<div class="tutor-cards"><div class="tutor-cards-head"><strong>Подобранные слова</strong><button type="button" class="text-button" data-tutor-add-all="${msgIdx}">Добавить все в словарь</button></div>${rows}</div>`;
 }

 function renderQuizBlock(msg,msgIdx){
  if(!msg.quiz?.length)return '';
  const answers=msg.answers||{};
  return `<div class="tutor-quiz">${msg.quiz.map((q,qi)=>{
   const chosen=answers[qi];
   const done=chosen!==undefined;
   const opts=q.options.map((opt,oi)=>{
    const cls=done?(opt===q.answer?'option correct':opt===chosen?'option wrong':'option'):'option';
    return `<button type="button" class="${cls}" data-tutor-quiz-opt="${msgIdx}:${qi}:${oi}" ${done?'disabled':''}>${esc(opt)}</button>`;
   }).join('');
   return `<div class="tutor-quiz-item"><p><strong>${esc(q.prompt)}</strong></p><div class="tutor-quiz-opts">${opts}</div>${done?`<small class="subtext">${esc(q.explanation)}</small>`:''}</div>`;
  }).join('')}</div>`;
 }

 function renderPage({course:c,tab='chat',allWords=[],favorites=[],speechRate=0.85,sample=''}){
  const list=messagesOf(c.id),cleanSample=(sample||c.greeting).replace(/[.!?¡!]+$/,'');
  const engineLabel=(tutor.mode==='llm'?`ИИ: ${esc(tutor.model)}`:'Встроенный тьютор')+(tutor.synced?', облачная память':'');
  const tabs=`<nav class="reward-filters" aria-label="Разделы ассистента">${[['chat','ИИ-тьютор и диалог'],['grammar','Грамматика языка'],['phrasebook','Личный разговорник']].map(([id,label])=>`<a href="#assistant${id==='chat'?'':'?tab='+id}" ${tab===id?'aria-current="page"':''}>${label}</a>`).join('')}</nav>`;
  if(tab==='grammar'){
   const cards=tutor.grammar[c.id]||[];
   return heading(`Грамматика: ${c.name}`,'Короткие практические опоры для живой речи без перегрузки терминами.',`<button type="button" class="btn secondary" data-action="courses">Сменить язык</button>`)+tabs+(cards.length?`<div class="grammar-grid">${cards.map(g=>`<article class="grammar-card"><h2>${esc(g.title)}</h2><p>${esc(g.rule)}</p><small class="meta">Пример: <strong>${esc(g.example)}</strong></small></article>`).join('')}</div>`:'<p class="subtext">Загружаем грамматические карточки…</p>');
  }
  if(tab==='phrasebook'){
   const favs=allWords.filter(w=>favorites.includes(w.id)||w.id.startsWith('custom-')),essentials=favs.length?favs:allWords.slice(0,18);
   const byTopic=essentials.reduce((m,w)=>{const k=w.topic||'Полезные фразы';m.set(k,[...(m.get(k)||[]),w]);return m;},new Map());
   return heading(`Разговорник: ${c.name}`,favs.length?'Твоя подборка избранных и собственных фраз для поездки и повторения.':'Базовый дорожный набор фраз (добавляй слова в избранное, чтобы собрать свой список).',`<button type="button" class="btn secondary no-print" data-action="print-phrasebook">Печать / PDF</button>`)+tabs+[...byTopic.entries()].map(([topic,items])=>`<section class="phrasebook-group"><h2>${esc(topic)}</h2><div class="word-table">${items.map(w=>`<div class="word-row"><button type="button" class="audio no-print" data-speak="${esc(w.id)}" aria-label="Послушать ${esc(w.word)}">${audioIcon()}</button><div class="word-detail"><strong>${esc(w.word)}</strong>${w.hint?`<small class="word-hint">[${esc(w.hint)}]</small>`:''}</div><span>${esc(w.translation)}</span><small class="topic">${c.flag}</small><span class="no-print"></span></div>`).join('')}</div></section>`).join('');
  }
  const modePills=modes.map(([id,label])=>`<button type="button" class="vocab-pill" data-tutor-mode="${id}" aria-pressed="${tutor.nextTask===id}">${label}</button>`).join('');
  const levelPills=['A1','A2','B1'].map(lvl=>`<button type="button" class="vocab-pill" data-tutor-level="${lvl}" aria-pressed="${tutor.difficulty===lvl}">${lvl}</button>`).join('');
  const scenarioBtns=scenarios.map(([id,label,p])=>`<button type="button" class="btn secondary" aria-pressed="${chats.get(c.id)?.scenario===id}" data-tutor-prompt="${esc(`${p} (${c.name})`)}" data-tutor-task="chat" data-tutor-scenario="${id}">${label}</button>`).join('');
  const placeholders={
   check:`Введи фразу на ${esc(c.native)} для проверки грамматики…`,
   translate:`Введи фразу для перевода в 3 стилях (на ${esc(c.name)})…`,
   vocab:`Напиши тему (Аэропорт, Врач, Собеседование…) для набора слов…`,
   chat:`Напиши фразу или вопрос по языку ${esc(c.name)}…`
  };
  const submitLabels={check:'Проверить',translate:'Перевести',vocab:'Собрать словарь',chat:'Отправить'};
  const msgsHtml=list.map((m,idx)=>`<div class="tutor-msg ${m.role}"><small>${m.role==='user'?'Ты':esc(m.source||'Тьютор Adenly')}</small><div class="tutor-text" ${m.streaming?'id="tutor-live-stream"':''}>${m.text?formatTutor(m.text):(m.streaming?'<span class="tutor-thinking"><span></span><span></span><span></span></span>':'')}</div>${renderCardsBlock(m.cards,idx)}${renderQuizBlock(m,idx)}${m.speak?`<div class="audio-row"><button type="button" class="text-button" data-tutor-speak="${esc(m.speak)}" data-tutor-rate="${speechRate}">Послушать</button><button type="button" class="text-button" data-tutor-speak="${esc(m.speak)}" data-tutor-rate="0.58">0.6× Медленно</button></div>`:''}</div>`).join('');
  return heading(`ИИ-студия: ${c.name}`,'Ролевые диалоги, перевод в 3 стилях, подбор слов в словарь, мини-тесты и план на неделю.',`<span class="combo-pill">${engineLabel}</span>`)+tabs+`<div class="tutor-shell"><div class="tutor-toolbar"><div class="tutor-modes" role="group" aria-label="Режим ИИ-тьютора">${modePills}</div><div class="tutor-levels" role="group" aria-label="Уровень сложности">${levelPills}</div></div><div class="tutor-prompts">${scenarioBtns}<button type="button" class="btn secondary" data-tutor-prompt="Мини-тест по активным словам" data-tutor-task="quiz">Мини-тест (ИИ)</button><button type="button" class="btn secondary" data-tutor-prompt="План практики на 7 дней" data-tutor-task="plan">План на 7 дней</button><button type="button" class="btn secondary" data-tutor-prompt="Разбери мои текущие ошибки и составь план" data-tutor-task="coach">Мои ошибки</button><button type="button" class="btn secondary" data-tutor-prompt="${esc(cleanSample)}" data-tutor-task="explain">Разбор «${esc(cleanSample)}»</button>${list.length?'<button type="button" class="text-button" data-action="tutor-export">Экспорт .md</button><button type="button" class="text-button" data-action="tutor-clear">Очистить историю</button>':''}</div><div class="tutor-log" id="tutor-log" aria-live="polite">${list.length?msgsHtml:`<p class="subtext">Выбери режим, уровень (A1–B1) или один из 8 сценариев: я проведу диалог, соберу тематический словарь в твою коллекцию или составлю мини-тест.</p>`}</div><form id="tutor-form" class="tutor-compose"><label class="sr-only" for="tutor-input">Сообщение для ИИ-ассистента</label><input id="tutor-input" name="message" maxlength="400" autocomplete="off" placeholder="${placeholders[tutor.nextTask]||placeholders.chat}" ${tutor.busy?'disabled':''}><button type="button" class="btn secondary" data-action="tutor-mic" aria-label="Сказать голосом" ${tutor.busy?'disabled':''}>${micIcon()}</button>${tutor.busy?'<button type="button" class="btn secondary" data-action="tutor-stop">Стоп</button>':`<button type="submit" class="btn">${submitLabels[tutor.nextTask]||'Отправить'}</button>`}</form></div>`;
 }

 return {
  resetLoaded(){tutor.controller?.abort();tutor.controller=null;tutor.busy=false;tutor.loaded={};tutor.byLang={};chats.clear();},
  setMode(mode,onReady,lang){
   if(mode==='chat'&&chats.get(lang)?.scenario)chats.delete(lang);
   tutor.nextTask=['chat','check','translate','vocab'].includes(mode)?mode:'chat';
   onReady();
  },
  setDifficulty(level,onReady){tutor.difficulty=['A1','A2','B1'].includes(level)?level:'A1';onReady();},
  toggleCheckMode(onReady){tutor.nextTask=tutor.nextTask==='check'?'chat':'check';onReady();},
  getNextTask(){return tutor.nextTask;},
  answerQuiz,getCards,exportMarkdown,clear,stop,ensureStatus,ask,explainMistake,renderPage
 };
}
