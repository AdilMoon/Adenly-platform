import {execFileSync} from 'node:child_process';import {randomUUID} from 'node:crypto';import http from 'node:http';import assert from 'node:assert/strict';
import {initialState,finishLesson} from '../dist/engine.mjs';import {applyGameSession} from '../dist/gamification.mjs';
const image=process.argv[2]||'adenly:hosting-check',name='adenly-qa-'+randomUUID(),volume=name+'-data';let container=null,volumeCreated=false;
const docker=(...args)=>execFileSync('docker',args,{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
const credentials={email:'docker-qa@example.invalid',password:randomUUID()+'-qa'};
try{
 docker('volume','create',volume);volumeCreated=true;
 // Railway mounts volumes as root; this exercises the documented runtime override.
 container=docker('run','-d','--name',name,'--user','0','-p','127.0.0.1::4173','--mount',`source=${volume},target=/data`,'-e','RAILWAY_PROJECT_ID=local-qa','-e','RAILWAY_VOLUME_MOUNT_PATH=/data','-e','RAILWAY_PUBLIC_DOMAIN=adenly.test',image);
 let port=JSON.parse(docker('inspect',container))[0].NetworkSettings.Ports['4173/tcp'][0].HostPort;
 const call=(route,method='GET',body,cookie='')=>new Promise((resolve,reject)=>{const req=http.request({hostname:'127.0.0.1',port,path:route,method,headers:{Host:'adenly.test',Origin:'https://adenly.test','Content-Type':'application/json',Cookie:cookie},timeout:3000},res=>{const chunks=[];res.on('data',x=>chunks.push(x));res.on('end',()=>resolve(new Response(Buffer.concat(chunks),{status:res.statusCode,headers:Object.fromEntries(Object.entries(res.headers).map(([k,v])=>[k,Array.isArray(v)?v.join(', '):v]))})));});req.on('error',reject);req.on('timeout',()=>req.destroy(Error('timeout')));req.end(body?JSON.stringify(body):undefined);});
 async function ready(){for(let attempt=0;attempt<30;attempt++){try{if((await call('/healthz')).ok)return;}catch{/* Container is still starting. */}await new Promise(resolve=>setTimeout(resolve,200));}throw Error('Container did not become ready.');}
 await ready();assert.match(await (await call('/')).text(),/Adenly/);
 const runtimeUid=docker('exec',container,'node','-e',"const fs=require('node:fs');console.log(fs.readFileSync('/proc/1/status','utf8').match(/^Uid:\\s+(\\d+)/m)[1])");assert.equal(runtimeUid,'1000');
 const registered=await call('/api/auth/register','POST',credentials);assert.equal(registered.status,201);const cookie=registered.headers.get('set-cookie').split(';')[0];assert.match(registered.headers.get('set-cookie'),/Secure/);
 const user=(await (await call('/api/account','GET',null,cookie)).json()).user;
 let state={...initialState(),name:'Docker QA',onboarded:true};state=finishLesson(state,'en-0',6,6,60,new Date(2026,11,4)).state;state=applyGameSession(state,{mode:'lesson',total:6,correct:6},'2026-12-04').state;
 assert.equal((await call('/api/account','POST',{accountId:user.id,state},cookie)).status,201);
 const second=await call('/api/auth/login','POST',credentials),cookieB=second.headers.get('set-cookie').split(';')[0];
 assert.equal((await (await call('/api/account','GET',null,cookieB)).json()).account.state.xp,120);
 docker('restart',container);port=JSON.parse(docker('inspect',container))[0].NetworkSettings.Ports['4173/tcp'][0].HostPort;await ready();
 const restored=(await (await call('/api/account','GET',null,cookieB)).json()).account;
 assert.equal(restored.state.xp,120);assert.ok(restored.state.completed['en-0']);assert.equal(restored.state.game.achievements.first,'2026-12-04');
 const backups=JSON.parse(docker('exec',container,'node','-e',"console.log(JSON.stringify(require('node:fs').readdirSync('/data/backups')))"));assert.ok(backups.some(x=>x.endsWith('.sqlite')));
 assert.equal((await call('/api/account')).status,401);
 console.log('Docker verified: HTTPS session, two logins, 120 XP after restart, persistent volume and SQLite snapshots.');
}finally{
 if(container)docker('rm','-f',container);
 if(volumeCreated)docker('volume','rm',volume);
}
