export async function verifyChallenge(token:unknown,action:string):Promise<boolean>{
 const secret=process.env.TURNSTILE_SECRET_KEY;
 if(!secret)return process.env.NODE_ENV!=='production'&&!process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
 if(typeof token!=='string'||!token||token.length>2048)return false;
 try{const response=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body:new URLSearchParams({secret,response:token}),signal:AbortSignal.timeout(5000),cache:'no-store'}); if(!response.ok)return false;const data=await response.json();return data.success===true&&data.action===action&&data.hostname===new URL(process.env.NEXT_PUBLIC_APP_URL!).hostname;}catch{return false;}
}
