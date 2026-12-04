import {DatabaseSync} from 'node:sqlite';import {serverConfig} from '../server/config.mjs';import {snapshotDatabase} from '../server/backup.mjs';
const {filename,backupDirectory}=serverConfig(),directory=process.argv[2]||backupDirectory;
if(!directory)throw Error('Укажи закрытый каталог: npm run backup -- /path/to/backups');
const source=new DatabaseSync(filename,{readOnly:true});try{const file=await snapshotDatabase(source,directory);console.log('Проверенная копия базы: '+file);}finally{source.close();}
