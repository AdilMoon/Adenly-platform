import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
export function localDatabase(filename=':memory:'){
 const db=new DatabaseSync(filename);db.exec('PRAGMA busy_timeout=3000');
 db.exec('CREATE TABLE IF NOT EXISTS _adenly_local_migrations (name TEXT PRIMARY KEY)');
 for(const file of readdirSync(new URL('../drizzle/',import.meta.url)).filter(x=>x.endsWith('.sql')).sort()){
  if(db.prepare('SELECT name FROM _adenly_local_migrations WHERE name=?').get(file))continue;
  db.exec('BEGIN');try{db.exec(readFileSync(new URL('../drizzle/'+file,import.meta.url),'utf8'));db.prepare('INSERT INTO _adenly_local_migrations VALUES (?)').run(file);db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}
 }
 return {prepare(sql){let args=[];return {bind(...values){args=values;return this;},async first(){return db.prepare(sql).get(...args)||null;}};},close(){db.close();}};
}
