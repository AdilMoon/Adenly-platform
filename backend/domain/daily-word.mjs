import {createHash} from 'node:crypto';
import {courses,lessons,words} from '../../dist/content.mjs';

export function getDailyWord(lang='en',dateStr=''){
 const useLang=courses.some(c=>c.id===lang)?lang:'en';
 const date=/^\d{4}-\d{2}-\d{2}$/.test(String(dateStr))?String(dateStr):new Date().toISOString().slice(0,10);
 const langWords=words.filter(w=>w.lang===useLang);
 let s=createHash('sha256').update(`${date}:${useLang}`).digest().readUInt32BE(0);
 const nextInt=n=>{s=(s*1664525+1013904223)>>>0;return s%n;};
 const pick=langWords[nextInt(langWords.length)];
 const others=[...new Map(langWords.filter(w=>w.translation!==pick.translation).map(w=>[w.translation.toLowerCase(),w.translation])).values()];
 for(let i=others.length-1;i>0;i--){const j=nextInt(i+1);[others[i],others[j]]=[others[j],others[i]];}
 const options=[pick.translation,...others.slice(0,3)];
 for(let i=options.length-1;i>0;i--){const j=nextInt(i+1);[options[i],options[j]]=[options[j],options[i]];}
 const lessonTitle=lessons.find(l=>l.id===pick.id.split('-').slice(0,2).join('-'))?.title||'';
 return {date,lang:useLang,id:pick.id,word:pick.word,translation:pick.translation,hint:pick.hint||'',topic:pick.topic||'',lessonTitle,options};
}
