import {readFileSync,readdirSync} from 'node:fs';

// Converts ?1/?2 or positional ? placeholders into $1/$2 outside SQL string literals.
export function toPostgresSql(sql){
 let out='',inSingle=false,seq=0;
 for(let i=0;i<sql.length;i++){
  const ch=sql[i];
  if(ch==="'"){out+=ch;if(inSingle&&sql[i+1]==="'"){out+=sql[++i];continue;}inSingle=!inSingle;continue;}
  if(!inSingle&&ch==='?'){
   let digits='';while(i+1<sql.length&&sql[i+1]>='0'&&sql[i+1]<='9')digits+=sql[++i];
   out+='$'+(digits||String(++seq));continue;
  }
  out+=ch;
 }
 return out;
}

function wrapRunner(runner){
 return {
  async get(sql,...params){const r=await runner.query(toPostgresSql(sql),params);return r.rows[0]||null;},
  async all(sql,...params){const r=await runner.query(toPostgresSql(sql),params);return r.rows;},
  async run(sql,...params){const r=await runner.query(toPostgresSql(sql),params);return {changes:r.rowCount??0,row:r.rows[0]||null};}
 };
}

export async function createPostgresDatabase(connectionString,{ssl='disable',max=10,Pool:CustomPool,pool:injectedPool}={}){
 let pool=injectedPool;
 if(!pool){
  const PoolClass=CustomPool||(await import('pg')).default.Pool;
  pool=new PoolClass({connectionString,max,connectionTimeoutMillis:8000,idleTimeoutMillis:30000,...(ssl==='require'?{ssl:{rejectUnauthorized:true}}:ssl==='no-verify'?{ssl:{rejectUnauthorized:false}}:{})});
 }
 const base=wrapRunner(pool);
 await pool.query('CREATE TABLE IF NOT EXISTS _adenly_pg_migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL)');
 const dir=new URL('../drizzle/postgres/',import.meta.url);
 for(const file of readdirSync(dir).filter(x=>x.endsWith('.sql')).sort()){
  if(await base.get('SELECT name FROM _adenly_pg_migrations WHERE name = ?1',file))continue;
  const client=await pool.connect();
  try{
   await client.query('BEGIN');
   await client.query(readFileSync(new URL(file,dir),'utf8'));
   await client.query('INSERT INTO _adenly_pg_migrations (name, applied_at) VALUES ($1, $2)',[file,new Date().toISOString()]);
   await client.query('COMMIT');
  }catch(e){await client.query('ROLLBACK').catch(()=>{});throw e;}
  finally{client.release();}
 }
 return {
  engine:'postgres',
  pool,
  ...base,
  async transaction(fn){
   const client=await pool.connect();
   try{await client.query('BEGIN');const res=await fn(wrapRunner(client));await client.query('COMMIT');return res;}
   catch(e){await client.query('ROLLBACK').catch(()=>{});throw e;}
   finally{client.release();}
  },
  prepare(sql){let args=[];return {bind(...values){args=values;return this;},async first(){return base.get(sql,...args);}};},
  async ready(){try{await pool.query('SELECT user_id FROM accounts LIMIT 0');await pool.query('SELECT id FROM auth_users LIMIT 0');return true;}catch{return false;}},
  async close(){await pool.end();}
 };
}
