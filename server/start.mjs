import {mkdir,chmod} from 'node:fs/promises';import path from 'node:path';
import {createDatabase} from './database.mjs';import {createAdenlyServer} from './app.mjs';
const port=Number(process.env.PORT||4173),host=process.env.HOST||'127.0.0.1',origin=process.env.ADENLY_ORIGIN||`http://127.0.0.1:${port}`;
if(process.env.NODE_ENV==='production'&&(!process.env.ADENLY_ORIGIN||!origin.startsWith('https://')))throw Error('Production requires ADENLY_ORIGIN=https://your-domain and an HTTPS reverse proxy.');
const filename=path.resolve(process.env.ADENLY_DB||'.adenly/adenly.sqlite');await mkdir(path.dirname(filename),{recursive:true,mode:0o700});
const DB=createDatabase(filename);await chmod(filename,0o600);const server=createAdenlyServer({DB,origin});
server.listen(port,host,()=>console.log(`Adenly: ${origin}\nСобственная регистрация, SQLite и синхронизация прогресса.`));
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>{server.close(()=>{DB.close();process.exit(0);});});
