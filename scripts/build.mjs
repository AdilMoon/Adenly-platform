import {build} from 'esbuild';
import {readFile,readdir,mkdir,writeFile,cp} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {syncFrontend} from './sync-frontend.mjs';
await syncFrontend();
const assets={},types={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'};
for(const dir of ['','/modules']){
 for(const file of await readdir('dist'+dir,{withFileTypes:true}).catch(()=>[])){
  if(!file.isFile())continue;const ext=file.name.slice(file.name.lastIndexOf('.'));if(!types[ext])continue;
  assets[dir+'/'+file.name]={body:await readFile('dist'+dir+'/'+file.name,'utf8'),type:types[ext]};
 }
}
assert(assets['/index.html']&&assets['/app.mjs']&&assets['/engine.mjs']);
await mkdir('dist/server',{recursive:true});await mkdir('dist/.openai',{recursive:true});
await build({entryPoints:['worker/index.mjs'],bundle:true,format:'esm',target:'es2022',platform:'browser',outfile:'dist/server/index.js',define:{__ASSETS__:JSON.stringify(assets)}});
await cp('.openai/hosting.json','dist/.openai/hosting.json');await cp('drizzle','dist/.openai/drizzle',{recursive:true});
await writeFile('dist/server/package.json',JSON.stringify({type:'module'}));
const source=await readFile('dist/server/index.js','utf8');assert.ok(!source.includes('ADENLY_TEST_USER')&&!source.includes('qa-student@example.invalid'));
const worker=await import('../dist/server/index.js?verify='+Date.now());assert.equal(typeof worker.default.fetch,'function');
const home=await worker.default.fetch(new Request('https://adenly.test/'),{});assert.equal(home.status,200);assert.match(await home.text(),/Adenly/);
assert.equal((await worker.default.fetch(new Request('https://adenly.test/api/account'),{})).status,401);
console.log('Worker built: embedded frontend, protected API and D1 migrations.');
