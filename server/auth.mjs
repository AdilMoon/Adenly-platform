import {randomBytes,randomUUID,scrypt,timingSafeEqual,createHash} from 'node:crypto';
import {promisify} from 'node:util';
const derive=promisify(scrypt),hash=token=>createHash('sha256').update(token).digest('hex');
const cookieName='adenly_session',lifetime=30*86400,maxSessions=20;
export const json=(data,status=200,headers={})=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',...headers}});
export function createAuth(DB,origin){
 const secure=origin.startsWith('https:');let hashing=0;
 if(DB.sqlite){
  DB.sqlite.exec(`CREATE TABLE IF NOT EXISTS auth_users (id TEXT PRIMARY KEY,email TEXT NOT NULL UNIQUE,salt TEXT NOT NULL,password_hash TEXT NOT NULL,created_at TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS auth_sessions (token_hash TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,expires_at INTEGER NOT NULL);
  CREATE INDEX IF NOT EXISTS auth_sessions_user ON auth_sessions(user_id);
  CREATE TABLE IF NOT EXISTS auth_throttle (key TEXT PRIMARY KEY,attempts INTEGER NOT NULL,until INTEGER NOT NULL);`);
 }
 const cookie=(token,age=lifetime)=>`${cookieName}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${secure?'; Secure':''}`;
 const tokenFrom=request=>request.headers.get('cookie')?.split(';').map(x=>x.trim()).find(x=>x.startsWith(cookieName+'='))?.slice(cookieName.length+1)||'';
 function user(request){
  const token=tokenFrom(request);if(!/^[a-f0-9]{64}$/.test(token))return null;
  const tokenHash=hash(token),res=DB.get('SELECT u.id,u.email FROM auth_sessions s JOIN auth_users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>?',tokenHash,Date.now());
  const map=row=>row?{...row,tokenHash,displayName:row.email}:null;
  return typeof res?.then==='function'?res.then(map):map(res);
 }
 async function session(userId){
  const now=Date.now(),token=randomBytes(32).toString('hex');
  await DB.run('DELETE FROM auth_sessions WHERE expires_at<=?',now);
  await DB.run('DELETE FROM auth_sessions WHERE user_id=? AND token_hash NOT IN (SELECT token_hash FROM auth_sessions WHERE user_id=? ORDER BY expires_at DESC LIMIT ?)',userId,userId,maxSessions-1);
  await DB.run('INSERT INTO auth_sessions (token_hash,user_id,expires_at) VALUES (?,?,?)',hash(token),userId,now+lifetime*1000);
  return cookie(token);
 }
 async function throttled(key,limit){
  const now=Date.now();await DB.run('DELETE FROM auth_throttle WHERE until<=?',now);
  const row=await DB.get('SELECT attempts FROM auth_throttle WHERE key=?',key);
  return Boolean(row&&Number(row.attempts)>=limit);
 }
 const hit=key=>DB.run('INSERT INTO auth_throttle (key,attempts,until) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET attempts=auth_throttle.attempts+1',key,Date.now()+900000);
 const clear=key=>DB.run('DELETE FROM auth_throttle WHERE key=?',key);
 async function readJson(request){
  if(!request.headers.get('content-type')?.startsWith('application/json'))return {error:json({error:'Нужен JSON.'},415)};
  try{let size=0;const chunks=[];for await(const part of request.body){size+=part.length;if(size>4096)return {error:json({error:'Слишком большой запрос.'},413)};chunks.push(part);}return {body:JSON.parse(Buffer.concat(chunks).toString('utf8'))};}catch{return {error:json({error:'Не удалось прочитать форму.'},400)};}
 }
 async function handle(request,ip){
  const route=new URL(request.url).pathname;
  if(route==='/api/auth/config'&&request.method==='GET'){
   const current=await user(request),row=current?await DB.get('SELECT COUNT(*) AS n FROM auth_sessions WHERE user_id=? AND expires_at>?',current.id,Date.now()):null;
   return json({provider:'password',sessions:Number(row?.n||0),engine:DB.engine||'sqlite'});
  }
  if(!['/api/auth/register','/api/auth/login','/api/auth/logout','/api/auth/password','/api/auth/sessions/revoke-others','/api/auth/delete'].includes(route))return json({error:'Не найдено.'},404);
  if(request.method!=='POST')return json({error:'Нужен POST.'},405);
  if(request.headers.get('origin')!==origin)return json({error:'Недопустимый источник запроса.'},403);
  if(route.endsWith('/logout')){const token=tokenFrom(request);if(/^[a-f0-9]{64}$/.test(token))await DB.run('DELETE FROM auth_sessions WHERE token_hash=?',hash(token));return json({ok:true},200,{'Set-Cookie':cookie('',0)});}
  if(route.endsWith('/revoke-others')){
   const current=await user(request);if(!current)return json({error:'Войди в аккаунт.'},401);
   const result=await DB.run('DELETE FROM auth_sessions WHERE user_id=? AND token_hash!=?',current.id,current.tokenHash);
   return json({ok:true,revoked:result.changes,sessions:1});
  }
  const ipKey='ip:'+hash(ip);
  if(await throttled(ipKey,60))return json({error:'Слишком много попыток. Попробуй через 15 минут.'},429,{'Retry-After':'900'});
  const parsed=await readJson(request);if(parsed.error)return parsed.error;const {body}=parsed;
  if(route.endsWith('/password')||route.endsWith('/delete')){
   const current=await user(request);if(!current)return json({error:'Войди в аккаунт.'},401);
   const emailKey='email:'+hash(current.email);
   if(await throttled(emailKey,15)||hashing>=4)return json({error:'Слишком много попыток. Попробуй позже.'},429,{'Retry-After':'900'});
   const currentPassword=route.endsWith('/password')?body?.currentPassword:body?.password,newPassword=body?.newPassword;
   if(typeof currentPassword!=='string'||currentPassword.length<1||currentPassword.length>128)return json({error:'Укажи текущий пароль.'},400);
   if(route.endsWith('/password')&&(typeof newPassword!=='string'||newPassword.length<10||newPassword.length>128))return json({error:'Новый пароль должен быть от 10 до 128 символов.'},400);
   if(route.endsWith('/password')&&currentPassword===newPassword)return json({error:'Новый пароль должен отличаться от текущего.'},400);
   hashing++;try{
    const record=await DB.get('SELECT * FROM auth_users WHERE id=?',current.id);
    if(!record)return json({error:'Аккаунт не найден.'},404);
    const check=await derive(currentPassword,record.salt,64,{N:32768,r:8,p:3,maxmem:64*1024*1024});
    if(!timingSafeEqual(check,Buffer.from(record.password_hash,'hex'))){await hit(ipKey);await hit(emailKey);return json({error:route.endsWith('/password')?'Текущий пароль указан неверно.':'Неверный пароль.'},401);}
    await clear(emailKey);
    if(route.endsWith('/delete')){
     await DB.transaction(async tx=>{await tx.run('DELETE FROM accounts WHERE user_id=?',current.id);await tx.run('DELETE FROM auth_users WHERE id=?',current.id);});
     return json({ok:true},200,{'Set-Cookie':cookie('',0)});
    }
    const nextSalt=randomBytes(16).toString('hex'),nextHash=await derive(newPassword,nextSalt,64,{N:32768,r:8,p:3,maxmem:64*1024*1024});
    const revoked=(await DB.run('DELETE FROM auth_sessions WHERE user_id=? AND token_hash!=?',current.id,current.tokenHash)).changes;
    await DB.run('UPDATE auth_users SET salt=?,password_hash=? WHERE id=?',nextSalt,nextHash.toString('hex'),current.id);
    return json({ok:true,revoked});
   }finally{hashing--;}
  }
  const email=typeof body?.email==='string'?body.email.trim().toLowerCase():'',password=body?.password;
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254||typeof password!=='string'||password.length<10||password.length>128)return json({error:'Укажи email и пароль от 10 до 128 символов.'},400);
  const emailKey='email:'+hash(email);
  if(await throttled(emailKey,15)||hashing>=4)return json({error:'Слишком много попыток. Попробуй позже.'},429,{'Retry-After':'900'});
  hashing++;try{
   let record=await DB.get('SELECT * FROM auth_users WHERE email=?',email);
   const salt=record?.salt||randomBytes(16).toString('hex'),derived=await derive(password,salt,64,{N:32768,r:8,p:3,maxmem:64*1024*1024});
   if(route.endsWith('/login')){
    if(!record||!timingSafeEqual(derived,Buffer.from(record.password_hash,'hex'))){await hit(ipKey);await hit(emailKey);return json({error:'Неверный email или пароль.'},401);}
    await clear(emailKey);
   }else {
    if(record){await hit(ipKey);await hit(emailKey);return json({error:'Этот email уже зарегистрирован. Войди в аккаунт.'},409);}
    record={id:randomUUID(),email};try{await DB.run('INSERT INTO auth_users (id,email,salt,password_hash,created_at) VALUES (?,?,?,?,?)',record.id,email,salt,derived.toString('hex'),new Date().toISOString());}catch(e){if(e.code?.startsWith('ERR_SQLITE')||e.code==='23505')return json({error:'Не удалось создать аккаунт. Попробуй войти или повтори позже.'},409);throw e;}
    await hit(ipKey);
   }
   return json({ok:true},route.endsWith('/register')?201:200,{'Set-Cookie':await session(record.id)});
  }finally{hashing--;}
 }
 return {handle,user};
}
