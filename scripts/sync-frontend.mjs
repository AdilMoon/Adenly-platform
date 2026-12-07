import {readdir,readFile,writeFile,mkdir} from 'node:fs/promises';
import path from 'node:path';

export async function syncFrontend(){
 const outDir=path.resolve('dist/modules');
 await mkdir(outDir,{recursive:true});
 for(const layer of ['core','features']){
  const srcDir=path.resolve('frontend/src',layer);
  for(const entry of await readdir(srcDir,{withFileTypes:true})){
   if(!entry.isFile()||!entry.name.endsWith('.mjs'))continue;
   const raw=await readFile(path.join(srcDir,entry.name),'utf8');
   const flat=raw.replace(/from\s+(['"])\.\.\/core\//g,'from $1./');
   await writeFile(path.join(outDir,entry.name),flat,'utf8');
  }
 }
 console.log('Frontend synced: frontend/src/{core,features} -> dist/modules');
}

if(import.meta.url===new URL(process.argv[1],'file:').href||process.argv[1]?.endsWith('sync-frontend.mjs')){
 await syncFrontend();
}
