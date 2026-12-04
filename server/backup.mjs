import {backup,DatabaseSync} from 'node:sqlite';import {mkdir,open,rename,readdir,unlink,chmod} from 'node:fs/promises';import path from 'node:path';import {randomUUID} from 'node:crypto';
export async function snapshotDatabase(sqlite,directory,{keep=3}={}){
 if(!Number.isInteger(keep)||keep<1||keep>30)throw Error('Backup retention must be between 1 and 30.');
 const root=path.resolve(directory);await mkdir(root,{recursive:true,mode:0o700});
 const name=`adenly-${Date.now()}-${randomUUID()}.sqlite`,file=path.join(root,name),temporary=file+'.pending';
 const reservation=await open(temporary,'wx',0o600);await reservation.close();
 try{
  await backup(sqlite,temporary);const check=new DatabaseSync(temporary,{readOnly:true});
  try{if(check.prepare('PRAGMA quick_check').get().quick_check!=='ok')throw Error('Snapshot integrity check failed.');}finally{check.close();}
  await chmod(temporary,0o600);await rename(temporary,file);
 }catch(error){await unlink(temporary).catch(()=>{});throw error;}
 const older=(await readdir(root)).filter(x=>/^adenly-\d{13}-[a-f0-9-]{36}\.sqlite$/.test(x)).sort().reverse().slice(keep);
 for(const name of older)await unlink(path.join(root,name));
 return file;
}
