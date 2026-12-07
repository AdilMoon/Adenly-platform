import {getUiLang} from '../core/i18n.mjs';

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

 function messagesOf(lang){
  if(!tutor.byLang[lang])tutor.byLang[lang]=[];
  return tutor.byLang[lang];
 }

 function formatTutor(text){
  return esc(text).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\n/g,'<br>');
 }

 async function ensureStatus(lang,onReady){
  if(tutor.loaded[lang])return;
  tutor.loaded[lang]=true;
  try{
   const r=await fetch(`/api/assistant?lang=${encodeURIComponent(lang)}`,{credentials:'same-origin'});
   if(!r.ok)return;
   const data=await r.json();
   tutor.mode=data.mode||'builtin';tutor.provider=data.provider||'builtin';tutor.model=data.model||'';tutor.synced=Boolean(data.synced);
   if(Array.isArray(data.grammar))tutor.grammar[lang]=data.grammar;
   if(!messagesOf(lang).length&&Array.isArray(data.history))tutor.byLang[lang]=data.history.map(m=>({role:m.role,text:m.text,speak:m.speak||'',source:m.source||''}));
   onReady();
  }catch{/* Assistant works offline with built-in responses if server check fails. */}
 }

 async function ask(message,task,{lang,weakWordIds,profileContext={},scenario='',onUpdate}){
  if(tutor.busy)return;
  const text=String(message||'').trim();
  if(!text&&['chat','check','translate'].includes(task))return;
  const list=messagesOf(lang),history=list.slice(-6).map(m=>({role:m.role,text:m.text}));
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),38000);
  tutor.controller=ctrl;tutor.busy=true;
  if(text)list.push({role:'user',text});
  const liveMsg={role:'assistant',text:'',speak:'',source:'Ассистент печатает…',streaming:true};
  list.push(liveMsg);
  onUpdate(true);
  try{
   const r=await fetch('/api/assistant/stream',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({lang,uiLang:getUiLang(),task,difficulty:tutor.difficulty,profileContext,scenario,message:text,history,weakWordIds}),signal:ctrl.signal});
   if(!r.ok||!r.body){
    const d=await r.json().catch(()=>({}));
    liveMsg.text=d.error||'Не удалось получить ответ от ассистента.';liveMsg.source='Система';delete liveMsg.streaming;
   }else{
    const reader=r.body.getReader(),dec=new TextDecoder();
    let buf='';
    for(;;){
     const {value,done}=await reader.read();
     if(done)break;
     buf+=dec.decode(value,{stream:true});
     const lines=buf.split('\n');buf=lines.pop()||'';
     for(const line of lines){
      if(!line.trim())continue;
      let pkt;try{pkt=JSON.parse(line);}catch{continue;}
      if(pkt.delta){
       liveMsg.text+=pkt.delta;
       const el=document.getElementById('tutor-live-stream');
       if(el){el.innerHTML=formatTutor(liveMsg.text);const log=document.getElementById('tutor-log');if(log)log.scrollTop=log.scrollHeight;}else onUpdate(true);
      }
      if(pkt.done){
       tutor.mode=pkt.mode||tutor.mode;tutor.provider=pkt.provider||tutor.provider;tutor.model=pkt.model||tutor.model;tutor.synced=Boolean(pkt.synced);
       liveMsg.text=pkt.reply||liveMsg.text;liveMsg.speak=pkt.speak||'';liveMsg.source=pkt.mode==='llm'?`ИИ (${pkt.model})`:'Тьютор Adenly';
       if(Array.isArray(pkt.cards)&&pkt.cards.length)liveMsg.cards=pkt.cards;
       if(Array.isArray(pkt.quiz)&&pkt.quiz.length){liveMsg.quiz=pkt.quiz;liveMsg.answers={};}
       delete liveMsg.streaming;
      }
     }
    }
    if(liveMsg.streaming){liveMsg.text=liveMsg.text||'Готов помочь со следующим вопросом.';delete liveMsg.streaming;}
   }
  }catch(err){
   if(err?.name==='AbortError')liveMsg.text=liveMsg.text||'Генерация остановлена.';
   else liveMsg.text='Сервер недоступен: проверь подключение.';
   liveMsg.source='Система';delete liveMsg.streaming;
  }finally{
   clearTimeout(timer);tutor.busy=false;tutor.controller=null;
   if(list.length>24)tutor.byLang[lang]=list.slice(-24);
   onUpdate(true);
  }
 }

 async function explainMistake({lang,word,correct,given,onReady}){
  try{
   const r=await fetch('/api/assistant',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({lang,uiLang:getUiLang(),task:'mistake',mistake:{word,correct,given}})});
   if(!r.ok)return null;
   const d=await r.json();
   if(!d.reply)return null;
   onReady(d);
   return d;
  }catch{return null;}
 }

 function stop(){tutor.controller?.abort();}

 async function clear(lang,onReady){
  tutor.byLang[lang]=[];
  onReady();
  try{await fetch(`/api/assistant?lang=${encodeURIComponent(lang)}`,{method:'DELETE',credentials:'same-origin'});}catch{/* Ignore transient delete errors for guest mode. */}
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

 function renderPage({course:c,grammarGuides,esc:escape,speechRate}){
  const list=messagesOf(c.id),sample=c.greeting.replace(/[.!?¡!]+$/,'');
  const gs=tutor.grammar[c.id]||grammarGuides[c.id]||[];
  const tabs=gs.length?`<div class="grammar-strip">${gs.map(g=>`<details class="grammar-card"><summary>${escape(g.title)}</summary><p>${escape(g.rule)}</p><small>${escape(g.example)}</small></details>`).join('')}</div>`:'';
  const engineLabel=tutor.mode==='llm'?`ИИ: ${escape(tutor.model)}`:'Тьютор Adenly · офлайн-режим';
  const modePills=modes.map(([id,label])=>`<button type="button" class="vocab-pill" data-tutor-mode="${id}" aria-pressed="${tutor.nextTask===id}">${label}</button>`).join('');
  const levelPills=['A1','A2','B1'].map(lvl=>`<button type="button" class="vocab-pill" data-tutor-level="${lvl}" aria-pressed="${tutor.difficulty===lvl}">${lvl}</button>`).join('');
  const scenarioBtns=scenarios.map(([id,label,p])=>`<button type="button" class="btn secondary" data-tutor-prompt="${escape(`${p} (${c.name})`)}" data-tutor-task="chat" data-tutor-scenario="${id}">${label}</button>`).join('');
  const placeholders={
   check:`Введи фразу на ${escape(c.native)} для проверки грамматики…`,
   translate:`Введи фразу для перевода в 3 стилях (на ${escape(c.name)})…`,
   vocab:`Напиши тему (Аэропорт, Врач, Собеседование…) для набора слов…`,
   chat:`Напиши фразу или вопрос по языку ${escape(c.name)}…`
  };
  const submitLabels={check:'Проверить',translate:'Перевести',vocab:'Собрать словарь',chat:'Отправить'};
  const msgsHtml=list.map((m,idx)=>`<div class="tutor-msg ${m.role}"><small>${m.role==='user'?'Ты':escape(m.source||'Тьютор Adenly')}</small><div class="tutor-text" ${m.streaming?'id="tutor-live-stream"':''}>${m.text?formatTutor(m.text):(m.streaming?'<span class="tutor-thinking"><span></span><span></span><span></span></span>':'')}</div>${renderCardsBlock(m.cards,idx)}${renderQuizBlock(m,idx)}${m.speak?`<div class="audio-row"><button type="button" class="text-button" data-tutor-speak="${escape(m.speak)}" data-tutor-rate="${speechRate}">Послушать</button><button type="button" class="text-button" data-tutor-speak="${escape(m.speak)}" data-tutor-rate="0.58">0.6× Медленно</button></div>`:''}</div>`).join('');
  return heading(`ИИ-студия: ${c.name}`,'Ролевые диалоги, перевод в 3 стилях, подбор слов в словарь, мини-тесты и план на неделю.',`<span class="combo-pill">${engineLabel}</span>`)+tabs+`<div class="tutor-shell"><div class="tutor-toolbar"><div class="tutor-modes" role="group" aria-label="Режим ИИ-тьютора">${modePills}</div><div class="tutor-levels" role="group" aria-label="Уровень сложности">${levelPills}</div></div><div class="tutor-prompts">${scenarioBtns}<button type="button" class="btn secondary" data-tutor-prompt="Мини-тест по активным словам" data-tutor-task="quiz">Мини-тест (ИИ)</button><button type="button" class="btn secondary" data-tutor-prompt="План практики на 7 дней" data-tutor-task="plan">План на 7 дней</button><button type="button" class="btn secondary" data-tutor-prompt="Разбери мои текущие ошибки и составь план" data-tutor-task="coach">Мои ошибки</button><button type="button" class="btn secondary" data-tutor-prompt="${escape(sample)}" data-tutor-task="explain">Разбор «${escape(sample)}»</button>${list.length?'<button type="button" class="text-button" data-action="tutor-export">Экспорт .md</button><button type="button" class="text-button" data-action="tutor-clear">Очистить историю</button>':''}</div><div class="tutor-log" id="tutor-log" aria-live="polite">${list.length?msgsHtml:`<p class="subtext">Выбери режим, уровень (A1–B1) или один из 8 сценариев: я проведу диалог, соберу тематический словарь в твою коллекцию или составлю мини-тест.</p>`}</div><form id="tutor-form" class="tutor-compose"><label class="sr-only" for="tutor-input">Сообщение для ИИ-ассистента</label><input id="tutor-input" name="message" maxlength="400" autocomplete="off" placeholder="${placeholders[tutor.nextTask]||placeholders.chat}" ${tutor.busy?'disabled':''}><button type="button" class="btn secondary" data-action="tutor-mic" aria-label="Сказать голосом" ${tutor.busy?'disabled':''}>${micIcon()}</button>${tutor.busy?'<button type="button" class="btn secondary" data-action="tutor-stop">Стоп</button>':`<button type="submit" class="btn">${submitLabels[tutor.nextTask]||'Отправить'}</button>`}</form></div>`;
 }

 return {
  resetLoaded(){tutor.loaded={};tutor.byLang={};},
  setMode(mode,onReady){tutor.nextTask=['chat','check','translate','vocab'].includes(mode)?mode:'chat';onReady();},
  setDifficulty(level,onReady){tutor.difficulty=['A1','A2','B1'].includes(level)?level:'A1';onReady();},
  toggleCheckMode(onReady){tutor.nextTask=tutor.nextTask==='check'?'chat':'check';onReady();},
  getNextTask(){return tutor.nextTask;},
  answerQuiz,getCards,exportMarkdown,clear,stop,ensureStatus,ask,explainMistake,renderPage
 };
}
