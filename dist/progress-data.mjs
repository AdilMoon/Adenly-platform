import {validateState} from './engine.mjs';
import {lessons,words} from './content.mjs';
export const MAX_STATE_BYTES=1_500_000;
const lessonIds=new Set(lessons.map(x=>x.id)),wordIds=new Set(words.map(x=>x.id));
const bounded=n=>Number.isFinite(n)&&n>=0&&n<=1e9;
export function cloudState(raw){
 const s=validateState(raw);
 if(!s.name.trim()||!Number.isInteger(s.xp)||!bounded(s.xp)||typeof s.onboarded!=='boolean')throw Error('Проверь имя и данные прогресса.');
 if(Object.keys(s.completed).length>100||Object.entries(s.completed).some(([id,x])=>!lessonIds.has(id)||!x||!Number.isFinite(x.score)||x.score<0||x.score>1||!Number.isFinite(Date.parse(x.at))))throw Error('Некорректные результаты уроков.');
 const known=new Set([...wordIds,...s.customWords.map(x=>x.id)]);
 if(s.favorites.length>10000||s.favorites.some(id=>!known.has(id))||Object.keys(s.reviews).length>10000||Object.keys(s.reviews).some(id=>!known.has(id)))throw Error('В словаре есть неизвестные слова.');
 if(Object.values(s.reviews).some(x=>x.interval>90||x.due<0||x.due>8.64e15||x.count!==undefined&&(!Number.isInteger(x.count)||!bounded(x.count))))throw Error('Некорректный срок повторения.');
 if(Object.keys(s.activity).length>4000||Object.entries(s.activity).some(([d,a])=>!/^\d{4}-\d{2}-\d{2}$/.test(d)||!Number.isFinite(Date.parse(d))||new Date(d).toISOString().slice(0,10)!==d||![a.xp,a.minutes,a.lessons].every(bounded)))throw Error('Некорректная история активности.');
 if(s.customWords.some(w=>!w.word.trim()||!w.translation.trim()||w.topic!==undefined&&(typeof w.topic!=='string'||w.topic.length>60)||w.hint!==undefined&&(typeof w.hint!=='string'||w.hint.length>80)))throw Error('Проверь собственные слова и темы.');
 const state=Object.fromEntries(['version','name','language','goal','completed','reviews','favorites','customWords','activity','xp','onboarded','preferences','mistakes','sessions','game'].map(k=>[k,s[k]]));
 if(new TextEncoder().encode(JSON.stringify(state)).length>MAX_STATE_BYTES)throw Error('Для облака доступно до 1,5 МБ прогресса. Сохрани экспорт и сократи собственный словарь.');
 return state;
}
