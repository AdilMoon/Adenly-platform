export function createTutorView({esc,heading,audioIcon,micIcon}){
 const tutor={byLang:{},busy:false,mode:'checking',provider:'builtin',model:'',synced:false,grammar:{},loaded:{}};
 const messagesOf=lang=>(tutor.byLang[lang]||(tutor.byLang[lang]=[]));
 const formatTutor=s=>esc(s).replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/^•\s+/gm,'');

 async function ensureStatus(lang,onReady,force=false){
  if(!force&&tutor.loaded[lang])return;
  tutor.loaded[lang]=true;
  try{
   const r=await fetch(`/api/assistant/status?lang=${encodeURIComponent(lang)}`,{cache:'no-store',credentials:'same-origin'});
   if(r.ok){
    const d=await r.json();
    tutor.mode=d.mode;tutor.provider=d.provider;tutor.model=d.model;tutor.synced=Boolean(d.synced);
    tutor.grammar[lang]=d.grammar||[];
    if(Array.isArray(d.history)&&d.history.length&&!messagesOf(lang).length)tutor.byLang[lang]=d.history;
    onReady();
   }
  }catch{tutor.mode='builtin';tutor.grammar[lang]=[];}
 }

 async function clear(lang,onReady){
  tutor.byLang[lang]=[];
  if(tutor.synced){
   try{await fetch(`/api/assistant/history?lang=${encodeURIComponent(lang)}`,{method:'DELETE',credentials:'same-origin'});}catch{/* Ignore offline clear error. */}
  }
  onReady();
 }

 async function ask(message,task,{lang,weakWordIds,onUpdate}){
  if(tutor.busy)return;
  const text=String(message||'').trim();if(!text&&task==='chat')return;
  const list=messagesOf(lang);
  tutor.busy=true;if(text)list.push({role:'user',text});onUpdate();
  try{
   const history=list.slice(-7,-1).map(m=>({role:m.role,text:m.text}));
   const r=await fetch('/api/assistant',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({lang,task,message:text,history,weakWordIds}),signal:AbortSignal.timeout(22000)});
   const d=await r.json();if(!r.ok)throw Error(d.error||'Не удалось получить ответ тьютора.');
   tutor.mode=d.mode||tutor.mode;tutor.provider=d.provider||tutor.provider;tutor.model=d.model||tutor.model;tutor.synced=Boolean(d.synced);
   list.push({role:'assistant',text:d.reply,speak:d.speak||'',source:d.mode==='llm'?`ИИ (${d.model})`:'Тьютор Adenly'});
  }catch(e){list.push({role:'assistant',text:e.message||'Сервер тьютора временно недоступен.',speak:'',source:'Система'});}
  finally{tutor.busy=false;onUpdate(true);}
 }

 async function explainMistake({lang,q,answer,box}){
  box.className='ai-inline-note';box.textContent='Разбираем ошибку…';
  try{
   const targetLang=q.kind==='dictation'||q.kind==='build';
   const r=await fetch('/api/assistant',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({lang,task:'mistake',message:q.word.word,mistake:{word:targetLang?q.word.translation:q.word.word,correct:q.accepted[0],given:answer}}),signal:AbortSignal.timeout(20000)});
   const d=await r.json();box.innerHTML=formatTutor(d.reply||'Повтори правильный вариант вслух.');
  }catch{box.textContent=`Запомни пару: ${q.word.word}: ${q.word.translation}.`;}
 }

 function renderPage({course:c,tab,allWords,favorites,speechRate,sample}){
  const list=messagesOf(c.id);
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
  return heading(`ИИ-ассистент: ${c.name}`,'Практикуй диалог, разбирай грамматику фраз и получай персональные подсказки по своим ошибкам.',`<span class="combo-pill">${engineLabel}</span>`)+tabs+`<div class="tutor-shell"><div class="tutor-prompts"><button type="button" class="btn secondary" data-tutor-prompt="Давай разыграем диалог в кафе на ${esc(c.name)}" data-tutor-task="chat">Диалог в кафе</button><button type="button" class="btn secondary" data-tutor-prompt="Разбери мои текущие ошибки и составь план" data-tutor-task="coach">Мои ошибки и план</button><button type="button" class="btn secondary" data-tutor-prompt="${esc(sample)}" data-tutor-task="explain">Разбор фразы «${esc(sample)}»</button>${list.length?'<button type="button" class="text-button" data-action="tutor-clear">Очистить историю</button>':''}</div><div class="tutor-log" id="tutor-log" aria-live="polite">${list.length?list.map(m=>`<div class="tutor-msg ${m.role}"><small>${m.role==='user'?'Ты':esc(m.source||'Тьютор Adenly')}</small><div class="tutor-text">${formatTutor(m.text)}</div>${m.speak?`<div class="audio-row"><button type="button" class="text-button" data-tutor-speak="${esc(m.speak)}" data-tutor-rate="${speechRate}">Послушать</button><button type="button" class="text-button" data-tutor-speak="${esc(m.speak)}" data-tutor-rate="0.58">0.6× Медленно</button></div>`:''}</div>`).join(''):`<p class="subtext">Выбери быструю кнопку выше или напиши любую фразу на русском или ${esc(c.native)}: я помогу перевести, объясню грамматику или поддержу разговор.</p>`}${tutor.busy?'<div class="tutor-thinking" role="status"><span></span><span></span><span></span><small>Ассистент формулирует ответ…</small></div>':''}</div><form id="tutor-form" class="tutor-compose"><label class="sr-only" for="tutor-input">Сообщение для ИИ-ассистента</label><input id="tutor-input" name="message" maxlength="400" autocomplete="off" placeholder="Напиши фразу или вопрос по языку ${esc(c.name)}…" ${tutor.busy?'disabled':''}><button type="button" class="btn secondary" data-action="tutor-mic" aria-label="Сказать голосом">${micIcon()}</button><button type="submit" class="btn" ${tutor.busy?'disabled':''}>${tutor.busy?'Ждём…':'Отправить'}</button></form></div>`;
 }

 return {resetLoaded(){tutor.loaded={};tutor.byLang={};},clear,ensureStatus,ask,explainMistake,renderPage};
}
