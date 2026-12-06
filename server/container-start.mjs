import {mkdir,chown,lstat} from 'node:fs/promises';import path from 'node:path';import {serverConfig} from './config.mjs';

// Railway mounts volumes as root. Give only the data paths to node before serving requests.
if(process.getuid?.()===0){
 const {engine,filename,backupDirectory}=serverConfig();
 if(engine==='sqlite'&&filename){
  const dataDirectory=path.dirname(filename);
  const own=async target=>{const stat=await lstat(target);if(stat.isSymbolicLink())throw Error('Container data paths must not be symbolic links.');await chown(target,1000,1000);};
  await mkdir(dataDirectory,{recursive:true,mode:0o700});await own(dataDirectory);
  for(const file of [filename,filename+'-wal',filename+'-shm']){try{await own(file);}catch(error){if(error.code!=='ENOENT')throw error;}}
  if(backupDirectory){await mkdir(backupDirectory,{recursive:true,mode:0o700});await own(backupDirectory);}
 }
 process.setgroups([]);process.setgid(1000);process.setuid(1000);
}
await import('./start.mjs');
