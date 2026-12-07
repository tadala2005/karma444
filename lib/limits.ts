import { createHash, randomUUID } from 'node:crypto';
// Atomic exact sliding window. One REST request; no process-local fallback in production.
const lua = `local k=KEYS[1]; local t=redis.call('TIME'); local now=t[1]*1000+math.floor(t[2]/1000); local span=tonumber(ARGV[1]); redis.call('ZREMRANGEBYSCORE',k,'-inf',now-span); if redis.call('ZCARD',k)>=tonumber(ARGV[2]) then return 0 end; redis.call('ZADD',k,now,ARGV[3]); redis.call('PEXPIRE',k,span); return 1`;
const hits = new Map<string,number[]>();
export async function allowRequest(ip:string,group:string,max=10,windowMs=60000):Promise<boolean>{
 const key='karma:rl:'+createHash('sha256').update(group+':'+ip).digest('hex');
 const url=process.env.UPSTASH_REDIS_REST_URL,token=process.env.UPSTASH_REDIS_REST_TOKEN;
 if(url&&token){try{
  const endpoint=new URL(url); if(endpoint.protocol!=='https:')return false;
  const response=await fetch(endpoint,{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify(['EVAL',lua,1,key,windowMs,max,randomUUID()]),cache:'no-store',signal:AbortSignal.timeout(2000)});
  if(!response.ok)return false; const data=await response.json(); return data.result===1;
 }catch{return false;}}
 if(process.env.NODE_ENV==='production')return false;
 const now=Date.now(); if(hits.size>10000)hits.clear(); const list=(hits.get(key)||[]).filter(t=>t>now-windowMs); if(list.length>=max)return false; list.push(now);hits.set(key,list);return true;
}
export function requestIp(req:Request){return req.headers.get('x-nf-client-connection-ip')||req.headers.get('x-real-ip')||req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()||'unknown';}
