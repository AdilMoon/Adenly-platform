import {mkdir,chmod} from 'node:fs/promises';import path from 'node:path';
import {createDatabase} from './database.mjs';import {createPostgresDatabase} from './postgres.mjs';import {createAdenlyServer} from './app.mjs';import {serverConfig} from './config.mjs';import {snapshotDatabase} from './backup.mjs';
const {engine,databaseUrl,ssl,port,host,origin,filename,backupDirectory}=serverConfig();
let DB;
if(engine==='postgres'){
 DB=await createPostgresDatabase(databaseUrl,{ssl});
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
