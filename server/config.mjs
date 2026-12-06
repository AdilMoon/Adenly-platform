import path from 'node:path';
export function serverConfig(env=process.env){
 const production=env.NODE_ENV==='production',port=Number(env.PORT||4173);
 if(!Number.isInteger(port)||port<1||port>65535)throw Error('PORT must be between 1 and 65535.');
 const origin=env.ADENLY_ORIGIN||(env.RAILWAY_PUBLIC_DOMAIN?'https://'+env.RAILWAY_PUBLIC_DOMAIN:`http://127.0.0.1:${port}`);
 let url;try{url=new URL(origin);}catch{throw Error('Set a valid ADENLY_ORIGIN.');}
 if(url.origin!==origin||!['http:','https:'].includes(url.protocol)||production&&url.protocol!=='https:')throw Error('Production requires an HTTPS origin without a path, credentials or trailing slash.');
 const host=env.HOST||(production?'0.0.0.0':'127.0.0.1'),databaseUrl=env.DATABASE_URL?.trim()||'';
 if(databaseUrl){
  let dbUrl;try{dbUrl=new URL(databaseUrl);}catch{throw Error('Set a valid DATABASE_URL.');}
  if(!['postgres:','postgresql:'].includes(dbUrl.protocol))throw Error('DATABASE_URL must use postgres:// or postgresql://.');
  const localPg=['localhost','127.0.0.1','::1','postgres'].includes(dbUrl.hostname);
  const ssl=env.DATABASE_SSL||(production&&!localPg?'require':'disable');
  if(!['disable','require','no-verify'].includes(ssl))throw Error('DATABASE_SSL must be disable, require, or no-verify.');
  return {engine:'postgres',databaseUrl,ssl,port,origin,host,filename:null,backupDirectory:null};
 }
 const volume=env.RAILWAY_VOLUME_MOUNT_PATH,filename=path.resolve(env.ADENLY_DB||(volume?path.join(volume,'adenly.sqlite'):'.adenly/adenly.sqlite'));
 if(production&&env.RAILWAY_PROJECT_ID){
  if(!volume)throw Error('Attach a persistent Railway volume or set DATABASE_URL before starting Adenly.');
  const relative=path.relative(path.resolve(volume),filename);
  if(!relative||relative==='..'||relative.startsWith('..'+path.sep)||path.isAbsolute(relative))throw Error('ADENLY_DB must be inside the persistent Railway volume.');
 }
 return {engine:'sqlite',databaseUrl:null,ssl:'disable',port,origin,filename,host,backupDirectory:env.ADENLY_BACKUP_DIR?path.resolve(env.ADENLY_BACKUP_DIR):production?path.join(path.dirname(filename),'backups'):null};
}
