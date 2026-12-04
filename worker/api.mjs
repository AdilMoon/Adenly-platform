import {validateState} from '../dist/engine.mjs';
import {lessons,words} from '../dist/content.mjs';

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
 if(s.customWords.some(w=>!w.word.trim()||!w.translation.trim()||w.topic!==undefined&&(typeof w.topic!=='string'||w.topic.length>60)))throw Error('Проверь собственные слова и темы.');
 const state=Object.fromEntries(['version','name','language','goal','completed','reviews','favorites','customWords','activity','xp','onboarded','preferences','mistakes','sessions'].map(k=>[k,s[k]]));
 if(new TextEncoder().encode(JSON.stringify(state)).length>MAX_STATE_BYTES)throw Error('Для облака доступно до 1,5 МБ прогресса. Сохрани экспорт и сократи собственный словарь.');
 return state;
}
function json(data,status=200){return Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Vary':'Cookie'}});}
function identity(request){
 // These headers are supplied by Sites dispatch, not by our client.
 const id=request.headers.get('oai-authenticated-user-id'),email=request.headers.get('oai-authenticated-user-email');
 if(!id||!email||id.length>512)return null;
 let name=request.headers.get('oai-authenticated-user-full-name');
 if(request.headers.get('oai-authenticated-user-full-name-encoding')==='percent-encoded-utf-8'){try{name=decodeURIComponent(name||'');}catch{name=null;}}
 return {id,email,displayName:(name||email).slice(0,200)};
}
function account(row){return row?{state:cloudState(JSON.parse(row.state_json)),revision:row.revision,createdAt:row.created_at,updatedAt:row.updated_at}:null;}
async function readBody(request){
 if(!request.headers.get('content-type')?.startsWith('application/json'))throw Object.assign(Error('Нужен JSON.'),{status:415});
 const reader=request.body?.getReader();if(!reader)throw Error('Нет данных.');let size=0;const chunks=[];
 while(true){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;if(size>MAX_STATE_BYTES+10000){await reader.cancel();throw Object.assign(Error('Файл слишком большой для облака.'),{status:413});}chunks.push(value);}
 const bytes=new Uint8Array(size);let offset=0;for(const part of chunks){bytes.set(part,offset);offset+=part.length;}
 try{return JSON.parse(new TextDecoder().decode(bytes));}catch{throw Error('Не удалось прочитать JSON.');}
}
export async function handleApi(request,env){
 const url=new URL(request.url);if(url.pathname!=='/api/account')return json({error:'Не найдено.'},404);
 const user=identity(request);if(!user)return json({user:null,account:null,error:'Войди через ChatGPT.'},401);
 if(!['GET','POST','PUT'].includes(request.method))return json({error:'Метод не поддерживается.'},405);
 if(request.method!=='GET'&&request.headers.get('Origin')!==url.origin)return json({error:'Недопустимый источник запроса.'},403);
 if(!env.DB)return json({error:'Хранилище пока недоступно.'},503);
 const get=()=>env.DB.prepare('SELECT * FROM accounts WHERE user_id = ?1').bind(user.id).first();
 try{
  if(request.method==='GET')return json({user,account:account(await get()),preview:env.LOCAL_TEST_MODE===true});
  let body,state;try{body=await readBody(request);state=cloudState(body.state);}catch(e){return json({error:e.message},e.status||400);}
  const serialized=JSON.stringify(state),now=new Date().toISOString();
  if(request.method==='POST'){
   const row=await env.DB.prepare('INSERT INTO accounts (user_id,state_json,revision,created_at,updated_at) VALUES (?1,?2,1,?3,?3) ON CONFLICT(user_id) DO NOTHING RETURNING *').bind(user.id,serialized,now).first();
   return row?json({user,account:account(row)},201):json({error:'Профиль уже существует. Обнови данные аккаунта.',account:account(await get())},409);
  }
  if(!Number.isSafeInteger(body.baseRevision)||body.baseRevision<1)return json({error:'Неверная версия прогресса.'},400);
  const row=await env.DB.prepare('UPDATE accounts SET state_json=?1,revision=revision+1,updated_at=?2 WHERE user_id=?3 AND revision=?4 RETURNING *').bind(serialized,now,user.id,body.baseRevision).first();
  if(row)return json({user,account:account(row)});
  const current=await get();return current?json({error:'На другом устройстве уже сохранена новая версия.',account:account(current)},409):json({error:'Сначала создай профиль.'},404);
 }catch{return json({error:'Не удалось обратиться к облаку. Прогресс этого устройства не удалён.'},503);}
}
