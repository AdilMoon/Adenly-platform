export function createRequestMetrics({version='1.4.0',getEngine=()=>'sqlite',getAiProvider=async()=>null}={}){
 const startedAt=Date.now();
 const durations=[];
 let requestsTotal=0,apiRequests=0,errors5xx=0;

 function record({isApi=false,status=200,durationMs=0}={}){
  requestsTotal++;
  if(status>=500)errors5xx++;
  if(isApi){
   apiRequests++;
   durations.push(Math.max(0,Math.round(durationMs*10)/10));
   if(durations.length>200)durations.shift();
  }
 }

 function percentile(sorted,p){
  if(!sorted.length)return 0;
  const idx=Math.min(sorted.length-1,Math.max(0,Math.ceil(sorted.length*p)-1));
  return sorted[idx];
 }

 async function snapshot(){
  const sorted=[...durations].sort((a,b)=>a-b);
  let ai=null;
  try{
   const info=await getAiProvider();
   if(info)ai={mode:info.mode,provider:info.provider,model:info.model};
  }catch{/* Telemetry probe must never fail /api/metrics. */}
  return {
   status:'ok',
   version,
   engine:getEngine(),
   ai,
   uptimeSec:Math.max(0,Math.round((Date.now()-startedAt)/1000)),
   requestsTotal,
   apiRequests,
   errors5xx,
   p50Ms:percentile(sorted,0.5),
   p95Ms:percentile(sorted,0.95),
   memoryRssMb:Math.round(process.memoryUsage().rss/1048576)
  };
 }

 return {record,snapshot};
}
