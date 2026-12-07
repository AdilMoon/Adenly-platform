import {validateState,streak,masteryStars} from '../../dist/engine.mjs';
import {levelProgress} from '../../dist/gamification.mjs';
import {courses,lessons} from '../../dist/content.mjs';

export const xmlEsc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export function renderProgressBadgeSvg(rawState,uiLang='ru'){
 const kk=uiLang==='kk';
 const s=validateState(rawState),c=courses.find(x=>x.id===s.language)||courses[0];
 const ls=lessons.filter(l=>l.lang===c.id),done=ls.filter(l=>s.completed[l.id]).length,total=ls.length;
 const stars=ls.reduce((n,l)=>n+masteryStars(s.completed[l.id]?.score),0);
 const lvl=levelProgress(s.xp),days=streak(s.activity,new Date(),s.game?.frozenDays),reviewed=Object.keys(s.reviews).length;
 const pct=total?Math.round(done/total*100):0,barW=Math.round(640*(total?done/total:0));
 const kkCourse={en:'Ағылшын тілі',es:'Испан тілі',fr:'Француз тілі',de:'Неміс тілі',it:'Итальян тілі',tr:'Түрік тілі'};
 const name=xmlEsc(s.name.trim()||(kk?'Зерттеуші':'Исследователь')),courseName=xmlEsc(`${kk?kkCourse[c.id]||c.name:c.name} (${c.native})`),rank=xmlEsc(lvl.rank);
 return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="720" height="360" viewBox="0 0 720 360" role="img" aria-label="${kk?'Прогресс карточкасы':'Карточка прогресса'} ${name}: ${courseName}, ${lvl.level}">
  <rect width="720" height="360" rx="24" fill="#251f42"/>
  <rect x="1" y="1" width="718" height="358" rx="23" fill="none" stroke="#483f72" stroke-width="2"/>
  <rect x="40" y="34" width="32" height="34" rx="9" fill="#635bff"/>
  <text x="56" y="59" text-anchor="middle" fill="#fbfaff" font-family="Segoe UI, Arial, sans-serif" font-size="22" font-weight="700">a</text>
  <text x="84" y="59" fill="#fbfaff" font-family="Segoe UI, Arial, sans-serif" font-size="22" font-weight="700">adenly</text>
  <rect x="520" y="36" width="160" height="30" rx="15" fill="#362e5c"/>
  <text x="600" y="56" text-anchor="middle" fill="#f5a78a" font-family="Segoe UI, Arial, sans-serif" font-size="13" font-weight="700">${xmlEsc(c.flag)} · ${kk?`Деңгей ${lvl.level}`:`Уровень ${lvl.level}`}</text>
  <text x="40" y="114" fill="#fbfaff" font-family="Segoe UI, Arial, sans-serif" font-size="28" font-weight="700">${name}</text>
  <text x="40" y="142" fill="#d0cae8" font-family="Segoe UI, Arial, sans-serif" font-size="16">${courseName} — ${rank}</text>
  <text x="40" y="182" fill="#d0cae8" font-family="Segoe UI, Arial, sans-serif" font-size="14">${kk?`Курс бағыты: ${done} / ${total} сабақ (${pct}%), жұлдыздар ${stars} / ${total*3}`:`Маршрут курса: ${done} из ${total} уроков (${pct}%), звёзд ${stars} / ${total*3}`}</text>
  <rect x="40" y="194" width="640" height="10" rx="5" fill="#3a3261"/>
  ${barW>0?`<rect x="40" y="194" width="${Math.max(10,barW)}" height="10" rx="5" fill="#f5a78a"/>`:''}
  <line x1="40" y1="228" x2="680" y2="228" stroke="#42396a" stroke-width="1"/>
  <text x="40" y="266" fill="#fbfaff" font-family="Segoe UI, Arial, sans-serif" font-size="26" font-weight="700">${s.xp} XP</text>
  <text x="40" y="288" fill="#c0b8dd" font-family="Segoe UI, Arial, sans-serif" font-size="13">${kk?'Жинақталған тәжірибе':'Накоплено опыта'}</text>
  <text x="208" y="266" fill="#fbfaff" font-family="Segoe UI, Arial, sans-serif" font-size="26" font-weight="700">${days} ${kk?'күн':'дн.'}</text>
  <text x="208" y="288" fill="#c0b8dd" font-family="Segoe UI, Arial, sans-serif" font-size="13">${kk?'Ағымдағы серия':'Текущая серия'}</text>
  <text x="376" y="266" fill="#fbfaff" font-family="Segoe UI, Arial, sans-serif" font-size="26" font-weight="700">${reviewed}</text>
  <text x="376" y="288" fill="#c0b8dd" font-family="Segoe UI, Arial, sans-serif" font-size="13">${kk?'Жадтағы сөздер':'Слов в памяти'}</text>
  <text x="544" y="266" fill="#fbfaff" font-family="Segoe UI, Arial, sans-serif" font-size="26" font-weight="700">${stars} ★</text>
  <text x="544" y="288" fill="#c0b8dd" font-family="Segoe UI, Arial, sans-serif" font-size="13">${kk?'Сабақ жұлдыздары':'Звёзд уроков'}</text>
  <text x="40" y="330" fill="#a89fcb" font-family="Segoe UI, Arial, sans-serif" font-size="12">${kk?'Adenly жеке оқу бағыты · CEFR емтиханы емес':'Личный учебный маршрут Adenly · не является экзаменом CEFR'}</text>
</svg>`;
}
