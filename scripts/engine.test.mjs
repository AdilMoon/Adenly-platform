import test from 'node:test';import assert from 'node:assert/strict';import {existsSync} from 'node:fs';import {initialState,grade,speechScore,schedule,streak,dayKey,finishLesson,validateState} from '../dist/engine.mjs';import {courses,lessons,words,dialogues,stories,questionsFor} from '../dist/content.mjs';
import {recordAnswers,enrollWords,studyPool,buildPairsRound,recordSession,practiceWords,practiceQuestions} from '../dist/engine.mjs';
import {applyGameSession,achievementsFor} from '../dist/gamification.mjs';
test('Диктант различает турецкие I/İ и принимает типографский апостроф',()=>{assert.ok(grade('iyiyim',['İyiyim'],'tr-TR'));assert.ok(grade('ışık',['IŞIK'],'tr-TR'));assert.ok(grade("J'ai faim",['J’ai faim'],'fr-FR'));assert.ok(!grade('ou',['où'],'fr-FR'));});
test('Микс не предлагает два эквивалентных верных ответа из своих слов',()=>{const w={id:'custom-test',word:'Hi',translation:'привет'},pool=[w,{translation:'Привет!'},{translation:'Да'},{translation:'Нет'},{translation:'Спасибо'},{translation:'ДА'}];const [q]=practiceQuestions([w],pool,'daily');assert.equal(q.options.filter(x=>grade(x,q.accepted)).length,1);assert.equal(q.options.length,4);const [dictation]=practiceQuestions([w],pool,'typing');assert.deepEqual(dictation.accepted,['Hi']);assert.equal(practiceQuestions([w],[w],'daily')[0].kind,'input');});
test('Старые копии получают новые настройки без потери XP и слов',()=>{const s=initialState();delete s.preferences;delete s.sessions;delete s.mistakes;s.xp=123;const restored=validateState(s);assert.equal(restored.xp,123);assert.equal(restored.preferences.theme,'light');assert.deepEqual(restored.sessions,[]);});
test('Ошибки появляются после неверного ответа и закрываются после верного',()=>{const s=recordAnswers(initialState(),[{id:'en-0-0',correct:false}]);assert.ok(s.mistakes['en-0-0'].active);const fixed=recordAnswers(s,[{id:'en-0-0',correct:true}]);assert.equal(fixed.mistakes['en-0-0'].active,false);assert.equal(fixed.mistakes['en-0-0'].wrong,1);assert.ok(s.mistakes['en-0-0'].active);assert.throws(()=>recordAnswers(s,[{id:'__proto__',correct:false}]));});
test('Микс отдаёт приоритет ошибкам и не смешивает языки',()=>{const s=recordAnswers(initialState(),[{id:'en-5-5',correct:false}]);const list=practiceWords(s,words,'daily',1000);assert.equal(list[0].id,'en-5-5');assert.equal(list.length,8);assert.ok(list.every(w=>w.lang==='en'));assert.deepEqual(practiceWords(s,words,'recovery',1000).map(w=>w.id),['en-5-5']);});
test('История ограничена 100 занятиями, содержит действительную точность',()=>{let s=initialState();for(let i=0;i<105;i++)s=recordSession(s,{mode:'daily',total:8,correct:5,seconds:60});assert.equal(s.sessions.length,100);assert.equal(s.sessions[0].correct,5);assert.throws(()=>recordSession(s,{mode:'daily',total:8,correct:9,seconds:10}));});
test('Импорт отклоняет повреждённые новые поля',()=>{assert.throws(()=>validateState({...initialState(),preferences:{theme:'bad',speechRate:1}}));assert.throws(()=>validateState({...initialState(),mistakes:{'en-0-0':{wrong:-1,correct:0,active:true}}}));assert.throws(()=>validateState({...initialState(),sessions:[{}]}));});
test('Импорт своих слов не допускает коллизии и чужие идентификаторы',()=>{const w={id:'custom-example',word:'Window',translation:'Окно',lang:'en'};assert.doesNotThrow(()=>validateState({...initialState(),customWords:[w]}));assert.throws(()=>validateState({...initialState(),customWords:[w,w]}));assert.throws(()=>validateState({...initialState(),customWords:[{...w,id:'en-0-0'}]}));});
test('Русский перевод проверяется без регистра, пробелов и конечной пунктуации',()=>{assert.ok(grade('  СПАСИБО! ',['Спасибо']));assert.ok(!grade('Да',['Нет']));});
test('Повторение назначает реальные интервалы, ограниченные 90 днями',()=>{assert.equal(schedule(null,'again',0).due,60000);assert.equal(schedule(null,'good',0).due,86400000);assert.equal(schedule({interval:80,count:2},'good',0).interval,90);});
test('Серия сохраняется до конца текущего дня и рвётся после пропуска',()=>{const a={'2026-12-02':{},'2026-12-03':{}};assert.equal(streak(a,new Date(2026,11,4)),2);assert.equal(streak(a,new Date(2026,11,5)),0);});
test('Дата активности использует календарь пользователя',()=>{assert.equal(dayKey(new Date(2026,0,2,0,1)),'2026-01-02');});
test('Повторный урок не ухудшает лучший результат и даёт меньше XP',()=>{const d=new Date(2026,11,4);const a=finishLesson(initialState(),'en-0',6,6,130,d);const b=finishLesson(a.state,'en-0',3,6,30,d);assert.equal(a.earned,100);assert.equal(b.state.completed['en-0'].score,1);assert.ok(b.earned<100);assert.equal(b.state.activity['2026-12-04'].lessons,2);assert.equal(a.state.xp,100);});
test('Импорт отклоняет повреждённый словарь и отрицательные метрики',()=>{assert.throws(()=>validateState({...initialState(),customWords:[{}]}));assert.throws(()=>validateState({...initialState(),xp:-1}));assert.throws(()=>validateState({...initialState(),activity:{a:{xp:1,minutes:-1,lessons:1}}}));assert.doesNotThrow(()=>validateState(initialState()));});
test('В шести курсах 42 урока, 252 уникальных слова с произношением',()=>{assert.equal(courses.length,6);assert.ok(courses.every(c=>c.units.length===7));assert.equal(lessons.length,42);assert.equal(words.length,252);assert.equal(new Set(words.map(x=>x.id)).size,words.length);assert.ok(words.every(w=>w.hint&&w.hint.length>0));});
test('В каждом выборе есть ровно один верный вариант и 4 различных значения',()=>{for(const l of lessons)for(const q of questionsFor(l)){assert.equal(q.options.filter(x=>grade(x,q.accepted)).length,1);assert.equal(new Set(q.options).size,4);}});
test('Варианты перемешиваются по seed, поддерживают сборку фраз и режим без аудио',()=>{
 const lesson=lessons.find(l=>l.id==='en-2');
 const runA=questionsFor(lesson,{seed:11}),runB=questionsFor(lesson,{seed:97}),noAudio=questionsFor(lesson,{seed:11,audio:false});
 assert.notDeepEqual(runA.map(q=>q.options),runB.map(q=>q.options));
 const buildQ=runA.find(q=>q.kind==='build');
 assert.ok(buildQ&&Array.isArray(buildQ.bank)&&buildQ.bank.length>=2);
 for(const token of buildQ.word.word.split(/\s+/))assert.ok(buildQ.bank.some(t=>t.text===token));
 assert.ok(noAudio.every(q=>q.kind!=='listen'&&q.kind!=='dictation'));
});
test('Ответы урока ставятся в интервальное повторение, а пул карточек не берёт закрытые темы',()=>{
 const enLessons=lessons.filter(l=>l.lang==='en'),enWords=words.filter(w=>w.lang==='en');
 let s=initialState();
 assert.equal(studyPool(s,enWords,enLessons).length,6);
 s=enrollWords(s,[{id:'en-0-0',correct:true},{id:'en-0-1',correct:false}],1000);
 assert.equal(s.reviews['en-0-0'].interval,1);
 assert.equal(s.reviews['en-0-1'].interval,0);
 s=enrollWords(s,[{id:'en-0-0',correct:false}],5000);
 assert.equal(s.reviews['en-0-0'].interval,0);
});
test('Пары слов и диалоги работают для всех шести языков и начисляют игровой прогресс',()=>{
 for(const c of courses){
  const s={...initialState(),language:c.id},round=buildPairsRound(s,words,42);
  assert.equal(round.pairs.length,6);
  assert.equal(new Set(round.left.map(x=>x.id)).size,6);
  assert.equal(new Set(round.right.map(x=>x.id)).size,6);
  const langDialogues=dialogues.filter(d=>d.lang===c.id);
  assert.ok(langDialogues.length>=1);
  for(const d of langDialogues)for(const t of d.turns){assert.equal(t.distractors.length,3);assert.ok(!t.distractors.some(x=>grade(x,[t.reply],c.locale)));}
 }
 let s=recordSession(initialState(),{mode:'pairs',total:6,correct:6,seconds:40});
 s=recordSession(s,{mode:'dialogue',total:3,correct:3,seconds:35});
 assert.equal(s.sessions.length,2);
 assert.equal(applyGameSession(s,{mode:'pairs',total:6,correct:6},'2026-12-05').earned,18);
 assert.equal(applyGameSession(s,{mode:'dialogue',total:3,correct:3},'2026-12-05').earned,9);
});
test('Аудирование 2.0 чередует распознавание и диктант, а Спикинг оценивает фразу по словам',()=>{
 const enPool=words.filter(w=>w.lang==='en'),qs=practiceQuestions(enPool.slice(0,6),enPool,'listening',{seed:7});
 assert.ok(qs.some(q=>q.kind==='listen'));
 assert.ok(qs.some(q=>q.kind==='dictation'));
 const exact=speechScore('where is the station','Where is the station?','en-GB');
 assert.equal(exact.passed,true);
 assert.equal(exact.score,1);
 assert.ok(exact.words.every(w=>w.ok));
 const partial=speechScore('where is park','Where is the station','en-GB');
 assert.equal(partial.passed,false);
 assert.deepEqual(partial.words.map(w=>w.ok),[true,true,false,false]);
 let s=recordSession(initialState(),{mode:'speaking',total:5,correct:4,seconds:45});
 assert.equal(applyGameSession(s,{mode:'speaking',total:5,correct:4},'2026-12-06').earned,12);
});
test('Шесть курсов обеспечены проверенными фотографиями и двенадцатью сюжетами чтения в контексте',()=>{
 const knownWords=new Set(words.map(w=>w.id));
 assert.equal(stories.length,12);
 for(const c of courses){
  assert.ok(c.place&&c.photoAlt&&c.width>=1920&&c.height>=1000);
  assert.equal(existsSync('dist/'+c.photo),true,`Missing photo dist/${c.photo}`);
  const langStories=stories.filter(s=>s.lang===c.id);
  assert.equal(langStories.length,2);
  for(const st of langStories){
   assert.ok(st.lines.length>=4);
   assert.ok(st.options.includes(st.answer));
   assert.ok(st.wordIds.every(id=>knownWords.has(id)));
  }
 }
 let s=initialState();
 for(let i=0;i<3;i++){
  s=recordSession(s,{mode:'story',total:1,correct:1,seconds:50});
  s=applyGameSession(s,{mode:'story',total:1,correct:1},'2026-12-06').state;
 }
 assert.equal(achievementsFor(s).find(b=>b.id==='reader')?.unlocked,true);
});
