import {courses} from '../../dist/content.mjs';

export function buildStudyIcs({lang='en',minutes=15,hour=19}={}){
 const c=courses.find(x=>x.id===lang)||courses[0];
 const dur=Math.min(60,Math.max(5,Number(minutes)||15)),hr=Math.min(23,Math.max(5,Number(hour)||19));
 const d=new Date(),pad=n=>String(n).padStart(2,'0');
 const stamp=`${d.getUTCFullYear()}${pad(d.getUTCMonth()+1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`;
 const startLocal=`${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}T${pad(hr)}0000`;
 return [
  'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Adenly//Language Workbench//RU','CALSCALE:GREGORIAN',
  'BEGIN:VEVENT',`UID:adenly-${c.id}-${dur}@adenly.local`,`DTSTAMP:${stamp}`,
  `DTSTART:${startLocal}`,`DURATION:PT${dur}M`,'RRULE:FREQ=DAILY',
  `SUMMARY:Adenly: ${c.name} (${dur} мин)`,
  `DESCRIPTION:Ежедневная практика языка (${c.name}): один урок\\, интервальные карточки или чтение в контексте.`,
  'END:VEVENT','END:VCALENDAR',''
 ].join('\r\n');
}
