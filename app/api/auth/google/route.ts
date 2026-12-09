import { allowRequest, requestIp } from "@/lib/limits";
import { NextRequest,NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { challenge,cookieOptions,googleConfig,OAUTH_COOKIE,safeNext,token } from '@/lib/google-auth';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function GET(req:NextRequest){
 if(!await allowRequest(requestIp(req),"google-start",20,15*60*1000))return NextResponse.json({error:"Too many sign-in attempts. Try again later."},{status:429});try{const config=googleConfig();const flow={state:token(),nonce:token(),verifier:token(),next:safeNext(req.nextUrl.searchParams.get('next'))};const jar=await cookies();jar.set(OAUTH_COOKIE,JSON.stringify(flow),cookieOptions);const url=new URL('https://accounts.google.com/o/oauth2/v2/auth');url.search=new URLSearchParams({client_id:config.id,redirect_uri:config.redirect,response_type:'code',scope:'openid email profile',state:flow.state,nonce:flow.nonce,code_challenge:challenge(flow.verifier),code_challenge_method:'S256',prompt:'select_account'}).toString();return NextResponse.redirect(url);}catch{return NextResponse.redirect(new URL('/login?google=unavailable',req.url));}}
