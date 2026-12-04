export const storageKey='adenly.v1';
export const dayKey=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
export const normalize=s=>String(s??'').trim().toLocaleLowerCase().normalize('NFC').replace(/[.!?,;:]+$/g,'').replace(/\s+/g,' ');
export const grade=(answer,accepted)=>accepted.some(a=>normalize(a)===normalize(answer));
export function initialState(){return {version:1,name:'Исследователь',language:'en',goal:15,completed:{},reviews:{},favorites:[],customWords:[],activity:{},xp:0,onboarded:false};}
export function validateState(s){
 if(!s||s.version!==1||typeof s.name!=='string'||s.name.length>60||!['en','es','fr','de','it','tr'].includes(s.language)||![5,10,15,20,30].includes(s.goal)||!Number.isFinite(s.xp)||s.xp<0)throw Error('Файл не похож на резервную копию Adenly.');
 for(const key of ['completed','reviews','activity'])if(!s[key]||typeof s[key]!=='object'||Array.isArray(s[key]))throw Error('Повреждены данные прогресса.');
 for(const key of ['favorites','customWords'])if(!Array.isArray(s[key]))throw Error('Повреждён словарь.');
 if(s.customWords.length>5000||s.customWords.some(w=>!w||typeof w.id!=='string'||typeof w.word!=='string'||typeof w.translation!=='string'||w.word.length>100||w.translation.length>150||!['en','es','fr','de','it','tr'].includes(w.lang)))throw Error('Неверный формат слов.');
 if(s.favorites.some(x=>typeof x!=='string')||Object.values(s.reviews).some(r=>!r||!Number.isFinite(r.interval)||r.interval<0||!Number.isFinite(r.due)))throw Error('Неверный формат повторений.');
 if(Object.values(s.activity).some(a=>!a||!Number.isFinite(a.xp)||!Number.isFinite(a.minutes)||!Number.isFinite(a.lessons)||a.xp<0||a.minutes<0||a.lessons<0))throw Error('Неверный формат активности.');
 return s;
}
export function schedule(previous,rating,now=Date.now()){
 const interval=rating==='again'?0:rating==='hard'?1:Math.min(90,Math.max(1,Math.round((previous?.interval||0)*2.5)||1));
 return {interval,due:now+(rating==='again'?60000:interval*86400000),count:(previous?.count||0)+1};
}
export function streak(activity,now=new Date()){
 let d=new Date(now.getFullYear(),now.getMonth(),now.getDate());let count=0;
 if(!activity[dayKey(d)])d.setDate(d.getDate()-1);
 while(activity[dayKey(d)]){count++;d.setDate(d.getDate()-1);}return count;
}
export function finishLesson(state,id,correct,total,seconds,now=new Date()){
 const s=structuredClone(state),first=!s.completed[id],earned=first?Math.round(60+40*correct/total):Math.round(15*correct/total);
 s.completed[id]={score:Math.max(s.completed[id]?.score||0,correct/total),at:now.toISOString()};s.xp+=earned;
 const key=dayKey(now),a=s.activity[key]||{xp:0,minutes:0,lessons:0};a.xp+=earned;a.minutes+=Math.max(1,Math.round(seconds/60));a.lessons++;s.activity[key]=a;return {state:s,earned};
}
