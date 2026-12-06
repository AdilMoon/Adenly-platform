import {mkdir,chmod} from 'node:fs/promises';import {existsSync} from 'node:fs';import path from 'node:path';
import {createDatabase} from './database.mjs';import {createPostgresDatabase} from './postgres.mjs';import {ensureLocalPostgres} from './local-pg.mjs';
import {createAdenlyServer} from './app.mjs';import {serverConfig} from './config.mjs';import {snapshotDatabase} from './backup.mjs';
import {migrateSqliteToPostgres} from '../scripts/sqlite-to-pg.mjs';

if(existsSync('.env'))process.loadEnvFile?.('.env');
if(!process.env.DATABASE_URL&&!process.env.ADENLY_DB&&process.env.ADENLY_ENGINE!=='sqlite'&&process.env.NODE_ENV!=='production'){
 try{
  const localPg=await ensureLocalPostgres({port:Number(process.env.ADENLY_PG_PORT||5433)});
  if(localPg)process.env.DATABASE_URL=localPg.url;
 }catch(e){console.warn('Local PostgreSQL auto-start skipped, falling back to SQLite:',e.message);}
}
const {engine,databaseUrl,ssl,port,host,origin,filename,backupDirectory}=serverConfig();
let DB;
if(engine==='postgres'){
 DB=await createPostgresDatabase(databaseUrl,{ssl});
 const legacySqlite=path.resolve('.adenly/adenly.sqlite');
 if(existsSync(legacySqlite)){
  const existingUsers=await DB.get('SELECT COUNT(*) AS n FROM auth_users');
  const existingAccounts=await DB.get('SELECT COUNT(*) AS n FROM accounts');
  if(Number(existingUsers?.n||0)===0&&Number(existingAccounts?.n||0)===0){
   const sqliteDb=createDatabase(legacySqlite);
   try{const m=await migrateSqliteToPostgres(sqliteDb,DB);if(m.users||m.accounts)console.log(`Автоперенос из SQLite в PostgreSQL: пользователей ${m.users}, профилей ${m.accounts}.`);}
   finally{sqliteDb.close();}
  }
 }
}else{
 await mkdir(path.dirname(filename),{recursive:true,mode:0o700});
 DB=createDatabase(filename);await chmod(filename,0o600);
}
const server=createAdenlyServer({DB,origin});
let snapshotFlight=null;
function snapshot(){if(snapshotFlight||!DB.sqlite)return snapshotFlight;snapshotFlight=snapshotDatabase(DB.sqlite,backupDirectory).then(()=>console.log('Database snapshot verified.')).catch(()=>console.error('Database snapshot failed; check disk space and permissions.')).finally(()=>{snapshotFlight=null;});return snapshotFlight;}
if(backupDirectory&&DB.sqlite)await snapshot();
const backupTimer=backupDirectory&&DB.sqlite?setInterval(snapshot,86400000):null;backupTimer?.unref();
server.listen(port,host,()=>console.log(`Adenly: ${origin}\nСобственная регистрация, ${engine==='postgres'?'PostgreSQL':'SQLite'} и синхронизация прогресса.`));
let closing=false;
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>{if(closing)return;closing=true;clearInterval(backupTimer);server.close(async()=>{await snapshotFlight;await DB.close();process.exit(0);});server.closeIdleConnections();setTimeout(()=>server.closeAllConnections(),8000).unref();});
