import {getUiLang,localizeRoot} from '../core/i18n.mjs';
export function createWorkspaceUi({esc,heading,courses,lessons,words}){
 const cache={insights:null,insightsKey:'',metrics:null,metricsAt:0,sessions:null,audit:[],snapshots:[],securityLoadedFor:'',decks:{},lastPublishedCode:'',dailyWords:{}};

 function clientTsv(state,lang){
  const list=[...words,...state.customWords].filter(w=>w.lang===lang),now=Date.now();
  const clean=v=>String(v??'').replace(/[\r\n\t]+/g,' ').trim();
  const rows=list.map(w=>{
   const r=state.reviews[w.id],st=state.mistakes[w.id]?.active?'Ошибка':!r?'Новое':r.due<=now?'Пора повторить':'На интервале';
   return [w.word,w.translation,w.hint||'',w.topic||'Мои слова',st,r?String(r.interval):'0'].map(clean).join('\t');
  });
  return [['Слово','Перевод','Произношение','Тема','Статус SRS','Интервал (дн.)'].join('\t'),...rows].join('\n')+'\n';
 }

 async function exportVocabulary({state,isCloud,format='tsv',toast}){
  const lang=state.language;
  try{
   let blob;
   if(isCloud){
    const r=await fetch(`/api/vocabulary/export?lang=${encodeURIComponent(lang)}&format=${encodeURIComponent(format)}`,{credentials:'same-origin'});
    if(r.ok)blob=await r.blob();
   }
   if(!blob)blob=new Blob([clientTsv(state,lang)],{type:'text/tab-separated-values;charset=utf-8'});
   const a=document.createElement('a'),url=URL.createObjectURL(blob);
   a.href=url;a.download=`adenly-vocabulary-${lang}.${isCloud?format:'tsv'}`;a.click();
   setTimeout(()=>URL.revokeObjectURL(url),1000);
  }catch{toast('Не удалось подготовить файл словаря.');}
 }

 async function loadInsights({state,isCloud,onReady}){
  const key=`${state.language}:${state.xp}:${state.sessions.length}:${Object.keys(state.reviews).length}:${Object.keys(state.mistakes).length}`;
  if(cache.insightsKey===key&&cache.insights)return;
  cache.insightsKey=key;
  try{
   const r=isCloud
    ?await fetch('/api/insights',{cache:'no-store',credentials:'same-origin'})
    :await fetch('/api/insights',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({state})});
   if(r.ok){cache.insights=await r.json();onReady();}
  }catch{/* Offline mode keeps local progress screen without blocking. */}
 }

 function renderInsightsSection(){
  const d=cache.insights;
  if(!d)return '';
  const rec=d.recommendation;
  return `<section class="insight-banner"><div><strong>${esc(rec.title)}</strong><p>${esc(rec.detail)}</p></div><button type="button" class="btn secondary" data-action="${esc(rec.action)}">Перейти</button></section><section class="progress-section"><h2>Прогноз повторений на 7 дней</h2><p class="subtext">Нагрузка интервальных карточек по дням (новых слов в открытых темах: ${d.newAvailable})</p><div class="forecast-strip">${d.forecast.map(f=>`<div class="forecast-day ${f.due>0?'active':''}"><strong>${f.due}</strong><small>${esc(f.label)}</small></div>`).join('')}</div></section><section class="progress-section"><h2>Точность по навыкам</h2><div class="skills-grid">${d.skills.map(sk=>`<div class="skill-item"><div class="skill-head"><strong>${esc(sk.title)}</strong><span>${sk.accuracy!==null?`${sk.accuracy}%`:'Нет данных'}</span></div><div class="progress-track"><span style="--p:${sk.accuracy!==null?sk.accuracy/100:0}"></span></div><small class="meta">${sk.sessions?`Занятий: ${sk.sessions}, ответов: ${sk.correct} / ${sk.total}`:'Ещё не запускалось'}</small></div>`).join('')}</div>${d.weakTopics?.length?`<p class="subtext" style="margin-top:var(--space-md)">Темы для закрепления: ${d.weakTopics.map(t=>`<strong>${esc(t.topic)}</strong>`).join(', ')}.</p>`:''}</section>`;
 }

 function renderLangPopover(state){
  return `<div class="lang-popover" id="lang-popover" role="menu" aria-label="Быстрый выбор языка">${courses.map(c=>{
   const ls=lessons.filter(l=>l.lang===c.id),done=ls.filter(l=>state.completed[l.id]).length,active=c.id===state.language;
   return `<button type="button" role="menuitemradio" aria-checked="${active}" class="lang-option ${active?'active':''}" data-switch-lang="${c.id}"><span><strong>${c.flag}</strong> ${c.name}</span><small>${done} / ${ls.length}</small></button>`;
  }).join('')}<a class="lang-catalog-link" href="#courses">Открыть каталог курсов</a></div>`;
 }

 async function loadSecurityDetails(userId,onReady,force=false){
  if(!userId)return;
  if(!force&&cache.securityLoadedFor===userId)return;
  cache.securityLoadedFor=userId;
  try{
   const [sRes,snapRes]=await Promise.all([
    fetch('/api/auth/sessions',{cache:'no-store',credentials:'same-origin'}),
    fetch('/api/account/snapshots',{cache:'no-store',credentials:'same-origin'})
   ]);
   if(sRes.ok){const sd=await sRes.json();cache.sessions=sd.sessions||[];cache.audit=sd.audit||[];}
   if(snapRes.ok){const sn=await snapRes.json();cache.snapshots=sn.snapshots||[];}
   onReady();
  }catch{/* Keep basic security view when offline. */}
 }

 function clearSecurityCache(){cache.securityLoadedFor='';cache.sessions=null;cache.audit=[];cache.snapshots=[];}

 function loginForm(registering){
  return `<div class="account-guest-grid"><section class="account-connect in-grid"><h2>${registering?'Создай аккаунт Adenly':'С возвращением в Adenly'}</h2><p>Уроки, интервалы карточек, диалоги с ИИ-тьютором и точки возврата сохраняются в облаке.</p><nav class="reward-filters" aria-label="Вход или регистрация"><a href="#account" ${!registering?'aria-current="page"':''}>Войти</a><a href="#account?auth=register" ${registering?'aria-current="page"':''}>Регистрация</a></nav><form id="auth-form" class="form-grid" data-mode="${registering?'register':'login'}"><label>Email<input type="email" name="email" autocomplete="email" required maxlength="254" placeholder="you@example.com"></label><label>Пароль<input type="password" name="password" autocomplete="${registering?'new-password':'current-password'}" required minlength="10" maxlength="128" placeholder="${registering?'Не менее 10 символов':'Твой пароль'}" ${registering?'aria-describedby="password-help"':''}></label>${registering?'<p class="subtext" id="password-help">От 10 до 128 символов. Лучше использовать длинную уникальную фразу.</p><label>Повтори пароль<input type="password" name="confirm" autocomplete="new-password" required minlength="10" maxlength="128" placeholder="Повтори пароль"></label>':''}<p class="account-error" id="auth-error" role="alert"></p><button class="btn" type="submit">${registering?'Зарегистрироваться':'Войти'}</button></form><a class="text-button guest-link" href="#home">Продолжить как гость</a></section><aside class="account-aside" aria-label="Возможности облачного профиля"><h3>Облачный кабинет Adenly</h3><ul class="account-points"><li><strong>Синхронизация и точки возврата</strong><span>Сервер автоматически хранит историю версий прогресса и позволяет откатиться в один клик.</span></li><li><strong>Память ИИ-тьютора</strong><span>Диалоги с языковым ассистентом сохраняются в базе данных отдельно по каждому языку.</span></li><li><strong>Контроль устройств</strong><span>Видно каждое активное устройство, время последнего входа и журнал событий безопасности.</span></li><li><strong>Бережный гостевой режим</strong><span>Локальная копия браузера изолирована и переносится в аккаунт только по твоему согласию.</span></li></ul></aside></div>`;
 }

 function renderSnapshotsBlock(){
  const list=cache.snapshots||[];
  return `<section class="account-sync"><h2>Облачные точки возврата</h2><p class="subtext">Сервер хранит до 10 контрольных снимков прогресса на случай случайного сброса или импорта.</p><div class="form-actions"><button type="button" class="btn secondary" data-action="create-snapshot">Создать точку возврата</button></div>${list.length?`<div class="snapshot-list">${list.map(s=>`<div class="snapshot-row"><div><strong>#${s.revision}: ${esc(s.note)}</strong><small>${new Date(s.createdAt).toLocaleString('ru-RU')}, ${s.xp} XP, уроков: ${s.lessonsCount}, курс: ${s.language.toUpperCase()}</small></div><button type="button" class="text-button" data-restore-snapshot="${esc(s.id)}">Восстановить</button></div>`).join('')}</div>`:'<p class="subtext" style="margin-top:var(--space-md)">Снимки появятся автоматически после сохранения прогресса или по кнопке выше.</p>'}</section>`;
 }

 function renderSecurityBlock(activeSessions){
  const sessions=cache.sessions,audit=cache.audit||[];
  return `<section class="account-security"><h2>Безопасность и устройства</h2><p class="subtext">Активных сессий: <strong id="session-count">${sessions?sessions.length:Math.max(1,activeSessions)}</strong>.${(sessions?sessions.length:activeSessions)>1?' Можно завершить любую чужую сессию отдельно или все сразу.':''}</p>${sessions?.length?`<div class="device-list">${sessions.map(s=>`<div class="device-row"><div><strong>${esc(s.label)} ${s.current?'<span class="device-badge">Это устройство</span>':''}</strong><small>Активность: ${new Date(s.lastSeenAt).toLocaleString('ru-RU')}</small></div>${s.current?'':`<button type="button" class="text-button" data-revoke-session="${esc(s.id)}">Завершить</button>`}</div>`).join('')}</div>`:''}${(sessions?sessions.length:activeSessions)>1?'<div class="form-actions"><button type="button" class="btn secondary" data-action="revoke-sessions">Выйти на всех других устройствах</button></div>':''}<p class="security-feedback" id="security-feedback" role="status" aria-live="polite"></p><details class="security-block"><summary>Журнал событий безопасности (${audit.length})</summary>${audit.length?`<div class="audit-list">${audit.map(a=>`<div class="audit-row"><div><strong>${esc(a.action)}</strong><small>${esc(a.detail)}</small></div><time datetime="${esc(a.createdAt)}">${new Date(a.createdAt).toLocaleString('ru-RU')}</time></div>`).join('')}</div>`:'<p>События появятся после входа или изменения настроек безопасности.</p>'}</details><details class="security-block"><summary>Сменить пароль</summary><form id="password-form" class="form-grid"><label>Текущий пароль<input type="password" name="currentPassword" autocomplete="current-password" required maxlength="128" placeholder="Текущий пароль"></label><label>Новый пароль<input type="password" name="newPassword" autocomplete="new-password" required minlength="10" maxlength="128" placeholder="От 10 до 128 символов"></label><label>Повтори новый пароль<input type="password" name="confirmPassword" autocomplete="new-password" required minlength="10" maxlength="128" placeholder="Повтори новый пароль"></label><p class="account-error" id="password-error" role="alert"></p><button class="btn secondary" type="submit">Обновить пароль</button></form></details><details class="security-block"><summary>Удалить аккаунт и данные в облаке</summary><p>Удаляет email, сессии, снимки, историю ИИ-чата и облачный прогресс Adenly с сервера. Гостевая копия браузера не затрагивается.</p><form id="delete-account-form" class="form-grid"><label>Подтверди паролем<input type="password" name="password" autocomplete="current-password" required maxlength="128" placeholder="Твой пароль"></label><label class="check-label"><input type="checkbox" name="confirmDelete" required><span>Я понимаю, что облачный аккаунт и сохранённые в нём данные будут удалены без возможности восстановления.</span></label><p class="account-error" id="delete-error" role="alert"></p><button class="btn danger" type="submit">Удалить аккаунт навсегда</button></form></details></section>`;
 }

 function renderAccountPage({info,guest,local,state,authProvider,activeSessions,dbEngine,syncLabels}){
  let body=heading('Личный кабинет',`Синхронизация прогресса, история версий и безопасность (сервер БД: ${dbEngine==='postgres'?'PostgreSQL':'SQLite'}).`);
  if(info.preview)body+='<p class="notice">Локальная проверка с тестовым аккаунтом. Реальный вход через ChatGPT здесь не выполняется.</p>';
  if(!info.user&&authProvider==='password'){
   const registering=new URLSearchParams(location.hash.split('?')[1]).get('auth')==='register';
   return body+loginForm(registering)+renderSystemStatusCard();
  }
  if(!info.user)return body+`<section class="account-connect"><h2>Один аккаунт для твоего маршрута</h2><p>Войди через ChatGPT, затем создай профиль Adenly. Уроки, слова, история и настройки будут доступны после входа на другом устройстве.</p><a class="btn" href="/signin-with-chatgpt?return_to=%2F%23account" target="_top">Войти или зарегистрироваться</a><p class="subtext">Adenly использует твой аккаунт ChatGPT для входа. Отдельный пароль не нужен.</p>${info.error?`<p class="account-error" role="alert">${esc(info.error)}</p><button class="btn secondary" type="button" data-action="sync-retry">Проверить подключение</button>`:''}</section>`+renderSystemStatusCard();
  if(!info.account)return body+`<section class="account-connect"><h2>Создай профиль Adenly</h2><p>Вход выполнен: ${esc(info.user.email)}. Выбери имя для учёбы.</p><form class="form-grid" id="account-register-form"><label>Имя или псевдоним<input name="name" maxlength="40" required value="${esc(guest.onboarded?guest.name:'')}" placeholder="Как тебя называть"></label><label>Язык<select name="language">${courses.map(c=>`<option value="${c.id}" ${guest.language===c.id?'selected':''}>${c.name}</option>`).join('')}</select></label><label>Цель на день<select name="goal">${[5,10,15,20,30].map(n=>`<option value="${n}" ${guest.goal===n?'selected':''}>${n} минут</option>`).join('')}</select></label>${local?`<label class="check-label"><input type="checkbox" name="transfer"><span>Перенести прогресс этого устройства: ${guest.xp} XP, уроков ${Object.keys(guest.completed).length}. Гостевая копия останется в браузерах отдельно.</span></label>`:'<p class="subtext">Профиль начнётся с чистого маршрута.</p>'}<p class="account-error" id="account-error" role="alert">${esc(info.error||info.warning)}</p><button type="submit" class="btn" ${info.status==='saving'?'disabled':''}>Создать аккаунт Adenly</button></form></section>`;
  const conflict=info.remote;
  body+=`<section class="account-identity"><span class="account-avatar" aria-hidden="true">${esc(state.name.slice(0,1).toUpperCase())}</span><div><h2>${esc(state.name)}</h2><p>${esc(info.user.email)}</p><small>Профиль создан ${new Date(info.account.createdAt).toLocaleDateString('ru-RU')}, ревизия #${info.account.revision}</small></div><button type="button" class="btn secondary" data-action="settings">Настройки обучения</button></section><section class="account-sync"><h2>Прогресс в облаке</h2><p class="sync-state">${esc(syncLabels[info.status])}</p><p class="subtext">${info.account.updatedAt?'Последняя подтверждённая запись: '+new Date(info.account.updatedAt).toLocaleString('ru-RU'):''}</p>${info.error?`<p class="account-error" role="alert">${esc(info.error)}</p>`:''}${info.warning?`<p class="account-error" role="alert">${esc(info.warning)}</p>`:''}<div class="account-metrics"><div><strong>${state.xp}</strong><span>XP в профиле</span></div><div><strong>${Object.keys(state.completed).length}</strong><span>уроков пройдено</span></div><div><strong>${state.customWords.length}</strong><span>своих слов</span></div></div><div class="form-actions"><button class="btn" type="button" data-action="sync-retry" ${info.status==='saving'?'disabled':''}>Синхронизировать сейчас</button><button class="btn secondary" type="button" data-action="export">Скачать JSON</button><button class="btn secondary" type="button" data-action="export-csv">Словарь CSV</button></div></section>`;
  if(conflict)body+=`<section class="account-conflict"><h2>${info.dirty?'Выбери версию прогресса':'Есть обновление с другого устройства'}</h2><p>Автоматическая замена остановлена. Локальная копия сохранена отдельно для этого аккаунта.</p><div class="version-compare"><div><h3>Это устройство</h3><p>${esc(state.name)}</p><p>${state.xp} XP, уроков ${Object.keys(state.completed).length}</p><small>Цель: ${state.goal} мин, своих слов: ${state.customWords.length}</small></div><div><h3>В аккаунте</h3><p>${esc(conflict.state.name)}</p><p>${conflict.state.xp} XP, уроков ${Object.keys(conflict.state.completed).length}</p><small>Цель: ${conflict.state.goal} мин, своих слов: ${conflict.state.customWords.length}</small><small>${new Date(conflict.updatedAt).toLocaleString('ru-RU')}</small></div></div><div class="form-actions"><button class="btn" type="button" data-action="use-cloud">Загрузить из аккаунта</button>${info.dirty?'<button class="btn secondary" type="button" data-action="use-device">Сохранить версию устройства</button>':''}<button class="text-button" type="button" data-action="export">Скачать локальную версию</button></div></section>`;
  if(authProvider==='password')body+=renderSnapshotsBlock();
  if(local)body+=`<details class="guest-transfer"><summary>Гостевой прогресс этого устройства</summary><p>В браузере есть отдельная копия: ${guest.xp} XP, уроков ${Object.keys(guest.completed).length}. Она не отправляется в аккаунт автоматически.</p><div class="form-actions"><button type="button" class="btn secondary" data-action="transfer-guest">Перенести эту копию в аккаунт</button><button type="button" class="text-button" data-action="export-guest">Скачать гостевую копию</button></div></details>`;
  if(authProvider==='password')body+=renderSecurityBlock(activeSessions);
  body+=renderSystemStatusCard();
  return body+`<div class="account-footer"><p>После входа на другом устройстве используй ${authProvider==='password'?'тот же email и пароль':'этот же аккаунт ChatGPT'}. При отсутствии связи изменения ожидают отправки на текущем устройстве.</p><a href="${authProvider==='password'?'#account':'/signout-with-chatgpt?return_to=%2F%23account'}" target="_top" data-logout>Выйти из аккаунта</a></div>`;
 }

 async function loadSystemMetrics(onReady){
  if(cache.metrics&&Date.now()-cache.metricsAt<10000)return;
  try{
   const r=await fetch('/api/metrics',{cache:'no-store'});
   if(r.ok){cache.metrics=await r.json();cache.metricsAt=Date.now();onReady();}
  }catch{/* Offline mode keeps account screen responsive without live telemetry. */}
 }

 function renderSystemStatusCard(){
  const m=cache.metrics;
  if(!m)return '';
  const aiLabel=m.ai?`${m.ai.provider} (${m.ai.model})`:'builtin';
  return `<section class="account-security" aria-label="Статус сервера и системы"><h2>Статус сервера и системы</h2><div class="sys-metrics-grid"><div><small>Версия</small><strong>${esc(m.version)}</strong></div><div><small>База данных</small><strong>${esc(m.engine==='postgres'?'PostgreSQL 17':'SQLite')}</strong></div><div><small>ИИ-модель</small><strong>${esc(aiLabel)}</strong></div><div><small>Аптайм</small><strong>${m.uptimeSec} s</strong></div><div><small>Запросов</small><strong>${m.requestsTotal}</strong></div><div><small>Задержка p95</small><strong>${m.p95Ms} ms</strong></div><div><small>Память RSS</small><strong>${m.memoryRssMb} MB</strong></div></div></section>`;
 }

 function openShortcutsModal(modal){
  modal('<h2>Горячие клавиши и управление</h2><div class="kbd-list"><div><strong>Ctrl+K / /</strong><span>Открыть палитру команд</span></div><div><strong>1 – 4</strong><span>Быстрый выбор ответа 1–4</span></div><div><strong>Enter</strong><span>Проверить / продолжить</span></div><div><strong>Space</strong><span>Перевернуть 3D-карточку</span></div><div><strong>R</strong><span>Озвучить фразу карточки</span></div><div><strong>?</strong><span>Справка по клавишам</span></div><div><strong>Esc</strong><span>Закрыть окно</span></div></div><div class="form-actions"><button type="button" class="btn" data-action="close">Понятно</button></div>');
 }

 function openAddWordModal(modal){
  modal('<h2>Новое слово в твоей коллекции</h2><p>Добавляй слова на выбранном языке. Они появятся в словаре и карточках.</p><form id="word-form" class="form-grid"><label>Слово или фраза<input name="word" required maxlength="100" placeholder="Например, Good morning"></label><label>Перевод на русский<input name="translation" required maxlength="150" placeholder="Например, Доброе утро"></label><label>Произношение (необязательно)<input name="hint" maxlength="80" placeholder="Например, гуд морнинг"></label><label>Тема<input name="topic" maxlength="60" placeholder="Например, путешествия"></label><button class="btn" type="submit">Добавить слово</button></form><details class="batch-words"><summary>Добавить несколько слов списком</summary><form id="batch-word-form" class="form-grid"><label>По одной паре в строке (через дефис или вертикальную черту)<textarea name="lines" required maxlength="4000" placeholder="Good morning - Доброе утро\nCoffee | Кофе"></textarea></label><label>Общая тема<input name="topic" maxlength="60" placeholder="Мои слова"></label><button class="btn secondary" type="submit">Импортировать список</button></form></details>');
 }

 function openAboutModal({dbEngine,modal}){
  modal(`<h2>Adenly: учись говорить</h2><p>Шесть языковых курсов по семь уроков, конструктор фраз, пары слов, живые диалоги, аудирование с замедлением, Спикинг-студия и карточки с интервальным повторением.</p><p>Это учебная платформа без оплаты. Серверное хранилище аккаунтов поддерживает <strong>PostgreSQL</strong> и <strong>SQLite</strong> (активный режим сервера: <strong>${dbEngine==='postgres'?'PostgreSQL':'SQLite'}</strong>); гостевая копия хранится в браузере отдельно.</p><p>Минуты учитываются после завершения упражнения с округлением до целой минуты. Игровой уровень, звёзды мастерства и блиц-рекорды являются личной мотивацией и не заменяют экзамен CEFR.</p><button type="button" class="btn" data-action="close">Понятно</button>`);
 }

 return {exportVocabulary,loadInsights,renderInsightsSection,renderHeatmap84,loadDailyWord,renderDailyWordCard,renderLangPopover,loadSecurityDetails,clearSecurityCache,renderAccountPage,openDecksModal,importDeckByCode,publishCustomDeck,deleteOwnDeck,openBadgeModal,loadSystemMetrics,openShortcutsModal,openAddWordModal,openAboutModal};

 function renderHeatmap84(state,dayKeyFn){
  const now=new Date(),goal=state.goal||15;
  const cells=[];
  for(let i=83;i>=0;i--){
   const d=new Date(now.getFullYear(),now.getMonth(),now.getDate()-i);
   const k=dayKeyFn(d),a=state.activity[k],mins=a?.minutes||0;
   const lvl=!mins?0:mins>=goal*1.5||(a?.lessons||0)>=2?4:mins>=goal?3:mins>=Math.max(5,goal/2)?2:1;
   const label=d.toLocaleDateString('ru-RU',{day:'numeric',month:'long'});
   cells.push(`<button type="button" class="hm-cell hm-l${lvl}" data-day="${k}" aria-label="${label}: ${mins} мин" title="${label}: ${mins} мин"></button>`);
  }
  return `<div class="heatmap-wrap"><div class="heatmap-grid" role="group" aria-label="Календарь практики за 12 недель">${cells.join('')}</div><div class="heatmap-legend"><span>Меньше</span>${[0,1,2,3,4].map(n=>`<i class="hm-cell hm-l${n}" aria-hidden="true"></i>`).join('')}<span>Больше</span></div></div>`;
 }

 function readDailyAnswer(date,lang){
  try{const raw=localStorage.getItem(`adenly.dailyWord.${date}.${lang}`);return raw?JSON.parse(raw):null;}catch{return null;}
 }

 function renderDailyWordCard(w,{audioIcon}){
  if(!w)return '';
  const answered=readDailyAnswer(w.date,w.lang);
  return `<section class="daily-word-card" aria-label="Слово дня"><div class="daily-word-head"><span class="device-badge" style="margin:0">Слово дня</span><small class="meta">${esc(w.lessonTitle||w.topic||'Базовый курс')}</small>${answered?'<small class="daily-word-done">Проверено сегодня ✓</small>':''}</div><div class="daily-word-main"><div><strong>${esc(w.word)}</strong>${w.hint?` <small class="meta">[${esc(w.hint)}]</small>`:''}</div><div class="form-actions" style="margin:0"><button type="button" class="audio" data-speak="${esc(w.id)}" aria-label="Послушать ${esc(w.word)}">${audioIcon()}</button><button type="button" class="text-button" data-explain-word="${esc(w.id)}">Разбор с ИИ</button></div></div><div class="daily-word-opts">${(w.options||[]).map(opt=>{const right=opt===w.translation,picked=answered?.picked===opt,cls=answered?(right?'correct':picked?'wrong':''):'';return `<button type="button" class="option ${cls}" data-daily-opt="${esc(opt)}" data-daily-ans="${esc(w.translation)}" data-daily-id="${esc(w.id)}" data-daily-date="${esc(w.date)}" ${answered?'disabled':''}>${esc(opt)}</button>`;}).join('')}</div></section>`;
 }

 async function loadDailyWord({lang,date,audioIcon,container}){
  if(!container)return;
  const key=`${date}:${lang}`;
  let w=cache.dailyWords[key];
  if(!w){
   try{
    const r=await fetch(`/api/daily-word?lang=${encodeURIComponent(lang)}&date=${encodeURIComponent(date)}`,{cache:'no-store'});
    if(r.ok){w=await r.json();cache.dailyWords[key]=w;}
   }catch{/* Daily word slot remains cleanly hidden if offline. */}
  }
  if(w&&container.isConnected){container.innerHTML=renderDailyWordCard(w,{audioIcon});localizeRoot(container);}
 }

 async function openDecksModal({state,modal}){
  const lang=state.language,c=courses.find(x=>x.id===lang)||courses[0];
  let list=cache.decks[lang]||[];
  if(!list.length){
   try{const r=await fetch(`/api/decks?lang=${encodeURIComponent(lang)}`,{cache:'no-store',credentials:'same-origin'});if(r.ok)list=(await r.json()).decks||[];cache.decks[lang]=list;}catch{/* Offline keeps empty list. */}
  }
  const ownCustom=state.customWords.filter(w=>w.lang===lang);
  modal(`<h2>Подборки слов: ${c.name}</h2><p>Добавляй тематические наборы в один клик или делись собственными словами по коду.</p><form id="deck-code-form" class="tutor-compose" style="margin-top:var(--space-md)"><label class="sr-only" for="deck-code-input">Код подборки</label><input id="deck-code-input" name="code" maxlength="16" placeholder="Код подборки, например ADN-ENIT" required><button class="btn secondary" type="submit">Импорт по коду</button></form><p class="account-error" id="deck-feedback" role="status" aria-live="polite"></p><div class="snapshot-list">${list.length?list.map(d=>`<div class="snapshot-row"><div><strong>${esc(d.title)} <span class="device-badge">${esc(d.code)}</span></strong><small>${esc(d.authorName)}, слов: ${d.words.length}</small><details class="deck-preview"><summary>Посмотреть слова (${d.words.length})</summary><ul>${d.words.map(w=>`<li><strong>${esc(w.word)}</strong>${w.hint?` [${esc(w.hint)}]`:''}: ${esc(w.translation)}</li>`).join('')}</ul></details></div><div class="form-actions" style="margin:0;flex-shrink:0">${d.mine?`<button type="button" class="text-button" data-delete-deck="${esc(d.code)}">Удалить</button>`:''}<button type="button" class="btn secondary" data-import-deck="${esc(d.code)}" style="min-height:40px;padding:var(--space-2xs) var(--space-md)">Добавить</button></div></div>`).join(''):'<p class="subtext">Не удалось загрузить каталог подборок.</p>'}</div>${ownCustom.length?`<details class="batch-words"><summary>Поделиться своими словами (${ownCustom.length})</summary><form id="deck-publish-form" class="form-grid"><label>Название твоей подборки<input name="title" required minlength="2" maxlength="60" placeholder="Например, Лексика к поездке"></label><button class="btn" type="submit">Опубликовать и получить код</button></form>${cache.lastPublishedCode?`<div class="deck-share-box"><span>Код подборки: <strong id="published-deck-code">${esc(cache.lastPublishedCode)}</strong></span><button type="button" class="text-button" data-copy-code="${esc(cache.lastPublishedCode)}">Скопировать код</button></div>`:''}</details>`:'<p class="subtext" style="margin-top:var(--space-md)">Добавь свои слова в словарь, чтобы собрать собственную подборку и получить код для друзей.</p>'}`);
 }

 async function deleteOwnDeck(code,{state,modal,toast}){
  try{
   const r=await fetch(`/api/decks/${encodeURIComponent(code)}`,{method:'DELETE',credentials:'same-origin'});
   const d=await r.json();if(!r.ok)throw Error(d.error||'Не удалось удалить подборку.');
   delete cache.decks[state.language];
   if(cache.lastPublishedCode===code)cache.lastPublishedCode='';
   await openDecksModal({state,modal});
  }catch(e){toast(e.message||'Не удалось удалить подборку.');}
 }

 async function openBadgeModal({state,isCloud,modal,toast}){
  try{
   const uiLang=getUiLang();
   const r=isCloud
    ?await fetch(`/api/badge.svg?uiLang=${uiLang}`,{cache:'no-store',credentials:'same-origin'})
    :await fetch('/api/badge.svg',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({state,uiLang})});
   if(!r.ok)throw Error('Не удалось сформировать карточку прогресса.');
   const svg=await r.text();
   const url=`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
   modal(`<h2>Карточка прогресса</h2><p>Живая векторная карточка с твоим курсом, уровнем и серией. Скачай SVG или сохрани в портфолио.</p><img class="badge-preview" src="${url}" alt="Карточка прогресса Adenly" width="720" height="360"><div class="form-actions"><a class="btn" href="${url}" download="adenly-progress-${esc(state.language)}.svg">Скачать SVG</a><button type="button" class="btn secondary" data-action="close">Закрыть</button></div>`);
  }catch(e){toast(e.message||'Сервер карточки недоступен.');}
 }

 async function importDeckByCode(rawCode,{state,normalize,save,onDone}){
  const code=String(rawCode||'').trim().toUpperCase(),fb=document.getElementById('deck-feedback');
  if(fb)fb.textContent='';
  try{
   const r=await fetch(`/api/decks/${encodeURIComponent(code)}/import`,{method:'POST',credentials:'same-origin'});
   const d=await r.json();if(!r.ok)throw Error(d.error||'Подборка не найдена.');
   const deck=d.deck,targetLang=deck.lang;
   const existing=new Set([...words,...state.customWords].filter(w=>w.lang===targetLang).map(w=>normalize(w.word)));
   let added=0;
   for(const item of deck.words||[]){
    if(state.customWords.length>=5000)break;
    const key=normalize(item.word);if(!key||existing.has(key))continue;
    existing.add(key);
    state.customWords.push({id:`custom-${crypto.randomUUID()}`,word:item.word,translation:item.translation,...(item.hint?{hint:item.hint}:{}),lang:targetLang,topic:item.topic||deck.title});
    added++;
   }
   if(targetLang!==state.language)state.language=targetLang;
   save();delete cache.decks[targetLang];
   onDone(added?`Добавлено новых слов из «${deck.title}»: ${added}.`:`Все слова из «${deck.title}» уже есть в твоём словаре.`);
  }catch(e){if(fb)fb.textContent=e.message||'Не удалось импортировать подборку.';}
 }

 async function publishCustomDeck(title,{state,onPublished}){
  const lang=state.language,ownCustom=state.customWords.filter(w=>w.lang===lang).slice(0,60),fb=document.getElementById('deck-feedback');
  if(!ownCustom.length)return;
  try{
   const r=await fetch('/api/decks',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({lang,title,authorName:state.name,words:ownCustom})});
   const d=await r.json();if(!r.ok)throw Error(d.error||'Не удалось опубликовать подборку.');
   cache.lastPublishedCode=d.deck.code;delete cache.decks[lang];
   onPublished(d.deck.code);
  }catch(e){if(fb)fb.textContent=e.message||'Ошибка публикации.';}
 }
}
