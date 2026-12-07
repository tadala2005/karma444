import { createHash, randomBytes } from 'node:crypto';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { z } from 'zod';
const jwks=createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));
export const OAUTH_COOKIE=process.env.NODE_ENV==='production'?'__Host-karma_google':'karma_google';
export const cookieOptions={httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax' as const,path:'/',maxAge:600};
export const token=()=>randomBytes(32).toString('base64url');
export const challenge=(s:string)=>createHash('sha256').update(s).digest('base64url');
export const flowSchema=z.object({state:z.string().min(40),nonce:z.string().min(40),verifier:z.string().min(43),next:z.string()});
export { safeNext } from './safe-next';
export function googleConfig(){const id=process.env.GOOGLE_CLIENT_ID?.trim(),secret=process.env.GOOGLE_CLIENT_SECRET?.trim(),base=process.env.NEXT_PUBLIC_APP_URL?.trim();if(!id||!secret||!base)throw new Error('Google login unavailable');const origin=new URL(base);if(origin.protocol!=='https:'&&!(process.env.NODE_ENV!=='production'&&origin.hostname==='localhost'))throw new Error('Invalid app origin');return {id,secret,origin:origin.origin,redirect:origin.origin+'/api/auth/google/callback'};}
export async function exchangeGoogle(code:string,flow:z.infer<typeof flowSchema>){
 const c=googleConfig();const r=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({code,client_id:c.id,client_secret:c.secret,redirect_uri:c.redirect,grant_type:'authorization_code',code_verifier:flow.verifier}),cache:'no-store',signal:AbortSignal.timeout(10000)});if(!r.ok)throw new Error('Google exchange failed');const data=await r.json();if(typeof data.id_token!=='string')throw new Error('Missing Google identity');
 const {payload}=await jwtVerify(data.id_token,jwks,{issuer:['https://accounts.google.com','accounts.google.com'],audience:c.id,algorithms:['RS256'],maxTokenAge:'10m'});
 const email=z.string().email().max(180).transform(v=>v.toLowerCase()).parse(payload.email);
 if(payload.nonce!==flow.nonce||payload.email_verified!==true||typeof payload.sub!=='string'||!payload.sub||(payload.azp!==undefined&&payload.azp!==c.id))throw new Error('Google identity not verified');
 // Google is authoritative for Gmail and Google Workspace addresses. Do not treat a third-party address as freshly verified.
 if(!email.endsWith('@gmail.com')&&!(typeof payload.hd==='string'&&payload.hd))throw new Error('Google-hosted address required');
 return {sub:payload.sub,email,name:typeof payload.name==='string'&&payload.name.trim()?payload.name.trim().slice(0,100):email.split('@')[0].slice(0,100)};
}
