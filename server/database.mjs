import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
export function createDatabase(filename=':memory:'){
 const sqlite=new DatabaseSync(filename);sqlite.exec('PRAGMA busy_timeout=3000; PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL');
 sqlite.exec('CREATE TABLE IF NOT EXISTS _adenly_local_migrations (name TEXT PRIMARY KEY)');
 for(const file of readdirSync(new URL('../drizzle/',import.meta.url)).filter(x=>x.endsWith('.sql')).sort()){
  if(sqlite.prepare('SELECT name FROM _adenly_local_migrations WHERE name=?').get(file))continue;
  sqlite.exec('BEGIN');try{sqlite.exec(readFileSync(new URL('../drizzle/'+file,import.meta.url),'utf8'));sqlite.prepare('INSERT INTO _adenly_local_migrations VALUES (?)').run(file);sqlite.exec('COMMIT');}catch(e){sqlite.exec('ROLLBACK');throw e;}
 }
 const get=(sql,...params)=>sqlite.prepare(sql).get(...params)||null;
 const all=(sql,...params)=>sqlite.prepare(sql).all(...params);
 const run=(sql,...params)=>{const r=sqlite.prepare(sql).run(...params);return {changes:Number(r.changes??0)};};
 return {
  engine:'sqlite',
  sqlite,
  get,
  all,
  run,
  async transaction(fn){sqlite.exec('BEGIN');try{const res=await fn({get,all,run});sqlite.exec('COMMIT');return res;}catch(e){sqlite.exec('ROLLBACK');throw e;}},
  prepare(sql){let args=[];return {bind(...values){args=values;return this;},async first(){return get(sql,...args);}};},
  async ready(){try{sqlite.prepare('SELECT user_id FROM accounts LIMIT 0').all();sqlite.prepare('SELECT id FROM auth_users LIMIT 0').all();return true;}catch{return false;}},
  close(){sqlite.close();}
 };
}
