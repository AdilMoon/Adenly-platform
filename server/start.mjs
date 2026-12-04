import {mkdir,chmod} from 'node:fs/promises';import path from 'node:path';
import {createDatabase} from './database.mjs';import {createAdenlyServer} from './app.mjs';import {serverConfig} from './config.mjs';import {snapshotDatabase} from './backup.mjs';
const {port,host,origin,filename,backupDirectory}=serverConfig();await mkdir(path.dirname(filename),{recursive:true,mode:0o700});
const DB=createDatabase(filename);await chmod(filename,0o600);const server=createAdenlyServer({DB,origin});
let snapshotFlight=null;
function snapshot(){if(snapshotFlight)return snapshotFlight;snapshotFlight=snapshotDatabase(DB.sqlite,backupDirectory).then(()=>console.log('Database snapshot verified.')).catch(()=>console.error('Database snapshot failed; check disk space and permissions.')).finally(()=>{snapshotFlight=null;});return snapshotFlight;}
if(backupDirectory)await snapshot();
const backupTimer=backupDirectory?setInterval(snapshot,86400000):null;backupTimer?.unref();
server.listen(port,host,()=>console.log(`Adenly: ${origin}\nСобственная регистрация, SQLite и синхронизация прогресса.`));
let closing=false;
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>{if(closing)return;closing=true;clearInterval(backupTimer);server.close(async()=>{await snapshotFlight;DB.close();process.exit(0);});server.closeIdleConnections();setTimeout(()=>server.closeAllConnections(),8000).unref();});
