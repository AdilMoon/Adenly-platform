import {randomBytes,randomUUID,scrypt,timingSafeEqual,createHash} from 'node:crypto';
import {promisify} from 'node:util';
const derive=promisify(scrypt),hash=token=>createHash('sha256').update(token).digest('hex');
const cookieName='adenly_session',lifetime=30*86400;
export const json=(data,status=200,headers={})=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',...headers}});
export function createAuth(DB,origin){
 const db=DB.sqlite,secure=origin.startsWith('https:');let hashing=0;
 db.exec(`CREATE TABLE IF NOT EXISTS auth_users (id TEXT PRIMARY KEY,email TEXT NOT NULL UNIQUE,salt TEXT NOT NULL,password_hash TEXT NOT NULL,created_at TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS auth_sessions (token_hash TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,expires_at INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS auth_sessions_user ON auth_sessions(user_id);
 CREATE TABLE IF NOT EXISTS auth_throttle (key TEXT PRIMARY KEY,attempts INTEGER NOT NULL,until INTEGER NOT NULL);`);
 const cookie=(token,age=lifetime)=>`${cookieName}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${secure?'; Secure':''}`;
 const tokenFrom=request=>request.headers.get('cookie')?.split(';').map(x=>x.trim()).find(x=>x.startsWith(cookieName+'='))?.slice(cookieName.length+1)||'';
 function user(request){const token=tokenFrom(request);if(!/^[a-f0-9]{64}$/.test(token))return null;const row=db.prepare('SELECT u.id,u.email FROM auth_sessions s JOIN auth_users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>?').get(hash(token),Date.now());return row?{...row,displayName:row.email}:null;}
 function session(userId){const token=randomBytes(32).toString('hex');db.prepare('DELETE FROM auth_sessions WHERE expires_at<=?').run(Date.now());db.prepare('INSERT INTO auth_sessions VALUES (?,?,?)').run(hash(token),userId,Date.now()+lifetime*1000);return cookie(token);}
 function allow(key,limit){const now=Date.now();db.prepare('DELETE FROM auth_throttle WHERE until<=?').run(now);const row=db.prepare('SELECT * FROM auth_throttle WHERE key=?').get(key);if(row&&row.attempts>=limit)return false;db.prepare('INSERT INTO auth_throttle VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET attempts=attempts+1').run(key,now+900000);return true;}
 async function handle(request,ip){
  const route=new URL(request.url).pathname;
  if(route==='/api/auth/config'&&request.method==='GET')return json({provider:'password'});
  if(!['/api/auth/register','/api/auth/login','/api/auth/logout'].includes(route))return json({error:'Не найдено.'},404);
  if(request.method!=='POST')return json({error:'Нужен POST.'},405);
  if(request.headers.get('origin')!==origin)return json({error:'Недопустимый источник запроса.'},403);
  if(route.endsWith('/logout')){const token=tokenFrom(request);if(token)db.prepare('DELETE FROM auth_sessions WHERE token_hash=?').run(hash(token));return json({ok:true},200,{'Set-Cookie':cookie('',0)});}
  if(!allow('ip:'+hash(ip),60))return json({error:'Слишком много попыток. Попробуй через 15 минут.'},429,{'Retry-After':'900'});
  if(!request.headers.get('content-type')?.startsWith('application/json'))return json({error:'Нужен JSON.'},415);
  let body;try{let size=0;const chunks=[];for await(const part of request.body){size+=part.length;if(size>4096)return json({error:'Слишком большой запрос.'},413);chunks.push(part);}body=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{return json({error:'Не удалось прочитать форму.'},400);}
  const email=typeof body?.email==='string'?body.email.trim().toLowerCase():'',password=body?.password;
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254||typeof password!=='string'||password.length<10||password.length>128)return json({error:'Укажи email и пароль от 10 до 128 символов.'},400);
  if(!allow('email:'+hash(email),15)||hashing>=4)return json({error:'Слишком много попыток. Попробуй позже.'},429,{'Retry-After':'900'});
  hashing++;try{
   let record=db.prepare('SELECT * FROM auth_users WHERE email=?').get(email);
   const salt=record?.salt||randomBytes(16).toString('hex'),derived=await derive(password,salt,64,{N:32768,r:8,p:3,maxmem:64*1024*1024});
   if(route.endsWith('/login')){if(!record||!timingSafeEqual(derived,Buffer.from(record.password_hash,'hex')))return json({error:'Неверный email или пароль.'},401);}
   else {if(record)return json({error:'Этот email уже зарегистрирован. Войди в аккаунт.'},409);record={id:randomUUID(),email};try{db.prepare('INSERT INTO auth_users VALUES (?,?,?,?,?)').run(record.id,email,salt,derived.toString('hex'),new Date().toISOString());}catch(e){if(e.code?.startsWith('ERR_SQLITE'))return json({error:'Не удалось создать аккаунт. Попробуй войти или повтори позже.'},409);throw e;}}
   return json({ok:true},route.endsWith('/register')?201:200,{'Set-Cookie':session(record.id)});
  }finally{hashing--;}
 }
 return {handle,user};
}
