import {execFileSync} from 'node:child_process';
import {existsSync,mkdirSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import path from 'node:path';

export function findPostgresBinaries(env=process.env){
 const candidates=[];
 if(env.PG_BIN_DIR)candidates.push(env.PG_BIN_DIR);
 if(process.platform==='win32'){
  for(const ver of ['18','17','16','15'])candidates.push(`C:\\Program Files\\PostgreSQL\\${ver}\\bin`);
 }else{
  for(const ver of ['18','17','16','15'])candidates.push(`/usr/lib/postgresql/${ver}/bin`);
 }
 const ext=process.platform==='win32'?'.exe':'';
 for(const dir of candidates){
  const initdb=path.join(dir,'initdb'+ext),pgCtl=path.join(dir,'pg_ctl'+ext);
  if(existsSync(initdb)&&existsSync(pgCtl))return {initdb,pgCtl};
 }
 try{
  const cmd=process.platform==='win32'?'where.exe':'which';
  const pgCtl=execFileSync(cmd,['pg_ctl'],{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim().split(/\r?\n/)[0];
  const initdb=path.join(path.dirname(pgCtl),'initdb'+ext);
  if(pgCtl&&existsSync(initdb))return {initdb,pgCtl};
 }catch{/* Native PostgreSQL binaries are not on PATH. */}
 return null;
}

export async function ensureLocalPostgres({dataDir='.adenly/pgdata',port=5433,dbName='adenly',user='adenly'}={}){
 if(process.getuid?.()===0)return null;
 const bins=findPostgresBinaries();if(!bins)return null;
 let Client;try{Client=(await import('pg')).default.Client;}catch{return null;}
 const resolvedDir=path.resolve(dataDir),parentDir=path.dirname(resolvedDir);
 mkdirSync(parentDir,{recursive:true,mode:0o700});
 const passFile=path.join(parentDir,'pgpass.secret'),logFile=path.join(parentDir,'postgres.log');
 let password;
 if(existsSync(passFile))password=readFileSync(passFile,'utf8').trim();
 else{password=randomBytes(24).toString('hex');writeFileSync(passFile,password+'\n',{mode:0o600});}

 if(!existsSync(path.join(resolvedDir,'PG_VERSION'))){
  if(existsSync(resolvedDir))rmSync(resolvedDir,{recursive:true,force:true});
  execFileSync(bins.initdb,['-D',resolvedDir,'-U',user,'-A','scram-sha-256',`--pwfile=${passFile}`,'-E','UTF8','--locale=C'],{stdio:'ignore'});
 }
 let running;
 try{execFileSync(bins.pgCtl,['-D',resolvedDir,'status'],{stdio:'ignore'});running=true;}catch{running=false;}
 if(!running){
  const pgOpts=process.platform==='win32'?`-p ${port} -h 127.0.0.1`:`-p ${port} -h 127.0.0.1 -c unix_socket_directories=''`;
  execFileSync(bins.pgCtl,['-D',resolvedDir,'-l',logFile,'-w','-o',pgOpts,'start'],{stdio:'ignore'});
 }
 const adminUrl=`postgresql://${encodeURIComponent(user)}:${encodeURIComponent(password)}@127.0.0.1:${port}/postgres`;
 const admin=new Client({connectionString:adminUrl,connectionTimeoutMillis:5000});
 await admin.connect();
 try{
  const exists=await admin.query('SELECT 1 FROM pg_database WHERE datname = $1',[dbName]);
  if(!exists.rowCount&&/^[a-z0-9_]+$/i.test(dbName))await admin.query(`CREATE DATABASE "${dbName}"`);
 }finally{await admin.end();}
 return {
  url:`postgresql://${encodeURIComponent(user)}:${encodeURIComponent(password)}@127.0.0.1:${port}/${encodeURIComponent(dbName)}`,
  stop(){try{execFileSync(bins.pgCtl,['-D',resolvedDir,'-m','fast','-w','stop'],{stdio:'ignore'});}catch{/* Already stopped. */}}
 };
}
