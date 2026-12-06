import path from 'node:path';
import {createDatabase} from '../server/database.mjs';
import {createPostgresDatabase} from '../server/postgres.mjs';
import {createAuth} from '../server/auth.mjs';

export async function migrateSqliteToPostgres(sqliteDb,pgDb){
 createAuth(sqliteDb,'http://127.0.0.1:4173');
 const users=sqliteDb.sqlite.prepare('SELECT id,email,salt,password_hash,created_at FROM auth_users').all();
 const sessions=sqliteDb.sqlite.prepare('SELECT token_hash,user_id,expires_at FROM auth_sessions WHERE expires_at > ?').all(Date.now());
 const accounts=sqliteDb.sqlite.prepare('SELECT user_id,state_json,revision,created_at,updated_at FROM accounts').all();
 await pgDb.transaction(async tx=>{
  for(const u of users)await tx.run('INSERT INTO auth_users (id,email,salt,password_hash,created_at) VALUES (?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET email=EXCLUDED.email,salt=EXCLUDED.salt,password_hash=EXCLUDED.password_hash',u.id,u.email,u.salt,u.password_hash,u.created_at);
  for(const a of accounts)await tx.run('INSERT INTO accounts (user_id,state_json,revision,created_at,updated_at) VALUES (?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET state_json=CASE WHEN EXCLUDED.revision>=accounts.revision THEN EXCLUDED.state_json ELSE accounts.state_json END,revision=GREATEST(accounts.revision,EXCLUDED.revision),updated_at=CASE WHEN EXCLUDED.revision>=accounts.revision THEN EXCLUDED.updated_at ELSE accounts.updated_at END',a.user_id,a.state_json,a.revision,a.created_at,a.updated_at);
  for(const s of sessions)await tx.run('INSERT INTO auth_sessions (token_hash,user_id,expires_at) VALUES (?,?,?) ON CONFLICT(token_hash) DO NOTHING',s.token_hash,s.user_id,s.expires_at);
 });
 return {users:users.length,accounts:accounts.length,sessions:sessions.length};
}

if(import.meta.url===new URL(process.argv[1],'file:').href){
 const sqliteFile=path.resolve(process.argv[2]||process.env.ADENLY_DB||'.adenly/adenly.sqlite');
 const databaseUrl=process.env.DATABASE_URL;
 if(!databaseUrl)throw Error('Set DATABASE_URL=postgresql://... before running db:migrate-pg.');
 const sqliteDb=createDatabase(sqliteFile),pgDb=await createPostgresDatabase(databaseUrl,{ssl:process.env.DATABASE_SSL||'disable'});
 try{
  const summary=await migrateSqliteToPostgres(sqliteDb,pgDb);
  console.log(`Migrated to PostgreSQL: ${summary.users} users, ${summary.accounts} accounts, ${summary.sessions} active sessions.`);
 }finally{sqliteDb.close();await pgDb.close();}
}
