import {cloudState} from './progress-data.mjs';

export function createAccountSync({request=fetch,storage=localStorage,onLoad=()=>{},onGuest=()=>{},onChange=()=>{},canLoad=()=>true,delay=800}={}){
 let view={user:null,account:null,status:'checking',error:'',remote:null,dirty:false,preview:false,warning:''};
 let cache=null,flight=null,reading=null,timer=null,generation=0;
 const key=id=>'adenly.account.v1.'+id;
 const emit=()=>onChange({...view});
 function persist(){try{storage.setItem(key(view.user.id),JSON.stringify(cache));}catch{view.warning='Не удалось сохранить копию на устройстве. Не закрывай страницу до отправки в облако или экспорта.';}}
 function cached(id){try{const x=JSON.parse(storage.getItem(key(id)));if(!x||!Number.isSafeInteger(x.revision)||x.revision<1||typeof x.dirty!=='boolean')return null;return {...x,state:cloudState(x.state)};}catch{return null;}}
 const same=(a,b)=>JSON.stringify(cloudState(a))===JSON.stringify(cloudState(b));
 function apply(account){cache={state:cloudState(account.state),revision:account.revision,dirty:false};view={...view,account,remote:null,dirty:false,status:'saved',error:''};generation++;persist();onLoad(structuredClone(cache.state));emit();}
 async function api(method,body){let response;try{response=await request('/api/account',{method,credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(10000),headers:{'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});}catch{throw Error('Нет связи с аккаунтом. Проверь сеть и повтори синхронизацию.');}if(response.status===401)return {response,data:{user:null,account:null}};let data;try{data=await response.json();}catch{throw Error('Сервер не вернул данные аккаунта. Попробуй войти снова.');}return {response,data};}
 async function refresh(){
  if(reading)return reading;if(flight)return false;
  reading=(async()=>{try{
   const {response,data}=await api('GET');
   if(response.status===401){if(view.user)onGuest();view={...view,user:null,account:null,remote:null,dirty:false,status:'guest',error:''};cache=null;emit();return true;}
   if(!response.ok)throw Error(data.error||'Облако временно недоступно.');
   const changed=view.user?.id!==data.user.id;if(changed&&view.user)onGuest();
   view.user=data.user;view.preview=Boolean(data.preview);
   if(!data.account){cache=null;view={...view,account:null,remote:null,dirty:false,status:'unregistered',error:''};emit();return true;}
   data.account.state=cloudState(data.account.state);
   if(changed||!cache){
    const local=cached(data.user.id);
    if(local?.dirty){cache=local;view.account={...data.account,state:local.state,revision:local.revision};view.dirty=true;onLoad(structuredClone(local.state));if(local.revision!==data.account.revision&&!same(local.state,data.account.state)){view.remote=data.account;view.status='conflict';}else if(same(local.state,data.account.state)){apply(data.account);return true;}else view.status='pending';emit();if(!view.remote)schedule();return true;}
    apply(data.account);return true;
   }
   if(data.account.revision!==cache.revision){
    if(same(cache.state,data.account.state)){apply(data.account);return true;}
    if(!cache.dirty&&canLoad()){apply(data.account);return true;}
    view.remote=data.account;view.status=cache.dirty?'conflict':'remote';view.error='';emit();return true;
   }
   const status=cache.dirty?'pending':'saved',notify=Boolean(view.error)||view.status!==status;
   view.error='';view.status=status;if(notify)emit();if(cache.dirty)schedule();return true;
  }catch(e){view.status='error';view.error=e.message||'Не удалось подключиться к аккаунту.';emit();return false;}finally{reading=null;}})();
  return reading;
 }
 function schedule(){clearTimeout(timer);timer=setTimeout(()=>{void flush();},delay);}
 function save(state){
  if(!cache||!view.account)return false;
  cache.state=cloudState(state);cache.dirty=true;generation++;view.dirty=true;view.status=view.remote?'conflict':'pending';persist();emit();if(!view.remote)schedule();return true;
 }
 async function flush(){
  clearTimeout(timer);if(flight)return flight;if(!cache?.dirty||!view.user||view.remote)return false;
  const state=structuredClone(cache.state),sent=generation,baseRevision=cache.revision,accountId=view.user.id;
  view.status='saving';view.error='';emit();
  flight=(async()=>{let changedIdentity=false;try{
   const {response,data}=await api('PUT',{accountId,baseRevision,state});
   if(data.code==='account_changed'||response.status===401){changedIdentity=true;throw Error('Вход изменился. Проверяем аккаунт заново; копия этого устройства сохранена.');}
   if(response.status===409&&data.account){
    data.account.state=cloudState(data.account.state);
    // A lost success response can be retried without inventing a conflict.
    if(!same(data.account.state,state)){view.remote=data.account;view.status='conflict';view.error='';emit();return false;}
   }else if(!response.ok)throw Error(data.error||'Не удалось сохранить прогресс.');
   if(view.user?.id!==accountId)return false;
   cache.revision=data.account.revision;cache.dirty=sent!==generation;view.account={...data.account,state:cache.state};view.dirty=cache.dirty;view.status=cache.dirty?'pending':'saved';view.error='';persist();emit();return !cache.dirty;
  }catch(e){view.status='error';view.error=e.message||'Нет связи. Копия ожидает отправки на этом устройстве.';emit();return false;}
  finally{flight=null;if(changedIdentity)void refresh();else if(cache?.dirty&&!view.remote&&view.status!=='error')schedule();}})();
  return flight;
 }
 async function register(state){
  const clean=cloudState(state);if(!view.user)throw Error('Сначала войди в аккаунт.');view.status='saving';emit();
  try{const {response,data}=await api('POST',{accountId:view.user.id,state:clean});if(!response.ok){if(response.status===409){await refresh();return false;}throw Error(data.error||'Не удалось создать профиль.');}apply(data.account);return true;}catch(e){view.status='error';view.error=e.message;emit();return false;}
 }
 async function resolve(choice){
  if(!view.remote)return false;
  if(choice==='cloud'){apply(view.remote);return true;}
  if(choice!=='device')return false;
  cache.revision=view.remote.revision;cache.dirty=true;view.remote=null;view.dirty=true;persist();return flush();
 }
 function leave(force=false){clearTimeout(timer);if(view.user&&(force||!cache?.dirty)){try{storage.removeItem(key(view.user.id));}catch{/* Local cache cleanup must not prevent sign-out. */}}}
 return {refresh,register,save,flush,resolve,leave,snapshot:()=>({...view}),dispose(){clearTimeout(timer);}};
}
